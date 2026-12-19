// // app/(employee)/permission-details/[id].tsx

// import React from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   ActivityIndicator,
//   ScrollView,
//   TouchableOpacity,
//   Share,
//   Platform,
// } from 'react-native';
// import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
// import QRCode from 'react-native-qrcode-svg';
// import { Ionicons } from '@expo/vector-icons';
// import { usePermissionRequestDetails } from '@/hooks/useEmployeeApi';
// import {
//   PERMISSION_STATUS_COLORS,
//   PermissionStatus,
//   permissionTypeLabel,
// } from '@/constants/permission';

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

// function formatTimeOnly(value: string | null | undefined) {
//   if (!value) return '—';
//   const d = new Date(value);
//   if (Number.isNaN(d.getTime())) return value;
//   return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
// }

// export default function PermissionDetailsScreen() {
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const router = useRouter();
//   const { data, isLoading, isError, refetch } = usePermissionRequestDetails(id);

//   // Debug log
//   console.log('📱 Permission Details - ID:', id);
//   console.log('📱 Data:', data);

//   if (isLoading) {
//     return (
//       <View style={styles.center}>
//         <Stack.Screen options={{ headerShown: true, title: 'Permission Pass' }} />
//         <ActivityIndicator size="large" color="#3b82f6" />
//       </View>
//     );
//   }

//   if (isError || !data) {
//     return (
//       <View style={styles.center}>
//         <Stack.Screen options={{ headerShown: true, title: 'Permission Pass' }} />
//         <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
//         <Text style={styles.emptyText}>Couldn&apos;t load this permission.</Text>
//         <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
//           <Text style={styles.backBtnText}>Go Back</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   const { permission, employee, shift } = data;
//   const status: PermissionStatus = permission.status || 'PENDING';
//   const colors = PERMISSION_STATUS_COLORS[status] || PERMISSION_STATUS_COLORS.PENDING;
//   const isApproved = status === 'APPROVED';

//   // The QR encodes what a security desk needs to verify the pass at a
//   // glance / with a scanner: who it belongs to and the approved window.
//   // It is NOT a cryptographic token - it mirrors the approved record so it
//   // can be validated visually or looked up by permission id against
//   // GET /api/hr/getpermissionRequests.
//   const qrPayload = JSON.stringify({
//     type: 'PERMISSION_PASS',
//     permission_id: permission.id,
//     employee_code: employee.employee_code,
//     employee_name: employee.name,
//     approved_from: permission.approved_from,
//     approved_to: permission.approved_to,
//   });

//   const handleShare = () => {
//     Share.share({
//       message: `Permission Pass\n${employee.name} (${employee.employee_code})\n${formatDateTime(
//         permission.approved_from
//       )} - ${formatDateTime(permission.approved_to)}\nPermission ID: ${permission.id}`,
//     });
//   };

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <Stack.Screen options={{ headerShown: true, title: 'Permission Pass' }} />

//       <View style={[styles.statusBanner, { backgroundColor: colors.bg }]}>
//         <Text style={[styles.statusBannerText, { color: colors.text }]}>{status}</Text>
//       </View>

//       {isApproved ? (
//         <View style={styles.passCard}>
//           <View style={styles.passHeader}>
//             <Text style={styles.passTitle}>Permission Pass</Text>
//             <Text style={styles.passSubtitle}>{permissionTypeLabel(permission.type)}</Text>
//           </View>

//           <View style={styles.qrWrapper}>
//             <QRCode value={qrPayload} size={200} backgroundColor="#ffffff" color="#0f172a" />
//           </View>

//           <Text style={styles.qrHint}>Show this to security when leaving / re-entering</Text>

//           <View style={styles.divider} />

//           <Field label="Employee" value={`${employee.name} (${employee.employee_code})`} />
//           <Field label="Shift" value={shift?.name || '—'} />
//           <Field
//             label="Approved Window"
//             value={`${formatTimeOnly(permission.approved_from)} - ${formatTimeOnly(
//               permission.approved_to
//             )}`}
//           />
//           <Field label="Date" value={formatDateTime(permission.approved_from).split(',')[0]} />
//           {permission.approved_minutes != null && (
//             <Field label="Duration" value={`${permission.approved_minutes} min`} />
//           )}
//           <Field label="Reason" value={permission.reason || '—'} />
//           <Field label="Permission ID" value={permission.id} mono />

//           <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.8}>
//             <Ionicons name="share-outline" size={18} color="#ffffff" />
//             <Text style={styles.shareBtnText}>Share Pass</Text>
//           </TouchableOpacity>
//         </View>
//       ) : status === 'PENDING' ? (
//         <View style={styles.infoCard}>
//           <Ionicons name="hourglass-outline" size={40} color="#b45309" />
//           <Text style={styles.infoTitle}>Waiting for approval</Text>
//           <Text style={styles.infoText}>
//             The QR pass will appear here once HR approves this permission request.
//           </Text>
//           <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()} activeOpacity={0.8}>
//             <Text style={styles.retryBtnText}>Refresh</Text>
//           </TouchableOpacity>
//         </View>
//       ) : (
//         <View style={styles.infoCard}>
//           <Ionicons name="close-circle-outline" size={40} color="#dc2626" />
//           <Text style={styles.infoTitle}>Request Rejected</Text>
//           {!!permission.rejection_reason && (
//             <Text style={styles.infoText}>{permission.rejection_reason}</Text>
//           )}
//         </View>
//       )}

//       {!isApproved && (
//         <>
//           <Field label="Requested Window" value={`${formatDateTime(permission.requested_from)} - ${formatDateTime(permission.requested_to)}`} />
//           <Field label="Reason" value={permission.reason || '—'} />
//         </>
//       )}
//     </ScrollView>
//   );
// }

// function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
//   return (
//     <View style={styles.field}>
//       <Text style={styles.fieldLabel}>{label}</Text>
//       <Text style={[styles.fieldValue, mono && styles.fieldValueMono]}>{value}</Text>
//     </View>
//   );
// }

// // Small helper for platform-specific monospace font
// function getMonospaceFont() {
//   return Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: '#f8fafc' },
//   center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
//   emptyText: { color: '#94a3b8', fontSize: 15, fontWeight: '500', marginTop: 12, marginBottom: 16 },
//   backBtn: { backgroundColor: '#3b82f6', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
//   backBtnText: { color: '#fff', fontWeight: '700' },

//   content: { padding: 24, paddingBottom: 60 },

//   statusBanner: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20 },
//   statusBannerText: { fontWeight: '800', fontSize: 13, letterSpacing: 0.5 },

//   passCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 20,
//     padding: 24,
//     borderWidth: 1,
//     borderColor: '#e2e8f0',
//     shadowColor: '#64748b',
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 16,
//     elevation: 3,
//     alignItems: 'center',
//   },

//   passHeader: { alignItems: 'center', marginBottom: 20 },
//   passTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
//   passSubtitle: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },

//   qrWrapper: {
//     padding: 16,
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: '#f1f5f9',
//   },

//   qrHint: { fontSize: 12, color: '#94a3b8', marginTop: 12, textAlign: 'center' },

//   divider: { height: 1, backgroundColor: '#f1f5f9', alignSelf: 'stretch', marginVertical: 20 },

//   shareBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//     backgroundColor: '#3b82f6',
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignSelf: 'stretch',
//     marginTop: 8,
//   },
//   shareBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },

//   infoCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     padding: 28,
//     alignItems: 'center',
//     borderWidth: 1,
//     borderColor: '#f1f5f9',
//     marginBottom: 16,
//   },
//   infoTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 12 },
//   infoText: { fontSize: 13, color: '#64748b', marginTop: 6, textAlign: 'center' },

//   retryBtn: {
//     marginTop: 16,
//     paddingHorizontal: 24,
//     paddingVertical: 10,
//     backgroundColor: '#3b82f6',
//     borderRadius: 8,
//   },
//   retryBtnText: { color: '#ffffff', fontWeight: '600' },

//   field: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     padding: 18,
//     marginTop: 14,
//     borderWidth: 1,
//     borderColor: '#f1f5f9',
//     alignSelf: 'stretch',
//     width: '100%',
//   },
//   fieldLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '700', letterSpacing: 0.5, marginBottom: 6 },
//   fieldValue: { fontSize: 15, color: '#0f172a', fontWeight: '600', lineHeight: 22 },
//   fieldValueMono: { fontFamily: getMonospaceFont() },
// });



import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import {
  PermissionStatus,
  permissionTypeLabel,
} from '@/constants/permission';
import { usePermissionRequestDetails } from '@/hooks/useEmployeeApi';

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  background: '#F4F6F8',
  white: '#FFFFFF',
  text: '#283442',
  muted: '#87919C',
  border: '#E9EDF1',
  lightRed: '#FCEDEF',
  lightBlue: '#EDF1F5',
  green: '#16865B',
  lightGreen: '#E7F5EE',
  orange: '#C47A18',
  lightOrange: '#FFF4E3',
  red: '#D93636',
  lightGrey: '#F7F8FA',
};

function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeOnly(value: string | null | undefined) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getMonospaceFont() {
  return Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  });
}

function getStatusStyle(status: PermissionStatus) {
  switch (status) {
    case 'APPROVED':
      return {
        color: COLORS.green,
        background: COLORS.lightGreen,
        icon: 'checkmark-circle' as const,
        title: 'Permission Approved',
        subtitle: 'Your permission pass is ready.',
      };

    case 'REJECTED':
      return {
        color: COLORS.red,
        background: COLORS.lightRed,
        icon: 'close-circle' as const,
        title: 'Request Rejected',
        subtitle: 'Your permission request was not approved.',
      };

    default:
      return {
        color: COLORS.orange,
        background: COLORS.lightOrange,
        icon: 'time' as const,
        title: 'Waiting for Approval',
        subtitle: 'Your request is being reviewed by HR.',
      };
  }
}

export default function PermissionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError, refetch } =
    usePermissionRequestDetails(id);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading permission details...</Text>
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />

        <View style={styles.errorIcon}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={COLORS.primary}
          />
        </View>

        <Text style={styles.errorTitle}>Unable to Load</Text>
        <Text style={styles.errorText}>
          Couldn't load this permission. Please try again.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => refetch()}
        >
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { permission, employee, shift } = data;

  const status: PermissionStatus = permission.status || 'PENDING';

  const isApproved = status === 'APPROVED';
  const isPending = status === 'PENDING';

  const statusStyle = getStatusStyle(status);

  const qrPayload = JSON.stringify({
    type: 'PERMISSION_PASS',
    permission_id: permission.id,
    employee_code: employee.employee_code,
    employee_name: employee.name,
    approved_from: permission.approved_from,
    approved_to: permission.approved_to,
  });

  const handleShare = () => {
    Share.share({
      message: `Permission Pass\n${employee.name} (${employee.employee_code})\n${formatDateTime(
        permission.approved_from
      )} - ${formatDateTime(permission.approved_to)}\nPermission ID: ${permission.id}`,
    });
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.white}
      />

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back"
              size={23}
              color={COLORS.secondary}
            />
          </TouchableOpacity>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Permission Pass</Text>
            <Text style={styles.headerSubtitle}>
              Permission details
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => refetch()}
            activeOpacity={0.7}
          >
            <Ionicons
              name="refresh-outline"
              size={22}
              color={COLORS.secondary}
            />
          </TouchableOpacity>
        </View>

        {/* <View style={styles.headerBottom}>
          <View style={styles.headerBadge}>
            <Ionicons
              name="shield-checkmark-outline"
              size={16}
              color={COLORS.primary}
            />
            <Text style={styles.headerBadgeText}>
              EMPLOYEE PORTAL
            </Text>
          </View>

          <Text style={styles.headerDescription}>
            Manage and view your permission information.
          </Text>
        </View> */}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* STATUS CARD */}
        <View style={styles.statusCard}>
          <View
            style={[
              styles.statusIcon,
              { backgroundColor: statusStyle.background },
            ]}
          >
            <Ionicons
              name={statusStyle.icon}
              size={28}
              color={statusStyle.color}
            />
          </View>

          <View style={styles.statusContent}>
            <Text style={styles.statusLabel}>REQUEST STATUS</Text>
            <Text
              style={[
                styles.statusTitle,
                { color: statusStyle.color },
              ]}
            >
              {statusStyle.title}
            </Text>
            <Text style={styles.statusDescription}>
              {statusStyle.subtitle}
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusStyle.background },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: statusStyle.color },
              ]}
            >
              {status}
            </Text>
          </View>
        </View>

        {/* EMPLOYEE CARD */}
        <View style={styles.employeeCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="person-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.sectionTitle}>
              Employee Information
            </Text>
          </View>

          <View style={styles.employeeInfo}>
            <View style={styles.avatar}>
              <Ionicons
                name="person"
                size={30}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.employeeText}>
              <Text style={styles.employeeName}>
                {employee.name}
              </Text>
              <Text style={styles.employeeCode}>
                {employee.employee_code}
              </Text>
            </View>

            <View style={styles.employeeCheck}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={COLORS.green}
              />
            </View>
          </View>

          <View style={styles.employeeDivider} />

          <View style={styles.employeeFooter}>
            <View style={styles.employeeFooterItem}>
              <Ionicons
                name="briefcase-outline"
                size={17}
                color={COLORS.muted}
              />
              <Text style={styles.employeeFooterText}>
                {shift?.name || 'No Shift'}
              </Text>
            </View>

            <View style={styles.employeeFooterItem}>
              <Ionicons
                name="document-text-outline"
                size={17}
                color={COLORS.muted}
              />
              <Text style={styles.employeeFooterText}>
                {permissionTypeLabel(permission.type)}
              </Text>
            </View>
          </View>
        </View>

        {/* APPROVED QR PASS */}
        {isApproved && (
          <View style={styles.passCard}>
            <View style={styles.passHeader}>
              <View>
                <Text style={styles.passTitle}>
                  Digital Permission Pass
                </Text>
                <Text style={styles.passSubtitle}>
                  Scan to verify your permission
                </Text>
              </View>

              <View style={styles.passHeaderIcon}>
                <Ionicons
                  name="qr-code-outline"
                  size={24}
                  color={COLORS.primary}
                />
              </View>
            </View>

            <View style={styles.qrContainer}>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={qrPayload}
                  size={190}
                  backgroundColor="#FFFFFF"
                  color={COLORS.secondary}
                />
              </View>
            </View>

            <View style={styles.qrHintContainer}>
              <Ionicons
                name="information-circle-outline"
                size={17}
                color={COLORS.primary}
              />

              <Text style={styles.qrHint}>
                Show this QR code to security when leaving or re-entering.
              </Text>
            </View>

            <View style={styles.passDivider} />

            <View style={styles.passValid}>
              <Ionicons
                name="shield-checkmark"
                size={18}
                color={COLORS.green}
              />
              <Text style={styles.passValidText}>
                Approved Permission Pass
              </Text>
            </View>

            <TouchableOpacity
              style={styles.shareButton}
              onPress={handleShare}
              activeOpacity={0.8}
            >
              <Ionicons
                name="share-social-outline"
                size={19}
                color={COLORS.white}
              />
              <Text style={styles.shareButtonText}>
                Share Permission Pass
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* PENDING CARD */}
        {isPending && (
          <View style={styles.messageCard}>
            <View
              style={[
                styles.messageIcon,
                { backgroundColor: COLORS.lightOrange },
              ]}
            >
              <Ionicons
                name="hourglass-outline"
                size={35}
                color={COLORS.orange}
              />
            </View>

            <Text style={styles.messageTitle}>
              Waiting for Approval
            </Text>

            <Text style={styles.messageDescription}>
              Your permission request has been submitted successfully.
              The QR permission pass will be available once HR approves
              your request.
            </Text>

            <TouchableOpacity
              style={styles.refreshButton}
              onPress={() => refetch()}
              activeOpacity={0.8}
            >
              <Ionicons
                name="refresh-outline"
                size={18}
                color={COLORS.white}
              />
              <Text style={styles.refreshButtonText}>
                Refresh Status
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* REJECTED CARD */}
        {!isApproved && !isPending && (
          <View style={styles.messageCard}>
            <View
              style={[
                styles.messageIcon,
                { backgroundColor: COLORS.lightRed },
              ]}
            >
              <Ionicons
                name="close-circle-outline"
                size={35}
                color={COLORS.red}
              />
            </View>

            <Text style={styles.messageTitle}>
              Request Rejected
            </Text>

            <Text style={styles.messageDescription}>
              Your permission request was not approved.
            </Text>

            {!!permission.rejection_reason && (
              <View style={styles.rejectionBox}>
                <Text style={styles.rejectionLabel}>
                  REJECTION REASON
                </Text>
                <Text style={styles.rejectionText}>
                  {permission.rejection_reason}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* PERMISSION DETAILS */}
        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="calendar-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.sectionTitle}>
              Permission Details
            </Text>
          </View>

          {isApproved ? (
            <>
              <DetailRow
                icon="calendar-outline"
                label="Permission Date"
                value={formatDateTime(
                  permission.approved_from
                ).split(',')[0]}
              />

              <DetailRow
                icon="time-outline"
                label="Approved Time"
                value={`${formatTimeOnly(
                  permission.approved_from
                )} - ${formatTimeOnly(permission.approved_to)}`}
              />

              {permission.approved_minutes != null && (
                <DetailRow
                  icon="hourglass-outline"
                  label="Duration"
                  value={`${permission.approved_minutes} minutes`}
                />
              )}
            </>
          ) : (
            <>
              <DetailRow
                icon="calendar-outline"
                label="Requested From"
                value={formatDateTime(permission.requested_from)}
              />

              <DetailRow
                icon="calendar-outline"
                label="Requested To"
                value={formatDateTime(permission.requested_to)}
              />
            </>
          )}

          <DetailRow
            icon="document-text-outline"
            label="Permission Type"
            value={permissionTypeLabel(permission.type)}
          />

          <DetailRow
            icon="chatbox-ellipses-outline"
            label="Reason"
            value={permission.reason || '—'}
          />

          <View style={styles.detailDivider} />

          <Text style={styles.idLabel}>PERMISSION ID</Text>

          <View style={styles.idContainer}>
            <Text style={styles.idValue}>
              {permission.id}
            </Text>
            <Ionicons
              name="finger-print-outline"
              size={19}
              color={COLORS.muted}
            />
          </View>
        </View>

        {/* BOTTOM INFORMATION */}
        <View style={styles.footerInfo}>
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={COLORS.muted}
          />
          <Text style={styles.footerInfoText}>
            This permission information is generated from your
            employee records.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={COLORS.primary}
        />
      </View>

      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 24,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 14,
    fontWeight: '500',
  },

  /* HEADER */

  header: {
    backgroundColor: COLORS.white,
    paddingTop: Platform.OS === 'ios' ? 52 : (StatusBar.currentHeight || 0) + 22,
    paddingHorizontal: 20,
    paddingBottom: 23,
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
    backgroundColor: '#F8E9EA',
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },

  headerBottom: {
    marginTop: 23,
  },

  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.lightRed,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  headerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },

  headerDescription: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 10,
  },

  /* SCROLL */

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 40,
  },

  /* STATUS */

  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  statusIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },

  statusContent: {
    flex: 1,
    marginLeft: 12,
  },

  statusLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },

  statusDescription: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 4,
  },

  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 5,
  },

  statusPillText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* EMPLOYEE */

  employeeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: COLORS.lightRed,
    borderWidth: 2,
    borderColor: '#F1D9DC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  employeeText: {
    flex: 1,
    marginLeft: 13,
  },

  employeeName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  employeeCode: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  employeeCheck: {
    padding: 5,
  },

  employeeDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },

  employeeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },

  employeeFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },

  employeeFooterText: {
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: '600',
  },

  /* QR PASS */

  passCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 19,
    marginBottom: 16,
  },

  passHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  passTitle: {
    fontSize: 16,
    color: COLORS.secondary,
    fontWeight: '800',
  },

  passSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  passHeaderIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
  },

  qrContainer: {
    alignItems: 'center',
    marginTop: 22,
  },

  qrWrapper: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  qrHintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 17,
    paddingHorizontal: 5,
  },

  qrHint: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    flex: 1,
    lineHeight: 17,
  },

  passDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },

  passValid: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 17,
  },

  passValidText: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: '700',
  },

  shareButton: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  shareButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },

  /* PENDING / REJECTED */

  messageCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 25,
    alignItems: 'center',
    marginBottom: 16,
  },

  messageIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },

  messageTitle: {
    color: COLORS.secondary,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 17,
  },

  messageDescription: {
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    color: COLORS.muted,
    marginTop: 9,
  },

  refreshButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 23,
    height: 46,
    borderRadius: 14,
    marginTop: 20,
  },

  refreshButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  rejectionBox: {
    width: '100%',
    backgroundColor: COLORS.lightRed,
    padding: 15,
    borderRadius: 14,
    marginTop: 18,
  },

  rejectionLabel: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },

  rejectionText: {
    color: COLORS.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },

  /* DETAILS */

  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },

  detailValue: {
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: '700',
    marginTop: 5,
    lineHeight: 19,
  },

  detailDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },

  idLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  idContainer: {
    backgroundColor: COLORS.lightGrey,
    borderRadius: 12,
    padding: 13,
    marginTop: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  idValue: {
    fontFamily: getMonospaceFont(),
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },

  /* FOOTER */

  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    marginTop: 3,
    marginBottom: 15,
  },

  footerInfoText: {
    fontSize: 10,
    color: COLORS.muted,
    flex: 1,
    lineHeight: 16,
  },

  /* ERROR */

  errorIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: COLORS.lightRed,
    justifyContent: 'center',
    alignItems: 'center',
  },

  errorTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: 17,
  },

  errorText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 13,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  secondaryButton: {
    marginTop: 12,
    padding: 10,
  },

  secondaryButtonText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
});
