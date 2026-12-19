// // app/(employee)/request-details/[id].tsx

// import React from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   ActivityIndicator,
//   ScrollView,
//   TouchableOpacity,
//   Platform,
// } from 'react-native';
// import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { useRequestDetails } from '@/hooks/useEmployeeApi';
// import {
//   STATUS_COLORS,
//   RequestStatus,
//   requestTypeLabel,
// } from '@/constants/requests';

// function formatDateTime(value: string | null | undefined) {
//   if (!value) return '—';
//   const d = new Date(value);
//   if (Number.isNaN(d.getTime())) return value;
//   return d.toLocaleString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//     hour: '2-digit',
//     minute: '2-digit',
//   });
// }

// function formatDate(value: string | null | undefined) {
//   if (!value) return '—';
//   const d = new Date(value);
//   if (Number.isNaN(d.getTime())) return value;
//   return d.toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//   });
// }

// function formatTime(value: string | null | undefined) {
//   if (!value) return '—';
//   const d = new Date(value);
//   if (Number.isNaN(d.getTime())) return value;
//   return d.toLocaleTimeString('en-IN', {
//     hour: '2-digit',
//     minute: '2-digit',
//   });
// }

// export default function RequestDetailsScreen() {
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const router = useRouter();
//   const { data, isLoading, isError, isFetching, refetch } =
//     useRequestDetails(id);

//   console.log('📱 Request Details - ID:', id);
//   console.log('📱 Data:', data);

//   if (isLoading && !data) {
//     return (
//       <View style={styles.center}>
//         <Stack.Screen options={{ headerShown: true, title: 'Request Details' }} />
//         <ActivityIndicator size="large" color="#3b82f6" />
//         <Text style={styles.loadingText}>Loading request details...</Text>
//       </View>
//     );
//   }

//   if (!data) {
//     return (
//       <View style={styles.center}>
//         <Stack.Screen options={{ headerShown: true, title: 'Request Details' }} />
//         <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
//         <Text style={styles.emptyText}>
//           {isError
//             ? "Couldn't load this request."
//             : 'Request details are unavailable.'}
//         </Text>
//         <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
//           <Text style={styles.backBtnText}>Go Back</Text>
//         </TouchableOpacity>
//         <TouchableOpacity
//           style={styles.retryBtn}
//           onPress={() => refetch()}
//           disabled={isFetching}
//         >
//           <Text style={styles.retryBtnText}>
//             {isFetching ? 'Retrying…' : 'Retry'}
//           </Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   /**
//    * The list/detail contract carries the request plus its employee, shift and
//    * attendance rows. Using only `data.request` keeps the request fields
//    * (type, requested time, reason, status) and the related rows in one place.
//    */
//   const request = data.request;
//   const employee = data.employee;
//   const shift = data.shift;
//   const attendance = data.attendance;

//   const requestType = request.type;
//   const status: RequestStatus = request.status || 'PENDING';
//   const colors = STATUS_COLORS[status] || STATUS_COLORS.PENDING;

//   const requestDate =
//     attendance?.date || request.requested_time || request.created_at;

//   const employeeLabel =
//     employee?.employee_code ||
//     employee?.name ||
//     request.employee_id ||
//     '—';

//   const inLocation = attendance?.in_location;
//   const outLocation = attendance?.out_location;
//   const location =
//     inLocation?.latitude != null && inLocation?.longitude != null
//       ? inLocation
//       : outLocation?.latitude != null && outLocation?.longitude != null
//       ? outLocation
//       : null;
//   const locationLabel =
//     location &&
//     typeof location.latitude === 'number' &&
//     typeof location.longitude === 'number'
//       ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
//       : null;

//   const managerResponse =
//     status === 'APPROVED'
//       ? 'Request was approved.'
//       : request.rejection_reason || 'Request was rejected.';

//   // Get the icon for the request type
//   const getIconName = () => {
//     switch (requestType) {
//       case 'LATE_ARRIVAL':
//         return 'time-outline';
//       case 'OUTSIDE_WORK':
//         return 'location-outline';
//       case 'EARLY_GOING':
//         return 'exit-outline';
//       default:
//         return 'document-text-outline';
//     }
//   };

//   const getIconColor = () => {
//     switch (requestType) {
//       case 'LATE_ARRIVAL':
//         return '#d97706';
//       case 'OUTSIDE_WORK':
//         return '#3b82f6';
//       case 'EARLY_GOING':
//         return '#7c3aed';
//       default:
//         return '#64748b';
//     }
//   };

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <Stack.Screen options={{ headerShown: true, title: 'Request Details' }} />

//       {isError ? (
//         <View style={styles.staleBanner}>
//           <Ionicons name="cloud-offline-outline" size={16} color="#b45309" />
//           <Text style={styles.staleText}>
//             Could not refresh. Showing saved details.
//           </Text>
//           <TouchableOpacity
//             onPress={() => refetch()}
//             disabled={isFetching}
//             accessibilityRole="button"
//             accessibilityLabel="Retry refreshing request details"
//           >
//             <Text style={styles.staleRetry}>
//               {isFetching ? 'Retrying…' : 'Retry'}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       ) : null}

//       {/* Status Banner */}
//       <View style={[styles.statusBanner, { backgroundColor: colors.bg }]}>
//         <Text style={[styles.statusBannerText, { color: colors.text }]}>{status}</Text>
//       </View>

//       {/* Main Card */}
//       <View style={styles.mainCard}>
//         {/* Request Type Header */}
//         <View style={styles.typeHeader}>
//           <View style={[styles.typeIconContainer, { backgroundColor: `${getIconColor()}15` }]}>
//             <Ionicons name={getIconName() as any} size={28} color={getIconColor()} />
//           </View>
//           <View style={styles.typeHeaderContent}>
//             <Text style={styles.typeLabel}>REQUEST TYPE</Text>
//             <Text style={styles.typeValue}>
//               {requestTypeLabel(requestType)}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.divider} />

//         {/* Details Grid */}
//         <View style={styles.detailsGrid}>
//           <DetailItem
//             label="Date"
//             value={formatDate(requestDate)}
//             icon="calendar-outline"
//           />

//           <DetailItem
//             label="Requested Time"
//             value={formatTime(request.requested_time)}
//             icon="time-outline"
//           />

//           <DetailItem
//             label="Submitted On"
//             value={formatDateTime(request.created_at)}
//             icon="send-outline"
//           />

//           <DetailItem
//             label="Employee Code"
//             value={employeeLabel}
//             icon="person-outline"
//           />

//           <DetailItem
//             label="Shift"
//             value={shift?.name || '—'}
//             icon="briefcase-outline"
//           />
//         </View>

//         <View style={styles.divider} />

//         {/* Reason */}
//         <View style={styles.reasonSection}>
//           <Text style={styles.sectionLabel}>REASON</Text>
//           <Text style={styles.reasonText}>
//             {request.reason || 'No reason provided.'}
//           </Text>
//         </View>

//         {/* Location Information */}
//         {locationLabel && (
//           <>
//             <View style={styles.divider} />
//             <View style={styles.locationSection}>
//               <Text style={styles.sectionLabel}>LOCATION</Text>
//               <View style={styles.locationInfo}>
//                 <Ionicons name="location-outline" size={16} color="#3b82f6" />
//                 <Text style={styles.locationText}>{locationLabel}</Text>
//               </View>
//             </View>
//           </>
//         )}

//         {/* Manager Response */}
//         {(status === 'APPROVED' || status === 'REJECTED') && (
//           <>
//             <View style={styles.divider} />
//             <View style={styles.responseSection}>
//               <Text style={styles.sectionLabel}>HR RESPONSE</Text>
//               <View style={styles.responseInfo}>
//                 <Ionicons 
//                   name={status === 'APPROVED' ? 'checkmark-circle' : 'close-circle'} 
//                   size={20} 
//                   color={status === 'APPROVED' ? '#059669' : '#dc2626'} 
//                 />
//                 <Text style={[
//                   styles.responseText,
//                   status === 'APPROVED' ? styles.approvedText : styles.rejectedText
//                 ]}>
//                   {managerResponse}
//                 </Text>
//               </View>
//               {request.approved_at && (
//                 <Text style={styles.responseDate}>
//                   {formatDateTime(request.approved_at)}
//                 </Text>
//               )}
//             </View>
//           </>
//         )}

//         {/* Status History */}
//         <View style={styles.divider} />
//         <View style={styles.statusHistorySection}>
//           <Text style={styles.sectionLabel}>STATUS HISTORY</Text>
//           <View style={styles.statusHistoryItem}>
//             <View style={styles.statusHistoryDot}>
//               <View style={[styles.statusHistoryCircle, { backgroundColor: '#3b82f6' }]} />
//             </View>
//             <View style={styles.statusHistoryContent}>
//               <Text style={styles.statusHistoryTitle}>Submitted</Text>
//               <Text style={styles.statusHistoryDate}>{formatDateTime(request.created_at)}</Text>
//             </View>
//           </View>

//           {status === 'APPROVED' && request.approved_at && (
//             <View style={styles.statusHistoryItem}>
//               <View style={styles.statusHistoryDot}>
//                 <View style={[styles.statusHistoryCircle, { backgroundColor: '#059669' }]} />
//               </View>
//               <View style={styles.statusHistoryContent}>
//                 <Text style={styles.statusHistoryTitle}>Approved</Text>
//                 <Text style={styles.statusHistoryDate}>{formatDateTime(request.approved_at)}</Text>
//               </View>
//             </View>
//           )}

//           {status === 'REJECTED' && request.approved_at && (
//             <View style={styles.statusHistoryItem}>
//               <View style={styles.statusHistoryDot}>
//                 <View style={[styles.statusHistoryCircle, { backgroundColor: '#dc2626' }]} />
//               </View>
//               <View style={styles.statusHistoryContent}>
//                 <Text style={styles.statusHistoryTitle}>Rejected</Text>
//                 <Text style={styles.statusHistoryDate}>{formatDateTime(request.approved_at)}</Text>
//               </View>
//             </View>
//           )}
//         </View>

//         {/* Request ID */}
//         <View style={styles.divider} />
//         <View style={styles.idSection}>
//           <Text style={styles.idLabel}>Request ID</Text>
//           <Text style={styles.idValue}>{request.id || id}</Text>
//         </View>
//       </View>

//       {/* Back Button */}
//       <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//         <Ionicons name="arrow-back-outline" size={20} color="#3b82f6" />
//         <Text style={styles.backButtonText}>Back to Requests</Text>
//       </TouchableOpacity>
//     </ScrollView>
//   );
// }

// /* ============================================================
//    DETAIL ITEM COMPONENT
// ============================================================ */

// function DetailItem({ label, value, icon }: { label: string; value: string; icon: string }) {
//   return (
//     <View style={styles.detailItem}>
//       <View style={styles.detailIconContainer}>
//         <Ionicons name={icon as any} size={16} color="#64748b" />
//       </View>
//       <View style={styles.detailContent}>
//         <Text style={styles.detailLabel}>{label}</Text>
//         <Text style={styles.detailValue}>{value}</Text>
//       </View>
//     </View>
//   );
// }

// /* ============================================================
//    STYLES
// ============================================================ */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#f8fafc',
//   },

//   center: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#f8fafc',
//     paddingHorizontal: 24,
//   },

//   loadingText: {
//     marginTop: 12,
//     color: '#64748b',
//     fontSize: 14,
//     fontWeight: '500',
//   },

//   emptyText: {
//     color: '#94a3b8',
//     fontSize: 15,
//     fontWeight: '500',
//     marginTop: 12,
//     marginBottom: 16,
//     textAlign: 'center',
//   },

//   backBtn: {
//     backgroundColor: '#3b82f6',
//     paddingHorizontal: 20,
//     paddingVertical: 12,
//     borderRadius: 12,
//     marginBottom: 10,
//   },

//   backBtnText: {
//     color: '#fff',
//     fontWeight: '700',
//   },

//   retryBtn: {
//     backgroundColor: '#f1f5f9',
//     paddingHorizontal: 20,
//     paddingVertical: 12,
//     borderRadius: 12,
//   },

//   retryBtnText: {
//     color: '#3b82f6',
//     fontWeight: '600',
//   },

//   content: {
//     padding: 20,
//     paddingBottom: 40,
//   },

//   staleBanner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     marginBottom: 14,
//     padding: 12,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#fde68a',
//     backgroundColor: '#fffbeb',
//   },

//   staleText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 18,
//     color: '#92400e',
//   },

//   staleRetry: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#b45309',
//   },

//   statusBanner: {
//     alignSelf: 'flex-start',
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     borderRadius: 20,
//     marginBottom: 16,
//   },

//   statusBannerText: {
//     fontWeight: '800',
//     fontSize: 13,
//     letterSpacing: 0.5,
//   },

//   mainCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     padding: 20,
//     borderWidth: 1,
//     borderColor: '#e2e8f0',
//     shadowColor: '#64748b',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.05,
//     shadowRadius: 8,
//     elevation: 2,
//   },

//   typeHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 4,
//   },

//   typeIconContainer: {
//     width: 52,
//     height: 52,
//     borderRadius: 14,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//   },

//   typeHeaderContent: {
//     flex: 1,
//   },

//   typeLabel: {
//     fontSize: 10,
//     color: '#94a3b8',
//     fontWeight: '800',
//     letterSpacing: 0.8,
//     marginBottom: 2,
//   },

//   typeValue: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#0f172a',
//   },

//   divider: {
//     height: 1,
//     backgroundColor: '#f1f5f9',
//     marginVertical: 16,
//   },

//   detailsGrid: {
//     gap: 12,
//   },

//   detailItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   detailIconContainer: {
//     width: 32,
//     height: 32,
//     borderRadius: 8,
//     backgroundColor: '#f8fafc',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },

//   detailContent: {
//     flex: 1,
//   },

//   detailLabel: {
//     fontSize: 10,
//     color: '#94a3b8',
//     fontWeight: '700',
//     letterSpacing: 0.5,
//     marginBottom: 2,
//   },

//   detailValue: {
//     fontSize: 14,
//     color: '#0f172a',
//     fontWeight: '600',
//   },

//   sectionLabel: {
//     fontSize: 10,
//     color: '#94a3b8',
//     fontWeight: '800',
//     letterSpacing: 0.8,
//     marginBottom: 8,
//   },

//   reasonSection: {
//     marginTop: 4,
//   },

//   reasonText: {
//     fontSize: 14,
//     color: '#334155',
//     lineHeight: 22,
//   },

//   locationSection: {
//     marginTop: 4,
//   },

//   locationInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },

//   locationText: {
//     fontSize: 13,
//     color: '#334155',
//     fontWeight: '500',
//   },

//   responseSection: {
//     marginTop: 4,
//   },

//   responseInfo: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 10,
//   },

//   responseText: {
//     flex: 1,
//     fontSize: 14,
//     lineHeight: 22,
//   },

//   approvedText: {
//     color: '#065f46',
//   },

//   rejectedText: {
//     color: '#991b1b',
//   },

//   responseDate: {
//     fontSize: 12,
//     color: '#94a3b8',
//     marginTop: 6,
//     marginLeft: 30,
//   },

//   statusHistorySection: {
//     marginTop: 4,
//   },

//   statusHistoryItem: {
//     flexDirection: 'row',
//     marginBottom: 12,
//   },

//   statusHistoryDot: {
//     width: 30,
//     alignItems: 'center',
//   },

//   statusHistoryCircle: {
//     width: 10,
//     height: 10,
//     borderRadius: 5,
//     marginTop: 4,
//   },

//   statusHistoryContent: {
//     flex: 1,
//   },

//   statusHistoryTitle: {
//     fontSize: 13,
//     color: '#0f172a',
//     fontWeight: '600',
//   },

//   statusHistoryDate: {
//     fontSize: 12,
//     color: '#94a3b8',
//     marginTop: 2,
//   },

//   idSection: {
//     alignItems: 'center',
//   },

//   idLabel: {
//     fontSize: 10,
//     color: '#94a3b8',
//     fontWeight: '700',
//     letterSpacing: 0.5,
//     marginBottom: 4,
//   },

//   idValue: {
//     fontSize: 13,
//     color: '#64748b',
//     fontWeight: '500',
//     fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
//   },

//   backButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//     marginTop: 20,
//     paddingVertical: 14,
//     borderRadius: 12,
//     backgroundColor: '#eff6ff',
//     borderWidth: 1,
//     borderColor: '#dbeafe',
//   },

//   backButtonText: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#3b82f6',
//   },
// });



import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useRequestDetails } from '@/hooks/useEmployeeApi';

import {
  RequestStatus,
  requestTypeLabel,
  STATUS_COLORS,
} from '@/constants/requests';

/* ============================================================
   DATE FORMATTING
============================================================ */

function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(value: string | null | undefined) {
  if (!value) return '—';

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return value;

  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ============================================================
   MAIN SCREEN
============================================================ */

export default function RequestDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const router = useRouter();

  const { width } = useWindowDimensions();

  const isSmallMobile = width <= 360;
  const isMobile = width <= 580;
  const isTablet = width <= 768;

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useRequestDetails(id);

  const horizontalPadding = isSmallMobile
    ? 12
    : isMobile
      ? 16
      : isTablet
        ? 22
        : 32;

  const contentWidth = Math.min(width, 1400);

  /* ==========================================================
     LOADING
  ========================================================== */

  if (isLoading && !data) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ headerShown: false }}
        />

        <View style={styles.loadingCard}>
          <ActivityIndicator
            size="large"
            color="#642209"
          />

          <Text style={styles.loadingText}>
            Loading request details...
          </Text>
        </View>
      </View>
    );
  }

  /* ==========================================================
     EMPTY / ERROR
  ========================================================== */

  if (!data) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ headerShown: false }}
        />

        <View style={styles.errorCard}>
          <View style={styles.errorIcon}>
            <Ionicons
              name="alert-circle-outline"
              size={38}
              color="#dc5555"
            />
          </View>

          <Text style={styles.errorTitle}>
            Request Unavailable
          </Text>

          <Text style={styles.emptyText}>
            {isError
              ? "Couldn't load this request."
              : 'Request details are unavailable.'}
          </Text>

          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back-outline"
              size={17}
              color="#ffffff"
            />

            <Text style={styles.backBtnText}>
              Go Back
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => refetch()}
            disabled={isFetching}
          >
            <Text style={styles.retryBtnText}>
              {isFetching ? 'Retrying...' : 'Try Again'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ==========================================================
     EXISTING API DATA
  ========================================================== */

  const request = data.request;
  const employee = data.employee;
  const shift = data.shift;
  const attendance = data.attendance;

  const requestType = request.type;

  const status: RequestStatus =
    request.status || 'PENDING';

  const colors =
    STATUS_COLORS[status] || STATUS_COLORS.PENDING;

  const requestDate =
    attendance?.date ||
    request.requested_time ||
    request.created_at;

  const employeeLabel =
    employee?.employee_code ||
    employee?.name ||
    request.employee_id ||
    '—';

  const inLocation = attendance?.in_location;
  const outLocation = attendance?.out_location;

  const location =
    inLocation?.latitude != null &&
      inLocation?.longitude != null
      ? inLocation
      : outLocation?.latitude != null &&
        outLocation?.longitude != null
        ? outLocation
        : null;

  const locationLabel =
    location &&
      typeof location.latitude === 'number' &&
      typeof location.longitude === 'number'
      ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
      : null;

  const managerResponse =
    status === 'APPROVED'
      ? 'Request was approved.'
      : request.rejection_reason || 'Request was rejected.';

  /* ==========================================================
     REQUEST ICON
  ========================================================== */

  const getIconName = () => {
    switch (requestType) {
      case 'LATE_ARRIVAL':
        return 'time-outline';

      case 'OUTSIDE_WORK':
        return 'location-outline';

      case 'EARLY_GOING':
        return 'exit-outline';

      default:
        return 'document-text-outline';
    }
  };

  const getIconColor = () => {
    switch (requestType) {
      case 'LATE_ARRIVAL':
        return '#D18A16';

      case 'OUTSIDE_WORK':
        return '#168C9A';

      case 'EARLY_GOING':
        return '#8061C9';

      default:
        return '#64748b';
    }
  };

  const isApproved = status === 'APPROVED';
  const isRejected = status === 'REJECTED';

  /* ==========================================================
     SCREEN
  ========================================================== */

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{ headerShown: false }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View
          style={[
            styles.pageContent,
            {
              maxWidth: contentWidth,
            },
          ]}
        >

          {/* ==================================================
              TOP HEADER
          ================================================== */}

          <View style={styles.topHeader}>
            <View style={styles.headerLeft}>
              <TouchableOpacity
                style={styles.headerBack}
                onPress={() => router.back()}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color="#263238"
                />
              </TouchableOpacity>

              <View style={styles.headerTitleContainer}>
                <Text style={styles.pageTitle}>
                  Request Details
                </Text>

                <Text style={styles.pageSubtitle}>
                  View your request information and approval status.
                </Text>
              </View>
            </View>

            <View style={styles.headerTag}>
              <Ionicons
                name="document-text-outline"
                size={17}
                color="#642209"
              />

              {!isSmallMobile && (
                <Text style={styles.headerTagText}>
                  Request
                </Text>
              )}
            </View>
          </View>

          {/* ==================================================
              REFRESH WARNING
          ================================================== */}

          {isError && (
            <View style={styles.staleBanner}>
              <Ionicons
                name="cloud-offline-outline"
                size={18}
                color="#B7791F"
              />

              <Text style={styles.staleText}>
                Could not refresh. Showing saved details.
              </Text>

              <TouchableOpacity
                onPress={() => refetch()}
                disabled={isFetching}
              >
                <Text style={styles.staleRetry}>
                  {isFetching ? 'Retrying...' : 'Retry'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ==================================================
              STATUS OVERVIEW
          ================================================== */}

          <View style={styles.statusOverview}>
            <View style={styles.statusOverviewLeft}>
              <View style={styles.statusIcon}>
                <Ionicons
                  name={
                    isApproved
                      ? 'checkmark-circle-outline'
                      : isRejected
                        ? 'close-circle-outline'
                        : 'time-outline'
                  }
                  size={25}
                  color={isApproved
                    ? '#15966C'
                    : isRejected
                      ? '#D65353'
                      : '#C28A1B'}
                />
              </View>

              <View style={styles.statusHeading}>
                <Text style={styles.statusHeadingTitle}>
                  Request Status
                </Text>

                <Text style={styles.statusHeadingSubtitle}>
                  {isApproved
                    ? 'Your request has been approved.'
                    : isRejected
                      ? 'Your request has been rejected.'
                      : 'Your request is waiting for approval.'}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statusPill,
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
                  styles.statusPillText,
                  { color: colors.text },
                ]}
              >
                {status}
              </Text>
            </View>
          </View>

          {/* ==================================================
              MAIN DETAILS CARD
          ================================================== */}

          <View style={styles.mainCard}>

            {/* REQUEST TYPE */}

            <View style={styles.cardHeading}>
              <View style={styles.typeHeader}>
                <View
                  style={[
                    styles.typeIconContainer,
                    {
                      backgroundColor: `${getIconColor()}15`,
                    },
                  ]}
                >
                  <Ionicons
                    name={getIconName() as any}
                    size={27}
                    color={getIconColor()}
                  />
                </View>

                <View style={styles.typeHeaderContent}>
                  <Text style={styles.typeLabel}>
                    REQUEST TYPE
                  </Text>

                  <Text style={styles.typeValue}>
                    {requestTypeLabel(requestType)}
                  </Text>
                </View>
              </View>

              <View style={styles.referenceTag}>
                <Text style={styles.referenceTagText}>
                  ID: {request.id || id}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* REQUEST INFORMATION */}

            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderIcon}>
                <Ionicons
                  name="information-circle-outline"
                  size={19}
                  color="#642209"
                />
              </View>

              <Text style={styles.sectionTitle}>
                Request Information
              </Text>
            </View>

            <View style={styles.detailsGrid}>
              <DetailItem
                label="Request Date"
                value={formatDate(requestDate)}
                icon="calendar-outline"
                width={isMobile ? '100%' : isTablet ? '48%' : '31.5%'}
              />

              <DetailItem
                label="Requested Time"
                value={formatTime(request.requested_time)}
                icon="time-outline"
                width={isMobile ? '100%' : isTablet ? '48%' : '31.5%'}
              />

              <DetailItem
                label="Submitted On"
                value={formatDateTime(request.created_at)}
                icon="send-outline"
                width={isMobile ? '100%' : isTablet ? '48%' : '31.5%'}
              />

              <DetailItem
                label="Employee Code"
                value={employeeLabel}
                icon="person-outline"
                width={isMobile ? '100%' : isTablet ? '48%' : '31.5%'}
              />

              <DetailItem
                label="Shift"
                value={shift?.name || '—'}
                icon="briefcase-outline"
                width={isMobile ? '100%' : isTablet ? '48%' : '31.5%'}
              />
            </View>

            <View style={styles.divider} />

            {/* REASON */}

            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderIcon}>
                  <Ionicons
                    name="chatbox-ellipses-outline"
                    size={19}
                    color="#642209"
                  />
                </View>

                <Text style={styles.sectionTitle}>
                  Reason for Request
                </Text>
              </View>

              <View style={styles.reasonBox}>
                <Text style={styles.reasonText}>
                  {request.reason || 'No reason provided.'}
                </Text>
              </View>
            </View>

            {/* LOCATION */}

            {locationLabel && (
              <>
                <View style={styles.divider} />

                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeaderIcon}>
                      <Ionicons
                        name="location-outline"
                        size={19}
                        color="#642209"
                      />
                    </View>

                    <Text style={styles.sectionTitle}>
                      Location Information
                    </Text>
                  </View>

                  <View style={styles.locationBox}>
                    <View style={styles.locationIcon}>
                      <Ionicons
                        name="navigate-outline"
                        size={20}
                        color="#642209"
                      />
                    </View>

                    <View style={styles.locationContent}>
                      <Text style={styles.locationLabel}>
                        Captured Coordinates
                      </Text>

                      <Text style={styles.locationText}>
                        {locationLabel}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {/* HR RESPONSE */}

            {(isApproved || isRejected) && (
              <>
                <View style={styles.divider} />

                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeaderIcon}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={19}
                        color="#642209"
                      />
                    </View>

                    <Text style={styles.sectionTitle}>
                      HR Response
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.responseBox,
                      isApproved
                        ? styles.approvedBox
                        : styles.rejectedBox,
                    ]}
                  >
                    <Ionicons
                      name={
                        isApproved
                          ? 'checkmark-circle'
                          : 'close-circle'
                      }
                      size={23}
                      color={
                        isApproved
                          ? '#15966C'
                          : '#D65353'
                      }
                    />

                    <View style={styles.responseContent}>
                      <Text
                        style={[
                          styles.responseText,
                          isApproved
                            ? styles.approvedText
                            : styles.rejectedText,
                        ]}
                      >
                        {managerResponse}
                      </Text>

                      {request.approved_at && (
                        <Text style={styles.responseDate}>
                          {formatDateTime(request.approved_at)}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              </>
            )}

            {/* STATUS HISTORY */}

            <View style={styles.divider} />

            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionHeaderIcon}>
                  <Ionicons
                    name="time-outline"
                    size={19}
                    color="#642209"
                  />
                </View>

                <Text style={styles.sectionTitle}>
                  Status History
                </Text>
              </View>

              <View style={styles.timeline}>

                {/* SUBMITTED */}

                <View style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.timelineCircle,
                        { backgroundColor: '#129C91' },
                      ]}
                    />

                    <View style={styles.timelineLine} />
                  </View>

                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>
                      Request Submitted
                    </Text>

                    <Text style={styles.timelineDate}>
                      {formatDateTime(request.created_at)}
                    </Text>

                    <Text style={styles.timelineDescription}>
                      Your request was successfully submitted.
                    </Text>
                  </View>

                  <View style={styles.timelineBadge}>
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color="#15966C"
                    />
                  </View>
                </View>

                {/* APPROVED */}

                {isApproved && request.approved_at && (
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <View
                        style={[
                          styles.timelineCircle,
                          { backgroundColor: '#15966C' },
                        ]}
                      />
                    </View>

                    <View style={styles.timelineContent}>
                      <Text style={styles.timelineTitle}>
                        Request Approved
                      </Text>

                      <Text style={styles.timelineDate}>
                        {formatDateTime(request.approved_at)}
                      </Text>

                      <Text style={styles.timelineDescription}>
                        Your request has been approved by management.
                      </Text>
                    </View>

                    <View style={styles.timelineBadge}>
                      <Ionicons
                        name="checkmark"
                        size={15}
                        color="#15966C"
                      />
                    </View>
                  </View>
                )}

                {/* REJECTED */}

                {isRejected && request.approved_at && (
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <View
                        style={[
                          styles.timelineCircle,
                          { backgroundColor: '#D65353' },
                        ]}
                      />
                    </View>

                    <View style={styles.timelineContent}>
                      <Text style={styles.timelineTitle}>
                        Request Rejected
                      </Text>

                      <Text style={styles.timelineDate}>
                        {formatDateTime(request.approved_at)}
                      </Text>

                      <Text style={styles.timelineDescription}>
                        Your request was rejected by management.
                      </Text>
                    </View>

                    <View style={styles.timelineBadgeRejected}>
                      <Ionicons
                        name="close"
                        size={15}
                        color="#D65353"
                      />
                    </View>
                  </View>
                )}

                {/* PENDING */}

                {status === 'PENDING' && (
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <View
                        style={[
                          styles.timelineCircle,
                          { backgroundColor: '#D19A2A' },
                        ]}
                      />
                    </View>

                    <View style={styles.timelineContent}>
                      <Text style={styles.timelineTitle}>
                        Awaiting Approval
                      </Text>

                      <Text style={styles.timelineDate}>
                        Pending
                      </Text>

                      <Text style={styles.timelineDescription}>
                        Your request is waiting for management review.
                      </Text>
                    </View>

                    <View style={styles.timelineBadgePending}>
                      <Ionicons
                        name="time-outline"
                        size={15}
                        color="#B7791F"
                      />
                    </View>
                  </View>
                )}

              </View>
            </View>

            <View style={styles.divider} />

            {/* REQUEST ID */}

            <View style={styles.idSection}>
              <View style={styles.idIcon}>
                <Ionicons
                  name="finger-print-outline"
                  size={18}
                  color="#64748b"
                />
              </View>

              <View style={styles.idContent}>
                <Text style={styles.idLabel}>
                  Request Reference ID
                </Text>

                <Text style={styles.idValue}>
                  {request.id || id}
                </Text>
              </View>
            </View>

          </View>

          {/* ==================================================
              BOTTOM BACK BUTTON
          ================================================== */}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons
              name="arrow-back-outline"
              size={19}
              color="#129C91"
            />

            <Text style={styles.backButtonText}>
              Back to Requests
            </Text>
          </TouchableOpacity>

          <View style={styles.bottomSpace} />

        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   DETAIL ITEM COMPONENT
============================================================ */

function DetailItem({
  label,
  value,
  icon,
  width,
}: {
  label: string;
  value: string;
  icon: string;
  width: any;
}) {
  return (
    <View
      style={[
        styles.detailItem,
        { width },
      ]}
    >
      <View style={styles.detailIconContainer}>
        <Ionicons
          name={icon as any}
          size={19}
          color="#642209"
        />
      </View>

      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>
          {label}
        </Text>

        <Text
          style={styles.detailValue}
          numberOfLines={3}
        >
          {value}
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
    backgroundColor: '#F5F8FA',
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 30,
  },

  pageContent: {
    width: '100%',
    alignSelf: 'center',
  },

  /* HEADER */

  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },

  headerBack: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6ECEF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  headerTitleContainer: {
    flex: 1,
    minWidth: 0,
  },

  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#642209',
    letterSpacing: -0.5,
  },

  pageSubtitle: {
    fontSize: 13,
    color: '#7C8991',
    marginTop: 5,
    lineHeight: 19,
  },

  headerTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F5EDE9',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 9,
  },

  headerTagText: {
    color: '#642209',
    fontSize: 13,
    fontWeight: '700',
  },

  /* LOADING */

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F8FA',
    padding: 20,
  },

  loadingCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 35,
    paddingVertical: 35,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8D8D1',
    width: '100%',
    maxWidth: 360,
  },

  loadingText: {
    marginTop: 14,
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },

  /* ERROR */

  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#E6ECEF',
  },

  errorIcon: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#18252D',
  },

  emptyText: {
    color: '#642209',
    fontSize: 20,
    fontWeight: '500',
    marginTop: 9,
    marginBottom: 18,
    textAlign: 'center',
    lineHeight: 21,
  },

  backBtn: {
    backgroundColor: '#642209',
    paddingHorizontal: 23,
    paddingVertical: 13,
    borderRadius: 9,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  retryBtn: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 9,
    backgroundColor: '#F5EDE9',
  },

  retryBtnText: {
    color: '642209',
    fontWeight: '700',
  },

  /* REFRESH WARNING */

  staleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 16,
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F3DDAA',
    backgroundColor: '#FFFBF1',
  },

  staleText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#92400E',
  },

  staleRetry: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B7791F',
  },

  /* STATUS OVERVIEW */

  statusOverview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6ECEF',
    padding: 18,
    marginBottom: 18,
    gap: 10,
  },

  statusOverviewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },

  statusIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#eff8f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  statusHeading: {
    flex: 1,
    minWidth: 0,
  },

  statusHeadingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#26343C',
  },

  statusHeadingSubtitle: {
    fontSize: 12,
    color: '#87939B',
    marginTop: 5,
    lineHeight: 18,
  },

  statusPill: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },

  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  /* MAIN CARD */

  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 25,
    borderWidth: 1,
    borderColor: '#E3E9EC',
    shadowColor: '#26343C',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },

  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },

  typeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 180,
  },

  typeIconContainer: {
    width: 54,
    height: 54,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  typeHeaderContent: {
    flex: 1,
    minWidth: 0,
  },

  typeLabel: {
    fontSize: 10,
    color: '#94A0A7',
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 5,
  },

  typeValue: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1D2A32',
  },

  referenceTag: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#F3F7F8',
  },

  referenceTagText: {
    color: '#687780',
    fontSize: 11,
    fontWeight: '600',
  },

  divider: {
    height: 1,
    backgroundColor: '#EDF0F2',
    marginVertical: 22,
  },

  /* SECTION HEADERS */

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
    gap: 9,
  },

  sectionHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#F5EDE9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#27363E',
  },

  sectionBlock: {
    width: '100%',
  },

  /* DETAILS GRID */

  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
    columnGap: 0,
  },

  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    minHeight: 76,
    padding: 13,
    backgroundColor: '#F5EDE9',
    borderWidth: 1,
    borderColor: '#EDF1F2',
    borderRadius: 10,
  },

  detailIconContainer: {
    width: 37,
    height: 37,
    borderRadius: 9,
    backgroundColor: '#FCFAF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
    flexShrink: 0,
  },

  detailContent: {
    flex: 1,
    minWidth: 0,
  },

  detailLabel: {
    fontSize: 11,
    color: '#8A969D',
    fontWeight: '600',
    marginBottom: 6,
  },

  detailValue: {
    fontSize: 13,
    color: '#25343C',
    fontWeight: '700',
    lineHeight: 19,
  },

  /* REASON */

  reasonBox: {
    backgroundColor: '#EAE2DD',
    borderRadius: 10,
    padding: 17,
    borderWidth: 1,
    borderColor: '#EAE2DD',
    borderLeftWidth: 3,
    borderLeftColor: '#642209',
  },

  reasonText: {
    fontSize: 14,
    color: '#3E4C54',
    lineHeight: 23,
    fontWeight: '500',
  },

  /* LOCATION */

  locationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAFA',
    borderWidth: 1,
    borderColor: '#E8EFEF',
    borderRadius: 10,
    padding: 15,
    gap: 12,
  },

  locationIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#F5EDE9',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  locationContent: {
    flex: 1,
    minWidth: 0,
  },

  locationLabel: {
    fontSize: 11,
    color: '#87939B',
    fontWeight: '600',
    marginBottom: 5,
  },

  locationText: {
    fontSize: 13,
    color: '#33434B',
    fontWeight: '600',
  },

  /* HR RESPONSE */

  responseBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
  },

  approvedBox: {
    backgroundColor: '#F0FAF5',
    borderColor: '#D6EFE2',
  },

  rejectedBox: {
    backgroundColor: '#FFF5F5',
    borderColor: '#F5DEDE',
  },

  responseContent: {
    flex: 1,
    minWidth: 0,
  },

  responseText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },

  approvedText: {
    color: '#167A55',
  },

  rejectedText: {
    color: '#B23E3E',
  },

  responseDate: {
    fontSize: 11,
    color: '#87939B',
    marginTop: 7,
  },

  /* STATUS HISTORY */

  timeline: {
    paddingTop: 3,
    paddingLeft: 5,
  },

  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 85,
  },

  timelineLeft: {
    width: 27,
    alignItems: 'center',
    alignSelf: 'stretch',
  },

  timelineCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    zIndex: 1,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 50,
    backgroundColor: '#E5ECEC',
    marginTop: 4,
  },

  timelineContent: {
    flex: 1,
    paddingLeft: 9,
    paddingBottom: 18,
    minWidth: 0,
  },

  timelineTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#27363E',
  },

  timelineDate: {
    fontSize: 11,
    color: '#87939B',
    marginTop: 5,
  },

  timelineDescription: {
    fontSize: 12,
    color: '#64737B',
    marginTop: 5,
    lineHeight: 18,
  },

  timelineBadge: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: '#EAF7F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  timelineBadgeRejected: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: '#FFF0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  timelineBadgePending: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: '#FFF7E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  /* REQUEST ID */

  idSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    paddingVertical: 6,
  },

  idIcon: {
    width: 37,
    height: 37,
    borderRadius: 9,
    backgroundColor: '#F1F5F6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  idContent: {
    alignItems: 'flex-start',
  },

  idLabel: {
    fontSize: 10,
    color: '#89959C',
    fontWeight: '700',
    marginBottom: 4,
  },

  idValue: {
    fontSize: 12,
    color: '#53636C',
    fontWeight: '600',
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },

  /* BACK BUTTON */

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 18,
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D8D1',
  },

  backButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#642209',
  },

  bottomSpace: {
    height: 15,
  },

});
