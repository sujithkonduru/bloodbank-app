import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import Toast from 'react-native-toast-message';

import {
  LEAVE_STATUS_COLORS,
  LEAVE_TYPES,
  LeaveStatus,
  LeaveType,
  isSingleDayLeave,
} from '@/constants/leave';

import {
  useCancelLeave,
  useCreateLeaveRequest,
  useEmployeeStatus,
  useMyLeaveRequests,
} from '@/hooks/useEmployeeApi';

import KeyboardWrapper from '@/components/KeyboardWrapper';
import { useAuthStore } from '@/store/authStore';

import {
  getApiErrorMessage,
  getRemainingLeaveBalance,
  toFiniteNumber,
  type CancelLeavePayload,
  type CreateLeaveRequestPayload,
  type LeaveBalance,
} from '@/api/axios';

type SubTab = 'my' | 'new';
type CalendarTarget = 'from' | 'to' | null;

/* ============================================================
   COLORS
============================================================ */

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',

  background: '#F7F8FA',
  white: '#FFFFFF',

  brownLight: '#F8E9EA',
  brownSoft: '#FBF5F1',

  navyLight: '#E9EEF7',
  navySoft: '#F3F6FB',

  text: '#001A4B',
  muted: '#778196',
  border: '#E8EAF0',

  green: '#15803D',
  greenLight: '#ECFDF3',

  red: '#DC2626',
  redLight: '#FEF2F2',

  amber: '#B45309',
  amberLight: '#FFFBEB',
};

/* ============================================================
   DATE HELPERS
============================================================ */

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateStringToDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDisplayDate(value: string) {
  const date = dateStringToDate(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateToDisplay(date: Date) {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isDateBefore(date1: Date, date2: Date) {
  const first = new Date(date1);
  const second = new Date(date2);

  first.setHours(0, 0, 0, 0);
  second.setHours(0, 0, 0, 0);

  return first.getTime() < second.getTime();
}

function formatBalanceDays(value: number | null) {
  if (value === null) return 'Unavailable';
  return `${value} day${value === 1 ? '' : 's'}`;
}

/* ============================================================
   MAIN SCREEN
============================================================ */

export default function LeaveScreen() {
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>('my');
  const [submittedRemaining, setSubmittedRemaining] =
    useState<number | null>(null);

  const handleLeaveSubmitted = (remaining: number | null) => {
    setSubmittedRemaining(remaining);
    setSubTab('my');
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.headerArea, { paddingTop: insets.top + 16 }]}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerTextContainer}>
              <Text style={styles.pageTitle}>Leave Management</Text>
              <Text style={styles.headerSubtitle}>
                Manage your leave requests easily
              </Text>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="calendar-outline"
                size={25}
                color={COLORS.primary}
              />
            </View>
          </View>

          <View style={styles.subTabBar}>
            <TouchableOpacity
              style={[
                styles.subTab,
                subTab === 'my' && styles.subTabActive,
              ]}
              onPress={() => setSubTab('my')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="documents-outline"
                size={17}
                color={subTab === 'my' ? COLORS.white : COLORS.muted}
              />
              <Text
                style={[
                  styles.subTabText,
                  subTab === 'my' && styles.subTabTextActive,
                ]}
              >
                My Leaves
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.subTab,
                subTab === 'new' && styles.subTabActive,
              ]}
              onPress={() => setSubTab('new')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="add-circle-outline"
                size={18}
                color={subTab === 'new' ? COLORS.white : COLORS.muted}
              />
              <Text
                style={[
                  styles.subTabText,
                  subTab === 'new' && styles.subTabTextActive,
                ]}
              >
                Apply for Leave
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {subTab === 'my' ? (
          <MyLeavesView submittedRemaining={submittedRemaining} />
        ) : (
          <NewLeaveView onSubmitted={handleLeaveSubmitted} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ============================================================
   CANCEL LEAVE MODAL
============================================================ */

const CANCEL_REASONS = [
  'Hospital appointment cancelled',
  'Personal work completed',
  'Available to attend office',
  'Change in plans',
  'Other',
];

function isCancellable(leave: any): boolean {
  if (!leave) return false;

  const status = String(leave.status ?? '').toUpperCase();

  if (status !== 'APPROVED') return false;

  const toDate = new Date(leave.to_date);
  toDate.setHours(23, 59, 59, 999);

  return toDate.getTime() >= Date.now();
}

function isHalfDayLeave(leave: any): boolean {
  return (
    String(leave?.leave_type ?? leave?.type ?? '').toUpperCase() ===
    'HALF_DAY'
  );
}

interface CancelModalProps {
  visible: boolean;
  leave: any;
  employeeId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function CancelLeaveModal({
  visible,
  leave,
  employeeId,
  onClose,
  onSuccess,
}: CancelModalProps) {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [halfDayPeriod, setHalfDayPeriod] =
    useState<'FIRST_HALF' | 'SECOND_HALF' | null>(null);
  const insets = useSafeAreaInsets();
  const { mutateAsync, isPending } = useCancelLeave();
  const submissionLock = useRef(false);

  const halfDay = isHalfDayLeave(leave);

  const reason =
    selectedReason === 'Other'
      ? customReason.trim()
      : selectedReason;

  const canSubmit =
    reason.length > 0 &&
    !isPending &&
    (!halfDay || halfDayPeriod !== null);

  const handleConfirm = async () => {
    if (!canSubmit || submissionLock.current) return;

    submissionLock.current = true;

    try {
      const payload: CancelLeavePayload = {
        requestId: leave.id,
        employeeId,
        cancelDate: String(leave.from_date ?? '').slice(0, 10),
        cancelPeriod: halfDay
          ? halfDayPeriod ?? 'FIRST_HALF'
          : 'FULL_DAY',
        cancellationReason: reason,
      };

      await mutateAsync(payload);

      Toast.show({
        type: 'success',
        text1: 'Leave Cancelled',
        text2: 'Your leave has been cancelled successfully.',
      });

      setSelectedReason('');
      setCustomReason('');
      setHalfDayPeriod(null);

      onSuccess();
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Cancellation Failed',
        text2: getApiErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  if (!leave) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardWrapper isModal dismissOnTapOutside={false}>
        <View style={cancelStyles.overlay}>
          <View style={[cancelStyles.modal, { paddingBottom: 22 + insets.bottom }]}>
            <View style={cancelStyles.header}>
              <View style={{ flex: 1 }}>
                <Text style={cancelStyles.title}>
                  Cancel Leave Request?
                </Text>
                <Text style={cancelStyles.subtitle}>
                  Review your request before cancelling
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={cancelStyles.closeBtn}
                disabled={isPending}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
            >
              <View style={cancelStyles.detailsCard}>
                <View style={cancelStyles.detailsHeading}>
                  <Ionicons
                    name="information-circle-outline"
                    size={19}
                    color={COLORS.primary}
                  />
                  <Text style={cancelStyles.detailsTitle}>
                    Leave Information
                  </Text>
                </View>

                <DetailRow
                  label="Leave Date"
                  value={
                    leave.from_date === leave.to_date
                      ? formatDisplayDate(leave.from_date)
                      : `${formatDisplayDate(leave.from_date)} – ${formatDisplayDate(leave.to_date)}`
                  }
                />

                <DetailRow
                  label="Leave Type"
                  value={String(
                    leave.leave_type ?? leave.type ?? 'FULL_DAY',
                  ).replace('_', ' ')}
                />

                <DetailRow
                  label="Duration"
                  value={`${leave.total_days} day${leave.total_days === 1 ? '' : 's'}`}
                />

                <DetailRow
                  label="Status"
                  value={leave.status}
                  valueColor={COLORS.green}
                />
              </View>

              <View style={cancelStyles.warningBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={19}
                  color={COLORS.amber}
                />
                <Text style={cancelStyles.confirmText}>
                  Are you sure you want to cancel this approved leave?
                  Once cancelled, this leave will no longer be counted
                  against your leave balance.
                </Text>
              </View>

              {halfDay && (
                <>
                  <Text style={cancelStyles.label}>
                    Select Cancellation Period *
                  </Text>

                  <View style={cancelStyles.reasonGrid}>
                    {(['FIRST_HALF', 'SECOND_HALF'] as const).map(
                      (period) => (
                        <TouchableOpacity
                          key={period}
                          style={[
                            cancelStyles.reasonChip,
                            halfDayPeriod === period &&
                            cancelStyles.periodChipActive,
                          ]}
                          onPress={() => setHalfDayPeriod(period)}
                        >
                          <Ionicons
                            name={
                              halfDayPeriod === period
                                ? 'checkmark-circle'
                                : 'time-outline'
                            }
                            size={16}
                            color={
                              halfDayPeriod === period
                                ? COLORS.white
                                : COLORS.secondary
                            }
                          />
                          <Text
                            style={[
                              cancelStyles.reasonChipText,
                              halfDayPeriod === period &&
                              cancelStyles.reasonChipTextActive,
                            ]}
                          >
                            {period === 'FIRST_HALF'
                              ? 'First Half'
                              : 'Second Half'}
                          </Text>
                        </TouchableOpacity>
                      ),
                    )}
                  </View>
                </>
              )}

              <Text style={cancelStyles.label}>
                Cancellation Reason *
              </Text>

              <View style={cancelStyles.reasonGrid}>
                {CANCEL_REASONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      cancelStyles.reasonChip,
                      selectedReason === item &&
                      cancelStyles.reasonChipActive,
                    ]}
                    onPress={() => setSelectedReason(item)}
                  >
                    <Text
                      style={[
                        cancelStyles.reasonChipText,
                        selectedReason === item &&
                        cancelStyles.reasonChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {selectedReason === 'Other' && (
                <TextInput
                  style={cancelStyles.input}
                  placeholder="Enter your reason..."
                  placeholderTextColor={COLORS.muted}
                  value={customReason}
                  onChangeText={setCustomReason}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              )}

              <View style={cancelStyles.actions}>
                <TouchableOpacity
                  style={cancelStyles.keepBtn}
                  onPress={onClose}
                  disabled={isPending}
                >
                  <Text style={cancelStyles.keepBtnText}>
                    Keep Leave
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    cancelStyles.confirmBtn,
                    !canSubmit && cancelStyles.disabledBtn,
                  ]}
                  onPress={handleConfirm}
                  disabled={!canSubmit}
                >
                  {isPending ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons
                        name="close-circle-outline"
                        size={17}
                        color="#fff"
                      />
                      <Text style={cancelStyles.confirmBtnText}>
                        Confirm
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardWrapper>
    </Modal>
  );
}

function DetailRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={cancelStyles.detailRow}>
      <Text style={cancelStyles.detailLabel}>{label}</Text>
      <Text
        style={[
          cancelStyles.detailValue,
          valueColor ? { color: valueColor } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/* ============================================================
   MY LEAVES
============================================================ */

function MyLeavesView({
  submittedRemaining,
}: {
  submittedRemaining: number | null;
}) {
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [statusFilter, setStatusFilter] =
    useState<LeaveStatus | 'ALL'>('ALL');

  const [cancelTarget, setCancelTarget] = useState<any>(null);

  const { data, isLoading, isError, refetch, isRefetching } =
    useMyLeaveRequests({
      status: statusFilter,
    });

  const {
    data: employeeStatus,
    refetch: refetchStatus,
  } = useEmployeeStatus();

  const requests = data?.requests || [];

  const listBalance =
    requests.find((item) => item.leave_balance)?.leave_balance || null;

  const balance =
    employeeStatus?.statistics?.leaves?.balance || listBalance;

  const employeeId = user?.employee_id || user?.id || '';

  const handleRefresh = () => {
    refetch();
    refetchStatus();
  };

  if (isLoading && requests.length === 0) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading your leaves...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name="cloud-offline-outline"
            size={35}
            color={COLORS.red}
          />
        </View>

        <Text style={styles.emptyTitle}>Something went wrong</Text>
        <Text style={styles.emptyText}>
          Couldn't load your leaves.
        </Text>

        <TouchableOpacity
          onPress={() => refetch()}
          style={styles.retryBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="refresh" size={16} color="#fff" />
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const filters = [
    'ALL',
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED',
  ] as const;

  return (
    <>
      <ScrollView
        style={styles.listArea}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={!!isRefetching}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <LeaveBalanceCard
          balance={balance}
          submittedRemaining={submittedRemaining}
        />

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Leave Requests</Text>
            <Text style={styles.sectionSubtitle}>
              Track your application status
            </Text>
          </View>

          {/* <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {requests.length}
            </Text>
          </View> */}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
          contentContainerStyle={styles.filterContent}
        >
          {filters.map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterChip,
                statusFilter === status && styles.filterChipActive,
              ]}
              onPress={() => setStatusFilter(status)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterChipText,
                  statusFilter === status &&
                  styles.filterChipTextActive,
                ]}
              >
                {status === 'ALL'
                  ? 'All'
                  : status.charAt(0) + status.slice(1).toLowerCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {requests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="airplane-outline"
                size={38}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>No Leave Requests</Text>

            <Text style={styles.emptyText}>
              {statusFilter === 'ALL'
                ? "You haven't applied for any leave yet."
                : `No ${statusFilter.toLowerCase()} leaves found.`}
            </Text>
          </View>
        ) : (
          requests.map((item: any) => {
            const leave = item.leave;

            const status: LeaveStatus = leave.status || 'PENDING';

            const colors =
              LEAVE_STATUS_COLORS[status] ||
              LEAVE_STATUS_COLORS.PENDING;

            const cancellable = isCancellable(leave);

            const statusIcon =
              status === 'APPROVED'
                ? 'checkmark-circle'
                : status === 'REJECTED'
                  ? 'close-circle'
                  : status === 'CANCELLED'
                    ? 'remove-circle'
                    : 'time';

            return (
              <View key={leave.id} style={styles.requestCard}>
                <View style={styles.requestCardHeader}>
                  <View style={styles.requestIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.requestHeaderText}>
                    <Text style={styles.requestHeading}>
                      {leave.leave_type
                        ? String(leave.leave_type).replace('_', ' ')
                        : 'Leave Request'}
                    </Text>

                    <Text style={styles.requestType}>
                      {leave.from_date === leave.to_date
                        ? formatDisplayDate(leave.from_date)
                        : `${formatDisplayDate(leave.from_date)} - ${formatDisplayDate(leave.to_date)}`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.pill,
                      { backgroundColor: colors.bg },
                    ]}
                  >
                    <Ionicons
                      name={statusIcon as any}
                      size={12}
                      color={colors.text}
                    />
                    <Text
                      style={[
                        styles.pillText,
                        { color: colors.text },
                      ]}
                    >
                      {status}
                    </Text>
                  </View>
                </View>

                <View style={styles.requestDivider} />

                <View style={styles.requestInfoRow}>
                  <View style={styles.requestInfoItem}>
                    <Ionicons
                      name="hourglass-outline"
                      size={15}
                      color={COLORS.muted}
                    />
                    <Text style={styles.requestDate}>
                      {leave.total_days} day
                      {leave.total_days === 1 ? '' : 's'}
                    </Text>
                  </View>

                  <View style={styles.requestInfoItem}>
                    <Ionicons
                      name="time-outline"
                      size={15}
                      color={COLORS.muted}
                    />
                    <Text style={styles.requestDate}>
                      {leave.leave_type
                        ? String(leave.leave_type).replace('_', ' ')
                        : 'Full Day'}
                    </Text>
                  </View>
                </View>

                {!!leave.reason && (
                  <View style={styles.reasonContainer}>
                    <Text style={styles.reasonLabel}>Reason</Text>
                    <Text
                      style={styles.requestReason}
                      numberOfLines={3}
                    >
                      {leave.reason}
                    </Text>
                  </View>
                )}

                <Text style={styles.requestMeta}>
                  Submitted:{' '}
                  {new Date(leave.created_at).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>

                {status === 'APPROVED' && leave.approved_at && (
                  <View style={styles.approvalInfo}>
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={COLORS.green}
                    />
                    <Text style={styles.approvalText}>
                      Approved:{' '}
                      {new Date(
                        leave.approved_at,
                      ).toLocaleDateString('en-IN')}
                    </Text>
                  </View>
                )}

                {status === 'REJECTED' &&
                  leave.rejection_reason && (
                    <View style={styles.rejectionInfo}>
                      <Ionicons
                        name="alert-circle"
                        size={15}
                        color={COLORS.red}
                      />
                      <Text style={styles.rejectionText}>
                        Rejected: {leave.rejection_reason}
                      </Text>
                    </View>
                  )}

                {cancellable && (
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setCancelTarget(leave)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={17}
                      color={COLORS.red}
                    />
                    <Text style={styles.cancelBtnText}>
                      Cancel Leave
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <CancelLeaveModal
        visible={!!cancelTarget}
        leave={cancelTarget}
        employeeId={employeeId}
        onClose={() => setCancelTarget(null)}
        onSuccess={() => {
          setCancelTarget(null);
          handleRefresh();
        }}
      />
    </>
  );
}

/* ============================================================
   LEAVE BALANCE CARD
============================================================ */

function LeaveBalanceCard({
  balance,
  submittedRemaining,
}: {
  balance: LeaveBalance | null;
  submittedRemaining: number | null;
}) {
  const remaining = getRemainingLeaveBalance(
    balance,
    submittedRemaining,
  );

  const openingBalance = toFiniteNumber(balance?.opening_balance);
  const monthlyAllocation = toFiniteNumber(
    balance?.monthly_allocation,
  );
  const allocatedBalance = toFiniteNumber(
    balance?.allocated_balance,
  );
  const used = toFiniteNumber(balance?.leave_used);

  const hasImmediateValue = submittedRemaining !== null;

  const stats = [
    {
      label: 'Opening',
      value: openingBalance,
      icon: 'wallet-outline' as const,
    },
    {
      label: 'Monthly',
      value: monthlyAllocation,
      icon: 'calendar-outline' as const,
    },
    {
      label: 'Allocated',
      value: allocatedBalance,
      icon: 'layers-outline' as const,
    },
  ];

  return (
    <View style={styles.balanceCard}>
      <View style={styles.balanceHeader}>
        <View style={styles.balanceIcon}>
          <Ionicons
            name="wallet-outline"
            size={24}
            color={COLORS.primary}
          />
        </View>

        <View style={styles.balanceHeaderText}>
          <Text style={styles.balanceTitle}>Leave Balance</Text>
          <Text style={styles.balanceSubtitle}>
            {hasImmediateValue
              ? 'Updated from your latest request'
              : 'Your current leave entitlement'}
          </Text>
        </View>

        <View style={styles.balanceHeaderBadge}>
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color={COLORS.secondary}
          />
        </View>
      </View>

      <View style={styles.balanceStats}>
        {stats.map((stat, index) => (
          <React.Fragment key={stat.label}>
            <View style={styles.balanceStat}>
              <Ionicons
                name={stat.icon}
                size={17}
                color={COLORS.secondary}
              />
              <Text style={styles.balanceValue}>
                {stat.value === null
                  ? '—'
                  : formatBalanceDays(stat.value)}
              </Text>
              <Text style={styles.balanceLabel}>
                {stat.label}
              </Text>
            </View>

            {index !== stats.length - 1 && (
              <View style={styles.balanceDivider} />
            )}
          </React.Fragment>
        ))}
      </View>

      <View style={styles.balanceBottom}>
        <View style={styles.balanceBottomItem}>
          <View style={styles.usedIcon}>
            <Ionicons
              name="calendar-clear-outline"
              size={19}
              color={COLORS.red}
            />
          </View>
          <View>
            <Text style={styles.balanceBottomLabel}>Used</Text>
            <Text style={styles.balanceBottomValue}>
              {formatBalanceDays(used)}
            </Text>
          </View>
        </View>

        <View style={styles.balanceBottomDivider} />

        <View style={styles.balanceBottomItem}>
          <View style={styles.remainingIcon}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={COLORS.green}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.balanceBottomLabel}>Remaining</Text>
            <Text style={styles.balanceRemainingValue}>
              {formatBalanceDays(remaining)}
            </Text>
          </View>
        </View>
      </View>

      {hasImmediateValue && remaining !== null && (
        <View style={styles.balanceNotice}>
          <Ionicons
            name="information-circle-outline"
            size={15}
            color={COLORS.secondary}
          />
          <Text style={styles.balanceNoticeText}>
            Remaining after this request: {formatBalanceDays(remaining)}
          </Text>
        </View>
      )}

      {remaining === null && (
        <Text style={styles.balanceUnavailable}>
          Balance is not available yet. Pull to refresh after your
          account is synced.
        </Text>
      )}
    </View>
  );
}

/* ============================================================
   NEW LEAVE
============================================================ */

function NewLeaveView({
  onSubmitted,
}: {
  onSubmitted: (remainingAfterApproval: number | null) => void;
}) {
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [leaveType, setLeaveType] =
    useState<LeaveType>('FULL_DAY');

  const [halfDayPeriod, setHalfDayPeriod] =
    useState<'FIRST_HALF' | 'SECOND_HALF' | null>(null);

  const [fromDate, setFromDate] = useState<Date>(getToday());
  const [toDate, setToDate] = useState<Date>(getToday());
  const [reason, setReason] = useState('');

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calendarTarget, setCalendarTarget] =
    useState<CalendarTarget>(null);

  const { mutateAsync, isPending } = useCreateLeaveRequest();

  const singleDay = isSingleDayLeave(leaveType);

  const openCalendar = (target: 'from' | 'to') => {
    setCalendarTarget(target);
    setCalendarVisible(true);
  };

  const closeCalendar = () => {
    setCalendarVisible(false);
    setCalendarTarget(null);
  };

  const handleTypeChange = (type: LeaveType) => {
    setLeaveType(type);

    if (type !== 'HALF_DAY') {
      setHalfDayPeriod(null);
    }

    if (isSingleDayLeave(type)) {
      setToDate(fromDate);
    }
  };

  const handleCalendarDateSelect = (dateString: string) => {
    const selectedDate = dateStringToDate(dateString);

    if (calendarTarget === 'from') {
      setFromDate(selectedDate);

      if (singleDay) {
        setToDate(selectedDate);
      } else if (isDateBefore(toDate, selectedDate)) {
        setToDate(selectedDate);
      }

      closeCalendar();
      return;
    }

    if (calendarTarget === 'to') {
      if (isDateBefore(selectedDate, fromDate)) {
        Toast.show({
          type: 'error',
          text1: 'Invalid Date',
          text2: 'To Date cannot be before From Date.',
        });
        return;
      }

      setToDate(selectedDate);
      closeCalendar();
    }
  };

  const getMarkedDates = () => {
    const marked: any = {};

    const from = toDateString(fromDate);
    const to = toDateString(toDate);
    const today = toDateString(getToday());

    marked[today] = {
      marked: true,
      dotColor: COLORS.primary,
    };

    if (singleDay || from === to) {
      marked[from] = {
        selected: true,
        selectedColor: COLORS.primary,
        selectedTextColor: '#ffffff',
      };

      return marked;
    }

    marked[from] = {
      selected: true,
      startingDay: true,
      selectedColor: COLORS.primary,
      selectedTextColor: '#ffffff',
    };

    marked[to] = {
      selected: true,
      endingDay: true,
      selectedColor: COLORS.primary,
      selectedTextColor: '#ffffff',
    };

    return marked;
  };

  const getMinimumDate = () => {
    if (calendarTarget === 'to') {
      return toDateString(fromDate);
    }

    return toDateString(getToday());
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Reason is required.',
      });
      return;
    }

    if (leaveType === 'HALF_DAY' && !halfDayPeriod) {
      Toast.show({
        type: 'error',
        text1: 'Half Day Period Required',
        text2: 'Please select First Half or Second Half.',
      });
      return;
    }

    if (!singleDay && isDateBefore(toDate, fromDate)) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Dates',
        text2: 'End date must be on or after the start date.',
      });
      return;
    }

    const userId = user?.employee_id || user?.id;

    if (!userId) {
      Toast.show({
        type: 'error',
        text1: 'Authentication Error',
        text2: 'User ID not found. Please login again.',
      });
      return;
    }

    try {
      const basePayload = {
        userId: String(userId),
        from_date: toDateString(fromDate),
        to_date: toDateString(singleDay ? fromDate : toDate),
        reason: reason.trim(),
      };

      let payload: CreateLeaveRequestPayload;

      if (leaveType === 'HALF_DAY') {
        if (!halfDayPeriod) return;

        payload = {
          ...basePayload,
          leave_type: 'HALF_DAY',
          half_day_period: halfDayPeriod,
        };
      } else {
        payload = {
          ...basePayload,
          leave_type: leaveType,
        };
      }

      const response = await mutateAsync(payload);

      const remainingAfterApproval = toFiniteNumber(
        response?.balance?.remaining_after_approval,
      );

      Toast.show({
        type: 'success',
        text1: 'Leave Submitted',
        text2:
          remainingAfterApproval === null
            ? 'Your leave request has been sent for approval.'
            : `Request sent. Remaining after this request: ${formatBalanceDays(remainingAfterApproval)}.`,
      });

      const today = getToday();

      setReason('');
      setFromDate(today);
      setToDate(today);
      setLeaveType('FULL_DAY');
      setHalfDayPeriod(null);

      onSubmitted(remainingAfterApproval);
    } catch (error: any) {
      console.error('Leave submit error:', error);

      Toast.show({
        type: 'error',
        text1: 'Submission Failed',
        text2: getApiErrorMessage(error),
      });
    }
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.formScroll, { paddingBottom: insets.bottom + 120 }]} 
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formIntro}>
          <View style={styles.formIntroIcon}>
            <Ionicons
              name="create-outline"
              size={23}
              color={COLORS.primary}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.formHeading}>Apply for Leave</Text>
            <Text style={styles.subtitle}>
              Fill in the details to submit your leave request.
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <View style={styles.formSectionHeading}>
            <Ionicons
              name="options-outline"
              size={19}
              color={COLORS.primary}
            />
            <Text style={styles.formSectionTitle}>Leave Type</Text>
          </View>

          <View style={styles.typeGrid}>
            {LEAVE_TYPES.map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.typeChip,
                  leaveType === type.value && styles.typeChipActive,
                ]}
                onPress={() => handleTypeChange(type.value)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={
                    type.value === 'HALF_DAY'
                      ? 'time-outline'
                      : type.value === 'FULL_DAY'
                        ? 'sunny-outline'
                        : 'calendar-outline'
                  }
                  size={17}
                  color={
                    leaveType === type.value
                      ? COLORS.white
                      : COLORS.secondary
                  }
                />

                <Text
                  style={[
                    styles.typeChipText,
                    leaveType === type.value &&
                    styles.typeChipTextActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {leaveType === 'HALF_DAY' && (
            <View style={styles.halfDayContainer}>
              <Text style={styles.label}>
                Select Half Day Period *
              </Text>

              <View style={styles.typeGrid}>
                {([
                  { label: 'First Half', value: 'FIRST_HALF' },
                  { label: 'Second Half', value: 'SECOND_HALF' },
                ] as const).map((period) => (
                  <TouchableOpacity
                    key={period.value}
                    style={[
                      styles.typeChip,
                      halfDayPeriod === period.value &&
                      styles.typeChipActive,
                    ]}
                    onPress={() => setHalfDayPeriod(period.value)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: halfDayPeriod === period.value,
                    }}
                  >
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={
                        halfDayPeriod === period.value
                          ? COLORS.white
                          : COLORS.secondary
                      }
                    />

                    <Text
                      style={[
                        styles.typeChipText,
                        halfDayPeriod === period.value &&
                        styles.typeChipTextActive,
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

        <View style={styles.formCard}>
          <View style={styles.formSectionHeading}>
            <Ionicons
              name="calendar-outline"
              size={19}
              color={COLORS.primary}
            />
            <Text style={styles.formSectionTitle}>Leave Dates</Text>
          </View>

          <Text style={styles.label}>
            {singleDay ? 'Select Date' : 'From Date'}
          </Text>

          <TouchableOpacity
            style={styles.dateSelector}
            activeOpacity={0.8}
            onPress={() => openCalendar('from')}
          >
            <View style={styles.dateSelectorLeft}>
              <View style={styles.calendarIconContainer}>
                <Ionicons
                  name="calendar-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.dateSmallLabel}>
                  {singleDay ? 'Leave Date' : 'Start Date'}
                </Text>
                <Text style={styles.dateText}>
                  {formatDateToDisplay(fromDate)}
                </Text>
              </View>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.secondary}
            />
          </TouchableOpacity>

          {!singleDay && (
            <>
              <Text style={styles.label}>To Date</Text>

              <TouchableOpacity
                style={styles.dateSelector}
                activeOpacity={0.8}
                onPress={() => openCalendar('to')}
              >
                <View style={styles.dateSelectorLeft}>
                  <View style={styles.calendarIconContainer}>
                    <Ionicons
                      name="calendar-outline"
                      size={22}
                      color={COLORS.secondary}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.dateSmallLabel}>End Date</Text>
                    <Text style={styles.dateText}>
                      {formatDateToDisplay(toDate)}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </>
          )}

          <View style={styles.dateSummary}>
            <View style={styles.dateSummaryIcon}>
              <Ionicons
                name="checkmark-circle"
                size={21}
                color={COLORS.green}
              />
            </View>

            <View style={styles.dateSummaryContent}>
              <Text style={styles.dateSummaryTitle}>
                Selected Leave Period
              </Text>
              <Text style={styles.dateSummaryText}>
                {singleDay
                  ? formatDateToDisplay(fromDate)
                  : `${formatDateToDisplay(fromDate)} - ${formatDateToDisplay(toDate)}`}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.formCard}>
          <View style={styles.formSectionHeading}>
            <Ionicons
              name="document-text-outline"
              size={19}
              color={COLORS.primary}
            />
            <Text style={styles.formSectionTitle}>
              Reason for Leave
            </Text>
          </View>

          <Text style={styles.label}>Reason *</Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Please explain the reason for your leave..."
            placeholderTextColor={COLORS.muted}
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <View style={styles.inputHint}>
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={COLORS.muted}
            />
            <Text style={styles.inputHintText}>
              Please provide a clear reason for your request.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            isPending && styles.disabledBtn,
          ]}
          onPress={handleSubmit}
          disabled={isPending}
          activeOpacity={0.85}
        >
          {isPending ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Ionicons
                name="send-outline"
                size={19}
                color="#ffffff"
              />
              <Text style={styles.btnText}>
                Submit Leave Request
              </Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color="#ffffff"
              />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Calendar Modal */}

      <Modal
        visible={calendarVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={closeCalendar}
      >
        <View style={styles.calendarModalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.calendarModalHeader}>
              <View style={styles.calendarHeadingIcon}>
                <Ionicons
                  name="calendar"
                  size={22}
                  color={COLORS.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.calendarModalTitle}>
                  {calendarTarget === 'to'
                    ? 'Select To Date'
                    : singleDay
                      ? 'Select Leave Date'
                      : 'Select From Date'}
                </Text>

                <Text style={styles.calendarModalSubtitle}>
                  {calendarTarget === 'to'
                    ? 'Choose the end date'
                    : 'Choose the start date'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeCalendar}
                style={styles.closeButton}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <Calendar
              current={
                calendarTarget === 'to'
                  ? toDateString(toDate)
                  : toDateString(fromDate)
              }
              minDate={getMinimumDate()}
              markedDates={getMarkedDates()}
              onDayPress={(day) =>
                handleCalendarDateSelect(day.dateString)
              }
              enableSwipeMonths
              hideExtraDays={false}
              firstDay={1}
              markingType="period"
              theme={{
                backgroundColor: '#ffffff',
                calendarBackground: '#ffffff',
                textSectionTitleColor: COLORS.muted,
                selectedDayBackgroundColor: COLORS.primary,
                selectedDayTextColor: '#ffffff',
                todayTextColor: COLORS.primary,
                dayTextColor: COLORS.secondary,
                textDisabledColor: '#CBD5E1',
                arrowColor: COLORS.primary,
                monthTextColor: COLORS.secondary,
                textMonthFontWeight: '800',
                textDayFontWeight: '500',
                textDayHeaderFontWeight: '700',
                textDayFontSize: 14,
                textMonthFontSize: 17,
                textDayHeaderFontSize: 12,
              }}
              style={styles.calendar}
            />

            <TouchableOpacity
              style={styles.calendarCancelBtn}
              onPress={closeCalendar}
              activeOpacity={0.8}
            >
              <Text style={styles.calendarCancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

/* ============================================================
   MAIN STYLES
============================================================ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  /* Header */

  headerArea: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'web' ? 28 : 52,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 22,
    borderBottomColor: COLORS.border,
  },

  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },

  headerTextContainer: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 26,
    fontWeight: '600',
    color: COLORS.secondary,
    letterSpacing: 0.2,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
    fontWeight: '500',
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EAD4C8',
  },

  subTabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.navySoft,
    borderRadius: 13,
    padding: 5,
    marginBottom: 16,
    gap: 5,
  },

  subTab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },

  subTabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.17,
    shadowRadius: 5,
    elevation: 2,
  },

  subTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  subTabTextActive: {
    color: COLORS.white,
  },

  /* Loading / Empty */

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '500',
  },

  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 45,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    color: COLORS.secondary,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 21,
  },

  retryBtn: {
    marginTop: 18,
    paddingHorizontal: 25,
    paddingVertical: 11,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  retryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },

  /* List */

  listArea: {
    flex: 1,
    paddingHorizontal: 24,
  },

  listContent: {
    paddingTop: 18,
    paddingBottom: 50,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '109%',
    marginTop: 10,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  countBadge: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countBadgeText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  filterContainer: {
    marginBottom: 16,
    marginHorizontal: 0,
  },

  filterContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },

  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },

  filterChipTextActive: {
    color: COLORS.white,
  },

  /* Balance Card */

  balanceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 20,
    marginBottom: 23,
    width: '100%',       // Increase width
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOpacity: 0.06,
    shadowRadius: 9,
    elevation: 1,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  balanceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brownLight,
  },

  balanceHeaderText: {
    flex: 1,
    marginLeft: 12,
  },

  balanceTitle: {
    color: COLORS.secondary,
    fontSize: 16,
    fontWeight: '800',
  },

  balanceSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },

  balanceHeaderBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  balanceStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingBottom: 17,
  },

  balanceStat: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },

  balanceValue: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },

  balanceLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  balanceDivider: {
    width: 1,
    height: 42,
    backgroundColor: COLORS.border,
  },

  balanceBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.navySoft,
    padding: 13,
    borderRadius: 13,
  },

  balanceBottomItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  usedIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  remainingIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  balanceBottomDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#D7DDE9',
    marginHorizontal: 10,
  },

  balanceBottomLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  balanceBottomValue: {
    color: COLORS.red,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 3,
  },

  balanceRemainingValue: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 3,
  },

  balanceNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  balanceNoticeText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '600',
  },

  balanceUnavailable: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 12,
  },

  /* Request Card */
  requestCard: {
    backgroundColor: COLORS.white,
    padding: 20,
    width: '100%',
    borderRadius: 16,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 7,
    elevation: 1,
  },
  requestCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  requestList: {
    width: '100%',
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  requestIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  requestHeaderText: {
    flex: 1,
    minWidth: 0,
  },

  requestHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  requestType: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    flexShrink: 1,
  },

  requestDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },

  requestInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
  },

  requestInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  requestDate: {
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  reasonContainer: {
    backgroundColor: COLORS.background,
    padding: 11,
    borderRadius: 10,
    marginTop: 13,
  },

  reasonLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 5,
  },

  requestReason: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },

  requestMeta: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 13,
  },

  pill: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },

  pillText: {
    fontSize: 9,
    fontWeight: '800',
  },

  approvalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 5,
  },

  approvalText: {
    fontSize: 11,
    color: COLORS.green,
    fontWeight: '600',
  },

  rejectionInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 5,
  },

  rejectionText: {
    fontSize: 11,
    color: COLORS.red,
    flex: 1,
    lineHeight: 17,
  },

  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 13,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 6,
  },

  cancelBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.red,
  },

  /* Form */

  formScroll: {
    paddingHorizontal: 20,
    paddingTop: 17,
    paddingBottom: 50,
  },

  formIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },

  formIntroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  formHeading: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '800',
  },

  subtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 17,
  },

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 7,
    elevation: 1,
  },

  formSectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  formSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.secondary,
    marginBottom: 10,
    marginTop: 3,
  },

  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },

  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  typeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  typeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  typeChipTextActive: {
    color: COLORS.white,
  },

  halfDayContainer: {
    marginTop: 8,
  },

  dateSelector: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 13,
    minHeight: 68,
    marginBottom: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dateSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },

  calendarIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.brownLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  dateSmallLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
    marginBottom: 4,
  },

  dateText: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '800',
  },

  dateSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#C8EBD6',
    borderRadius: 12,
    padding: 12,
    marginTop: 1,
  },

  dateSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },

  dateSummaryContent: {
    marginLeft: 11,
    flex: 1,
  },

  dateSummaryTitle: {
    fontSize: 10,
    color: COLORS.green,
    fontWeight: '800',
    marginBottom: 4,
  },

  dateSummaryText: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '700',
  },

  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 13,
    color: COLORS.secondary,
    marginBottom: 10,
  },

  textArea: {
    minHeight: 115,
    textAlignVertical: 'top',
  },

  inputHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  inputHintText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
  },

  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexDirection: 'row',
    gap: 9,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
    elevation: 2,
  },

  disabledBtn: {
    opacity: 0.55,
  },

  btnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  /* Calendar Modal */

  calendarModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 26, 75, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },

  calendarModal: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },

  calendarModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 18,
    paddingTop: 19,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  calendarHeadingIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  calendarModalSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  calendar: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },

  calendarCancelBtn: {
    marginHorizontal: 18,
    marginBottom: 18,
    height: 45,
    borderRadius: 11,
    backgroundColor: COLORS.navySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },

  calendarCancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
  },
});

/* ============================================================
   CANCEL MODAL STYLES
============================================================ */

const cancelStyles = StyleSheet.create({
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 5,
  },

  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.red,
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,26,75,0.55)',
    justifyContent: 'flex-end',
  },

  modal: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    maxHeight: '90%',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },

  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  subtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  closeBtn: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  detailsCard: {
    backgroundColor: COLORS.navySoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  detailsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 11,
    marginBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  detailsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },

  detailLabel: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },

  detailValue: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
  },

  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.amberLight,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 11,
    padding: 11,
    marginBottom: 17,
    gap: 8,
  },

  confirmText: {
    flex: 1,
    fontSize: 11,
    color: '#92400E',
    lineHeight: 18,
  },

  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.secondary,
    marginBottom: 10,
  },

  reasonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },

  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  reasonChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  periodChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },

  reasonChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  reasonChipTextActive: {
    color: COLORS.white,
  },

  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 13,
    color: COLORS.secondary,
    marginBottom: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 8,
  },

  keepBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  keepBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  confirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },

  confirmBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },

  disabledBtn: {
    opacity: 0.5,
  },
});
