// app/(employee)/requests/index.tsx

import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';

import {
  REQUEST_TYPES,
  RequestStatus,
  RequestType,
  requestTypeLabel,
  STATUS_COLORS,
} from '@/constants/requests';

import {
  useMyAttendanceRequests,
  useSendAttendanceRequest,
  useSendEarlyGoingRequest,
} from '@/hooks/useEmployeeApi';

import { getApiErrorMessage } from '@/api/axios';
import { useAuthStore } from '@/store/authStore';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
/* ============================================================
   RESPONSIVE LAYOUT
============================================================ */

const getResponsive = (width: number) => {
  if (width <= 360) {
    return {
      padding: 12,
      top: 16,
      title: 22,
      cardPadding: 12,
      gap: 8,
      subtitle: 12,
      columns: '48%',
    };
  }

  if (width <= 480) {
    return {
      padding: 14,
      top: 18,
      title: 24,
      cardPadding: 14,
      gap: 9,
      subtitle: 13,
      columns: '48%',
    };
  }

  if (width <= 580) {
    return {
      padding: 16,
      top: 20,
      title: 25,
      cardPadding: 16,
      gap: 10,
      subtitle: 13,
      columns: '48%',
    };
  }

  if (width <= 768) {
    return {
      padding: 20,
      top: 24,
      title: 26,
      cardPadding: 18,
      gap: 12,
      subtitle: 14,
      columns: '48%',
    };
  }

  if (width <= 992) {
    return {
      padding: 22,
      top: 28,
      title: 27,
      cardPadding: 18,
      gap: 12,
      subtitle: 14,
      columns: '48%',
    };
  }

  if (width <= 1200) {
    return {
      padding: 26,
      top: 32,
      title: 28,
      cardPadding: 20,
      gap: 14,
      subtitle: 14,
      columns: '23%',
    };
  }

  if (width <= 1400) {
    return {
      padding: 30,
      top: 36,
      title: 29,
      cardPadding: 20,
      gap: 16,
      subtitle: 15,
      columns: '23%',
    };
  }

  return {
    padding: 32,
    top: 40,
    title: 30,
    cardPadding: 22,
    gap: 16,
    subtitle: 15,
    columns: '23%',
  };
};

/* ============================================================
   DATE FORMATTERS
============================================================ */

function formatRequestDate(value: string | null | undefined): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRequestDateTime(value: string | null | undefined): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type SubTab = 'my' | 'new';

/* ============================================================
   MAIN REQUEST SCREEN
============================================================ */

export default function RequestsScreen() {
  const params = useLocalSearchParams<{ tab?: string; type?: string }>();
  const { width } = useWindowDimensions();
  const layout = getResponsive(width);
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>(
    params.tab === 'new' ? 'new' : 'my'
  );

  useEffect(() => {
    if (params.tab === 'new' || params.tab === 'my') {
      setSubTab(params.tab);
    }
  }, [params.tab]);

  const validInitialType = REQUEST_TYPES.some(
    (t) => t.value === params.type
  )
    ? (params.type as RequestType)
    : undefined;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* HEADER */}

        <View
          style={[
            styles.headerArea,
            {
              paddingHorizontal: layout.padding,
              paddingTop: insets.top + 25,
            },
          ]}
        >
          <View style={styles.headingRow}>
            <View style={styles.headingContent}>
              <Text
                style={[
                  styles.pageTitle,
                  { fontSize: layout.title },
                ]}
              >
                Requests
              </Text>

              <Text style={styles.headerSubtitle}>
                Manage and track your attendance requests.
              </Text>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="document-text-outline"
                size={23}
                color="#642209"
              />
            </View>
          </View>

          {/* TABS */}

          <View style={styles.subTabBar}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.subTab,
                subTab === 'my' && styles.subTabActive,
              ]}
              onPress={() => setSubTab('my')}
            >
              <Ionicons
                name="list-outline"
                size={17}
                color={subTab === 'my' ? '#FFFFFF' : '#EAE2DD'}
              />

              <Text
                style={[
                  styles.subTabText,
                  subTab === 'my' && styles.subTabTextActive,
                ]}
              >
                My Requests
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.subTab,
                subTab === 'new' && styles.subTabActive,
              ]}
              onPress={() => setSubTab('new')}
            >
              <Ionicons
                name="add-circle-outline"
                size={17}
                color={subTab === 'new' ? '#FFFFFF' : '#EAE2DD'}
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
        </View>

        {subTab === 'my' ? (
          <MyRequestsView />
        ) : (
          <NewRequestView
            onSubmitted={() => setSubTab('my')}
            initialType={validInitialType}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ============================================================
   MY REQUESTS
============================================================ */

function MyRequestsView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const layout = getResponsive(width);

  const [statusFilter, setStatusFilter] = useState<
    'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'
  >('ALL');

  const [page, setPage] = useState(1);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useMyAttendanceRequests({
    status: statusFilter,
    page,
  });

  const requests = data?.requests || [];

  const handleLoadMore = () => {
    if (data?.pagination?.has_next_page) {
      setPage((prev) => prev + 1);
    }
  };

  const handleRefresh = () => {
    setPage(1);
    refetch();
  };

  if (isLoading && requests.length === 0) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#642209" />
        <Text style={styles.loadingText}>Loading requests...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <Ionicons
            name="alert-circle-outline"
            size={35}
            color="#DC5555"
          />
        </View>

        <Text style={styles.emptyTitle}>
          Something went wrong
        </Text>

        <Text style={styles.emptyText}>
          Couldn't load your requests. Please try again.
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

  const pendingCount = requests.filter(
    (item: any) => item.request?.status === 'PENDING'
  ).length;

  const approvedCount = requests.filter(
    (item: any) => item.request?.status === 'APPROVED'
  ).length;

  const rejectedCount = requests.filter(
    (item: any) => item.request?.status === 'REJECTED'
  ).length;

  return (
    <ScrollView
      style={styles.listArea}
      contentContainerStyle={{
        paddingHorizontal: layout.padding,
        paddingBottom: insets.bottom + 35,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={!!isRefetching}
          onRefresh={handleRefresh}
          tintColor="#642209"
          colors={['#642209']}
        />
      }
    >
      {/* QUICK OVERVIEW */}

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>
            Quick Overview
          </Text>

          <Text style={styles.sectionDescription}>
            Your request summary
          </Text>
        </View>

        <Ionicons
          name="analytics-outline"
          size={21}
          color="#642209"
        />
      </View>

      <View style={styles.summaryGrid}>
        <View
          style={[
            styles.summaryCard,
            { width: layout.columns as any },
          ]}
        >
          <View style={styles.summaryTop}>
            <View style={[styles.summaryIcon, styles.tealIcon]}>
              <Ionicons name="documents-outline" size={20} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.summaryNumber}>
            {requests.length}
          </Text>

          <Text style={styles.summaryLabel}>
            All Requests
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { width: layout.columns as any },
          ]}
        >
          <View style={styles.summaryTop}>
            <View style={[styles.summaryIcon, styles.orangeIcon]}>
              <Ionicons name="time-outline" size={20} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.summaryNumber}>
            {pendingCount}
          </Text>

          <Text style={styles.summaryLabel}>
            Pending
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { width: layout.columns as any },
          ]}
        >
          <View style={styles.summaryTop}>
            <View style={[styles.summaryIcon, styles.greenIcon]}>
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.summaryNumber}>
            {approvedCount}
          </Text>

          <Text style={styles.summaryLabel}>
            Approved
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { width: layout.columns as any },
          ]}
        >
          <View style={styles.summaryTop}>
            <View style={[styles.summaryIcon, styles.redIcon]}>
              <Ionicons name="close-circle-outline" size={20} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.summaryNumber}>
            {rejectedCount}
          </Text>

          <Text style={styles.summaryLabel}>
            Rejected
          </Text>
        </View>
      </View>

      {/* REQUESTS SECTION */}

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>
            My Requests
          </Text>

          <Text style={styles.sectionDescription}>
            View and track your submitted requests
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
        {(
          ['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const
        ).map((status) => {
          const active = statusFilter === status;

          return (
            <TouchableOpacity
              key={status}
              activeOpacity={0.8}
              style={[
                styles.filterChip,
                active && styles.filterChipActive,
              ]}
              onPress={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {status === 'ALL'
                  ? 'All'
                  : status.charAt(0) + status.slice(1).toLowerCase()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* REQUEST LIST */}

      {requests.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name="document-text-outline"
              size={35}
              color="#642209"
            />
          </View>

          <Text style={styles.emptyTitle}>
            No Requests Found
          </Text>

          <Text style={styles.emptyText}>
            {statusFilter === 'ALL'
              ? "You haven't submitted any requests yet."
              : `No ${statusFilter.toLowerCase()} requests found.`}
          </Text>

          <TouchableOpacity
            style={styles.emptyNewButton}
          // onPress={() => router.push('/(employee)/requests?tab=new')}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.emptyNewButtonText}>
              Create Request
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {requests.map((item: any) => {
            const request = item.request;

            const status: RequestStatus =
              request.status || 'PENDING';

            const colors =
              STATUS_COLORS[status] ||
              STATUS_COLORS.PENDING;

            const id = request.id;

            const requestIcon =
              request.type === 'LATE_ARRIVAL'
                ? 'time-outline'
                : request.type === 'OUTSIDE_WORK'
                  ? 'location-outline'
                  : request.type === 'EARLY_GOING'
                    ? 'exit-outline'
                    : 'document-text-outline';

            return (
              <TouchableOpacity
                key={id}
                activeOpacity={0.85}
                style={[
                  styles.requestCard,
                  { padding: layout.cardPadding },
                ]}
                onPress={() => {
                  const employeeId =
                    user?.employee_id || user?.id;

                  if (employeeId) {
                    queryClient.setQueryData(
                      ['requestDetails', employeeId, id],
                      item
                    );
                  }

                  router.push(
                    `/(employee)/request-details/${id}`
                  );
                }}
              >
                {/* CARD HEADER */}

                <View style={styles.requestCardHeader}>
                  <View style={styles.requestTypeContainer}>
                    <View style={styles.requestTypeIcon}>
                      <Ionicons
                        name={requestIcon as any}
                        size={19}
                        color="#642209"
                      />
                    </View>

                    <View style={styles.requestTitleContent}>
                      <Text style={styles.requestType}>
                        {requestTypeLabel(request.type)}
                      </Text>

                      <Text style={styles.requestDate}>
                        {formatRequestDate(
                          request.requested_time || request.created_at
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

                <View style={styles.cardDivider} />

                {/* TASK */}

                {!!request.task && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>
                      TASK DESCRIPTION
                    </Text>

                    <Text
                      style={styles.requestTask}
                      numberOfLines={3}
                    >
                      {request.task}
                    </Text>
                  </View>
                )}

                {/* REASON */}

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>
                    REASON
                  </Text>

                  <Text
                    style={styles.requestReason}
                    numberOfLines={3}
                  >
                    {request.reason || 'No reason provided.'}
                  </Text>
                </View>

                {/* FOOTER */}

                <View style={styles.requestFooter}>
                  <View style={styles.requestMetaContainer}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color="#84918F"
                    />

                    <Text style={styles.requestMeta}>
                      Submitted: {formatRequestDateTime(request.created_at)}
                    </Text>
                  </View>

                  <View style={styles.viewDetails}>
                    <Text style={styles.viewDetailsText}>
                      View Details
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color="#11998E"
                    />
                  </View>
                </View>

                {/* APPROVED */}

                {status === 'APPROVED' && request.approved_at && (
                  <View style={styles.approvalInfo}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color="#15966E"
                    />

                    <Text style={styles.approvalText}>
                      Approved: {formatRequestDate(request.approved_at)}
                    </Text>
                  </View>
                )}

                {/* REJECTED */}

                {status === 'REJECTED' && request.rejection_reason && (
                  <View style={styles.rejectionInfo}>
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color="#DC5555"
                    />

                    <Text
                      style={styles.rejectionText}
                      numberOfLines={2}
                    >
                      Rejected: {request.rejection_reason}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* LOAD MORE */}

          {data?.pagination?.has_next_page && (
            <TouchableOpacity
              style={styles.loadMoreBtn}
              onPress={handleLoadMore}
              activeOpacity={0.8}
            >
              <Text style={styles.loadMoreText}>
                Load More
              </Text>

              <Ionicons
                name="chevron-down"
                size={16}
                color="#11998E"
              />
            </TouchableOpacity>
          )}

          {/* PAGINATION */}

          {data?.pagination && (
            <Text style={styles.paginationInfo}>
              Showing {data.pagination.returned_records} of{' '}
              {data.pagination.total_records} requests
              {data.pagination.total_pages > 1 &&
                ` (Page ${data.pagination.current_page} of ${data.pagination.total_pages})`}
            </Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

/* ============================================================
   NEW REQUEST
============================================================ */

function NewRequestView({
  onSubmitted,
  initialType,
}: {
  onSubmitted: () => void;
  initialType?: RequestType;
}) {
  const { user } = useAuthStore();
  const { width } = useWindowDimensions();
  const layout = getResponsive(width);
  const insets = useSafeAreaInsets();
  const [requestType, setRequestType] = useState<RequestType>(
    initialType || 'LATE_ARRIVAL'
  );

  useEffect(() => {
    if (initialType) {
      setRequestType(initialType);
    }
  }, [initialType]);

  const [time, setTime] = useState('');
  const [task, setTask] = useState('');
  const [selectedTime, setSelectedTime] = useState<Date>(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [reason, setReason] = useState('');

  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);

  const [loadingLocation, setLoadingLocation] = useState(false);

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    setLoadingLocation(true);

    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Permission Denied',
          text2: 'Location permission is required to submit a request.',
        });

        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLocation(loc);
    } catch (error) {
      console.error('Location error:', error);
    } finally {
      setLoadingLocation(false);
    }
  };

  const {
    mutateAsync: sendGenericRequest,
    isPending: isGenericPending,
  } = useSendAttendanceRequest();

  const {
    mutateAsync: sendEarlyGoing,
    isPending: isEarlyGoingPending,
  } = useSendEarlyGoingRequest();

  const isPending = isGenericPending || isEarlyGoingPending;
  const submissionLock = useRef(false);

  /* TIME PICKER */

  const handleTimeChange = (event: any, selectedDate?: Date) => {
    let date = selectedDate;

    if (!date && event?.nativeEvent?.timestamp) {
      date = new Date(event.nativeEvent.timestamp);
    }

    if (!date && event?.target?.value) {
      const [hours, minutes] = event.target.value
        .split(':')
        .map(Number);

      if (!isNaN(hours) && !isNaN(minutes)) {
        const d = new Date();
        d.setHours(hours, minutes, 0, 0);
        date = d;
      }
    }

    setTimeout(() => {
      setShowTimePicker(false);
    }, 100);

    if (!date) return;

    setSelectedTime(date);

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    setTime(`${hours}:${minutes}`);
  };

  const openTimePicker = () => {
    setShowTimePicker(true);
  };

  /* SUBMIT */

  const handleSubmit = async () => {
    if (submissionLock.current || isPending) return;

    if (!task.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Task description is required.',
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

    if (!time.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Please select a time.',
      });
      return;
    }

    if (!location) {
      Toast.show({
        type: 'error',
        text1: 'Location Required',
        text2: loadingLocation
          ? 'Still getting your location, please wait a moment.'
          : 'Please enable location and try again.',
      });
      return;
    }

    const [hours, minutes] = time.trim().split(':').map(Number);

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    const isoTime = date.toISOString();

    submissionLock.current = true;

    try {
      const result =
        requestType === 'EARLY_GOING'
          ? await sendEarlyGoing({
            userId: user?.employee_id || user?.id || '',
            reason: reason.trim(),
            task: task.trim(),
            time: isoTime,
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          })
          : await sendGenericRequest({
            userId: user?.employee_id || user?.id || '',
            reason: reason.trim(),
            task: task.trim(),
            type: requestType,
            time: isoTime,
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          });

      const label = requestTypeLabel(requestType);

      const backendMessage =
        typeof result?.message === 'string' && result.message.trim()
          ? result.message.trim()
          : null;

      Toast.show({
        type: 'success',
        text1: `${label} Request Submitted`,
        text2:
          backendMessage ??
          `${label} request submitted successfully.`,
      });

      setTime('');
      setTask('');
      setReason('');
      setSelectedTime(new Date());

      onSubmitted();
    } catch (error: any) {
      console.error('Submit error:', error);

      Toast.show({
        type: 'error',
        text1: `${requestTypeLabel(requestType)} Request Failed`,
        text2: getApiErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  const getRequestTypeDescription = () => {
    switch (requestType) {
      case 'LATE_ARRIVAL':
        return 'Submit a request for arriving late to work.';

      case 'OUTSIDE_WORK':
        return 'Submit a request for working outside the office.';

      case 'EARLY_GOING':
        return 'Submit a request for leaving early from work. HR must approve this before you can check out.';

      default:
        return '';
    }
  };

  return (
    <ScrollView
      style={styles.newRequestScroll}
      contentContainerStyle={[
        styles.formScroll,
        {
          paddingHorizontal: layout.padding,
          paddingTop: 8,
          paddingBottom: insets.bottom + 50,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* FORM HEADING */}

      <View style={styles.formHeading}>
        <View style={styles.formHeadingIcon}>
          <Ionicons
            name="create-outline"
            size={23}
            color="#642209"
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.formTitle}>
            Create New Request
          </Text>

          <Text style={styles.subtitle}>
            Fill in the details below to submit your request.
          </Text>
        </View>
      </View>

      {/* EARLY GOING INFO */}

      {requestType === 'EARLY_GOING' && (
        <View style={styles.earlyGoingBanner}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color="#A56A13"
          />

          <Text style={styles.earlyGoingBannerText}>
            You'll need to wait for HR approval on this request before the
            Check Out button will let you check out early.
          </Text>
        </View>
      )}

      {/* LOCATION */}

      <View
        style={[
          styles.locationBanner,
          location && styles.locationSuccess,
        ]}
      >
        <View style={styles.locationIcon}>
          <Ionicons
            name={location ? 'location' : 'location-outline'}
            size={19}
            color={location ? '#642209' : '#B7791F'}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.locationBannerText,
              { color: location ? '#642209' : '#A56A13' },
            ]}
          >
            {loadingLocation
              ? 'Getting your location...'
              : location
                ? 'Location captured successfully'
                : 'Location required to submit'}
          </Text>

          <Text style={styles.locationSubtext}>
            {location
              ? 'Your current location is ready.'
              : 'Enable location permission to continue.'}
          </Text>
        </View>

        {!loadingLocation && (
          <TouchableOpacity
            onPress={getLocation}
            style={styles.locationRetry}
          >
            <Text style={styles.locationBannerRetry}>
              {location ? 'Refresh' : 'Retry'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* FORM CARD */}

      <View style={styles.formCard}>
        {/* REQUEST TYPE */}

        <Text style={styles.label}>
          Request Type <Text style={styles.required}>*</Text>
        </Text>

        <View style={styles.typeGrid}>
          {REQUEST_TYPES.map((t) => {
            const active = requestType === t.value;

            return (
              <TouchableOpacity
                key={t.value}
                activeOpacity={0.8}
                style={[
                  styles.typeChip,
                  active && styles.typeChipActive,
                ]}
                onPress={() => setRequestType(t.value)}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    active && styles.typeChipTextActive,
                  ]}
                >
                  {t.label}
                </Text>

                {active && (
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color="#FFFFFF"
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.typeDescriptionContainer}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color="#642209"
          />

          <Text style={styles.typeDescriptionText}>
            {getRequestTypeDescription()}
          </Text>
        </View>

        {/* TIME */}

        <Text style={styles.label}>
          Time <Text style={styles.required}>*</Text>
        </Text>

        {Platform.OS === 'web' ? (
          <View style={styles.webTimeContainer}>
            <Ionicons
              name="time-outline"
              size={20}
              color="#642209"
              style={styles.webTimeIcon}
            />

            <input
              type="time"
              value={time}
              onChange={(e) => {
                const value = e.target.value;
                setTime(value);

                if (value) {
                  const [hours, minutes] = value.split(':').map(Number);
                  const date = new Date();

                  date.setHours(hours, minutes, 0, 0);
                  setSelectedTime(date);
                }
              }}
              style={{
                flex: 1,
                height: 50,
                border: 'none',
                paddingLeft: 8,
                fontSize: 15,
                color: '#263B39',
                backgroundColor: 'transparent',
                outline: 'none',
                fontFamily: 'inherit',
                minWidth: 0,
              }}
            />
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={styles.timeSelector}
              activeOpacity={0.8}
              onPress={openTimePicker}
            >
              <View style={styles.timeSelectorLeft}>
                <Ionicons
                  name="time-outline"
                  size={20}
                  color="#11998E"
                />

                <Text
                  style={[
                    styles.timeText,
                    !time && styles.timePlaceholder,
                  ]}
                >
                  {time || 'Select time'}
                </Text>
              </View>

              <Ionicons
                name="chevron-down"
                size={19}
                color="#71817F"
              />
            </TouchableOpacity>

            {showTimePicker && (
              <DateTimePicker
                value={selectedTime}
                mode="time"
                is24Hour={true}
                display={
                  Platform.OS === 'ios' ? 'spinner' : 'default'
                }
                onChange={handleTimeChange}
              />
            )}
          </>
        )}

        {time !== '' && (
          <View style={styles.selectedTimeDisplay}>
            <Ionicons
              name="checkmark-circle"
              size={16}
              color="#15966E"
            />

            <Text style={styles.selectedTimeText}>
              Selected time: {time}
            </Text>

            <TouchableOpacity onPress={() => setTime('')}>
              <Ionicons
                name="close-circle"
                size={17}
                color="#71817F"
              />
            </TouchableOpacity>
          </View>
        )}

        {/* TASK */}

        <Text style={styles.label}>
          Task Description <Text style={styles.required}>*</Text>
        </Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={
            requestType === 'EARLY_GOING'
              ? 'Describe the task you need to leave early for...'
              : requestType === 'LATE_ARRIVAL'
                ? 'Describe the task that caused the delay...'
                : 'Describe the task related to this request...'
          }
          placeholderTextColor="#9AA7A5"
          value={task}
          onChangeText={setTask}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
        />

        {/* REASON */}

        <Text style={styles.label}>
          Reason <Text style={styles.required}>*</Text>
        </Text>

        <TextInput
          style={[styles.input, styles.textArea, styles.reasonArea]}
          placeholder={
            requestType === 'EARLY_GOING'
              ? 'Please explain why you need to leave early...'
              : requestType === 'LATE_ARRIVAL'
                ? 'Please explain why you will be late...'
                : 'Please explain your request in detail...'
          }
          placeholderTextColor="#9AA7A5"
          value={reason}
          onChangeText={setReason}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* SUBMIT */}

        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.primaryBtn,
            isPending && styles.disabledBtn,
            requestType === 'EARLY_GOING' && styles.earlyGoingBtn,
          ]}
          onPress={handleSubmit}
          disabled={isPending}
        >
          {isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name="paper-plane-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.btnText}>
                {`Submit ${requestTypeLabel(requestType)} Request`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* ============================================================
   STYLES
============================================================ */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F5F8F8',
//   },

//   /* HEADER */

//   headerArea: {
//     backgroundColor: '#FFFFFF',
//     paddingBottom: 18,
//     borderBottomWidth: 1,
//     borderBottomColor: '#E8EEEE',
//   },

//   headingRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 22,
//   },

//   headingContent: {
//     flex: 1,
//   },

//   pageTitle: {
//     fontSize: 16,
//     fontWeight: '800',
//     color: '#642209',
//     letterSpacing: -0.6,
//   },

//   headerSubtitle: {
//     fontSize: 13,
//     color: '#84918F',
//     marginTop: 5,
//   },

//   headerIcon: {
//     width: 45,
//     height: 45,
//     borderRadius: 13,
//     backgroundColor: '#FCFAF9',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginLeft: 10,
//   },

//   /* TABS */

//   subTabBar: {
//     flexDirection: 'row',
//     backgroundColor: '#F1F5F4',
//     borderRadius: 11,
//     padding: 4,
//     gap: 5,
//   },

//   subTab: {
//     flex: 1,
//     minHeight: 44,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     borderRadius: 9,
//     paddingHorizontal: 5,
//   },

//   subTabActive: {
//     backgroundColor: '#642209',
//   },

//   subTabText: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: '#71817F',
//   },

//   subTabTextActive: {
//     color: '#FFFFFF',
//   },

//   /* LIST */

//   listArea: {
//     flex: 1,
//   },

//   sectionHeading: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginTop: 23,
//     marginBottom: 13,
//   },

//   sectionTitle: {
//     fontSize: 20,
//     fontWeight: '800',
//     color: '#642209',
//   },

//   sectionDescription: {
//     fontSize: 12,
//     color: '#899694',
//     marginTop: 4,
//   },

//   /* SUMMARY */

//   summaryGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     justifyContent: 'space-between',
//     rowGap: 11,
//   },

//   summaryCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 13,
//     borderWidth: 1,
//     borderColor: '#E7EEEE',
//     padding: 14,
//     minHeight: 120,
//   },

//   summaryTop: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },

//   summaryIcon: {
//     width: 36,
//     height: 36,
//     borderRadius: 11,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   tealIcon: {
//     backgroundColor: '#642209',
//   },

//   orangeIcon: {
//     backgroundColor: '#C18A25',
//   },

//   greenIcon: {
//     backgroundColor: '#239B75',
//   },

//   redIcon: {
//     backgroundColor: '#D65E5E',
//   },

//   summaryNumber: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: 'black',
//     marginTop: 10,
//   },

//   summaryLabel: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: '#82908E',
//     marginTop: 2,
//   },

//   /* FILTER */

//   filterContainer: {
//     marginTop: 3,
//     marginBottom: 15,
//     flexGrow: 0,
//   },

//   filterContent: {
//     flexDirection: 'row',
//     gap: 8,
//     paddingVertical: 3,
//   },

//   filterChip: {
//     paddingHorizontal: 17,
//     paddingVertical: 9,
//     borderRadius: 8,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E2EAE8',
//   },

//   filterChipActive: {
//     backgroundColor: '#642209',
//     borderColor: '#642209',
//   },

//   filterChipText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#71817F',
//   },

//   filterChipTextActive: {
//     color: '#FFFFFF',
//   },

//   /* REQUEST CARD */

//   requestCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 13,
//     borderWidth: 1,
//     borderColor: '#E5ECEA',
//     marginBottom: 12,
//   },

//   requestCardHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     gap: 8,
//   },

//   requestTypeContainer: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     minWidth: 0,
//   },

//   requestTypeIcon: {
//     width: 39,
//     height: 39,
//     borderRadius: 11,
//     backgroundColor: '#EAE2DD',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   requestTitleContent: {
//     flex: 1,
//     minWidth: 0,
//   },

//   requestType: {
//     fontSize: 14,
//     fontWeight: '800',
//     color: '#263B39',
//   },

//   requestDate: {
//     fontSize: 12,
//     color: '#879390',
//     marginTop: 4,
//   },

//   pill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingHorizontal: 9,
//     paddingVertical: 7,
//     borderRadius: 7,
//   },

//   statusDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 4,
//   },

//   pillText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },

//   cardDivider: {
//     height: 1,
//     backgroundColor: '#EDF1F0',
//     marginVertical: 13,
//   },

//   detailSection: {
//     marginBottom: 12,
//   },

//   detailLabel: {
//     fontSize: 10,
//     fontWeight: '800',
//     color: '#91A09D',
//     letterSpacing: 0.7,
//     marginBottom: 5,
//   },

//   requestTask: {
//     fontSize: 13,
//     lineHeight: 20,
//     color: '#344845',
//     fontWeight: '600',
//   },

//   requestReason: {
//     fontSize: 13,
//     lineHeight: 20,
//     color: '#647572',
//   },

//   requestFooter: {
//     borderTopWidth: 1,
//     borderTopColor: '#EDF1F0',
//     paddingTop: 11,
//     marginTop: 2,
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 8,
//   },

//   requestMetaContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     flexShrink: 1,
//   },

//   requestMeta: {
//     fontSize: 10,
//     color: '#899694',
//     flexShrink: 1,
//   },

//   viewDetails: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//   },

//   viewDetailsText: {
//     color: '#11998E',
//     fontSize: 11,
//     fontWeight: '800',
//   },

//   approvalInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: '#ECF8F2',
//     padding: 10,
//     borderRadius: 8,
//     marginTop: 11,
//   },

//   approvalText: {
//     fontSize: 11,
//     color: '#15966E',
//     fontWeight: '600',
//     flex: 1,
//   },

//   rejectionInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: '#FFF1F0',
//     padding: 10,
//     borderRadius: 8,
//     marginTop: 11,
//   },

//   rejectionText: {
//     fontSize: 11,
//     color: '#DC5555',
//     flex: 1,
//   },

//   /* EMPTY */

//   loaderContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     gap: 12,
//   },

//   loadingText: {
//     fontSize: 13,
//     color: '#71817F',
//   },

//   emptyContainer: {
//     flexGrow: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 25,
//     paddingVertical: 55,
//   },

//   emptyIconCircle: {
//     width: 75,
//     height: 75,
//     borderRadius: 40,
//     backgroundColor: '#E8F6F4',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 15,
//   },

//   emptyTitle: {
//     fontSize: 17,
//     fontWeight: '800',
//     color: '#263B39',
//     marginBottom: 7,
//   },

//   emptyText: {
//     color: '#84918F',
//     fontSize: 13,
//     textAlign: 'center',
//     lineHeight: 20,
//   },

//   emptyNewButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     marginTop: 18,
//     backgroundColor: '#11998E',
//     paddingHorizontal: 18,
//     paddingVertical: 11,
//     borderRadius: 8,
//   },

//   emptyNewButtonText: {
//     color: '#FFFFFF',
//     fontWeight: '700',
//     fontSize: 12,
//   },

//   retryBtn: {
//     marginTop: 18,
//     paddingHorizontal: 24,
//     paddingVertical: 11,
//     backgroundColor: '#11998E',
//     borderRadius: 8,
//   },

//   retryBtnText: {
//     color: '#FFFFFF',
//     fontWeight: '700',
//   },

//   loadMoreBtn: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     gap: 6,
//     paddingVertical: 15,
//     marginTop: 5,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E3ECEA',
//     borderRadius: 9,
//   },

//   loadMoreText: {
//     color: '#11998E',
//     fontWeight: '800',
//     fontSize: 13,
//   },

//   paginationInfo: {
//     textAlign: 'center',
//     color: '#91A09D',
//     fontSize: 11,
//     marginTop: 15,
//     marginBottom: 15,
//   },

//   /* NEW REQUEST */

//   newRequestScroll: {
//     flex: 1,
//   },

//   formScroll: {
//     flexGrow: 1,
//   },

//   formHeading: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//     marginBottom: 19,
//   },

//   formHeadingIcon: {
//     width: 45,
//     height: 45,
//     borderRadius: 12,
//     backgroundColor: '#EAE2DD',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   formTitle: {
//     fontSize: 20,
//     fontWeight: '800',
//     color: '#642209',
//   },

//   subtitle: {
//     fontSize: 12,
//     color: '#84918F',
//     marginTop: 4,
//     lineHeight: 18,
//   },

//   /* LOCATION */

//   locationBanner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     backgroundColor: '#EAE2DD',
//     borderWidth: 1,
//     borderColor: '#F1E5C9',
//     borderRadius: 11,
//     padding: 13,
//     marginBottom: 15,
//   },

//   locationSuccess: {
//     backgroundColor: '#EAE2DD',
//     borderColor: '#D8EDE0',
//   },

//   locationIcon: {
//     width: 35,
//     height: 35,
//     borderRadius: 9,
//     backgroundColor: '#FFFFFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   locationBannerText: {
//     fontSize: 12,
//     fontWeight: '800',
//   },

//   locationSubtext: {
//     fontSize: 10,
//     color: '#84918F',
//     marginTop: 3,
//   },

//   locationRetry: {
//     padding: 6,
//   },

//   locationBannerRetry: {
//     fontSize: 11,
//     fontWeight: '800',
//     color: '#642209',
//   },

//   /* FORM CARD */

//   formCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 13,
//     borderWidth: 1,
//     borderColor: '#E5ECEA',
//     padding: 17,
//   },

//   label: {
//     fontSize: 13,
//     fontWeight: '800',
//     color: '#344845',
//     marginBottom: 10,
//     marginTop: 7,
//   },

//   required: {
//     color: '#11998E',
//   },

//   typeGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//     marginBottom: 12,
//   },

//   typeChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingHorizontal: 12,
//     paddingVertical: 11,
//     borderRadius: 8,
//     backgroundColor: '#F5F8F7',
//     borderWidth: 1,
//     borderColor: '#E4ECEA',
//   },

//   typeChipActive: {
//     backgroundColor: '#642209',
//     borderColor: '#642209',
//   },

//   typeChipText: {
//     fontSize: 11,
//     fontWeight: '700',
//     color: '#647572',
//   },

//   typeChipTextActive: {
//     color: '#FFFFFF',
//   },

//   typeDescriptionContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     backgroundColor: '#EAE2DD',
//     padding: 12,
//     borderRadius: 8,
//     marginBottom: 16,
//   },

//   typeDescriptionText: {
//     flex: 1,
//     fontSize: 12,
//     color: '#642209',
//     lineHeight: 18,
//     fontWeight: '600',
//   },

//   /* TIME */

//   webTimeContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#DDE7E4',
//     borderRadius: 9,
//     paddingHorizontal: 13,
//     height: 51,
//     marginBottom: 13,
//   },

//   webTimeIcon: {
//     marginRight: 8,
//   },

//   timeSelector: {
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#DDE7E4',
//     borderRadius: 9,
//     paddingHorizontal: 14,
//     height: 51,
//     marginBottom: 13,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },

//   timeSelectorLeft: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//   },

//   timeText: {
//     fontSize: 14,
//     color: '#344845',
//     fontWeight: '600',
//   },

//   timePlaceholder: {
//     color: '#9AA7A5',
//     fontWeight: '400',
//   },

//   selectedTimeDisplay: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#EDF8F2',
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//     borderRadius: 8,
//     marginBottom: 13,
//     gap: 8,
//   },

//   selectedTimeText: {
//     flex: 1,
//     fontSize: 12,
//     color: '#15966E',
//     fontWeight: '700',
//   },

//   /* INPUTS */

//   input: {
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#DDE7E4',
//     borderRadius: 9,
//     padding: 14,
//     fontSize: 13,
//     color: '#263B39',
//     marginBottom: 16,
//   },

//   textArea: {
//     height: 95,
//     textAlignVertical: 'top',
//   },

//   reasonArea: {
//     height: 115,
//   },

//   /* BUTTON */

//   primaryBtn: {
//     backgroundColor: '#642209',
//     minHeight: 51,
//     paddingHorizontal: 15,
//     borderRadius: 9,
//     alignItems: 'center',
//     justifyContent: 'center',
//     flexDirection: 'row',
//     gap: 9,
//     marginTop: 5,
//   },

//   earlyGoingBtn: {
//     backgroundColor: '#B78327',
//   },

//   disabledBtn: {
//     opacity: 0.65,
//   },

//   btnText: {
//     color: '#FFFFFF',
//     fontSize: 13,
//     fontWeight: '800',
//     textAlign: 'center',
//   },

//   /* EARLY GOING */

//   earlyGoingBanner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     backgroundColor: '#FFF8EA',
//     borderWidth: 1,
//     borderColor: '#F0E0BB',
//     borderRadius: 9,
//     padding: 12,
//     marginBottom: 14,
//   },

//   earlyGoingBannerText: {
//     flex: 1,
//     fontSize: 11,
//     fontWeight: '600',
//     color: '#946719',
//     lineHeight: 18,
//   },
// });



const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  background: '#F5F6F8',
  white: '#FFFFFF',
  text: '#283442',
  muted: '#89919A',
  border: '#E9EAED',
  lightRed: '#F9EDEE',
  lightSlate: '#EDF0F3',
  green: '#23845D',
  lightGreen: '#EAF5EF',
  orange: '#B7791F',
  lightOrange: '#FFF5E5',
  red: '#C64747',
  lightRedStatus: '#FCEEEE',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingBottom: 30
  },

  /* HEADER */

  headerArea: {
    backgroundColor: COLORS.white,
    paddingTop: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#283442',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    zIndex: 2,
  },

  headingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  headingContent: {
    flex: 1,
  },

  pageTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.secondary,
    letterSpacing: -0.7,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
    lineHeight: 18,
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
    borderWidth: 1,
    borderColor: '#F0DADC',
  },

  /* TABS */

  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#F0F2F5',
    borderRadius: 15,
    padding: 5,
    gap: 5,
  },

  subTab: {
    flex: 1,
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 12,
    paddingHorizontal: 5,
  },

  subTabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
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
  },

  /* LIST */

  listArea: {
    flex: 1,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: -0.4,
  },

  sectionDescription: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  /* SUMMARY CARDS */

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },

  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    minHeight: 125,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 7,
    elevation: 1,
  },

  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  summaryIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  tealIcon: {
    backgroundColor: COLORS.secondary,
  },

  orangeIcon: {
    backgroundColor: '#B7791F',
  },

  greenIcon: {
    backgroundColor: COLORS.green,
  },

  redIcon: {
    backgroundColor: COLORS.primary,
  },

  summaryNumber: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: 11,
    letterSpacing: -0.5,
  },

  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    marginTop: 3,
  },

  /* FILTERS */

  filterContainer: {
    marginTop: 3,
    marginBottom: 15,
    flexGrow: 0,
  },

  filterContent: {
    flexDirection: 'row',
    gap: 9,
    paddingVertical: 3,
    alignItems: 'center',
  },

  filterChip: {
    paddingHorizontal: 18,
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
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  filterChipTextActive: {
    color: COLORS.white,
  },

  /* REQUEST CARD */

  requestCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 13,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 7,
    elevation: 1,
  },

  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  requestTypeContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minWidth: 0,
  },

  requestTypeIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },

  requestTitleContent: {
    flex: 1,
    minWidth: 0,
  },

  requestType: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  requestDate: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
  },

  pillText: {
    fontSize: 10,
    fontWeight: '800',
  },

  cardDivider: {
    height: 1,
    backgroundColor: '#EFF0F2',
    marginVertical: 14,
  },

  detailSection: {
    marginBottom: 13,
  },

  detailLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.8,
    marginBottom: 6,
  },

  requestTask: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  requestReason: {
    fontSize: 13,
    lineHeight: 21,
    color: '#65717D',
  },

  requestFooter: {
    borderTopWidth: 1,
    borderTopColor: '#EFF0F2',
    paddingTop: 12,
    marginTop: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  requestMetaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },

  requestMeta: {
    fontSize: 10,
    color: COLORS.muted,
    flexShrink: 1,
  },

  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },

  viewDetailsText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  approvalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.lightGreen,
    padding: 11,
    borderRadius: 11,
    marginTop: 12,
  },

  approvalText: {
    fontSize: 11,
    color: COLORS.green,
    fontWeight: '700',
    flex: 1,
  },

  rejectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.lightRedStatus,
    padding: 11,
    borderRadius: 11,
    marginTop: 12,
  },

  rejectionText: {
    fontSize: 11,
    color: COLORS.primary,
    flex: 1,
  },

  /* LOADING */

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.muted,
  },

  /* EMPTY */

  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 55,
  },

  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 40,
    backgroundColor: COLORS.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.secondary,
    marginBottom: 7,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
  },

  emptyNewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 18,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },

  emptyNewButtonText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
  },

  retryBtn: {
    marginTop: 18,
    paddingHorizontal: 25,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
  },

  retryBtnText: {
    color: COLORS.white,
    fontWeight: '800',
  },

  loadMoreBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 15,
    marginTop: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
  },

  loadMoreText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
  },

  paginationInfo: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 15,
    marginBottom: 15,
  },

  /* NEW REQUEST */

  newRequestScroll: {
    flex: 1,
  },

  formScroll: {
    flexGrow: 1,
  },

  formHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 19,
  },

  formHeadingIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
  },

  formTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 18,
  },

  /* LOCATION */

  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.lightOrange,
    borderWidth: 1,
    borderColor: '#F0E4C9',
    borderRadius: 14,
    padding: 13,
    marginBottom: 15,
  },

  locationSuccess: {
    backgroundColor: COLORS.lightGreen,
    borderColor: '#D7EBDD',
  },

  locationIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },

  locationBannerText: {
    fontSize: 12,
    fontWeight: '800',
  },

  locationSubtext: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 4,
  },

  locationRetry: {
    padding: 7,
  },

  locationBannerRetry: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },

  /* FORM CARD */

  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },

  label: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.secondary,
    marginBottom: 10,
    marginTop: 8,
  },

  required: {
    color: COLORS.primary,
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
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: '#F5F6F8',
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

  typeDescriptionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.lightRed,
    padding: 12,
    borderRadius: 11,
    marginBottom: 16,
  },

  typeDescriptionText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
    fontWeight: '600',
  },

  /* TIME */

  webTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 51,
    marginBottom: 13,
  },

  webTimeIcon: {
    marginRight: 8,
  },

  timeSelector: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 51,
    marginBottom: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  timeSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  timeText: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  timePlaceholder: {
    color: '#9AA1A9',
    fontWeight: '400',
  },

  selectedTimeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 13,
    gap: 8,
  },

  selectedTimeText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.green,
    fontWeight: '700',
  },

  /* INPUTS */

  input: {
    backgroundColor: '#FAFAFB',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 13,
    color: COLORS.secondary,
    marginBottom: 16,
  },

  textArea: {
    height: 95,
    textAlignVertical: 'top',
  },

  reasonArea: {
    height: 115,
  },

  /* BUTTON */

  primaryBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 52,
    paddingHorizontal: 15,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    marginTop: 5,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 2,
  },

  earlyGoingBtn: {
    backgroundColor: COLORS.secondary,
  },

  disabledBtn: {
    opacity: 0.65,
  },

  btnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },

  /* EARLY GOING */

  earlyGoingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.lightOrange,
    borderWidth: 1,
    borderColor: '#F0E0BB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },

  earlyGoingBannerText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#946719',
    lineHeight: 18,
  },
});
