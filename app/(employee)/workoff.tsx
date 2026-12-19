import {
  getApiErrorMessage,
  type AvailableWorkoffItem,
  type WorkoffEntry,
} from '@/api/axios';
import KeyboardWrapper from '@/components/KeyboardWrapper';
import {
  useApplyWorkoff,
  useAvailableWorkoffs,
  useProfile,
} from '@/hooks/useEmployeeApi';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { SafeAreaView, useSafeAreaInsets, } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';


const PRIMARY = '#8E040B';
const DARK = '#283442';
const BG = '#F4F6F8';
const BORDER = '#EDF0F2';
const MUTED = '#858F98';

function toDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplay(value: string) {
  const d = new Date(value + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatWorkoffDate(value?: string | null): string {
  if (!value) return '—';

  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
    ? `${value.trim()}T00:00:00`
    : value;

  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return toDateString(d);
}

type LeaveType = 'FULL_DAY' | 'HALF_DAY';
type HalfDayPeriod = 'FIRST_HALF' | 'SECOND_HALF';

interface WorkoffRow {
  id: string;
  workedDate: string;
  leaveDate: string;
  leaveType: LeaveType;
  halfDayPeriod?: HalfDayPeriod;
}

type CalendarTarget = {
  rowId: string;
  field: 'workedDate' | 'leaveDate';
} | null;

const LEAVE_TYPE_OPTIONS: {
  label: string;
  value: LeaveType;
}[] = [
    { label: 'Full Day', value: 'FULL_DAY' },
    { label: 'Half Day', value: 'HALF_DAY' },
  ];

const HALF_DAY_PERIOD_OPTIONS: {
  label: string;
  value: HalfDayPeriod;
}[] = [
    { label: 'First Half', value: 'FIRST_HALF' },
    { label: 'Second Half', value: 'SECOND_HALF' },
  ];

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING: { bg: '#FFF4DF', text: '#B7791F' },
  APPROVED: { bg: '#E6F5EC', text: '#218653' },
  APPLIED: { bg: '#E8F0FC', text: '#3265A8' },
  USED: { bg: '#F1EAFE', text: '#7952B3' },
  REJECTED: { bg: '#FCE9E9', text: '#C0392B' },
  CANCELLED: { bg: '#EEF0F2', text: '#647080' },
};

function statusColors(status: string) {
  return STATUS_COLORS[status?.toUpperCase()] ?? STATUS_COLORS.PENDING;
}

/* ============================================================
   SUMMARY CARD
============================================================ */

function SummaryCard({
  icon,
  label,
  value,
  color,
  bg,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  color: string;
  bg: string;
}) {
  return (
    <View style={s.summaryCard}>
      <View style={[s.summaryIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={21} color={color} />
      </View>

      <Text
        style={[s.summaryValue, { color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={s.summaryLabel}>{label}</Text>
    </View>
  );
}

/* ============================================================
   DATE INPUT
============================================================ */

function DateInput({
  label,
  value,
  onPress,
  placeholder = 'Select date',
}: {
  label: string;
  value: string;
  onPress: () => void;
  placeholder?: string;
}) {
  const hasValue = /^\d{4}-\d{2}-\d{2}$/.test(value);

  return (
    <View style={s.dateInputWrap}>
      <Text style={s.fieldLabel}>{label}</Text>

      <TouchableOpacity
        style={[s.dateSelectorBtn, hasValue && s.dateSelectorBtnSelected]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        <View style={s.dateSelectorLeft}>
          <View style={s.dateSelectorIconBox}>
            <Ionicons name="calendar-outline" size={18} color={PRIMARY} />
          </View>

          <Text
            style={[
              s.dateSelectorText,
              !hasValue && s.dateSelectorPlaceholder,
            ]}
          >
            {hasValue ? formatDisplay(value) : placeholder}
          </Text>
        </View>

        <Ionicons name="chevron-down" size={18} color={PRIMARY} />
      </TouchableOpacity>
    </View>
  );
}

/* ============================================================
   WORKOFF ENTRY
============================================================ */

function WorkoffEntryRow({
  row,
  index,
  onUpdate,
  onOpenCalendar,
  onRemove,
  canRemove,
}: {
  row: WorkoffRow;
  index: number;
  onUpdate: (id: string, field: keyof WorkoffRow, value: string) => void;
  onOpenCalendar: (
    rowId: string,
    field: 'workedDate' | 'leaveDate',
  ) => void;
  onRemove: (id: string) => void;
  canRemove: boolean;
}) {
  return (
    <View style={s.entryCard}>
      <View style={s.entryHeader}>
        <View style={s.entryHeadingLeft}>
          <View style={s.entryNumber}>
            <Text style={s.entryNumberText}>{index + 1}</Text>
          </View>

          <Text style={s.entryTitle}>Workoff Entry</Text>
        </View>

        {canRemove && (
          <TouchableOpacity
            onPress={() => onRemove(row.id)}
            style={s.removeBtn}
          >
            <Ionicons name="trash-outline" size={17} color="#D13B43" />
          </TouchableOpacity>
        )}
      </View>

      <DateInput
        label="Worked Date"
        value={row.workedDate}
        onPress={() => onOpenCalendar(row.id, 'workedDate')}
        placeholder="Select earned workoff date"
      />

      <DateInput
        label="Leave Date"
        value={row.leaveDate}
        onPress={() => onOpenCalendar(row.id, 'leaveDate')}
        placeholder="Select leave date"
      />

      <Text style={s.fieldLabel}>Leave Type</Text>

      <View style={s.typeRow}>
        {LEAVE_TYPE_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              s.typeChip,
              row.leaveType === opt.value && s.typeChipActive,
            ]}
            onPress={() => onUpdate(row.id, 'leaveType', opt.value)}
          >
            <Text
              style={[
                s.typeChipText,
                row.leaveType === opt.value && s.typeChipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {row.leaveType === 'HALF_DAY' && (
        <View style={s.halfDayPeriodWrap}>
          <Text style={s.fieldLabel}>Half Day Period</Text>

          <View style={s.typeRow}>
            {HALF_DAY_PERIOD_OPTIONS.map((period) => (
              <TouchableOpacity
                key={period.value}
                style={[
                  s.typeChip,
                  row.halfDayPeriod === period.value && s.typeChipActive,
                ]}
                onPress={() =>
                  onUpdate(row.id, 'halfDayPeriod', period.value)
                }
              >
                <Text
                  style={[
                    s.typeChipText,
                    row.halfDayPeriod === period.value &&
                    s.typeChipTextActive,
                  ]}
                >
                  {period.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

/* ============================================================
   APPLY MODAL
============================================================ */

function ApplyModal({
  visible,
  employeeCode,
  availableWorkoffs,
  onClose,
  onSuccess,
}: {
  visible: boolean;
  employeeCode: string;
  availableWorkoffs: AvailableWorkoffItem[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [rows, setRows] = useState<WorkoffRow[]>([
    {
      id: '1',
      workedDate: '',
      leaveDate: '',
      leaveType: 'FULL_DAY',
    },
  ]);

  const insets = useSafeAreaInsets();

  const [calendarTarget, setCalendarTarget] =
    useState<CalendarTarget>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const { mutateAsync, isPending } = useApplyWorkoff();
  const lock = useRef(false);

  const addRow = () => {
    setSubmitError(null);

    setRows((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        workedDate: '',
        leaveDate: '',
        leaveType: 'FULL_DAY',
      },
    ]);
  };

  const removeRow = (id: string) => {
    setSubmitError(null);
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (
    id: string,
    field: keyof WorkoffRow,
    value: string,
  ) => {
    setSubmitError(null);

    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;

        if (field === 'leaveType') {
          return {
            ...r,
            leaveType: value as LeaveType,
            halfDayPeriod:
              value === 'FULL_DAY' ? undefined : r.halfDayPeriod,
          };
        }

        return { ...r, [field]: value };
      }),
    );
  };

  const hasValidDates = rows.every(
    (r) =>
      /^\d{4}-\d{2}-\d{2}$/.test(r.workedDate) &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.leaveDate),
  );

  const hasValidHalfDayPeriods = rows.every(
    (r) =>
      r.leaveType !== 'HALF_DAY' ||
      r.halfDayPeriod === 'FIRST_HALF' ||
      r.halfDayPeriod === 'SECOND_HALF',
  );

  const isValid =
    rows.length > 0 && hasValidDates && hasValidHalfDayPeriods;

  const handleCalendarSelect = (dateString: string) => {
    if (!calendarTarget) return;

    updateRow(
      calendarTarget.rowId,
      calendarTarget.field,
      dateString,
    );

    setCalendarTarget(null);
  };

  const activeRow = calendarTarget
    ? rows.find((r) => r.id === calendarTarget.rowId)
    : undefined;

  const activeSelectedDate =
    calendarTarget && activeRow
      ? activeRow[calendarTarget.field]
      : '';

  const getMarkedDates = () => {
    const marked: Record<string, any> = {};

    if (calendarTarget?.field === 'workedDate') {
      availableWorkoffs.forEach((item) => {
        const rawDate = item.worked_date?.slice(0, 10);

        if (rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
          marked[rawDate] = {
            marked: true,
            dotColor: PRIMARY,
          };
        }
      });
    }

    if (
      activeSelectedDate &&
      /^\d{4}-\d{2}-\d{2}$/.test(activeSelectedDate)
    ) {
      marked[activeSelectedDate] = {
        ...(marked[activeSelectedDate] ?? {}),
        selected: true,
        selectedColor: PRIMARY,
        selectedTextColor: '#FFFFFF',
      };
    }

    return marked;
  };

  const handleClose = () => {
    if (isPending) return;

    setCalendarTarget(null);
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (isPending || lock.current) return;

    setSubmitError(null);

    if (!hasValidDates) {
      setSubmitError(
        'Please select both Worked Date and Leave Date for all entries.',
      );
      return;
    }

    if (!hasValidHalfDayPeriods) {
      setSubmitError(
        'Please select First Half or Second Half for half-day entries.',
      );
      return;
    }

    if (!employeeCode) {
      const msg = 'Missing employee code. Please refresh and try again.';
      setSubmitError(msg);

      Toast.show({
        type: 'error',
        text1: 'Missing employee code',
        text2: 'Please refresh and try again.',
      });

      return;
    }

    lock.current = true;

    try {
      const workoffData: WorkoffEntry[] = rows.map((r) => ({
        workedDate: r.workedDate,
        leaveDate: r.leaveDate,
        leaveType: r.leaveType,
        ...(r.leaveType === 'HALF_DAY' && r.halfDayPeriod
          ? { halfDayPeriod: r.halfDayPeriod }
          : {}),
      }));

      const res = await mutateAsync({
        employeeCode,
        workoffData,
      });

      if (res && res.success === false) {
        throw new Error(res.message || 'Workoff submission failed.');
      }

      Toast.show({
        type: 'success',
        text1: 'Workoff Applied',
        text2: `${rows.length} workoff day${rows.length > 1 ? 's' : ''} submitted successfully.`,
      });

      setRows([
        {
          id: '1',
          workedDate: '',
          leaveDate: '',
          leaveType: 'FULL_DAY',
        },
      ]);

      setSubmitError(null);
      onSuccess();
    } catch (err: any) {
      const msg = getApiErrorMessage(err);
      setSubmitError(msg);

      Toast.show({
        type: 'error',
        text1: 'Submission Failed',
        text2: msg,
      });
    } finally {
      lock.current = false;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardWrapper isModal dismissOnTapOutside={false}>
        <View style={s.overlay}>
          <View style={[s.modalBox, { paddingBottom: 21 + insets.bottom }]}>
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Apply Workoff</Text>
                <Text style={s.modalHeaderSubtitle}>
                  Submit your earned workoff days
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleClose}
                style={s.closeBtn}
                disabled={isPending}
              >
                <Ionicons name="close" size={22} color={DARK} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={s.modalInfo}>
                <Ionicons
                  name="information-circle-outline"
                  size={19}
                  color={PRIMARY}
                />
                <Text style={s.modalSubtitle}>
                  Select the date you worked and the future date you want to
                  take off. Workoff will not affect your regular leave balance.
                </Text>
              </View>

              {rows.map((row, i) => (
                <WorkoffEntryRow
                  key={row.id}
                  row={row}
                  index={i}
                  onUpdate={updateRow}
                  onOpenCalendar={(rowId, field) => {
                    setSubmitError(null);
                    setCalendarTarget({ rowId, field });
                  }}
                  onRemove={removeRow}
                  canRemove={rows.length > 1}
                />
              ))}

              <TouchableOpacity
                style={s.addRowBtn}
                onPress={addRow}
                activeOpacity={0.75}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={19}
                  color={PRIMARY}
                />
                <Text style={s.addRowText}>
                  Add Another Workoff Day
                </Text>
              </TouchableOpacity>

              {rows.length > 1 && (
                <View style={s.summaryRow}>
                  <Ionicons
                    name="information-circle-outline"
                    size={17}
                    color={PRIMARY}
                  />
                  <Text style={s.summaryRowText}>
                    {rows.length} workoff days will be submitted in one request.
                  </Text>
                </View>
              )}

              {!!submitError && (
                <View style={s.modalErrorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color="#DC2626"
                  />
                  <Text style={s.modalErrorText}>{submitError}</Text>
                </View>
              )}

              <View style={s.modalActions}>
                <TouchableOpacity
                  style={s.cancelModalBtn}
                  onPress={handleClose}
                  disabled={isPending}
                >
                  <Text style={s.cancelModalText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    s.submitBtn,
                    (!isValid || isPending) && s.disabledBtn,
                  ]}
                  onPress={handleSubmit}
                  disabled={!isValid || isPending}
                >
                  {isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={s.submitBtnText}>Submit Workoff</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>

          {calendarTarget !== null && (
            <View style={s.calendarOverlay}>
              <View style={s.calendarCard}>
                <View style={s.calendarHeader}>
                  <View style={s.calendarHeaderText}>
                    <Text style={s.calendarTitle}>
                      {calendarTarget.field === 'workedDate'
                        ? 'Select Worked Date'
                        : 'Select Leave Date'}
                    </Text>

                    <Text style={s.calendarSubtitle}>
                      {calendarTarget.field === 'workedDate'
                        ? 'Choose the date you earned this workoff'
                        : 'Choose the date you want to take off'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setCalendarTarget(null)}
                    style={s.closeBtn}
                  >
                    <Ionicons name="close" size={20} color={DARK} />
                  </TouchableOpacity>
                </View>

                <Calendar
                  current={
                    activeSelectedDate &&
                      /^\d{4}-\d{2}-\d{2}$/.test(activeSelectedDate)
                      ? activeSelectedDate
                      : getToday()
                  }
                  minDate={
                    calendarTarget.field === 'leaveDate'
                      ? getToday()
                      : undefined
                  }
                  markedDates={getMarkedDates()}
                  onDayPress={(day) =>
                    handleCalendarSelect(day.dateString)
                  }
                  enableSwipeMonths
                  hideExtraDays={false}
                  firstDay={1}
                  theme={{
                    backgroundColor: '#FFFFFF',
                    calendarBackground: '#FFFFFF',
                    textSectionTitleColor: MUTED,
                    selectedDayBackgroundColor: PRIMARY,
                    selectedDayTextColor: '#FFFFFF',
                    todayTextColor: PRIMARY,
                    dayTextColor: DARK,
                    textDisabledColor: '#CBD5E1',
                    arrowColor: PRIMARY,
                    monthTextColor: DARK,
                    textMonthFontWeight: '700',
                    textDayFontWeight: '500',
                    textDayHeaderFontWeight: '600',
                    textDayFontSize: 14,
                    textMonthFontSize: 17,
                    textDayHeaderFontSize: 12,
                  }}
                  style={s.calendar}
                />

                <TouchableOpacity
                  style={s.calendarCancelBtn}
                  onPress={() => setCalendarTarget(null)}
                >
                  <Text style={s.calendarCancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardWrapper>
    </Modal>
  );
}

/* ============================================================
   HISTORY ITEM
============================================================ */

function HistoryItem({ record }: { record: any }) {
  const workedDate = record.workedDate ?? record.worked_date ?? '—';
  const leaveDate = record.leaveDate ?? record.leave_date ?? '—';
  const leaveType = record.leaveType ?? record.leave_type ?? '—';

  const status = String(record.status ?? 'PENDING').toUpperCase();
  const appliedAt =
    record.appliedDate ?? record.applied_date ?? record.created_at;

  const colors = statusColors(status);

  return (
    <View style={s.historyCard}>
      <View style={s.historyHeader}>
        <View style={s.historyDateIcon}>
          <Ionicons name="calendar-outline" size={20} color={PRIMARY} />
        </View>

        <View style={s.historyDateContent}>
          <Text style={s.historyWorked}>
            Worked: {workedDate !== '—' ? formatDisplay(workedDate) : '—'}
          </Text>

          <Text style={s.historyLeave}>
            Leave: {leaveDate !== '—' ? formatDisplay(leaveDate) : '—'}
          </Text>
        </View>

        <View style={[s.pill, { backgroundColor: colors.bg }]}>
          <Text style={[s.pillText, { color: colors.text }]}>
            {status}
          </Text>
        </View>
      </View>

      <View style={s.historyDivider} />

      <View style={s.historyBottom}>
        <Text style={s.historyMeta}>
          {String(leaveType).replace(/_/g, ' ')}
        </Text>

        {appliedAt && (
          <Text style={s.historyApplied}>
            Applied: {new Date(appliedAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        )}
      </View>

      {!!record.remarks && (
        <Text style={s.historyRemarks}>{record.remarks}</Text>
      )}
    </View>
  );
}

/* ============================================================
   AVAILABLE WORKOFF CARD
============================================================ */

function AvailableWorkoffCard({
  item,
}: {
  item: AvailableWorkoffItem;
}) {
  const statusUpper = String(item.status ?? 'APPROVED').toUpperCase();
  const statusStyle =
    STATUS_COLORS[statusUpper] ?? STATUS_COLORS.APPROVED;

  return (
    <View style={s.availableCard}>
      <View style={s.availableCardTop}>
        <View style={s.availableDateWrap}>
          <View style={s.availableCalendarIcon}>
            <Ionicons
              name="calendar-outline"
              size={18}
              color={PRIMARY}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={s.availableMetaLabel}>WORKED DATE</Text>
            <Text style={s.availableCardTitle}>
              {formatWorkoffDate(item.worked_date)}
            </Text>
          </View>
        </View>

        <View style={[s.badge, { backgroundColor: statusStyle.bg }]}>
          <Text style={[s.badgeText, { color: statusStyle.text }]}>
            {statusUpper}
          </Text>
        </View>
      </View>

      <View style={s.availableMetaGrid}>
        <View style={s.availableMetaItem}>
          <Text style={s.availableMetaLabel}>Expiry Date</Text>
          <Text style={s.availableMetaValue}>
            {formatWorkoffDate(item.expires_at)}
          </Text>
        </View>

        <View style={s.availableMetaItem}>
          <Text style={s.availableMetaLabel}>Approved Date</Text>
          <Text style={s.availableMetaValue}>
            {formatWorkoffDate(item.approved_at)}
          </Text>
        </View>
      </View>

      {!!item.reason && (
        <View style={s.availableReasonBox}>
          <Text style={s.availableMetaLabel}>Reason</Text>
          <Text style={s.availableReasonText}>{item.reason}</Text>
        </View>
      )}
    </View>
  );
}

/* ============================================================
   MAIN SCREEN
============================================================ */

export default function WorkoffScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();

  const {
    data: profile,
    isLoading: isProfileLoading,
  } = useProfile();

  const resolvedCode = String(
    profile?.employee_code ?? user?.employee_code ?? '',
  ).trim();

  const employeeCode =
    resolvedCode ||
    (!isProfileLoading ? String(user?.employee_id ?? '').trim() : '');

  const {
    data: availableData,
    isLoading: isAvailableLoading,
    isRefetching: isAvailableRefetching,
    error: availableError,
    refetch: refetchAvailable,
  } = useAvailableWorkoffs(employeeCode);

  const [showModal, setShowModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('ALL');
  const [history] = useState<any[]>([]);

  const screenOpacity = useRef(new Animated.Value(0)).current;
  const screenOffset = useRef(new Animated.Value(18)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(screenOffset, {
        toValue: 0,
        speed: 14,
        bounciness: 4,
        useNativeDriver: true,
      }),
    ]).start();
  }, [screenOpacity, screenOffset]);

  const availableWorkoffs = availableData?.workoffs ?? [];

  const totalAvailable =
    availableData?.total_available ?? availableWorkoffs.length;

  const employeeName =
    availableData?.employee?.name ||
    profile?.name ||
    user?.Name ||
    'Employee';

  const displayEmployeeCode =
    availableData?.employee?.employee_code || employeeCode || '—';

  const errorStatus = (availableError as any)?.response?.status;
  const rawErrorBody = (availableError as any)?.response?.data;

  const isRouteMissing404 =
    errorStatus === 404 &&
    typeof rawErrorBody === 'string' &&
    rawErrorBody.includes('Cannot GET');

  const availableErrorMessage = !employeeCode && !isProfileLoading
    ? 'Employee code not found for your account.'
    : errorStatus === 401
      ? 'Your session has expired. Please sign in again.'
      : isRouteMissing404
        ? 'Available workoffs API endpoint is not deployed on the backend (404). Please verify the backend route.'
        : errorStatus === 404
          ? 'Employee workoff record was not found.'
          : availableError
            ? getApiErrorMessage(availableError)
            : null;

  const refresh = async () => {
    screenOffset.setValue(7);

    Animated.spring(screenOffset, {
      toValue: 0,
      speed: 16,
      bounciness: 3,
      useNativeDriver: true,
    }).start();

    if (employeeCode) {
      await refetchAvailable();
    }
  };

  const FILTER_OPTIONS = [
    'ALL',
    'PENDING',
    'APPROVED',
    'USED',
    'REJECTED',
    'CANCELLED',
  ];

  const filteredHistory =
    historyFilter === 'ALL'
      ? history
      : history.filter(
        (r) =>
          String(r.status ?? '').toUpperCase() === historyFilter,
      );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <Animated.View
        style={[
          s.container,
          {
            opacity: screenOpacity,
            transform: [{ translateY: screenOffset }],
          },
        ]}
      >
        {/* HEADER */}

        <View style={[s.header, { paddingTop: insets.top + 20, paddingBottom: 25 }]}>
          <TouchableOpacity
            style={s.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={21} color={DARK} />
          </TouchableOpacity>

          <View style={s.headerText}>
            <Text style={s.pageTitle}>Workoff Management</Text>
            <Text style={s.pageSubtitle}>
              Manage your earned workoff days
            </Text>
          </View>

          <View style={s.headerIcon}>
            <Ionicons
              name="calendar-outline"
              size={21}
              color={PRIMARY}
            />
          </View>
        </View>

        <Animated.ScrollView
          style={s.scroll}
          contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 45 }]}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true },
          )}
          refreshControl={
            <RefreshControl
              refreshing={isAvailableRefetching}
              onRefresh={refresh}
              tintColor={PRIMARY}
              colors={[PRIMARY]}
            />
          }
        >
          {/* HERO CARD */}

          <Animated.View
            style={[
              s.availableHeroCard,
              {
                transform: [
                  {
                    scale: scrollY.interpolate({
                      inputRange: [0, 180],
                      outputRange: [1, 0.985],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={s.heroTop}>
              <View style={s.heroIcon}>
                <Ionicons
                  name="gift-outline"
                  size={23}
                  color={PRIMARY}
                />
              </View>

              <View style={s.heroStatus}>
                <View style={s.statusDot} />
                <Text style={s.heroStatusText}>
                  WORKOFF BALANCE
                </Text>
              </View>
            </View>

            <Text style={s.availableHeroName}>
              {employeeName}
            </Text>

            <Text style={s.availableHeroCode}>
              Employee ID: {displayEmployeeCode}
            </Text>

            <View style={s.heroBottom}>
              <View>
                <Text style={s.heroCountLabel}>
                  Available Workoff Days
                </Text>

                {isAvailableLoading ||
                  (isProfileLoading && !employeeCode) ? (
                  <ActivityIndicator
                    color={PRIMARY}
                    style={{ alignSelf: 'flex-start', marginTop: 8 }}
                  />
                ) : (
                  <Text style={s.availableCountValue}>
                    {totalAvailable}
                  </Text>
                )}
              </View>

              <View style={s.heroCircle}>
                <Ionicons
                  name="calendar"
                  size={27}
                  color="#FFFFFF"
                />
              </View>
            </View>
          </Animated.View>

          {/* SUMMARY CARDS */}

          <View style={s.summaryGrid}>
            <SummaryCard
              icon="wallet-outline"
              label="Available Credits"
              value={totalAvailable}
              color={PRIMARY}
              bg="#F8EBEC"
            />

            <SummaryCard
              icon="person-outline"
              label="Employee Code"
              value={displayEmployeeCode}
              color={DARK}
              bg="#EEF1F4"
            />
          </View>

          {/* INFORMATION */}

          <View style={s.infoBanner}>
            <View style={s.infoIcon}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={PRIMARY}
              />
            </View>

            <Text style={s.infoText}>
              Workoff days are earned by working on eligible dates.
              Using workoff does not deduct from your regular monthly
              leave balance.
            </Text>
          </View>

          {/* AVAILABLE WORKOFFS */}

          <View style={s.sectionHeader}>
            <View>
              <Text style={s.sectionTitle}>
                Available Workoff Credits
              </Text>
              <Text style={s.sectionSubtitle}>
                Your approved workoff days
              </Text>
            </View>

            <View style={s.sectionCount}>
              <Text style={s.sectionCountText}>
                {totalAvailable}
              </Text>
            </View>
          </View>

          {isAvailableLoading ||
            (isProfileLoading && !employeeCode) ? (
            <View style={s.emptyBox}>
              <ActivityIndicator size="large" color={PRIMARY} />
              <Text style={s.emptyText}>
                Loading available workoffs...
              </Text>
            </View>
          ) : availableErrorMessage ? (
            <View style={s.errorBox}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="alert-circle-outline"
                  size={30}
                  color="#DC2626"
                />
              </View>

              <Text style={s.errorText}>
                {availableErrorMessage}
              </Text>

              {!!employeeCode && errorStatus !== 401 && (
                <TouchableOpacity
                  style={s.retryBtn}
                  onPress={() => void refetchAvailable()}
                >
                  <Text style={s.retryBtnText}>Retry</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : availableWorkoffs.length === 0 ? (
            <View style={s.emptyBox}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={29}
                  color={PRIMARY}
                />
              </View>

              <Text style={s.emptyTitle}>
                No Workoffs Available
              </Text>

              <Text style={s.emptyText}>
                Your available workoff credits will appear here.
              </Text>
            </View>
          ) : (
            availableWorkoffs.map((item) => (
              <AvailableWorkoffCard
                key={String(item.workoff_id)}
                item={item}
              />
            ))
          )}

          {/* APPLY BUTTON */}

          <TouchableOpacity
            style={s.applyBtn}
            onPress={() => setShowModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons
              name="add-circle-outline"
              size={21}
              color="#FFFFFF"
            />
            <Text style={s.applyBtnText}>Apply Workoff</Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* HISTORY */}

          <View style={s.sectionHeader}>
            <View>
              <Text style={s.sectionTitle}>
                Workoff History
              </Text>
              <Text style={s.sectionSubtitle}>
                Track your previous requests
              </Text>
            </View>

            <View style={s.historyIcon}>
              <Ionicons
                name="time-outline"
                size={20}
                color={PRIMARY}
              />
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.filterRow}
            contentContainerStyle={s.filterContent}
          >
            {FILTER_OPTIONS.map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                  s.filterChip,
                  historyFilter === f && s.filterChipActive,
                ]}
                onPress={() => setHistoryFilter(f)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    s.filterChipText,
                    historyFilter === f && s.filterChipTextActive,
                  ]}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {filteredHistory.length === 0 ? (
            <View style={s.emptyBox}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="time-outline"
                  size={29}
                  color={PRIMARY}
                />
              </View>

              <Text style={s.emptyTitle}>
                No History Found
              </Text>

              <Text style={s.emptyText}>
                {historyFilter === 'ALL'
                  ? 'No workoff records yet. Apply workoff to get started.'
                  : `No ${historyFilter.toLowerCase()} workoff records found.`}
              </Text>
            </View>
          ) : (
            filteredHistory.map((record, i) => (
              <HistoryItem
                key={record.id ?? i}
                record={record}
              />
            ))
          )}
        </Animated.ScrollView>

        {/* APPLY MODAL */}

        <ApplyModal
          visible={showModal}
          employeeCode={
            availableData?.employee?.employee_code || employeeCode
          }
          availableWorkoffs={availableWorkoffs}
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            refresh();
          }}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

/* ============================================================
   STYLES
============================================================ */

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },

  /* HEADER */

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 0,
    marginBottom: 12,
    paddingHorizontal: 20,
    paddingVertical: 25,
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.045,
    shadowRadius: 12,
    elevation: 2,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },

  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#F7EEEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  headerText: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: DARK,
    letterSpacing: -0.4,
  },

  pageSubtitle: {
    fontSize: 11,
    color: MUTED,
    marginTop: 4,
  },

  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 5,
    paddingBottom: 45,
  },

  /* HERO */

  availableHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F0E8E8',
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },

  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8EBEC',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: PRIMARY,
  },

  heroStatusText: {
    fontSize: 9,
    fontWeight: '800',
    color: PRIMARY,
    letterSpacing: 0.7,
  },

  availableHeroName: {
    fontSize: 21,
    fontWeight: '800',
    color: DARK,
    letterSpacing: -0.5,
  },

  availableHeroCode: {
    fontSize: 12,
    color: MUTED,
    marginTop: 5,
  },

  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: '#F0EEEE',
  },

  heroCountLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: MUTED,
  },

  availableCountValue: {
    fontSize: 38,
    fontWeight: '900',
    color: PRIMARY,
    marginTop: 4,
  },

  heroCircle: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* SUMMARY */

  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 17,
  },

  summaryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 17,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 9,
    elevation: 2,
  },

  summaryIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },

  summaryLabel: {
    fontSize: 10,
    color: MUTED,
    fontWeight: '700',
    marginTop: 5,
    textAlign: 'center',
  },

  /* INFORMATION */

  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8EBEC',
    borderRadius: 17,
    padding: 15,
    marginBottom: 24,
    gap: 10,
    borderWidth: 1,
    borderColor: '#F0DCDD',
  },

  infoIcon: {
    marginTop: 1,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#64272C',
    lineHeight: 19,
    fontWeight: '500',
  },

  /* SECTION HEADERS */

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: DARK,
    letterSpacing: -0.3,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: MUTED,
    marginTop: 4,
  },

  sectionCount: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionCountText: {
    fontSize: 14,
    fontWeight: '800',
    color: PRIMARY,
  },

  historyIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* AVAILABLE WORKOFF CARD */

  availableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 9,
    elevation: 2,
  },

  availableCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
    gap: 8,
  },

  availableDateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },

  availableCalendarIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  availableCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DARK,
    marginTop: 4,
  },

  availableMetaGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },

  availableMetaItem: {
    flex: 1,
    backgroundColor: '#F5F6F7',
    borderRadius: 13,
    padding: 12,
  },

  availableMetaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: MUTED,
    marginBottom: 5,
  },

  availableMetaValue: {
    fontSize: 12,
    fontWeight: '800',
    color: DARK,
  },

  availableReasonBox: {
    backgroundColor: '#F5F6F7',
    borderRadius: 12,
    padding: 12,
    marginTop: 5,
  },

  availableReasonText: {
    fontSize: 12,
    color: DARK,
    lineHeight: 18,
  },

  /* STATUS */

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },

  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* APPLY BUTTON */

  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY,
    borderRadius: 17,
    paddingVertical: 16,
    marginTop: 8,
    marginBottom: 28,
    gap: 10,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },

  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  /* FILTERS */

  filterRow: {
    marginBottom: 15,
  },

  filterContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },

  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E8E9EB',
  },

  filterChipActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },

  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#737D87',
  },

  filterChipTextActive: {
    color: '#FFFFFF',
  },

  /* HISTORY */

  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 9,
    elevation: 2,
  },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  historyDateIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  historyDateContent: {
    flex: 1,
  },

  historyWorked: {
    fontSize: 12,
    fontWeight: '800',
    color: DARK,
  },

  historyLeave: {
    fontSize: 12,
    color: PRIMARY,
    fontWeight: '700',
    marginTop: 5,
  },

  historyDivider: {
    height: 1,
    backgroundColor: '#EFF0F1',
    marginVertical: 13,
  },

  historyBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },

  historyMeta: {
    fontSize: 11,
    color: DARK,
    fontWeight: '700',
  },

  historyApplied: {
    fontSize: 10,
    color: MUTED,
  },

  historyRemarks: {
    fontSize: 12,
    color: '#596571',
    marginTop: 9,
    fontStyle: 'italic',
  },

  pill: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 12,
  },

  pillText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* EMPTY AND ERROR */

  emptyBox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 21,
    paddingVertical: 30,
    paddingHorizontal: 22,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 15,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#F8EBEC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: DARK,
    marginTop: 3,
  },

  emptyText: {
    color: MUTED,
    fontSize: 12,
    marginTop: 9,
    textAlign: 'center',
    lineHeight: 19,
  },

  errorBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0CBCD',
    borderRadius: 19,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    gap: 9,
  },

  errorText: {
    fontSize: 12,
    color: PRIMARY,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 19,
  },

  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: PRIMARY,
  },

  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  /* MODAL */

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 32, 41, 0.58)',
    justifyContent: 'flex-end',
  },

  modalBox: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 21,
    maxHeight: '92%',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: DARK,
  },

  modalHeaderSubtitle: {
    fontSize: 11,
    color: MUTED,
    marginTop: 4,
  },

  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: '#F3F4F5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8EBEC',
    borderRadius: 13,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },

  modalSubtitle: {
    flex: 1,
    fontSize: 11,
    color: '#64272C',
    lineHeight: 18,
  },

  entryCard: {
    backgroundColor: '#FAF8F7',
    borderRadius: 17,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#EAE4E2',
  },

  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  entryHeadingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  entryNumber: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: '#F8EBEC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  entryNumberText: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: '800',
  },

  entryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DARK,
  },

  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FCEBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateInputWrap: {
    marginBottom: 14,
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK,
    marginBottom: 8,
  },

  dateSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E2E0',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  dateSelectorBtnSelected: {
    borderColor: '#C98D91',
    backgroundColor: '#FCF7F7',
  },

  dateSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },

  dateSelectorIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#F8EBEC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  dateSelectorText: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK,
    flexShrink: 1,
  },

  dateSelectorPlaceholder: {
    color: '#9AA1A8',
    fontWeight: '500',
  },

  /* LEAVE TYPE */

  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },

  halfDayPeriodWrap: {
    marginTop: 10,
  },

  typeChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E0DE',
  },

  typeChipActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },

  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#68737E',
  },

  typeChipTextActive: {
    color: '#FFFFFF',
  },

  /* ADD ENTRY */

  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#D9B6B8',
    backgroundColor: '#FBF4F4',
    marginBottom: 12,
    gap: 7,
  },

  addRowText: {
    fontSize: 13,
    fontWeight: '800',
    color: PRIMARY,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },

  summaryRowText: {
    flex: 1,
    fontSize: 11,
    color: DARK,
    lineHeight: 17,
  },

  modalErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBEDEE',
    borderWidth: 1,
    borderColor: '#F0CBCD',
    borderRadius: 12,
    padding: 11,
    marginBottom: 12,
    gap: 8,
  },

  modalErrorText: {
    flex: 1,
    fontSize: 12,
    color: PRIMARY,
    fontWeight: '600',
    lineHeight: 17,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 10,
  },

  cancelModalBtn: {
    flex: 1,
    height: 49,
    borderRadius: 13,
    backgroundColor: '#F2F3F4',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7E2E0',
  },

  cancelModalText: {
    fontSize: 13,
    fontWeight: '800',
    color: DARK,
  },

  submitBtn: {
    flex: 1,
    height: 49,
    borderRadius: 13,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  submitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  disabledBtn: {
    opacity: 0.48,
  },

  /* CALENDAR */

  calendarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(24, 32, 41, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 50,
  },

  calendarCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },

  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 11,
  },

  calendarHeaderText: {
    flex: 1,
    paddingRight: 8,
  },

  calendarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: DARK,
  },

  calendarSubtitle: {
    fontSize: 11,
    color: MUTED,
    marginTop: 3,
    lineHeight: 16,
  },

  calendar: {
    borderRadius: 13,
  },

  calendarCancelBtn: {
    marginTop: 12,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#F3F4F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8E9EB',
  },

  calendarCancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: DARK,
  },
});
