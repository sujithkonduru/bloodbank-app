import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';

import { resetPassword } from '@/api/axios';
import { Fonts } from '@/constants/theme';
import {
  AuthColors,
  AuthLayout,
  AuthRadius,
  AuthSpacing,
} from '@/constants/authTheme';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getConfirmPasswordError,
  getNewPasswordError,
  getResetPasswordError,
  normalizeResetToken,
} from '@/lib/passwordReset';

type FocusedField = 'newPassword' | 'confirmPassword' | null;

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const token = normalizeResetToken(
    params.token as string | string[] | undefined,
  );

  const newPasswordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);
  const submissionLock = useRef(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [linkRejected, setLinkRejected] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const showForm = Boolean(token) && !linkRejected && !isSuccess;
  const showInvalidLink = !showForm && !isSuccess;

  const passwordsMatch =
    confirmPassword.length > 0 &&
    newPassword === confirmPassword &&
    getNewPasswordError(newPassword) === null;

  const goToLogin = useCallback(() => {
    router.replace('/(login)');
  }, [router]);

  const goBack = useCallback(() => {
    if (isSuccess || showInvalidLink) {
      goToLogin();
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    goToLogin();
  }, [goToLogin, isSuccess, router, showInvalidLink]);

  const requestNewLink = useCallback(() => {
    router.replace('/(login)/forgot-password');
  }, [router]);

  const handleNewPasswordChange = useCallback(
    (value: string) => {
      setNewPassword(value);

      if (passwordError && getNewPasswordError(value) === null) {
        setPasswordError(null);
      }

      if (
        confirmError &&
        value === confirmPassword &&
        getNewPasswordError(value) === null
      ) {
        setConfirmError(null);
      }
    },
    [confirmError, confirmPassword, passwordError],
  );

  const handleConfirmPasswordChange = useCallback(
    (value: string) => {
      setConfirmPassword(value);

      if (
        confirmError &&
        value === newPassword &&
        getNewPasswordError(newPassword) === null
      ) {
        setConfirmError(null);
      }
    },
    [confirmError, newPassword],
  );

  const handlePasswordBlur = useCallback(() => {
    setFocusedField(null);

    if (newPassword.length > 0) {
      setPasswordError(getNewPasswordError(newPassword));
    }
  }, [newPassword]);

  const handleConfirmBlur = useCallback(() => {
    setFocusedField(null);

    if (confirmPassword.length > 0) {
      setConfirmError(
        getConfirmPasswordError(newPassword, confirmPassword),
      );
    }
  }, [confirmPassword, newPassword]);

  const handleSubmit = useCallback(async () => {
    if (submissionLock.current || !token) {
      return;
    }

    const passwordIssue = getNewPasswordError(newPassword);
    const confirmIssue = getConfirmPasswordError(
      newPassword,
      confirmPassword,
    );

    setPasswordError(passwordIssue);
    setConfirmError(confirmIssue);

    if (passwordIssue) {
      newPasswordRef.current?.focus();
      return;
    }

    if (confirmIssue) {
      confirmPasswordRef.current?.focus();
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);

    try {
      await resetPassword(token, newPassword, confirmPassword);

      setNewPassword('');
      setConfirmPassword('');
      setPasswordError(null);
      setConfirmError(null);
      setIsSuccess(true);

      Toast.show({
        type: 'success',
        text1: 'Password updated',
        text2: 'Sign in with your new password.',
        visibilityTime: 6000,
      });
    } catch (error: any) {
      const failure = getResetPasswordError(error);

      if (failure.kind === 'invalid-token') {
        setNewPassword('');
        setConfirmPassword('');
        setPasswordError(null);
        setConfirmError(null);
        setLinkRejected(true);

        Toast.show({
          type: 'error',
          text1: 'Reset link not accepted',
          text2: failure.message,
          visibilityTime: 6000,
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Password not updated',
          text2: failure.message,
          visibilityTime: 6000,
        });

        if (failure.field === 'password') {
          setPasswordError(failure.message);
        } else if (failure.field === 'confirmPassword') {
          setConfirmError(failure.message);
        }
      }
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }, [confirmPassword, newPassword, token]);

  const heading = isSuccess
    ? 'Password updated'
    : showInvalidLink
      ? 'Reset link unavailable'
      : 'Set a new password';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={goBack}
                accessibilityRole="button"
                accessibilityLabel={
                  showForm ? 'Go back' : 'Back to sign in'
                }
                hitSlop={8}
              >
                <Ionicons
                  name="arrow-back"
                  size={22}
                  color={AuthColors.textPrimary}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.title} accessibilityRole="header">
              {heading}
            </Text>

            {showForm ? (
              <Text style={styles.description}>
                Choose a password between {PASSWORD_MIN_LENGTH} and{' '}
                {PASSWORD_MAX_LENGTH} characters. You will sign in again with
                it.
              </Text>
            ) : null}

            {showInvalidLink ? (
              <Text style={styles.description}>
                This link cannot be used. Request a fresh link to continue.
              </Text>
            ) : null}

            {showForm ? (
              <View>
                <View
                  style={styles.linkStrip}
                  accessibilityLiveRegion="polite"
                >
                  <Ionicons
                    name="link-outline"
                    size={18}
                    color={AuthColors.primaryText}
                  />
                  <Text style={styles.linkStripText}>Reset link detected</Text>
                </View>

                <View style={styles.passwordGroup}>
                  <View style={styles.fieldBlock}>
                    <Text
                      style={styles.fieldLabel}
                      nativeID="new-password-label"
                    >
                      New password
                    </Text>

                    <View
                      style={[
                        styles.passwordRow,
                        focusedField === 'newPassword' &&
                          styles.passwordRowFocused,
                        passwordError && styles.passwordRowError,
                      ]}
                    >
                      <TextInput
                        ref={newPasswordRef}
                        style={styles.passwordInput}
                        placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
                        placeholderTextColor={AuthColors.textSubtle}
                        value={newPassword}
                        onChangeText={handleNewPasswordChange}
                        onFocus={() => setFocusedField('newPassword')}
                        onBlur={handlePasswordBlur}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        returnKeyType="next"
                        onSubmitEditing={() =>
                          confirmPasswordRef.current?.focus()
                        }
                        editable={!isSubmitting}
                        accessibilityLabel="New password"
                        accessibilityHint={`Between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`}
                        accessibilityLabelledBy="new-password-label"
                      />

                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowNewPassword((visible) => !visible)}
                        disabled={isSubmitting}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showNewPassword
                            ? 'Hide new password'
                            : 'Show new password'
                        }
                        hitSlop={6}
                      >
                        <Ionicons
                          name={showNewPassword ? 'eye-off' : 'eye'}
                          size={21}
                          color={AuthColors.textSubtle}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.meterRow}>
                      <View
                        style={styles.tickTrack}
                        accessible={false}
                        importantForAccessibility="no-hide-descendants"
                      >
                        {Array.from({ length: PASSWORD_MIN_LENGTH }).map(
                          (_, index) => (
                            <View
                              key={index}
                              style={[
                                styles.tick,
                                index < newPassword.length && styles.tickFilled,
                              ]}
                            />
                          ),
                        )}
                      </View>
                      <Text style={styles.counter}>
                        {newPassword.length} / {PASSWORD_MAX_LENGTH}
                      </Text>
                    </View>

                    {passwordError ? (
                      <Text
                        style={styles.errorText}
                        accessibilityLiveRegion="polite"
                      >
                        {passwordError}
                      </Text>
                    ) : (
                      <Text style={styles.helperText}>
                        Letters, numbers, and symbols are all accepted.
                      </Text>
                    )}
                  </View>

                  <View style={styles.groupDivider} />

                  <View style={styles.fieldBlock}>
                    <Text
                      style={styles.fieldLabel}
                      nativeID="confirm-password-label"
                    >
                      Confirm password
                    </Text>

                    <View
                      style={[
                        styles.passwordRow,
                        focusedField === 'confirmPassword' &&
                          styles.passwordRowFocused,
                        confirmError && styles.passwordRowError,
                      ]}
                    >
                      <TextInput
                        ref={confirmPasswordRef}
                        style={styles.passwordInput}
                        placeholder="Re-enter the password"
                        placeholderTextColor={AuthColors.textSubtle}
                        value={confirmPassword}
                        onChangeText={handleConfirmPasswordChange}
                        onFocus={() => setFocusedField('confirmPassword')}
                        onBlur={handleConfirmBlur}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        returnKeyType="done"
                        onSubmitEditing={handleSubmit}
                        editable={!isSubmitting}
                        accessibilityLabel="Confirm password"
                        accessibilityHint="Re-enter the same password"
                        accessibilityLabelledBy="confirm-password-label"
                      />

                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() =>
                          setShowConfirmPassword((visible) => !visible)
                        }
                        disabled={isSubmitting}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                        hitSlop={6}
                      >
                        <Ionicons
                          name={showConfirmPassword ? 'eye-off' : 'eye'}
                          size={21}
                          color={AuthColors.textSubtle}
                        />
                      </TouchableOpacity>
                    </View>

                    {confirmError ? (
                      <Text
                        style={styles.errorText}
                        accessibilityLiveRegion="polite"
                      >
                        {confirmError}
                      </Text>
                    ) : passwordsMatch ? (
                      <View style={styles.matchRow}>
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color={AuthColors.success}
                        />
                        <Text style={styles.matchText}>Passwords match</Text>
                      </View>
                    ) : (
                      <Text style={styles.helperText}>
                        Both fields must be identical.
                      </Text>
                    )}
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    isSubmitting && styles.primaryButtonDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Update password"
                  accessibilityState={{
                    disabled: isSubmitting,
                    busy: isSubmitting,
                  }}
                  activeOpacity={0.8}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Update password
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={goToLogin}
                  accessibilityRole="link"
                  accessibilityLabel="Back to sign in"
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryButtonText}>
                    Back to sign in
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {isSuccess ? (
              <View>
                <View
                  style={styles.resultPanelSuccess}
                  accessibilityLiveRegion="polite"
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={AuthColors.success}
                  />
                  <View style={styles.resultTextBlock}>
                    <Text style={styles.resultTitleSuccess}>
                      Password updated
                    </Text>
                    <Text style={styles.resultBody}>
                      Sign in with your new password. The reset link is no
                      longer needed.
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={goToLogin}
                  accessibilityRole="button"
                  accessibilityLabel="Back to sign in"
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Back to sign in</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {showInvalidLink ? (
              <View>
                <View
                  style={styles.resultPanelError}
                  accessibilityLiveRegion="polite"
                >
                  <Ionicons
                    name="alert-circle"
                    size={22}
                    color={AuthColors.danger}
                  />
                  <View style={styles.resultTextBlock}>
                    <Text style={styles.resultTitleError}>
                      This link is no longer valid
                    </Text>
                    <Text style={styles.resultBody}>
                      Reset links expire after a short time and can only be used
                      once.
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={requestNewLink}
                  accessibilityRole="button"
                  accessibilityLabel="Request a new reset link"
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>
                    Request a new link
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={goToLogin}
                  accessibilityRole="link"
                  accessibilityLabel="Back to sign in"
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryButtonText}>
                    Back to sign in
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AuthColors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: AuthSpacing.xxl,
    paddingTop: AuthSpacing.md,
    paddingBottom: AuthSpacing.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: AuthLayout.maxContentWidth,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: AuthLayout.iconButtonSize,
    marginBottom: AuthSpacing.xxl,
  },
  iconButton: {
    width: AuthLayout.iconButtonSize,
    height: AuthLayout.iconButtonSize,
    borderRadius: AuthRadius.control,
    backgroundColor: AuthColors.surface,
    borderWidth: 1,
    borderColor: AuthColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: AuthColors.textPrimary,
  },
  description: {
    marginTop: AuthSpacing.sm,
    marginBottom: AuthSpacing.xl,
    fontSize: 15,
    lineHeight: 22,
    color: AuthColors.textMuted,
  },
  linkStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AuthSpacing.sm,
    backgroundColor: AuthColors.primarySoft,
    borderWidth: 1,
    borderColor: AuthColors.primaryBorder,
    borderRadius: AuthRadius.panel,
    paddingHorizontal: AuthSpacing.lg,
    paddingVertical: AuthSpacing.md,
    marginBottom: AuthSpacing.lg,
  },
  linkStripText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: AuthColors.primaryText,
  },
  passwordGroup: {
    backgroundColor: AuthColors.surface,
    borderWidth: 1,
    borderColor: AuthColors.border,
    borderRadius: AuthRadius.panel,
    padding: AuthSpacing.lg,
  },
  fieldBlock: {
    width: '100%',
  },
  fieldLabel: {
    marginBottom: AuthSpacing.sm,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: AuthColors.textSecondary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AuthColors.background,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: AuthRadius.field,
  },
  passwordRowFocused: {
    backgroundColor: AuthColors.surface,
    borderColor: AuthColors.primary,
  },
  passwordRowError: {
    backgroundColor: AuthColors.dangerSoft,
    borderColor: AuthColors.danger,
  },
  passwordInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: AuthSpacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: AuthColors.textPrimary,
  },
  eyeButton: {
    paddingHorizontal: AuthSpacing.md,
    paddingVertical: AuthSpacing.md,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AuthSpacing.md,
    marginTop: AuthSpacing.sm,
  },
  tickTrack: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  tick: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: AuthColors.border,
  },
  tickFilled: {
    backgroundColor: AuthColors.primary,
  },
  counter: {
    fontSize: 11,
    lineHeight: 14,
    color: AuthColors.textSubtle,
    fontFamily: Fonts?.mono,
    fontVariant: ['tabular-nums'],
  },
  groupDivider: {
    height: 1,
    backgroundColor: AuthColors.border,
    marginVertical: AuthSpacing.lg,
  },
  helperText: {
    marginTop: AuthSpacing.sm,
    fontSize: 12,
    lineHeight: 18,
    color: AuthColors.textSubtle,
  },
  errorText: {
    marginTop: AuthSpacing.sm,
    fontSize: 12,
    lineHeight: 18,
    color: AuthColors.danger,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: AuthSpacing.xs,
    marginTop: AuthSpacing.sm,
  },
  matchText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    color: AuthColors.success,
  },
  primaryButton: {
    marginTop: AuthSpacing.xl,
    minHeight: AuthLayout.controlHeight,
    borderRadius: AuthRadius.control,
    backgroundColor: AuthColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: AuthSpacing.lg,
  },
  primaryButtonDisabled: {
    backgroundColor: AuthColors.disabled,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: AuthSpacing.md,
    minHeight: AuthLayout.controlHeight,
    borderRadius: AuthRadius.control,
    borderWidth: 1,
    borderColor: AuthColors.border,
    backgroundColor: AuthColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: AuthColors.primaryText,
  },
  resultPanelSuccess: {
    flexDirection: 'row',
    gap: AuthSpacing.md,
    backgroundColor: AuthColors.successSoft,
    borderWidth: 1,
    borderColor: AuthColors.successBorder,
    borderRadius: AuthRadius.panel,
    padding: AuthSpacing.lg,
    marginTop: AuthSpacing.sm,
  },
  resultPanelError: {
    flexDirection: 'row',
    gap: AuthSpacing.md,
    backgroundColor: AuthColors.dangerSoft,
    borderWidth: 1,
    borderColor: AuthColors.dangerBorder,
    borderRadius: AuthRadius.panel,
    padding: AuthSpacing.lg,
    marginTop: AuthSpacing.sm,
  },
  resultTextBlock: {
    flex: 1,
  },
  resultTitleSuccess: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: AuthColors.success,
  },
  resultTitleError: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: AuthColors.danger,
  },
  resultBody: {
    marginTop: AuthSpacing.xs,
    fontSize: 13,
    lineHeight: 19,
    color: AuthColors.textSecondary,
  },
});
