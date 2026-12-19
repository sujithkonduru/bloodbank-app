

import {
  classifyWorkoff,
  getRemainingLeaveBalance,
  isTruthyFlag,
  type BackendAttendanceRow,
} from '@/api/axios';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  HistoryRange,
  useAttendanceReport,
  useAttendanceSummary,
  useEmployeeStatus,
} from '@/hooks/useEmployeeApi';

import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  background: '#F4F6F8',
  white: '#FFFFFF',
  text: '#283442',
  muted: '#87919C',
  border: '#E9EDF1',
  lightRed: '#F8EAEB',
  lightBlue: '#E9EDF3',
  success: '#16865B',
  lightGreen: '#E8F4ED',
  orange: '#C47A18',
  lightOrange: '#FFF4E3',
  danger: '#D93636',
  lightGrey: '#F7F8FA',
};

type SubTab = 'history' | 'summary';
type HistoryFilter = 'today' | 'week' | 'month' | 'date';

type AttendanceRow = BackendAttendanceRow & {
  Attendance_Date?: string | null;
  in_time_late_reason?: string | null;
  status?: string;
};

/* ============================================================
   DATE HELPERS
============================================================ */

function pad(value: number) {
  return value.toString().padStart(2, '0');
}

function dateToKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateOnly(value?: string | null): Date | null {
  if (!value) return null;

  const datePart = value.substring(0, 10);
  const match = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  const date = new Date(year, month, day);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

function formatDate(value?: string | null) {
  if (!value) return '--';

  const date = parseDateOnly(value);

  if (!date) return value;

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSelectedDate(date: Date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatMonthTitle(date: Date) {
  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

function isSameDate(date1: Date, date2: Date) {
  return dateToKey(date1) === dateToKey(date2);
}

function formatTime(value: string | null | undefined) {
  if (!value) return '--:--';

  try {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }

    return value;
  } catch {
    return value;
  }
}

const isTrue = isTruthyFlag;

/* ============================================================
   FORMAT HOURS
============================================================ */

function formatHours(value: any): string {
  if (!value) return '--';

  if (typeof value === 'object' && value !== null) {
    if ('hours' in value || 'minutes' in value || 'seconds' in value) {
      const hours = value.hours || 0;
      const minutes = value.minutes || 0;
      const seconds = value.seconds || 0;

      if (hours > 0) return `${hours}h ${minutes}m`;
      if (minutes > 0) return `${minutes}m`;
      if (seconds > 0) return `${seconds}s`;

      return '0m';
    }

    if (value instanceof Date) {
      const hours = value.getHours();
      const minutes = value.getMinutes();

      if (hours > 0) return `${hours}h ${minutes}m`;

      return `${minutes}m`;
    }

    try {
      return JSON.stringify(value);
    } catch {
      return '--';
    }
  }

  if (typeof value === 'string') {
    if (
      value.includes('h') ||
      value.includes('m') ||
      value.includes('s')
    ) {
      return value;
    }

    const parts = value.split(':');

    if (parts.length >= 2) {
      const hours = parseInt(parts[0], 10);
      const minutes = parseInt(parts[1], 10);
      const seconds = parts.length > 2
        ? parseInt(parts[2], 10)
        : 0;

      if (!isNaN(hours) && !isNaN(minutes)) {
        if (hours > 0) {
          return seconds > 0
            ? `${hours}h ${minutes}m ${seconds}s`
            : `${hours}h ${minutes}m`;
        }

        if (minutes > 0) {
          return seconds > 0
            ? `${minutes}m ${seconds}s`
            : `${minutes}m`;
        }

        return seconds > 0 ? `${seconds}s` : '0m';
      }
    }

    return value;
  }

  return '--';
}

/* ============================================================
   NORMALIZE ATTENDANCE ROW
============================================================ */

function normalizeAttendanceRow(row: AttendanceRow): AttendanceRow {
  return {
    ...row,

    attendance_date:
      row.attendance_date ||
      row.date ||
      row.Attendance_Date ||
      null,

    in_time:
      row.in_time ||
      row.In_Time ||
      row.inTime ||
      null,

    out_time:
      row.out_time ||
      row.Out_time ||
      row.outTime ||
      null,

    total_hours_worked:
      row.total_hours_worked ||
      row.total_hours ||
      row.hours ||
      null,

    in_time_outside: isTrue(
      row.in_time_outside ?? row.In_time_outside
    ),

    out_time_outside: isTrue(
      row.out_time_outside ?? row.Out_time_outside
    ),

    in_time_late: isTrue(row.in_time_late),
    early_going: isTrue(row.early_going),

    status:
      classifyWorkoff(row).status ||
      (
        row.out_time || row.Out_time || row.outTime
          ? 'Completed'
          : row.in_time || row.In_Time || row.inTime
            ? 'In Progress'
            : 'Absent'
      ),
  };
}

/* ============================================================
   MAIN SCREEN
============================================================ */

export default function AttendanceScreen() {
  const [subTab, setSubTab] = useState<SubTab>('history');
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        <StatusBar
          backgroundColor={COLORS.white}
          barStyle="dark-content"
        />

        {/* WHITE HEADER */}

        <View style={[styles.header, { paddingTop: insets.top + 25 }]}>
          <View style={styles.headerTop}>
            <TouchableOpacity
              style={styles.headerIcon}
              activeOpacity={0.7}
            >
              <Ionicons
                name="grid-outline"
                size={22}
                color={COLORS.secondary}
              />
            </TouchableOpacity>

            <View style={styles.headerTitleContainer}>
              <Text style={styles.pageTitle}>Attendance</Text>
              <Text style={styles.headerSmallText}>
                Employee Portal
              </Text>
            </View>

            <TouchableOpacity
              style={styles.headerIcon}
              activeOpacity={0.7}
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color={COLORS.secondary}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.headerSubtitle}>
            Track your daily attendance and working hours
          </Text>

          {/* HISTORY / SUMMARY */}

          <View style={styles.subTabBar}>
            {(['history', 'summary'] as SubTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.subTab,
                  subTab === tab && styles.subTabActive,
                ]}
                onPress={() => setSubTab(tab)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.subTabText,
                    subTab === tab && styles.subTabTextActive,
                  ]}
                >
                  {tab === 'history' ? 'History' : 'Summary'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* SCREEN CONTENT */}

        <View style={styles.screenContent}>
          {subTab === 'history' ? (
            <HistoryView />
          ) : (
            <SummaryView />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ============================================================
   HISTORY VIEW
============================================================ */


function HistoryView() {
  const [filter, setFilter] = useState<HistoryFilter>('today');
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState<Date>(
    new Date()
  );

  const [calendarVisible, setCalendarVisible] = useState(false);

  const {
    data: todayStatus,
    isLoading: todayLoading,
    refetch: refetchToday,
  } = useEmployeeStatus();

  const apiRange: HistoryRange =
    filter === 'date' ? 'month' : filter;

  const {
    data: attendanceReport,
    isLoading: historyLoading,
    isRefetching,
    refetch: refetchHistory,
    isError,
  } = useAttendanceReport(apiRange);

  const rawRows = Array.isArray(attendanceReport?.attendance)
    ? attendanceReport.attendance
    : [];

  const rows = useMemo(
    () => rawRows.map((row) => normalizeAttendanceRow(row)),
    [rawRows]
  );

  const periodMetrics = useMemo(() => {
    const workoffRows = rows.filter(
      (row) => classifyWorkoff(row).isWorkoff
    );

    const workoffByDay = new Map<string, boolean>();

    workoffRows.forEach((row, index) => {
      const classification = classifyWorkoff(row);

      const date =
        row.attendance_date || row.date || row.Attendance_Date;

      const rowId = row._id || row.id;

      const identity = date
        ? `date:${date.substring(0, 10)}`
        : rowId
          ? `id:${rowId}`
          : `row:${index}`;

      workoffByDay.set(
        identity,
        workoffByDay.get(identity) ||
        classification.status === 'Half-day Work-off'
      );
    });

    return {
      recordedDays: attendanceReport?.total_days ?? rows.length,
      totalHours: attendanceReport?.total_hours ?? null,
      averageHours: attendanceReport?.avg_per_day ?? null,
      workoffDays: workoffByDay.size,
      halfDayWorkoffDays: Array.from(
        workoffByDay.values()
      ).filter(Boolean).length,
    };
  }, [attendanceReport, rows]);

  const displayedRows = useMemo(() => {
    if (filter === 'today') {
      const today =
        todayStatus?.attendance ??
        todayStatus?.data ??
        null;

      if (today) {
        const todayKey = dateToKey(new Date());

        const todayRow = normalizeAttendanceRow({
          attendance_date: todayKey,
          date: todayKey,
          in_time: today.in_time,
          out_time: today.out_time,
          total_hours_worked: today.total_hours_worked,
          in_time_late: today.in_time_late,
          in_time_late_reason: today.in_time_late_reason,
          delay_in_reason: today.in_time_late_reason,
          in_time_outside: today.in_time_outside,
          out_time_outside: today.out_time_outside,
          in_time_outside_approved: today.in_time_outside_approved,
          out_time_outside_approved: today.out_time_outside_approved,
          early_going: today.early_going,
          early_going_reason: today.early_going_reason,
          todays_task: today.todays_task,
          Todays_Task: today.todays_task,
          emp_id: today.emp_id,
          id: today.id,
          _id: today.id,
        });

        return [todayRow];
      }

      const todayKey = dateToKey(new Date());

      return rows.filter((row) => {
        const date = row.attendance_date || row.date;
        return date?.substring(0, 10) === todayKey;
      });
    }

    if (filter === 'date') {
      const selectedKey = dateToKey(selectedDate);

      return rows.filter((row) => {
        const date = row.attendance_date || row.date;
        return date?.substring(0, 10) === selectedKey;
      });
    }

    return rows;
  }, [rows, filter, selectedDate, todayStatus]);

  const isLoading =
    todayLoading || (historyLoading && rawRows.length === 0);

  const handleRefresh = () => {
    refetchToday();
    refetchHistory();
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setFilter('date');
    setCalendarVisible(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Loading attendance...
        </Text>
      </View>
    );
  }

  if (isError && !todayStatus) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={COLORS.danger}
        />

        <Text style={styles.emptyText}>
          Couldn't load attendance history.
        </Text>

        <TouchableOpacity
          style={styles.retryBtn}
          onPress={handleRefresh}
        >
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.historyScroll}
      contentContainerStyle={[styles.historyScrollContent, { paddingBottom: insets.bottom + 30 }]}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={!!isRefetching}
          onRefresh={handleRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* FILTER BAR */}

      <View style={styles.filterBar}>
        {(['today', 'week', 'month'] as HistoryFilter[]).map(
          (value) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.filterTab,
                filter === value && styles.activeFilterTab,
              ]}
              onPress={() => {
                setFilter(value);

                if (value === 'today') {
                  setSelectedDate(new Date());
                  setCalendarVisible(false);
                }
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterTabText,
                  filter === value && styles.activeFilterTabText,
                ]}
              >
                {value === 'today'
                  ? 'Today'
                  : value === 'week'
                    ? 'Week'
                    : 'Month'}
              </Text>
            </TouchableOpacity>
          )
        )}

        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === 'date' && styles.activeFilterTab,
          ]}
          onPress={() => setCalendarVisible((prev) => !prev)}
          activeOpacity={0.8}
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={filter === 'date' ? COLORS.white : COLORS.secondary}
          />

          <Text
            style={[
              styles.filterTabText,
              filter === 'date' && styles.activeFilterTabText,
            ]}
          >
            Select
          </Text>
        </TouchableOpacity>
      </View>

      {/* PERIOD METRICS */}

      <PeriodMetrics metrics={periodMetrics} />

      {/* CALENDAR */}

      {calendarVisible && (
        <CalendarSelector
          selectedDate={selectedDate}
          onSelectDate={handleDateSelect}
          onClose={() => setCalendarVisible(false)}
        />
      )}

      {/* SELECTED DATE */}

      {filter === 'date' && !calendarVisible && (
        <View style={styles.selectedDateHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.selectedDateSmall}>
              SELECTED DATE
            </Text>

            <Text style={styles.selectedDateTitle}>
              {formatSelectedDate(selectedDate)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.todayButton}
            onPress={() => {
              setSelectedDate(new Date());
              setFilter('today');
            }}
          >
            <Text style={styles.todayButtonText}>Today</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ATTENDANCE RECORDS */}

      {displayedRows.length === 0 ? (
        <View style={styles.emptyContent}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="calendar-outline"
              size={35}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.emptyText}>
            {filter === 'date'
              ? `No attendance record found for ${formatSelectedDate(selectedDate)}.`
              : 'No attendance records for this period.'}
          </Text>
        </View>
      ) : (
        displayedRows.map((row: AttendanceRow, index: number) => (
          <AttendanceCard
            key={
              row.id ||
              row._id ||
              `${row.attendance_date}-${index}`
            }
            row={row}
            isToday={
              filter === 'today' ||
              (filter === 'date' &&
                isSameDate(selectedDate, new Date()))
            }
          />
        ))
      )}
    </ScrollView>
  );
}

/* ============================================================
   PERIOD METRICS
============================================================ */

function PeriodMetrics({
  metrics,
}: {
  metrics: {
    recordedDays: number;
    totalHours: string | null;
    averageHours: string | null;
    workoffDays: number;
    halfDayWorkoffDays: number;
  };
}) {
  const items = [
    {
      label: 'Recorded days',
      value: String(metrics.recordedDays),
      icon: 'calendar-outline' as const,
      color: COLORS.primary,
    },
    {
      label: 'Total hours',
      value: formatHours(metrics.totalHours),
      icon: 'hourglass-outline' as const,
      color: COLORS.secondary,
    },
    {
      label: 'Average per day',
      value: formatHours(metrics.averageHours),
      icon: 'trending-up-outline' as const,
      color: COLORS.success,
    },
    {
      label: 'Work-off taken',
      value: String(metrics.workoffDays),
      icon: 'sunny-outline' as const,
      color: COLORS.orange,
    },
  ];

  return (
    <View
      style={styles.periodMetrics}
      accessibilityLabel="Attendance period metrics"
    >
      {items.map((item) => (
        <View key={item.label} style={styles.periodMetricItem}>
          <View
            style={[
              styles.metricIcon,
              { backgroundColor: COLORS.lightGrey },
            ]}
          >
            <Ionicons
              name={item.icon}
              size={17}
              color={item.color}
            />
          </View>

          <Text style={styles.periodMetricValue}>
            {item.value}
          </Text>

          <Text style={styles.periodMetricLabel}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ============================================================
   CALENDAR SELECTOR
============================================================ */

function CalendarSelector({
  selectedDate,
  onSelectDate,
  onClose,
}: {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onClose: () => void;
}) {
  const [visibleMonth, setVisibleMonth] = useState<Date>(
    new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      1
    )
  );

  useEffect(() => {
    setVisibleMonth(
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        1
      )
    );
  }, [selectedDate]);

  const goPreviousMonth = () => {
    setVisibleMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() - 1,
          1
        )
    );
  };

  const goNextMonth = () => {
    setVisibleMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          1
        )
    );
  };

  const goToday = () => {
    const today = new Date();

    setVisibleMonth(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      )
    );

    onSelectDate(today);
  };

  const days = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();

    const daysInMonth = new Date(
      year,
      month + 1,
      0
    ).getDate();

    const previousMonthDays = new Date(
      year,
      month,
      0
    ).getDate();

    const result: {
      date: Date;
      currentMonth: boolean;
    }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      result.push({
        date: new Date(
          year,
          month - 1,
          previousMonthDays - i
        ),
        currentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      result.push({
        date: new Date(year, month, day),
        currentMonth: true,
      });
    }

    const remaining = 42 - result.length;

    for (let day = 1; day <= remaining; day++) {
      result.push({
        date: new Date(year, month + 1, day),
        currentMonth: false,
      });
    }

    return result;
  }, [visibleMonth]);

  const today = new Date();

  return (
    <View style={styles.calendarCard}>
      <View style={styles.calendarHeader}>
        <TouchableOpacity
          style={styles.calendarArrow}
          onPress={goPreviousMonth}
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={COLORS.secondary}
          />
        </TouchableOpacity>

        <Text style={styles.calendarMonthTitle}>
          {formatMonthTitle(visibleMonth)}
        </Text>

        <TouchableOpacity
          style={styles.calendarArrow}
          onPress={goNextMonth}
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={COLORS.secondary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.weekRow}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
          (day) => (
            <View key={day} style={styles.weekDay}>
              <Text style={styles.weekDayText}>{day}</Text>
            </View>
          )
        )}
      </View>

      <View style={styles.calendarGrid}>
        {days.map(({ date, currentMonth }) => {
          const selected = isSameDate(date, selectedDate);
          const isToday = isSameDate(date, today);

          return (
            <TouchableOpacity
              key={dateToKey(date)}
              activeOpacity={0.7}
              style={[
                styles.calendarDay,
                !currentMonth && styles.otherMonthDay,
                selected && styles.selectedCalendarDay,
                isToday &&
                !selected &&
                styles.todayCalendarDay,
              ]}
              onPress={() => onSelectDate(date)}
            >
              <Text
                style={[
                  styles.calendarDayText,
                  !currentMonth && styles.otherMonthDayText,
                  selected &&
                  styles.selectedCalendarDayText,
                  isToday &&
                  !selected &&
                  styles.todayCalendarDayText,
                ]}
              >
                {date.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.calendarActions}>
        <TouchableOpacity
          style={styles.calendarActionButton}
          onPress={goToday}
        >
          <Ionicons
            name="today-outline"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.calendarActionText}>
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.calendarActionButton,
            styles.calendarCloseButton,
          ]}
          onPress={onClose}
        >
          <Ionicons
            name="close-outline"
            size={16}
            color={COLORS.secondary}
          />
          <Text
            style={[
              styles.calendarActionText,
              styles.calendarCloseText,
            ]}
          >
            Close
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ============================================================
   ATTENDANCE CARD
============================================================ */

function AttendanceCard({
  row,
  isToday,
}: {
  row: AttendanceRow;
  isToday?: boolean;
}) {
  const inTime =
    row.in_time ||
    row.In_Time ||
    row.inTime ||
    null;

  const outTime =
    row.out_time ||
    row.Out_time ||
    row.outTime ||
    null;

  const workoff = classifyWorkoff(row);

  const totalHours = formatHours(
    row.total_hours_worked ||
    row.total_hours ||
    row.hours
  );

  const late =
    isTrue(row.in_time_late) ||
    !!row.delay_in_reason;

  const outside =
    isTrue(row.in_time_outside) ||
    isTrue(row.out_time_outside) ||
    isTrue(row.In_time_outside) ||
    isTrue(row.Out_time_outside);

  const approved =
    isTrue(row.in_time_outside_approved) ||
    isTrue(row.out_time_outside_approved) ||
    isTrue(row.In_time_approved) ||
    isTrue(row.Out_time_approved);

  const earlyGoing = isTrue(row.early_going);

  return (
    <View style={styles.logCard}>
      {/* CARD HEADER */}

      <View style={styles.logHeader}>
        <View style={styles.dateHeaderLeft}>
          <View style={styles.dateIcon}>
            <Ionicons
              name="calendar-outline"
              size={19}
              color={COLORS.primary}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.dateLabel}>
              {isToday
                ? "TODAY'S ATTENDANCE"
                : 'ATTENDANCE DATE'}
            </Text>

            <Text style={styles.logDate}>
              {formatDate(
                row.attendance_date ||
                row.date
              )}
            </Text>
          </View>
        </View>

        <StatusPill
          status={workoff.status || row.status}
          inTime={inTime}
          outTime={outTime}
        />
      </View>

      {/* IN / OUT TIME */}

      <View style={styles.timeRow}>
        <View style={styles.timeBox}>
          <View style={styles.inIconBox}>
            <Ionicons
              name="log-in-outline"
              size={19}
              color={COLORS.success}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.timeLabel}>IN TIME</Text>
            <Text style={styles.timeValue}>
              {formatTime(inTime)}
            </Text>
          </View>
        </View>

        <View style={styles.timeBox}>
          <View style={styles.outIconBox}>
            <Ionicons
              name="log-out-outline"
              size={19}
              color={COLORS.primary}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.timeLabel}>OUT TIME</Text>
            <Text style={styles.timeValue}>
              {formatTime(outTime)}
            </Text>
          </View>
        </View>
      </View>

      {/* WORKOFF */}

      {workoff.isWorkoff && (
        <View style={styles.workoffBadge}>
          <Ionicons
            name="sunny-outline"
            size={17}
            color={COLORS.orange}
          />

          <View style={styles.workoffBadgeContent}>
            <Text style={styles.workoffBadgeTitle}>
              {workoff.status}
            </Text>

            {!!row.attendance_impact_reason && (
              <Text style={styles.workoffBadgeReason}>
                {row.attendance_impact_reason}
              </Text>
            )}
          </View>
        </View>
      )}

      {/* ATTENDANCE INFORMATION */}

      <View style={styles.logGrid}>
        <LogField
          label="TOTAL HOURS"
          value={totalHours}
          icon="hourglass-outline"
        />

        <LogField
          label="LATE"
          value={late ? 'Yes' : 'No'}
          icon="time-outline"
        />

        <LogField
          label="OUTSIDE"
          value={outside ? 'Yes' : 'No'}
          icon="location-outline"
        />

        <LogField
          label="APPROVED"
          value={approved ? 'Yes' : 'No'}
          icon="checkmark-circle-outline"
        />

        <LogField
          label="EARLY GOING"
          value={earlyGoing ? 'Yes' : 'No'}
          icon="exit-outline"
        />

        <LogField
          label="EMPLOYEE ID"
          value={row.emp_id || '--'}
          icon="person-outline"
        />
      </View>

      {/* LATE REASON */}

      {row.in_time_late_reason && (
        <View style={styles.reasonBox}>
          <Ionicons
            name="time-outline"
            size={17}
            color={COLORS.orange}
          />

          <View style={styles.reasonContent}>
            <Text style={styles.reasonLabel}>
              Late Reason
            </Text>

            <Text style={styles.reasonText}>
              {row.in_time_late_reason}
            </Text>
          </View>
        </View>
      )}

      {/* EARLY GOING REASON */}

      {row.early_going_reason && (
        <View style={styles.reasonBox}>
          <Ionicons
            name="exit-outline"
            size={17}
            color={COLORS.primary}
          />

          <View style={styles.reasonContent}>
            <Text style={styles.reasonLabel}>
              Early Going Reason
            </Text>

            <Text style={styles.reasonText}>
              {row.early_going_reason}
            </Text>
          </View>
        </View>
      )}

      {/* TASK */}

      {(row.todays_task || row.Todays_Task) && (
        <View style={styles.taskBox}>
          <Text style={styles.taskLabel}>
            TODAY'S TASK
          </Text>

          <Text style={styles.taskText}>
            {row.todays_task || row.Todays_Task}
          </Text>
        </View>
      )}
    </View>
  );
}

/* ============================================================
   LOG FIELD
============================================================ */

function LogField({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
}) {
  const displayValue =
    typeof value === 'string'
      ? value
      : String(value || '--');

  return (
    <View style={styles.logField}>
      <View style={styles.logFieldTop}>
        <Ionicons
          name={icon}
          size={14}
          color={COLORS.primary}
        />
        <Text style={styles.logFieldLabel}>
          {label}
        </Text>
      </View>

      <Text style={styles.logFieldValue}>
        {displayValue}
      </Text>
    </View>
  );
}

/* ============================================================
   STATUS PILL
============================================================ */

function StatusPill({
  status,
  inTime,
  outTime,
}: {
  status?: string;
  inTime?: string | null;
  outTime?: string | null;
}) {
  const isPresent = !!inTime;
  const isCompleted = !!outTime;

  const normalized = String(status || '').toUpperCase();

  let statusText = 'Absent';
  let bgColor = '#FCEBEC';
  let textColor = COLORS.danger;

  if (normalized === 'HALF-DAY WORK-OFF') {
    statusText = 'Half-day Work-off';
    bgColor = COLORS.lightOrange;
    textColor = COLORS.orange;
  } else if (normalized === 'WORK-OFF') {
    statusText = 'Work-off';
    bgColor = COLORS.lightOrange;
    textColor = COLORS.orange;
  } else if (isCompleted) {
    statusText = 'Completed';
    bgColor = COLORS.lightGreen;
    textColor = COLORS.success;
  } else if (isPresent) {
    statusText = 'In Progress';
    bgColor = COLORS.lightOrange;
    textColor = COLORS.orange;
  } else if (normalized === 'PRESENT') {
    statusText = 'Present';
    bgColor = COLORS.lightGreen;
    textColor = COLORS.success;
  }

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: bgColor },
      ]}
    >
      <Text
        style={[
          styles.pillText,
          { color: textColor },
        ]}
      >
        {statusText}
      </Text>
    </View>
  );
}

/* ============================================================
   SUMMARY VIEW
============================================================ */

function SummaryView() {
  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useAttendanceSummary();

  const { data: employeeStatus } = useEmployeeStatus();
  const insets = useSafeAreaInsets();
  const remainingLeave = getRemainingLeaveBalance(
    employeeStatus?.statistics?.leaves?.balance
  );

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Loading summary...
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={COLORS.danger}
        />

        <Text style={styles.emptyText}>
          Couldn't load your summary.
        </Text>

        <TouchableOpacity
          style={styles.retryBtn}
          onPress={() => refetch()}
        >
          <Text style={styles.retryBtnText}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalHours = data?.totalHours
    ? formatHours(data.totalHours)
    : '0h 0m';

  const items = [
    {
      label: 'Total Days',
      value: String(data?.totalWorkingDays ?? 0),
      icon: 'calendar-outline' as const,
      color: COLORS.secondary,
    },
    {
      label: 'Present',
      value: String(data?.present ?? 0),
      icon: 'checkmark-circle-outline' as const,
      color: COLORS.success,
    },
    {
      label: 'Absent',
      value: String(data?.absent ?? 0),
      icon: 'close-circle-outline' as const,
      color: COLORS.danger,
    },
    {
      label: 'Late',
      value: String(data?.late ?? 0),
      icon: 'time-outline' as const,
      color: COLORS.orange,
    },
    {
      label: 'Early Going',
      value: String(data?.earlyGoing ?? 0),
      icon: 'exit-outline' as const,
      color: COLORS.primary,
    },
    {
      label: 'Total Hours',
      value: totalHours,
      icon: 'hourglass-outline' as const,
      color: COLORS.secondary,
    },
    ...(remainingLeave !== null
      ? [
        {
          label: 'Remaining Leave',
          value: `${remainingLeave}`,
          icon: 'leaf-outline' as const,
          color: COLORS.success,
        },
      ]
      : []),
  ];

  const totalDays = Number(data?.totalWorkingDays ?? 0);
  const present = Number(data?.present ?? 0);
  const absent = Number(data?.absent ?? 0);
  const late = Number(data?.late ?? 0);

  const presentPercent =
    totalDays > 0
      ? Math.min(100, Math.round((present / totalDays) * 100))
      : 0;

  const absentPercent =
    totalDays > 0
      ? Math.min(100, Math.round((absent / totalDays) * 100))
      : 0;

  const latePercent =
    totalDays > 0
      ? Math.min(100, Math.round((late / totalDays) * 100))
      : 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.summaryScroll, { paddingBottom: insets.bottom + 35 }]}
      refreshControl={
        <RefreshControl
          refreshing={!!isRefetching}
          onRefresh={refetch}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* SUMMARY INTRO */}

      <View style={styles.summaryIntro}>
        <View>
          <Text style={styles.summaryIntroTitle}>
            Attendance Overview
          </Text>

          <Text style={styles.summaryIntroSubtitle}>
            Your attendance performance
          </Text>
        </View>

        <View style={styles.summaryIntroIcon}>
          <Ionicons
            name="stats-chart-outline"
            size={22}
            color={COLORS.primary}
          />
        </View>
      </View>

      {/* ATTENDANCE CIRCLES */}

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>
          Attendance Statistics
        </Text>

        <Text style={styles.chartSubtitle}>
          Your attendance percentage
        </Text>

        <View style={styles.chartRow}>
          <CircularMetric
            percentage={presentPercent}
            label="Present"
            color={COLORS.primary}
            icon="checkmark-circle-outline"
          />

          <CircularMetric
            percentage={absentPercent}
            label="Absent"
            color={COLORS.secondary}
            icon="close-circle-outline"
          />

          <CircularMetric
            percentage={latePercent}
            label="Late"
            color={COLORS.orange}
            icon="time-outline"
          />
        </View>
      </View>

      {/* SUMMARY GRID */}

      <View style={styles.summarySectionHeader}>
        <Text style={styles.summarySectionTitle}>
          Performance Details
        </Text>

        <Text style={styles.summarySectionSubtitle}>
          Your attendance information
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        {items.map((item) => (
          <View
            key={item.label}
            style={styles.summaryCard}
          >
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: COLORS.lightRed },
              ]}
            >
              <Ionicons
                name={item.icon}
                size={23}
                color={item.color}
              />
            </View>

            <Text style={styles.summaryValue}>
              {item.value}
            </Text>

            <Text style={styles.summaryLabel}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {/* WORKOFF SUMMARY */}

      <View style={styles.workoffSummaryCard}>
        <View style={styles.workoffSummaryHeader}>
          <View style={styles.workoffIcon}>
            <Ionicons
              name="sunny-outline"
              size={21}
              color={COLORS.orange}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.workoffSummaryTitle}>
              Work-Off Summary
            </Text>

            <Text style={styles.workoffSummarySubtitle}>
              Current month
            </Text>
          </View>
        </View>

        <Text style={styles.workoffSummaryCount}>
          {data?.workoff === undefined
            ? 'Work-off attendance count unavailable'
            : `${data.workoff} day${data.workoff === 1 ? '' : 's'} recorded this month`}
        </Text>

        <Text style={styles.workoffSummaryNote}>
          Count reflects Work-Off attendance records returned
          for the current month. No allowance or balance is
          provided by the available API.
        </Text>
      </View>
    </ScrollView>
  );
}

/* ============================================================
   CIRCULAR METRIC
============================================================ */

function CircularMetric({
  percentage,
  label,
  color,
  icon,
}: {
  percentage: number;
  label: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}) {
  const safePercentage = Math.max(
    0,
    Math.min(100, percentage)
  );

  return (
    <View style={styles.circularMetric}>
      <View
        style={[
          styles.circularOuter,
          { borderColor: '#E9EDF1' },
        ]}
      >
        <View
          style={[
            styles.circularInner,
            {
              borderColor: color,
              borderTopColor: color,
              borderRightColor:
                safePercentage >= 50 ? color : '#E9EDF1',
              borderBottomColor:
                safePercentage >= 75 ? color : '#E9EDF1',
              borderLeftColor:
                safePercentage >= 100 ? color : '#E9EDF1',
            },
          ]}
        >
          <Text style={styles.circularPercentage}>
            {safePercentage}%
          </Text>
        </View>
      </View>

      <View style={styles.circularLabelRow}>
        <Ionicons
          name={icon}
          size={15}
          color={color}
        />

        <Text style={styles.circularLabel}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/* ============================================================
   STYLES
============================================================ */

const styles = StyleSheet.create({

  /* MAIN */

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingBottom: 60,
  },

  screenContent: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  /* HEADER */

  historyScroll: {
    flex: 1,
    width: '100%',
  },

  historyScrollContent: {
    paddingBottom: 30,
    flexGrow: 1,
  },

  emptyContent: {
    flexGrow: 1,
    minHeight: 220,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },

  header: {
    backgroundColor: COLORS.white,
    paddingTop:
      Platform.OS === 'ios'
        ? 55
        : (StatusBar.currentHeight || 0) + 30,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitleContainer: {
    alignItems: 'center',
    flex: 1,
  },

  pageTitle: {
    fontSize: 21,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  headerSmallText: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 3,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 13,
  },

  /* MAIN TABS */

  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#F0F2F4',
    borderRadius: 30,
    padding: 5,
    marginTop: 20,
  },

  subTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
  },

  subTabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 2,
  },

  subTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  subTabTextActive: {
    color: COLORS.white,
    fontWeight: '800',
  },

  /* HISTORY */

  historyContainer: {
    flex: 1,
  },

  filterBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 25,
    padding: 5,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterTab: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    flexDirection: 'row',
    gap: 4,
  },

  activeFilterTab: {
    backgroundColor: COLORS.primary,
  },

  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  activeFilterTabText: {
    color: COLORS.white,
  },

  /* PERIOD METRICS */

  periodMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 5,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  periodMetricItem: {
    width: '50%',
    alignItems: 'center',
    paddingVertical: 10,
  },

  metricIcon: {
    width: 35,
    height: 35,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  periodMetricValue: {
    color: COLORS.secondary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
    textAlign: 'center',
  },

  periodMetricLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },

  /* CALENDAR */

  calendarCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },

  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  calendarArrow: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarMonthTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  weekRow: {
    flexDirection: 'row',
    marginBottom: 5,
  },

  weekDay: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 7,
  },

  weekDayText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.muted,
  },

  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  calendarDay: {
    width: '14.2857%',
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },

  calendarDayText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  otherMonthDay: {
    opacity: 0.3,
  },

  otherMonthDayText: {
    color: COLORS.muted,
  },

  selectedCalendarDay: {
    backgroundColor: COLORS.primary,
  },

  selectedCalendarDayText: {
    color: COLORS.white,
    fontWeight: '800',
  },

  todayCalendarDay: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },

  todayCalendarDayText: {
    color: COLORS.primary,
    fontWeight: '800',
  },

  calendarActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 13,
    gap: 8,
  },

  calendarActionButton: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.lightRed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  calendarCloseButton: {
    backgroundColor: COLORS.lightBlue,
  },

  calendarActionText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  calendarCloseText: {
    color: COLORS.secondary,
  },

  /* SELECTED DATE */

  selectedDateHeader: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectedDateSmall: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },

  selectedDateTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  todayButton: {
    backgroundColor: COLORS.lightRed,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },

  todayButtonText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '800',
  },

  resultsScroll: {
    flex: 1,
  },

  /* EMPTY / LOADING */

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
  },

  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 24,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 23,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 22,
  },

  retryBtn: {
    marginTop: 17,
    paddingHorizontal: 25,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
  },

  retryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  /* ATTENDANCE CARD */

  logCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },

  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 17,
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  dateHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 5,
  },

  dateIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  dateLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 4,
  },

  logDate: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  pill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    flexShrink: 0,
  },

  pillText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* TIME */

  timeRow: {
    flexDirection: 'row',
    marginBottom: 17,
    gap: 8,
  },

  timeBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGrey,
    borderRadius: 14,
    padding: 10,
    minWidth: 0,
  },

  inIconBox: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: COLORS.lightGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },

  outIconBox: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },

  timeLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '800',
    marginBottom: 4,
  },

  timeValue: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '800',
  },

  /* WORKOFF */

  workoffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightOrange,
    borderWidth: 1,
    borderColor: '#F3DDB7',
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },

  workoffBadgeContent: {
    flex: 1,
    marginLeft: 9,
  },

  workoffBadgeTitle: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '800',
  },

  workoffBadgeReason: {
    color: '#8B5B19',
    fontSize: 11,
    marginTop: 4,
  },

  /* LOG GRID */

  logGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 15,
  },

  logField: {
    width: '50%',
    paddingVertical: 10,
    paddingHorizontal: 3,
  },

  logFieldTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },

  logFieldLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  logFieldValue: {
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: '800',
    paddingLeft: 19,
  },

  /* REASONS */

  reasonBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.lightOrange,
    borderRadius: 12,
    padding: 12,
    marginTop: 9,
  },

  reasonContent: {
    flex: 1,
    marginLeft: 9,
  },

  reasonLabel: {
    fontSize: 11,
    color: COLORS.orange,
    fontWeight: '800',
    marginBottom: 4,
  },

  reasonText: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
  },

  taskBox: {
    backgroundColor: COLORS.lightBlue,
    borderRadius: 12,
    padding: 13,
    marginTop: 10,
  },

  taskLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '800',
    marginBottom: 6,
  },

  taskText: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 19,
    fontWeight: '500',
  },

  /* SUMMARY */

  summaryScroll: {
    paddingBottom: 35,
  },

  summaryIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },

  summaryIntroTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  summaryIntroSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  summaryIntroIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* CHART CARD */

  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 17,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  chartTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  chartSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  chartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
  },

  circularMetric: {
    flex: 1,
    alignItems: 'center',
  },

  circularOuter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },

  circularInner: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  circularPercentage: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  circularLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
  },

  circularLabel: {
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: '700',
  },

  /* SUMMARY GRID */

  summarySectionHeader: {
    marginBottom: 13,
  },

  summarySectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  summarySectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  summaryCard: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderRadius: 19,
    paddingVertical: 17,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },

  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryValue: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: 11,
    marginBottom: 4,
  },

  summaryLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
    textAlign: 'center',
  },

  /* WORKOFF SUMMARY */

  workoffSummaryCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 19,
    padding: 16,
    marginTop: 5,
    marginBottom: 10,
  },

  workoffSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  workoffIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  workoffSummaryTitle: {
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '800',
  },

  workoffSummarySubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  workoffSummaryCount: {
    color: COLORS.orange,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 15,
  },

  workoffSummaryNote: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },
});
