import { api, type PublicRequestConfig } from './axios';

/**
 * Camera health is served from the same backend as attendance, so this module
 * reuses the shared `api` client and its configured base URL.
 *
 * The endpoint is public: `skipAuth` keeps the login JWT off the request and
 * stops a rejected camera call from clearing the user's session.
 */
/** Poll while the screen is focused. Kept inside the required 30–60s range. */
export const CAMERA_STATUS_POLL_INTERVAL_MS = 45_000;

const CAMERA_STATUS_PATH = '/api/cam/check-camera-status';

const CAMERA_STATUS_REQUEST: PublicRequestConfig = {
  skipAuth: true,
  timeout: 15_000,
};

export type CameraOperationalStatus = 'ACTIVE' | 'STOPPED' | 'UNKNOWN';

export interface CameraStatusRecord {
  camera_id: string;
  camera_name: string;
  status: string;
  http_status: number | null;
}

export interface CameraStatusSnapshot {
  checked_at: string | null;
  total_cameras: number;
  active: number;
  stopped: number;
  cameras: CameraStatusRecord[];
}

interface CameraStatusApiResponse {
  success?: boolean;
  message?: string;
  checked_at?: unknown;
  total_cameras?: unknown;
  active?: unknown;
  stopped?: unknown;
  cameras?: unknown;
}

/**
 * Raised for a 200 response that is structurally unusable. Distinguishes a
 * bad payload from a network failure when the screen chooses its message.
 */
export class CameraStatusError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CameraStatusError';
  }
}

function toCount(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.trunc(value);
  }

  return fallback;
}

function toHttpStatus(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === 'string' && /^\d{3}$/.test(value.trim())) {
    return Number(value.trim());
  }

  return null;
}

function toCameraRecord(value: unknown): CameraStatusRecord | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;
  const cameraId =
    typeof record.camera_id === 'string'
      ? record.camera_id.trim()
      : typeof record.camera_id === 'number'
        ? String(record.camera_id)
        : '';
  const cameraName =
    typeof record.camera_name === 'string' ? record.camera_name.trim() : '';
  const status =
    typeof record.status === 'string' ? record.status.trim() : 'UNKNOWN';

  if (!cameraId) {
    return null;
  }

  return {
    camera_id: cameraId,
    camera_name: cameraName || 'Unnamed camera',
    status,
    http_status: toHttpStatus(record.http_status),
  };
}

export function getCameraOperationalStatus(
  status: string,
): CameraOperationalStatus {
  const normalized = status.trim().toUpperCase();

  if (['ACTIVE', 'ONLINE', 'RUNNING', 'UP'].includes(normalized)) {
    return 'ACTIVE';
  }

  if (['STOPPED', 'OFFLINE', 'INACTIVE', 'DOWN'].includes(normalized)) {
    return 'STOPPED';
  }

  return 'UNKNOWN';
}

/**
 * Fetches and normalizes the camera-status payload. Count fields are trusted
 * when present and derived from the list when they are missing, so the screen
 * never invents a total.
 */
export async function getCameraStatus(): Promise<CameraStatusSnapshot> {
  const response = await api.get<CameraStatusApiResponse>(
    CAMERA_STATUS_PATH,
    CAMERA_STATUS_REQUEST,
  );
  const payload = response.data;

  if (!payload || typeof payload !== 'object') {
    throw new CameraStatusError(
      'The camera service returned an unexpected response.',
    );
  }

  if (payload.success === false) {
    throw new CameraStatusError(
      'The camera service could not check the cameras. Try again.',
    );
  }

  if (!Array.isArray(payload.cameras)) {
    throw new CameraStatusError(
      'The camera service returned an unexpected response.',
    );
  }

  const cameras = payload.cameras
    .map(toCameraRecord)
    .filter((camera): camera is CameraStatusRecord => camera !== null);

  const activeFromList = cameras.filter(
    (camera) => getCameraOperationalStatus(camera.status) === 'ACTIVE',
  ).length;
  const stoppedFromList = cameras.filter(
    (camera) => getCameraOperationalStatus(camera.status) === 'STOPPED',
  ).length;
  const checkedAt =
    typeof payload.checked_at === 'string' && payload.checked_at.trim()
      ? payload.checked_at.trim()
      : null;

  return {
    checked_at: checkedAt,
    total_cameras: toCount(payload.total_cameras, cameras.length),
    active: toCount(payload.active, activeFromList),
    stopped: toCount(payload.stopped, stoppedFromList),
    cameras,
  };
}

export function getCameraStatusErrorMessage(error: unknown): string {
  if (error instanceof CameraStatusError) {
    return error.message;
  }

  const value = error as {
    code?: string;
    message?: string;
    response?: { status?: number };
  };
  const status = value?.response?.status;

  if (status === 401 || status === 403) {
    return 'The camera service rejected this request. Contact IT if it continues.';
  }

  if (status === 404) {
    return 'The camera status endpoint was not found. Contact IT.';
  }

  if (typeof status === 'number' && status >= 500) {
    return 'The camera service is unavailable right now. Try again shortly.';
  }

  if (
    !value?.response ||
    value.code === 'ECONNABORTED' ||
    /network|timeout/i.test(value.message ?? '')
  ) {
    return 'Cannot reach the camera service. Check your network connection and try again.';
  }

  return 'The camera status could not be loaded. Try again.';
}
