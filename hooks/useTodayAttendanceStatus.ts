import { useEffect, useState } from 'react';

import {
  getTodayAttendanceStatus,
  isAttendanceRequestAbort,
  TODAY_ATTENDANCE_POLL_INTERVAL_MS,
  type TodayAttendanceStatusSnapshot,
} from '@/api/todayAttendanceStatus';

export interface UseTodayAttendanceStatusResult {
  snapshot: TodayAttendanceStatusSnapshot | null;
  isLoading: boolean;
  error: unknown;
}

/**
 * HTTP failures are already logged by the shared Axios client. Only payload
 * problems need a second message.
 */
function isHttpRequestError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    ('isAxiosError' in error ||
      'response' in error ||
      'request' in error)
  );
}

interface AttendancePollState {
  employeeCode: string | null;
  snapshot: TodayAttendanceStatusSnapshot | null;
  error: unknown;
}

/**
 * Polls today's attendance with `setTimeout` instead of `setInterval`: the
 * next request is only scheduled after the previous one settles, so slow
 * responses cannot stack up. Cleanup aborts the request in flight and clears
 * the timer; changing `employeeCode` restarts the loop for the new session.
 */
export function useTodayAttendanceStatus(
  employeeCode: string | null | undefined,
  enabled = true,
): UseTodayAttendanceStatusResult {
  const normalizedCode = employeeCode?.trim() || null;
  const [state, setState] = useState<AttendancePollState>({
    employeeCode: null,
    snapshot: null,
    error: null,
  });

  /**
   * State from another employee is ignored immediately, without a reset
   * effect, so a sign-out can never display the previous employee's times.
   */
  const belongsToCurrentEmployee = state.employeeCode === normalizedCode;
  const snapshot = belongsToCurrentEmployee ? state.snapshot : null;
  const error = belongsToCurrentEmployee ? state.error : null;

  useEffect(() => {
    if (!normalizedCode || !enabled) {
      return;
    }

    let cancelled = false;
    let stopPolling = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let controller: AbortController | null = null;
    let consecutiveFailures = 0;

    const poll = async () => {
      controller = new AbortController();

      try {
        const next = await getTodayAttendanceStatus(
          normalizedCode,
          controller.signal,
        );

        if (cancelled) {
          return;
        }

        consecutiveFailures = 0;
        setState((previous) => {
          const sameSnapshot =
            previous.employeeCode === normalizedCode &&
            previous.snapshot !== null &&
            previous.snapshot.inTime === next.inTime &&
            previous.snapshot.outTime === next.outTime &&
            previous.snapshot.hoursWorked === next.hoursWorked;

          if (sameSnapshot && previous.error === null) {
            return previous;
          }

          return {
            employeeCode: normalizedCode,
            snapshot: next,
            error: null,
          };
        });
      } catch (requestError) {
        if (cancelled || isAttendanceRequestAbort(requestError)) {
          return;
        }

        consecutiveFailures += 1;

        /**
         * The shared API client already logs the failed request. Add one
         * readable message per outage only when the response itself could
         * not be read, so a malformed payload is easy to spot.
         */
        if (
          consecutiveFailures === 1 &&
          !isHttpRequestError(requestError)
        ) {
          console.error(
            'Today attendance status could not be read:',
            requestError,
          );
        }

        const status = (requestError as { response?: { status?: number } })?.response?.status;
        if (status === 400 || status === 401 || status === 403 || status === 404) {
          stopPolling = true;
        }

        setState((previous) => ({
          employeeCode: normalizedCode,
          snapshot:
            previous.employeeCode === normalizedCode
              ? previous.snapshot
              : null,
          error: requestError,
        }));
      } finally {
        if (!cancelled && !stopPolling) {
          timer = setTimeout(() => {
            void poll();
          }, TODAY_ATTENDANCE_POLL_INTERVAL_MS);
        }
      }
    };

    void poll();

    return () => {
      cancelled = true;

      if (timer) {
        clearTimeout(timer);
      }

      controller?.abort();
    };
  }, [normalizedCode, enabled]);

  return {
    snapshot,
    isLoading: enabled && !!normalizedCode && !belongsToCurrentEmployee,
    error,
  };
}
