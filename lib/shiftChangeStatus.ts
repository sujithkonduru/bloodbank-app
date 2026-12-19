/**
 * Resolves a shift-change request that belongs to today's attendance.
 *
 * The employee status endpoint reports NOT_TAKEN while CCTV has seen the
 * employee in a different shift and a shift-change request is awaiting HR.
 * This module keeps that decision pure and testable: the UI only renders the
 * returned notice.
 */

export interface ShiftChangeRequestRecord {
  id?: string | number | null;
  status?: string | null;
  current_shift_name?: string | null;
  requested_shift_name?: string | null;
  reason?: string | null;
  rejection_reason?: string | null;
  rejected_reason?: string | null;
  hr_remarks?: string | null;
  remarks?: string | null;
  effective_date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface EmployeeShiftRecord {
  name?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  [key: string]: unknown;
}

export interface ShiftChangeStatusSource {
  status?: string | null;
  employee?: {
    shift?: EmployeeShiftRecord | string | null;
    [key: string]: unknown;
  } | null;
  requests?: {
    shift_changes?: ShiftChangeRequestRecord[] | null;
    [key: string]: unknown;
  } | null;
}

export type ShiftChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ShiftChangeNotice {
  status: ShiftChangeStatus;
  heading: string;
  message: string;
  statusLabel: string;
  assignedShiftName: string | null;
  requestedShiftName: string | null;
  reason: string | null;
  rejectionReason: string | null;
  effectiveDate: string | null;
}

const NOTICE_COPY: Record<
  ShiftChangeStatus,
  { heading: string; message: string; statusLabel: string }
> = {
  PENDING: {
    heading: 'Pending HR Approval',
    message:
      'Your attendance has been detected in another shift. It is waiting for HR approval.',
    statusLabel: 'Pending HR Approval',
  },
  APPROVED: {
    heading: 'Shift Change Approved',
    message: 'Your shift change for today has been approved by HR.',
    statusLabel: 'Approved',
  },
  REJECTED: {
    heading: 'Shift Change Rejected',
    message: 'Your shift change request for today was rejected by HR.',
    statusLabel: 'Rejected',
  },
};

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/**
 * Local calendar date, not UTC. `toISOString()` would shift the date for
 * employees east or west of UTC and is deliberately not used here.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * `effective_date` is a calendar date. Prefer the date portion of an ISO
 * string so a stored value like `2026-11-17T00:00:00.000Z` is not moved to
 * the previous day by a timezone conversion. Other formats fall back to a
 * local-date conversion.
 */
function getEffectiveDateKey(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const dateOnly = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);

  if (dateOnly) {
    return dateOnly[1];
  }

  const isoDatePrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T ]/);

  if (isoDatePrefix) {
    return isoDatePrefix[1];
  }

  const parsed = new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return getLocalDateKey(parsed);
}

function getRequestStatus(
  request: ShiftChangeRequestRecord | null | undefined,
): ShiftChangeStatus | null {
  const status = cleanText(request?.status)?.toUpperCase();

  if (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') {
    return status;
  }

  return null;
}

function getRequestTimestamp(
  request: ShiftChangeRequestRecord,
): number {
  const raw = request.updated_at ?? request.created_at ?? request.effective_date;

  if (!raw) {
    return 0;
  }

  const parsed = new Date(raw).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Picks the newest request instead of depending on server array order.
 * Sorting is stable, so missing timestamps keep the original order.
 */
function pickLatestRequest(
  requests: ShiftChangeRequestRecord[],
): ShiftChangeRequestRecord | null {
  if (requests.length === 0) {
    return null;
  }

  return [...requests].sort(
    (left, right) => getRequestTimestamp(right) - getRequestTimestamp(left),
  )[0] ?? null;
}

function getAssignedShiftName(
  source: ShiftChangeStatusSource,
): string | null {
  const shift = source.employee?.shift;

  if (typeof shift === 'string') {
    return cleanText(shift);
  }

  return cleanText(shift?.name);
}

/**
 * An approved request is only relevant if it touches the employee's current
 * assignment: either the pre-change shift or the post-change shift must match.
 * When the assignment is unknown we cannot disprove relevance, so allow it.
 */
function matchesCurrentAssignment(
  request: ShiftChangeRequestRecord,
  assignedShiftName: string | null,
): boolean {
  const assigned = cleanText(assignedShiftName)?.toLowerCase();

  if (!assigned) {
    return true;
  }

  const current = cleanText(request.current_shift_name)?.toLowerCase();
  const requested = cleanText(request.requested_shift_name)?.toLowerCase();

  if (!current && !requested) {
    return true;
  }

  return current === assigned || requested === assigned;
}

function buildNotice(
  request: ShiftChangeRequestRecord,
  status: ShiftChangeStatus,
  assignedShiftName: string | null,
): ShiftChangeNotice {
  const copy = NOTICE_COPY[status];

  return {
    status,
    heading: copy.heading,
    message: copy.message,
    statusLabel: copy.statusLabel,
    assignedShiftName:
      cleanText(request.current_shift_name) ?? assignedShiftName,
    requestedShiftName: cleanText(request.requested_shift_name),
    reason: cleanText(request.reason),
    rejectionReason:
      cleanText(request.rejection_reason) ??
      cleanText(request.rejected_reason) ??
      cleanText(request.hr_remarks) ??
      cleanText(request.remarks),
    effectiveDate: cleanText(request.effective_date),
  };
}

/**
 * Returns null whenever the normal attendance status should be shown,
 * including when attendance is taken, when the request list is empty, or
 * when no request matches today's local date.
 */
export function resolveShiftChangeNotice(
  source: ShiftChangeStatusSource | null | undefined,
  now: Date = new Date(),
): ShiftChangeNotice | null {
  if (!source) {
    return null;
  }

  const attendanceStatus = cleanText(source.status)?.toUpperCase();

  if (attendanceStatus !== 'NOT_TAKEN') {
    return null;
  }

  const shiftChanges = source.requests?.shift_changes;

  if (!Array.isArray(shiftChanges) || shiftChanges.length === 0) {
    return null;
  }

  const todayKey = getLocalDateKey(now);
  const todaysRequests = shiftChanges.filter(
    (request) => getEffectiveDateKey(request?.effective_date) === todayKey,
  );

  if (todaysRequests.length === 0) {
    return null;
  }

  const assignedShiftName = getAssignedShiftName(source);

  const pendingRequests = todaysRequests.filter(
    (request) => getRequestStatus(request) === 'PENDING',
  );
  const pendingMatchingShift = pendingRequests.filter((request) =>
    matchesCurrentAssignment(request, assignedShiftName),
  );
  const pendingRequest = pickLatestRequest(
    pendingMatchingShift.length > 0 ? pendingMatchingShift : pendingRequests,
  );

  if (pendingRequest) {
    return buildNotice(pendingRequest, 'PENDING', assignedShiftName);
  }

  const approvedRequests = todaysRequests.filter(
    (request) =>
      getRequestStatus(request) === 'APPROVED' &&
      matchesCurrentAssignment(request, assignedShiftName),
  );
  const approvedRequest = pickLatestRequest(approvedRequests);

  if (approvedRequest) {
    return buildNotice(approvedRequest, 'APPROVED', assignedShiftName);
  }

  const rejectedRequests = todaysRequests.filter(
    (request) => getRequestStatus(request) === 'REJECTED',
  );
  const rejectedRequest = pickLatestRequest(rejectedRequests);

  if (rejectedRequest) {
    return buildNotice(rejectedRequest, 'REJECTED', assignedShiftName);
  }

  return null;
}
