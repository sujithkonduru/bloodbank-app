import { api } from './axios';

/**
 * The employee Home screen asks for today's in/out time every three seconds
 * so a check-in or check-out is visible without a manual refresh.
 */
export const TODAY_ATTENDANCE_POLL_INTERVAL_MS = 3_000;

const TODAY_ATTENDANCE_STATUS_PATH = '/api/fill/today-attendance-status';
const REQUEST_TIMEOUT_MS = 8_000;

export interface TodayAttendanceStatusSnapshot {
  inTime: string | null;
  outTime: string | null;
  hoursWorked: string | null;
}

/**
 * Raised for a response that cannot be read as attendance. Axios errors still
 * flow through unchanged so the caller can tell a request failure from a bad
 * payload.
 */
export class TodayAttendanceStatusError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TodayAttendanceStatusError';
  }
}

const IN_TIME_FIELDS = [
  'in_time',
  'check_in_time',
  'checkin_time',
  'check_in',
  'checkin',
  'punch_in',
  'punchin',
  'inTime',
];

const OUT_TIME_FIELDS = [
  'out_time',
  'check_out_time',
  'checkout_time',
  'check_out',
  'checkout',
  'punch_out',
  'punchout',
  'outTime',
];

const HOURS_FIELDS = [
  'total_hours_worked',
  'total_hours',
  'hours_worked',
  'worked_hours',
  'hoursWorked',
];

const EMPTY_VALUE_TOKENS = new Set([
  '',
  '-',
  '--',
  '---',
  'null',
  'undefined',
  'n/a',
  'na',
  'none',
  'not set',
]);

const NO_ATTENDANCE_STATUSES = new Set([
  'NOT_TAKEN',
  'NO_ATTENDANCE',
  'NO_RECORD',
  'NOT_MARKED',
  'NOT_CHECKED_IN',
  'ABSENT',
]);

const NO_ATTENDANCE_MESSAGE =
  /no\s+attendance|attendance\s+(?:has\s+)?not\s+(?:been\s+)?(?:taken|marked|found)|not\s+checked\s+in|no\s+record/i;

let hasLoggedResponseShape = false;
let hasWarnedMissingFields = false;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeKey(key: string): string {
  return key.replace(/[^a-z0-9]/gi, '').toLowerCase();
}

/**
 * Field names vary between `in_time`, `In_Time` and `inTime` in this backend,
 * so keys are compared with punctuation and case removed.
 */
function readField(
  record: Record<string, unknown>,
  fields: string[],
): unknown {
  for (const field of fields) {
    const target = normalizeKey(field);

    for (const [key, value] of Object.entries(record)) {
      if (normalizeKey(key) === target) {
        return value;
      }
    }
  }

  return undefined;
}

function collectRecordCandidates(
  payload: Record<string, unknown>,
): Record<string, unknown>[] {
  const candidates: Record<string, unknown>[] = [];

  const add = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isPlainRecord(item)) {
          candidates.push(item);
        }
      }
      return;
    }

    if (isPlainRecord(value)) {
      candidates.push(value);
    }
  };

  const data = payload.data;

  if (isPlainRecord(data)) {
    add(data.attendance);
    add(data.record);
    add(data.today_attendance);
    add(data.todayAttendance);
    add(data);
  } else {
    add(data);
  }

  add(payload.attendance);
  add(payload.record);
  add(payload.today_attendance);
  add(payload.todayAttendance);
  add(payload.result);
  add(payload);

  return candidates;
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readNestedTime(value: unknown): unknown {
  if (!isPlainRecord(value)) {
    return value;
  }

  return readField(value, ['time', 'value', 'timestamp', 'datetime', 'date']);
}

/**
 * Keeps only values that can be shown as a time. Empty strings, `--`,
 * date-only strings and out-of-range clock values become null so the UI never
 * prints `undefined` or an invalid time.
 */
export function normalizeAttendanceTime(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (isPlainRecord(value)) {
    return normalizeAttendanceTime(readNestedTime(value));
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) {
      return null;
    }

    const milliseconds = value > 1_000_000_000_000 ? value : value * 1000;
    const date = new Date(milliseconds);

    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed || EMPTY_VALUE_TOKENS.has(trimmed.toLowerCase())) {
    return null;
  }

  const simpleTime = trimmed.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/,
  );

  if (simpleTime) {
    const hours = Number(simpleTime[1]);
    const minutes = Number(simpleTime[2]);
    const seconds = Number(simpleTime[3] ?? 0);

    if (hours > 23 || minutes > 59 || seconds > 59) {
      return null;
    }

    return trimmed;
  }

  const twelveHourTime = trimmed.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP])\.?M\.?$/i,
  );

  if (twelveHourTime) {
    const hours = Number(twelveHourTime[1]);
    const minutes = Number(twelveHourTime[2]);
    const seconds = Number(twelveHourTime[3] ?? 0);

    if (hours < 1 || hours > 12 || minutes > 59 || seconds > 59) {
      return null;
    }

    return trimmed;
  }

  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(trimmed)) {
    const date = new Date(trimmed);

    return Number.isNaN(date.getTime()) ? null : trimmed;
  }

  return null;
}

function normalizeHoursWorked(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();

    if (!trimmed || EMPTY_VALUE_TOKENS.has(trimmed.toLowerCase())) {
      return null;
    }

    if (/^\d{1,3}h(?:\s*\d{1,2}m)?$/i.test(trimmed)) {
      return trimmed;
    }

    const clock = trimmed.match(/^(\d{1,3}):(\d{2})(?::\d{2})?$/);

    if (clock) {
      return `${Number(clock[1])}h ${Number(clock[2])}m`;
    }

    return null;
  }

  if (isPlainRecord(value)) {
    const hours = Number(readField(value, ['hours', 'h']) ?? 0);
    const minutes = Number(readField(value, ['minutes', 'm']) ?? 0);

    if (Number.isFinite(hours) && Number.isFinite(minutes)) {
      return `${hours}h ${minutes}m`;
    }
  }

  return null;
}

function extractSnapshot(
  payload: Record<string, unknown>,
): TodayAttendanceStatusSnapshot {
  let inTime: string | null = null;
  let outTime: string | null = null;
  let hoursWorked: string | null = null;

  for (const record of collectRecordCandidates(payload)) {
    if (!inTime) {
      inTime = normalizeAttendanceTime(readField(record, IN_TIME_FIELDS));
    }

    if (!outTime) {
      outTime = normalizeAttendanceTime(readField(record, OUT_TIME_FIELDS));
    }

    if (!hoursWorked) {
      hoursWorked = normalizeHoursWorked(readField(record, HOURS_FIELDS));
    }

    if (inTime && outTime) {
      break;
    }
  }

  /**
   * Hours without any recorded time would replace a valid dashboard value
   * with a misleading `0h 0m`, so they are only used alongside a real time.
   */
  if (!inTime && !outTime) {
    hoursWorked = null;
  }

  return { inTime, outTime, hoursWorked };
}

function isNoAttendanceSignal(payload: Record<string, unknown>): boolean {
  const records = collectRecordCandidates(payload);
  const statuses = [
    payload.status,
    payload.attendance_status,
    ...records.flatMap((record) => [record.status, record.attendance_status]),
  ];

  for (const status of statuses) {
    const normalized = asText(status)?.toUpperCase();

    if (normalized && NO_ATTENDANCE_STATUSES.has(normalized)) {
      return true;
    }
  }

  const messages = [
    payload.message,
    payload.error,
    ...records.map((record) => record.message),
  ]
    .filter((value): value is string => typeof value === 'string')
    .join(' ');

  return NO_ATTENDANCE_MESSAGE.test(messages);
}

/**
 * Reads the first usable in/out values from the response. A `success: false`
 * payload is only treated as an empty day when the backend says attendance is
 * missing; other failures are thrown so the poller keeps the last good values.
 */
export function parseTodayAttendanceStatus(
  payload: unknown,
): TodayAttendanceStatusSnapshot {
  if (!isPlainRecord(payload)) {
    throw new TodayAttendanceStatusError(
      'The attendance service returned an unexpected response.',
    );
  }

  if (__DEV__ && !hasLoggedResponseShape) {
    hasLoggedResponseShape = true;
    console.log('today-attendance-status response keys:', {
      topLevel: Object.keys(payload),
      data: isPlainRecord(payload.data)
        ? Object.keys(payload.data)
        : typeof payload.data,
    });
  }

  const snapshot = extractSnapshot(payload);
  const hasTime = Boolean(snapshot.inTime || snapshot.outTime);
  const noAttendance = isNoAttendanceSignal(payload);
  const message = asText(payload.message) ?? asText(payload.error);

  if (payload.success === false && !hasTime) {
    if (noAttendance) {
      return { inTime: null, outTime: null, hoursWorked: null };
    }

    throw new TodayAttendanceStatusError(
      message ?? 'Today’s attendance could not be loaded.',
    );
  }

  if (!hasTime && noAttendance) {
    return { inTime: null, outTime: null, hoursWorked: null };
  }

  if (!hasTime && __DEV__ && !hasWarnedMissingFields) {
    hasWarnedMissingFields = true;
    console.warn(
      'today-attendance-status: no in/out fields found in response',
      Object.keys(payload),
    );
  }

  return snapshot;
}

export function isAttendanceRequestAbort(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const value = error as { name?: string; code?: string };

  return (
    value.name === 'AbortError' ||
    value.name === 'CanceledError' ||
    value.code === 'ERR_CANCELED'
  );
}

export async function getTodayAttendanceStatus(
  employeeCode: string,
  signal?: AbortSignal,
): Promise<TodayAttendanceStatusSnapshot> {
  const normalizedCode = employeeCode.trim();

  if (!normalizedCode) {
    throw new TodayAttendanceStatusError(
      'An employee code is required to load today’s attendance.',
    );
  }

  const response = await api.post(
    TODAY_ATTENDANCE_STATUS_PATH,
    {
      employeeCode: normalizedCode,
      employee_code: normalizedCode,
    },
    { signal, timeout: REQUEST_TIMEOUT_MS },
  );

  return parseTodayAttendanceStatus(response.data);
}
