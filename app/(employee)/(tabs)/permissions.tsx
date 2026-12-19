import {
  MONTHLY_PERMISSION_LIMIT,
  PERMISSION_STATUS_COLORS,
  PermissionStatus,
  permissionTypeLabel,
} from '@/constants/permission';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { Calendar } from 'react-native-calendars';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import {
  useCreatePermissionRequest,
  usePermissionRequests,
} from '@/hooks/useEmployeeApi';

import { getApiErrorMessage } from '@/api/axios';
import { useAuthStore } from '@/store/authStore';

type SubTab = 'my' | 'new';
type TimeTarget = 'from' | 'to' | null;

const COLORS = {
  primary: '#8E040B',
  primaryLight: '#FBEAEC',
  secondary: '#283442',
  background: '#F5F6F8',
  white: '#FFFFFF',
  text: '#283442',
  muted: '#87919C',
  border: '#E8EBEF',
  light: '#F1F3F5',
  green: '#15966A',
  greenLight: '#E9F7F0',
  red: '#DC2626',
  orange: '#D97706',
  orangeLight: '#FFF7E8',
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

function formatTimeDisplay(value: string) {
  if (!value) return '';

  const [hours, minutes] = value.split(':').map(Number);
  const d = new Date();

  d.setHours(hours, minutes, 0, 0);

  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTime(value: string) {
  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function combineDateAndTime(date: Date, time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(date);

  combined.setHours(hours, minutes, 0, 0);

  return combined;
}

/* ============================================================
   MAIN SCREEN
============================================================ */

export default function PermissionsScreen() {
  const [subTab, setSubTab] = useState<SubTab>('my');
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    type?: string | string[];
    reasonRequired?: string | string[];
  }>();

  const typeParam = Array.isArray(params.type)
    ? params.type[0]
    : params.type;

  const reasonRequiredParam = Array.isArray(params.reasonRequired)
    ? params.reasonRequired[0]
    : params.reasonRequired;

  const isEarlyGoingRequest =
    typeParam === 'EARLY_GOING' &&
    reasonRequiredParam === 'true';

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* HEADER */}

        <View style={[styles.headerArea, { paddingTop: insets.top + 20 }]}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerTitleIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={23}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.headerTitleContent}>
              <Text style={styles.pageTitle}>Permissions</Text>
              <Text style={styles.headerSubtitle}>
                Manage your permission requests
              </Text>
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
                name="document-text-outline"
                size={16}
                color={subTab === 'my' ? COLORS.white : COLORS.muted}
              />

              <Text
                style={[
                  styles.subTabText,
                  subTab === 'my' && styles.subTabTextActive,
                ]}
              >
                My Permissions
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
                size={17}
                color={subTab === 'new' ? COLORS.white : COLORS.muted}
              />

              <Text
                style={[
                  styles.subTabText,
                  subTab === 'new' && styles.subTabTextActive,
                ]}
              >
                New Request
              </Text>
            </TouchableOpacity>
          </View>

          {subTab === 'new' && isEarlyGoingRequest && (
            <View style={styles.earlyGoingBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={22}
                color={COLORS.orange}
              />

              <View style={{ flex: 1 }}>
                <Text style={styles.earlyGoingTitle}>
                  Early Going Request
                </Text>
                <Text style={styles.earlyGoingText}>
                  Select your leaving time and provide a reason.
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* CONTENT */}

        {subTab === 'my' ? (
          <MyPermissionsView />
        ) : (
          <NewPermissionView
            onSubmitted={() => setSubTab('my')}
            isEarlyGoingRequest={isEarlyGoingRequest}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ============================================================
   MY PERMISSIONS
============================================================ */

function MyPermissionsView() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [statusFilter, setStatusFilter] =
    useState<PermissionStatus | 'ALL'>('ALL');

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = usePermissionRequests({
    status: statusFilter,
  });

  const requests = data?.requests || [];

  const navigateToDetails = (permissionId: string) => {
    try {
      router.push({
        pathname: '/permission-details/[id]',
        params: { id: permissionId },
      });
    } catch (error) {
      console.error('Navigation error:', error);

      Toast.show({
        type: 'error',
        text1: 'Navigation Error',
        text2: 'Could not open permission details.',
      });
    }
  };

  if (isLoading && requests.length === 0) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={48}
          color={COLORS.red}
        />

        <Text style={styles.emptyText}>
          Couldn't load your permissions.
        </Text>

        <TouchableOpacity
          onPress={() => refetch()}
          style={styles.retryBtn}
        >
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.listArea}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 35 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={!!isRefetching}
          onRefresh={() => refetch()}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* SUMMARY */}

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons
              name="document-text-outline"
              size={21}
              color={COLORS.primary}
            />
          </View>
          <Text style={styles.summaryNumber}>
            {requests.length}
          </Text>
          <Text style={styles.summaryLabel}>Requests</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={[styles.summaryIcon, styles.approvedIcon]}>
            <Ionicons
              name="checkmark-circle-outline"
              size={21}
              color={COLORS.green}
            />
          </View>
          <Text style={styles.summaryNumber}>
            {requests.filter(
              (item: any) => item.permission?.status === 'APPROVED',
            ).length}
          </Text>
          <Text style={styles.summaryLabel}>Approved</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={[styles.summaryIcon, styles.pendingIcon]}>
            <Ionicons
              name="time-outline"
              size={21}
              color={COLORS.orange}
            />
          </View>
          <Text style={styles.summaryNumber}>
            {requests.filter(
              (item: any) => item.permission?.status === 'PENDING',
            ).length}
          </Text>
          <Text style={styles.summaryLabel}>Pending</Text>
        </View>
      </View>

      {/* SECTION HEADER */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Recent Requests</Text>
          <Text style={styles.sectionSubtitle}>
            Track your permission history
          </Text>
        </View>

        <View style={styles.requestCount}>
          <Text style={styles.requestCountText}>
            {requests.length} Total
          </Text>
        </View>
      </View>

      {/* FILTERS */}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map(
          (status) => (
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
                {status === 'ALL' ? 'All Requests' : status}
              </Text>
            </TouchableOpacity>
          ),
        )}
      </ScrollView>

      {/* EMPTY */}

      {requests.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="document-text-outline"
              size={34}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            No Permissions Found
          </Text>

          <Text style={styles.emptyText}>
            {statusFilter === 'ALL'
              ? "You haven't requested any permission yet."
              : `No ${statusFilter.toLowerCase()} permissions found.`}
          </Text>
        </View>
      ) : (
        requests.map((item: any) => {
          const permission = item.permission;

          const status: PermissionStatus =
            permission.status || 'PENDING';

          const colors =
            PERMISSION_STATUS_COLORS[status] ||
            PERMISSION_STATUS_COLORS.PENDING;

          return (
            <TouchableOpacity
              key={permission.id}
              style={styles.requestCard}
              activeOpacity={0.85}
              onPress={() => navigateToDetails(permission.id)}
            >
              <View style={styles.requestCardHeader}>
                <View style={styles.requestTypeContainer}>
                  <View style={styles.requestTypeIcon}>
                    <Ionicons
                      name="log-out-outline"
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.requestType}>
                      {permissionTypeLabel(permission.type)}
                    </Text>

                    <Text style={styles.requestMeta}>
                      Submitted:{' '}
                      {new Date(permission.created_at).toLocaleString(
                        'en-IN',
                        {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        },
                      )}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.pill,
                    { backgroundColor: colors.bg },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: colors.text },
                    ]}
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

              <View style={styles.requestDateContainer}>
                <View style={styles.dateInfoItem}>
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={COLORS.muted}
                  />
                  <Text style={styles.requestDate}>
                    {formatDateTime(permission.requested_from)}
                  </Text>
                </View>

                <View style={styles.dateInfoItem}>
                  <Ionicons
                    name="time-outline"
                    size={16}
                    color={COLORS.muted}
                  />
                  <Text style={styles.requestDate}>
                    {formatDateTime(permission.requested_to)}
                  </Text>
                </View>
              </View>

              {!!permission.requested_minutes && (
                <View style={styles.durationBadge}>
                  <Ionicons
                    name="hourglass-outline"
                    size={13}
                    color={COLORS.primary}
                  />
                  <Text style={styles.durationText}>
                    {permission.requested_minutes} minutes
                  </Text>
                </View>
              )}

              {!!permission.reason && (
                <View style={styles.reasonContainer}>
                  <Text style={styles.reasonLabel}>REASON</Text>
                  <Text
                    style={styles.requestReason}
                    numberOfLines={3}
                  >
                    {permission.reason}
                  </Text>
                </View>
              )}

              {status === 'APPROVED' &&
                permission.approved_from &&
                permission.approved_to && (
                  <View style={styles.approvalInfo}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.green}
                    />
                    <Text style={styles.approvalText}>
                      Approved:{' '}
                      {formatDateTime(permission.approved_from)} -{' '}
                      {formatDateTime(permission.approved_to)}
                    </Text>
                  </View>
                )}

              {status === 'REJECTED' &&
                !!permission.rejection_reason && (
                  <View style={styles.rejectionInfo}>
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color={COLORS.red}
                    />
                    <Text
                      style={styles.rejectionText}
                      numberOfLines={2}
                    >
                      Rejected: {permission.rejection_reason}
                    </Text>
                  </View>
                )}

              <TouchableOpacity
                style={styles.viewPassBtn}
                onPress={() => navigateToDetails(permission.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.viewPassBtnText}>
                  View Details
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

/* ============================================================
   NEW PERMISSION
============================================================ */

function NewPermissionView({
  onSubmitted,
  isEarlyGoingRequest,
}: {
  onSubmitted: () => void;
  isEarlyGoingRequest: boolean;
}) {
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState<Date>(getToday());
  const [fromTime, setFromTime] = useState('');
  const [toTime, setToTime] = useState('');
  const [reason, setReason] = useState('');

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [timeTarget, setTimeTarget] = useState<TimeTarget>(null);

  const { mutateAsync, isPending } =
    useCreatePermissionRequest();

  const handleCalendarDateSelect = (dateString: string) => {
    setDate(dateStringToDate(dateString));
    setCalendarVisible(false);
  };

  const handleNativeTimeChange = (
    event: any,
    selectedDate?: Date,
  ) => {
    setTimeTarget(null);

    if (!selectedDate) return;

    const hours = selectedDate
      .getHours()
      .toString()
      .padStart(2, '0');

    const minutes = selectedDate
      .getMinutes()
      .toString()
      .padStart(2, '0');

    const value = `${hours}:${minutes}`;

    if (timeTarget === 'from') setFromTime(value);
    if (timeTarget === 'to') setToTime(value);
  };

  const handleWebTimeChange = (
    target: 'from' | 'to',
    value: string,
  ) => {
    if (target === 'from') setFromTime(value);
    if (target === 'to') setToTime(value);
  };

  const handleSubmit = async () => {
    if (isEarlyGoingRequest && !reason.trim()) {
      Alert.alert(
        'Reason required',
        'Please provide a reason for leaving before shift end.',
      );
      return;
    }

    if (!fromTime || !toTime) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Please select a from and to time.',
      });
      return;
    }

    if (!reason.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Reason is required.',
      });
      return;
    }

    const requestedFrom = combineDateAndTime(date, fromTime);
    const requestedTo = combineDateAndTime(date, toTime);

    if (requestedFrom.getTime() >= requestedTo.getTime()) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Time Range',
        text2: 'From time must be before to time.',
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
      await mutateAsync({
        userId,
        requested_from: requestedFrom.toISOString(),
        requested_to: requestedTo.toISOString(),
        reason: reason.trim(),
      });

      Toast.show({
        type: 'success',
        text1: isEarlyGoingRequest
          ? 'Early Going Requested'
          : 'Permission Requested',
        text2: 'Your permission request has been sent for approval.',
      });

      setDate(getToday());
      setFromTime('');
      setToTime('');
      setReason('');

      onSubmitted();
    } catch (error: any) {
      console.error('Permission submit error:', error);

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
        style={styles.formArea}
        contentContainerStyle={[styles.formScroll, { paddingBottom: insets.bottom + 45 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* EARLY GOING */}

        {isEarlyGoingRequest && (
          <View style={styles.earlyGoingFormCard}>
            <Ionicons
              name="alert-circle-outline"
              size={24}
              color={COLORS.orange}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.earlyGoingFormTitle}>
                Early Going
              </Text>
              <Text style={styles.earlyGoingFormText}>
                Select your expected leaving time and provide a reason.
                The reason is required.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.formHeading}>
          <Text style={styles.formHeadingTitle}>
            {isEarlyGoingRequest
              ? 'Early Going Details'
              : 'Request Details'}
          </Text>

          <Text style={styles.subtitle}>
            {isEarlyGoingRequest
              ? 'Request to leave before your scheduled shift end time.'
              : `Request time off within your shift. Up to ${MONTHLY_PERMISSION_LIMIT} permissions are allowed per month.`}
          </Text>
        </View>

        {/* DATE */}

        <View style={styles.formSection}>
          <Text style={styles.label}>Permission Date</Text>

          <TouchableOpacity
            style={styles.dateSelector}
            activeOpacity={0.8}
            onPress={() => setCalendarVisible(true)}
          >
            <View style={styles.fieldIcon}>
              <Ionicons
                name="calendar-outline"
                size={21}
                color={COLORS.primary}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.dateSmallLabel}>
                SELECTED DATE
              </Text>
              <Text style={styles.dateText}>
                {formatDateToDisplay(date)}
              </Text>
            </View>

            <Ionicons
              name="chevron-down"
              size={20}
              color={COLORS.muted}
            />
          </TouchableOpacity>
        </View>

        {/* FROM TIME */}

        <View style={styles.formSection}>
          <Text style={styles.label}>From Time</Text>

          {Platform.OS === 'web' ? (
            <View style={styles.webTimeContainer}>
              <Ionicons
                name="time-outline"
                size={20}
                color={COLORS.primary}
              />

              {/* @ts-ignore - web only */}
              <input
                type="time"
                value={fromTime}
                onChange={(e: any) =>
                  handleWebTimeChange('from', e.target.value)
                }
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: 15,
                  padding: 14,
                  backgroundColor: 'transparent',
                  color: COLORS.secondary,
                }}
              />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.timeSelector}
              onPress={() => setTimeTarget('from')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="time-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text
                style={[
                  styles.timeText,
                  !fromTime && styles.timePlaceholder,
                ]}
              >
                {fromTime
                  ? formatTimeDisplay(fromTime)
                  : 'Select from time'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={19}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* TO TIME */}

        <View style={styles.formSection}>
          <Text style={styles.label}>To Time</Text>

          {Platform.OS === 'web' ? (
            <View style={styles.webTimeContainer}>
              <Ionicons
                name="time-outline"
                size={20}
                color={COLORS.primary}
              />

              {/* @ts-ignore - web only */}
              <input
                type="time"
                value={toTime}
                onChange={(e: any) =>
                  handleWebTimeChange('to', e.target.value)
                }
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: 15,
                  padding: 14,
                  backgroundColor: 'transparent',
                  color: COLORS.secondary,
                }}
              />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.timeSelector}
              onPress={() => setTimeTarget('to')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="time-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text
                style={[
                  styles.timeText,
                  !toTime && styles.timePlaceholder,
                ]}
              >
                {toTime
                  ? formatTimeDisplay(toTime)
                  : 'Select to time'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={19}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* SELECTED RANGE */}

        {!!fromTime && !!toTime && (
          <View style={styles.dateSummary}>
            <View style={styles.dateSummaryIcon}>
              <Ionicons
                name="checkmark-circle"
                size={21}
                color={COLORS.green}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.dateSummaryTitle}>
                Selected Time Range
              </Text>
              <Text style={styles.dateSummaryText}>
                {formatDateToDisplay(date)} ·{' '}
                {formatTimeDisplay(fromTime)} -{' '}
                {formatTimeDisplay(toTime)}
              </Text>
            </View>
          </View>
        )}

        {/* REASON */}

        <View style={styles.reasonLabelRow}>
          <Text style={styles.label}>Reason</Text>

          <Text style={styles.requiredText}>
            Required
          </Text>
        </View>

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={
            isEarlyGoingRequest
              ? 'Explain why you need to leave before shift end...'
              : 'Explain the reason for your permission...'
          }
          placeholderTextColor="#A0A9B4"
          value={reason}
          onChangeText={setReason}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* SUBMIT */}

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
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons
                name="send-outline"
                size={19}
                color={COLORS.white}
              />
              <Text style={styles.btnText}>
                {isEarlyGoingRequest
                  ? 'Submit Early Going Request'
                  : 'Submit Permission Request'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* CALENDAR MODAL */}

      <Modal
        visible={calendarVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.calendarModalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.calendarModalHeader}>
              <View>
                <Text style={styles.calendarModalTitle}>
                  Select Date
                </Text>
                <Text style={styles.calendarModalSubtitle}>
                  Choose your permission date
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setCalendarVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <Calendar
              current={toDateString(date)}
              markedDates={{
                [toDateString(date)]: {
                  selected: true,
                  selectedColor: COLORS.primary,
                  selectedTextColor: COLORS.white,
                },
              }}
              onDayPress={(day) =>
                handleCalendarDateSelect(day.dateString)
              }
              enableSwipeMonths
              firstDay={1}
              theme={{
                backgroundColor: COLORS.white,
                calendarBackground: COLORS.white,
                textSectionTitleColor: COLORS.muted,
                selectedDayBackgroundColor: COLORS.primary,
                selectedDayTextColor: COLORS.white,
                todayTextColor: COLORS.primary,
                dayTextColor: COLORS.secondary,
                textDisabledColor: '#D4D9DF',
                arrowColor: COLORS.primary,
                monthTextColor: COLORS.secondary,
                textMonthFontWeight: '700',
                textDayFontWeight: '500',
                textDayHeaderFontWeight: '600',
                textDayFontSize: 14,
                textMonthFontSize: 17,
                textDayHeaderFontSize: 12,
              }}
              style={styles.calendar}
            />

            <TouchableOpacity
              style={styles.calendarCancelBtn}
              onPress={() => setCalendarVisible(false)}
            >
              <Text style={styles.calendarCancelText}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* NATIVE TIME PICKER */}

      {timeTarget && Platform.OS !== 'web' && (
        <DateTimePicker
          value={
            timeTarget === 'from'
              ? fromTime
                ? combineDateAndTime(date, fromTime)
                : new Date()
              : toTime
                ? combineDateAndTime(date, toTime)
                : new Date()
          }
          mode="time"
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleNativeTimeChange}
        />
      )}
    </>
  );
}

/* ============================================================
   STYLES
============================================================ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingBottom: 10,
  },

  /* HEADER - WHITE ROUNDED CONTAINER */

  headerArea: {
    backgroundColor: COLORS.white,
    // marginHorizontal: 16,
    // marginTop: 12,
    marginBottom: 16,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 25,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    borderBottomWidth: 2,
    borderBottomColor: '#E2E5E9',
    shadowColor: '#F8E9EA',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },

  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  headerTitleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  headerTitleContent: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '600',
    color: COLORS.secondary,
    letterSpacing: 0.2,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#F2F3F5',
    borderRadius: 13,
    padding: 4,
    gap: 5,
  },

  subTab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 5,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    borderRadius: 10,
  },

  subTabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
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

  earlyGoingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.orangeLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#F5E4C1',
  },

  earlyGoingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 3,
  },

  earlyGoingText: {
    fontSize: 12,
    color: '#A16207',
    lineHeight: 18,
  },

  /* LOADING / EMPTY */

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },

  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 25,
    paddingVertical: 11,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  retryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  /* LIST */

  listArea: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 28,
  },

  listContent: {
    paddingBottom: 35,
  },

  summaryRow: {
    flexDirection: 'row',
    gap: 13,
    marginBottom: 22,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  approvedIcon: {
    backgroundColor: COLORS.greenLight,
  },

  pendingIcon: {
    backgroundColor: COLORS.orangeLight,
  },

  summaryNumber: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  summaryLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
    marginTop: 4,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  requestCount: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },

  requestCountText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '800',
  },

  /* FILTERS */

  filterContainer: {
    marginBottom: 16,
    marginHorizontal: -2,
  },

  filterContent: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 2,
  },

  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 22,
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
    color: COLORS.secondary,
  },

  filterChipTextActive: {
    color: COLORS.white,
  },

  /* REQUEST CARD */

  requestCard: {
    backgroundColor: COLORS.white,
    padding: 17,
    borderRadius: 18,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.035,
    shadowRadius: 6,
    elevation: 1,
  },

  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  requestTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },

  requestTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  requestType: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  requestMeta: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 5,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  pillText: {
    fontSize: 9,
    fontWeight: '800',
  },

  requestDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },

  requestDateContainer: {
    gap: 10,
  },

  dateInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  requestDate: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 12,
  },

  durationText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },

  reasonContainer: {
    backgroundColor: '#F7F8FA',
    padding: 12,
    borderRadius: 10,
    marginTop: 13,
  },

  reasonLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.8,
    marginBottom: 5,
  },

  requestReason: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 19,
  },

  approvalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 12,
    backgroundColor: COLORS.greenLight,
    padding: 10,
    borderRadius: 9,
  },

  approvalText: {
    fontSize: 11,
    color: COLORS.green,
    flex: 1,
    lineHeight: 17,
  },

  rejectionInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 12,
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 9,
  },

  rejectionText: {
    fontSize: 11,
    color: COLORS.red,
    flex: 1,
    lineHeight: 17,
  },

  viewPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
  },

  viewPassBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },

  /* FORM */

  formArea: {
    paddingBottom: 55,
    flex: 1,
  },

  formScroll: {
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 45,
  },

  formHeading: {
    backgroundColor: '#F8E9EA',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },

  formHeadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.secondary,
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 19,
  },

  earlyGoingFormCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#F5E4C1',
    borderRadius: 15,
    padding: 14,
    marginBottom: 20,
  },

  earlyGoingFormTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 5,
  },

  earlyGoingFormText: {
    fontSize: 12,
    lineHeight: 19,
    color: '#A16207',
  },

  formSection: {
    marginBottom: 18,
  },

  label: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
    marginBottom: 10,
  },

  reasonLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  requiredText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },

  /* DATE */

  dateSelector: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  fieldIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  dateSmallLabel: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '800',
    marginBottom: 5,
  },

  dateText: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '800',
  },

  /* TIME */

  webTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
  },

  timeSelector: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 15,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  timeText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '700',
  },

  timePlaceholder: {
    color: '#A0A9B4',
    fontWeight: '500',
  },

  /* SELECTED RANGE */

  dateSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#D2EDDF',
    borderRadius: 14,
    padding: 13,
    marginBottom: 20,
  },

  dateSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },

  dateSummaryTitle: {
    fontSize: 11,
    color: COLORS.green,
    fontWeight: '800',
    marginBottom: 4,
  },

  dateSummaryText: {
    fontSize: 11,
    color: '#276749',
    fontWeight: '600',
    lineHeight: 17,
  },

  /* INPUT */

  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
    fontSize: 13,
    color: COLORS.secondary,
    marginBottom: 20,
  },

  textArea: {
    height: 115,
    textAlignVertical: 'top',
  },

  /* SUBMIT */

  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    flexDirection: 'row',
    gap: 9,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
    elevation: 2,
  },

  disabledBtn: {
    opacity: 0.65,
  },

  btnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  /* CALENDAR MODAL */

  calendarModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(40,52,66,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  calendarModal: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },

  calendarModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  calendarModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  calendarModalSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  calendar: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },

  calendarCancelBtn: {
    marginHorizontal: 20,
    marginBottom: 20,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F0F2F5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  calendarCancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
  },
});

