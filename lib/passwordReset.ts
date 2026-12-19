/**
 * Password-recovery rules and error translation.
 *
 * The helpers here never surface a raw backend message. Recovery endpoints are
 * public, and backend wording can disclose whether an address exists, whether a
 * token was ever issued, or other account detail. Callers get stable, safe copy
 * instead.
 */

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 72;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const MAX_RESET_TOKEN_LENGTH = 2048;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(value));
}

export function getNewPasswordError(password: string): string | null {
  if (!password) {
    return 'Enter a new password.';
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }

  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }

  return null;
}

export function getConfirmPasswordError(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) {
    return 'Re-enter your new password to confirm it.';
  }

  if (password !== confirmPassword) {
    return 'The two passwords do not match.';
  }

  return null;
}

/**
 * Reads the reset token out of the route query. Only presence and a sane upper
 * bound are checked here: the token format belongs to the backend, and the
 * frontend must not try to verify or decode it.
 */
export function normalizeResetToken(
  value: string | string[] | undefined | null,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;

  if (typeof raw !== 'string') {
    return null;
  }

  const token = raw.trim();

  if (!token || token.length > MAX_RESET_TOKEN_LENGTH) {
    return null;
  }

  return token;
}

export type ResetPasswordErrorKind =
  | 'invalid-token'
  | 'rate-limited'
  | 'network'
  | 'server'
  | 'validation'
  | 'unknown';

export interface ResetPasswordErrorInfo {
  kind: ResetPasswordErrorKind;
  message: string;
  field?: 'password' | 'confirmPassword';
}

function readBackendText(error: any): string {
  const data = error?.response?.data;
  const parts: string[] = [];

  if (typeof data?.message === 'string') parts.push(data.message);
  if (typeof data?.error === 'string') parts.push(data.error);
  if (typeof data?.detail === 'string') parts.push(data.detail);
  if (typeof data?.errors === 'string') parts.push(data.errors);
  if (Array.isArray(data?.errors)) {
    data.errors.forEach((item: any) => {
      if (typeof item === 'string') parts.push(item);
      else if (typeof item?.message === 'string') parts.push(item.message);
      else if (typeof item?.msg === 'string') parts.push(item.msg);
    });
  }

  return parts.join(' ').toLowerCase();
}

function isNetworkFailure(error: any): boolean {
  return Boolean(
    (error?.request && !error?.response) ||
      error?.code === 'ECONNABORTED' ||
      /timeout|network/i.test(String(error?.message ?? '')),
  );
}

export const PASSWORD_RESET_UNAVAILABLE_MESSAGE =
  'Password reset is not available on this server yet. Contact HR to reset your password.';

/**
 * The deployed backend implements `/forgotPassword` as a direct
 * `{ email, newPassword }` update and answers an email-only request with
 * "email and new password fields are required". That is a missing server
 * capability, not an invalid address, so it must not be reported as one.
 */
export function isPasswordResetLinkUnsupported(error: any): boolean {
  const status = Number(error?.response?.status);
  const text = readBackendText(error);

  return (
    status === 400 && /new password/.test(text) && /required|field/.test(text)
  );
}

/**
 * Error copy for the request-link step. Every branch is deliberately identical
 * about account existence.
 */
export function getForgotPasswordError(error: any): string {
  const status = Number(error?.response?.status);

  if (status === 429) {
    return 'Too many reset requests. Wait a few minutes before trying again.';
  }

  if (isNetworkFailure(error)) {
    return 'We could not reach the server. Check your internet connection and try again.';
  }

  if (isPasswordResetLinkUnsupported(error)) {
    return PASSWORD_RESET_UNAVAILABLE_MESSAGE;
  }

  if (status === 400 || status === 422) {
    return 'That email address was not accepted. Check it and try again.';
  }

  if (status >= 500) {
    return 'The server could not send the reset link. Try again in a moment.';
  }

  return 'The reset link could not be requested. Try again.';
}

/**
 * Error copy for the reset step. A rejected token gets its own designed state;
 * password-policy rejections are attached to the field they belong to.
 */
export function getResetPasswordError(error: any): ResetPasswordErrorInfo {
  const status = Number(error?.response?.status);
  const backendText = readBackendText(error);

  if (status === 429) {
    return {
      kind: 'rate-limited',
      message:
        'Too many reset attempts. Wait a few minutes before trying again.',
    };
  }

  if (isNetworkFailure(error)) {
    return {
      kind: 'network',
      message:
        'We could not reach the server. Check your internet connection and try again.',
    };
  }

  if (status === 401 || status === 403 || status === 410) {
    return {
      kind: 'invalid-token',
      message: 'This reset link has expired or has already been used.',
    };
  }

  /**
   * A missing reset route means the server has not shipped the verified
   * endpoint yet; retrying the same link cannot help.
   */
  if (status === 404) {
    return {
      kind: 'server',
      message: PASSWORD_RESET_UNAVAILABLE_MESSAGE,
    };
  }

  if (
    (status === 400 || status === 422) &&
    /(token|link|expired|already used)/.test(backendText) &&
    !/password/.test(backendText)
  ) {
    return {
      kind: 'invalid-token',
      message: 'This reset link has expired or has already been used.',
    };
  }

  if (status === 400 || status === 422) {
    if (/match|confirm/.test(backendText)) {
      return {
        kind: 'validation',
        field: 'confirmPassword',
        message: 'The two passwords do not match.',
      };
    }

    if (/password|character|length/.test(backendText)) {
      return {
        kind: 'validation',
        field: 'password',
        message: `Use a password between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`,
      };
    }

    return {
      kind: 'unknown',
      message: 'Check your password, then try again.',
    };
  }

  if (status >= 500) {
    return {
      kind: 'server',
      message: 'The server could not update the password. Try again in a moment.',
    };
  }

  return {
    kind: 'unknown',
    message: 'The password could not be updated. Try again.',
  };
}
