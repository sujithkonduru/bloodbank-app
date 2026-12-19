import {
  useEmployeeStatus,
  useProfile,
} from '@/hooks/useEmployeeApi';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
// ============================================================
// BRAND COLORS
// ============================================================

const COLORS = {
  primary: '#8E040B',
  primaryDark: '#680208',
  primaryLight: '#F8E9EA',
  primarySoft: '#FCF4F4',

  secondary: '#283442',
  secondaryDark: '#1D2935',
  secondaryLight: '#E9EDF1',
  secondarySoft: '#F3F5F7',

  background: '#F7F8FA',
  white: '#FFFFFF',

  text: '#283442',
  muted: '#87919D',
  border: '#EDF0F2',

  green: '#168768',
  greenLight: '#E6F5EF',

  red: '#D83B45',
  redLight: '#FDECEE',

  amber: '#C88B2D',
  amberLight: '#FFF5E4',
};

interface ProfileApiData {
  shift?: string | null;
  [key: string]: any;
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { width } = useWindowDimensions();

  const isSmall = width <= 480;
  const isTablet = width > 580 && width <= 992;
  const isDesktop = width > 992;
  const isVerySmall = width <= 360;

  // ==========================================================
  // PROFILE API
  // ==========================================================

  const {
    data: profileResponse,
    isLoading: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
    isRefetching: profileRefetching,
  } = useProfile();

  // ==========================================================
  // EMPLOYEE STATUS API
  // ==========================================================

  const {
    data: statusResponse,
    isLoading: statusLoading,
    isError: statusError,
    refetch: refetchStatus,
    isRefetching: statusRefetching,
  } = useEmployeeStatus();

  // ==========================================================
  // MERGE PROFILE DATA
  // ==========================================================

  const statusEmployee = statusResponse?.employee || {};

  const profileApiData: ProfileApiData =
    (profileResponse as ProfileApiData | null) ?? {};

  const profileData: any = {
    ...(user || {}),
    ...(profileApiData || {}),
    ...(statusEmployee || {}),
    shift:
      statusEmployee?.shift ??
      profileApiData?.shift ??
      user?.shift ??
      null,
  };

  // ==========================================================
  // FULL NAME
  // ==========================================================

  const getFullName = () => {
    if (profileData?.full_name) {
      return String(profileData.full_name).trim();
    }

    if (profileData?.first_name && profileData?.last_name) {
      return `${profileData.first_name} ${profileData.last_name}`.trim();
    }

    if (profileData?.first_name) {
      return String(profileData.first_name);
    }

    if (profileData?.name) {
      return String(profileData.name);
    }

    return 'Employee';
  };

  const fullName = getFullName();

  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .map((name: string) => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'E';

  // ==========================================================
  // FORMAT TIME
  // ==========================================================

  const responses = async () => {
    const response = await axios.get("/your-profile-api");

    console.log(
      "PROFILE API RESPONSE:",
      JSON.stringify(response.data, null, 2)
    );
  }
  const formatTime = (time?: string | null) => {
    if (!time) return 'Not Assigned';

    try {
      const value = String(time).trim();
      const parts = value.split(':');

      if (parts.length < 2) return value;

      const hours = Number(parts[0]);
      const minutes = Number(parts[1]);

      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return value;
      }

      const hour12 = hours % 12 || 12;
      const ampm = hours >= 12 ? 'PM' : 'AM';

      return `${hour12}:${String(minutes).padStart(2, '0')} ${ampm}`;
    } catch {
      return String(time);
    }
  };

  // ==========================================================
  // FORMAT DATE
  // ==========================================================

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Not Specified';

    try {
      const date = new Date(dateString);

      if (Number.isNaN(date.getTime())) {
        return String(dateString);
      }

      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return String(dateString);
    }
  };

  // ==========================================================
  // SHIFT DETAILS
  // ==========================================================

  const shift = profileData?.shift;

  const getShiftName = () => {
    if (!shift) return 'Not Assigned';

    if (typeof shift === 'string') return shift;

    if (typeof shift === 'object' && shift?.name) {
      return String(shift.name);
    }

    return 'Not Assigned';
  };

  const shiftName = getShiftName();

  const shiftStartRaw =
    shift?.start_time ??
    profileData?.start_time ??
    null;

  const shiftEndRaw =
    shift?.end_time ??
    profileData?.end_time ??
    null;

  const shiftGracePeriod =
    shift?.grace_period_minutes ?? null;

  const shiftStartTime = formatTime(shiftStartRaw);
  const shiftEndTime = formatTime(shiftEndRaw);

  const hasShiftTiming =
    Boolean(shiftStartRaw) ||
    Boolean(shiftEndRaw) ||
    Boolean(shift);

  // ==========================================================
  // REFRESH
  // ==========================================================

  const handleRefresh = async () => {
    try {
      await Promise.all([
        refetchProfile(),
        refetchStatus(),
      ]);
    } catch (error) {
      console.error('Profile refresh error:', error);
    }
  };

  const isRefetching =
    profileRefetching || statusRefetching;

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = async () => {
    try {
      await logout();

      router.replace('/(login)');

      Toast.show({
        type: 'success',
        text1: 'Logged Out',
        text2: 'You have been logged out successfully.',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Logout Failed',
        text2: 'Could not logout. Please try again.',
      });
    }
  };

  // ==========================================================
  // PROFILE FIELDS
  // ==========================================================

  const profileFields = [
    {
      label: 'Employee Name',
      value: fullName,
      icon: 'person-outline' as const,
    },
    {
      label: 'Employee Code',
      value: profileData?.employee_code || '—',
      icon: 'id-card-outline' as const,
    },
    {
      label: 'Email',
      value: profileData?.email || '—',
      icon: 'mail-outline' as const,
    },
    {
      label: 'Mobile',
      value:
        profileData?.mobile ||
        profileData?.phone ||
        '—',
      icon: 'call-outline' as const,
    },
    {
      label: 'Role',
      value: profileData?.role || '—',
      icon: 'briefcase-outline' as const,
    },
    {
      label: 'Department',
      value: profileData?.department || '—',
      icon: 'business-outline' as const,
    },
    {
      label: 'Designation',
      value: profileData?.designation || '—',
      icon: 'ribbon-outline' as const,
    },
    {
      label: 'Shift',
      value: shiftName,
      icon: 'time-outline' as const,
    },
    {
      label: 'Employment Type',
      value:
        profileData?.employment_type ||
        'Not Specified',
      icon: 'briefcase-outline' as const,
    },
    {
      label: 'Joining Date',
      value: formatDate(profileData?.joining_date),
      icon: 'calendar-outline' as const,
    },
    {
      label: 'Gender',
      value:
        profileData?.gender ||
        'Not Specified',
      icon: 'male-female-outline' as const,
    },
    {
      label: 'Date of Birth',
      value: formatDate(profileData?.date_of_birth),
      icon: 'calendar-outline' as const,
    },
    {
      label: 'Salary',
      value: profileData?.salary
        ? `₹${profileData.salary}`
        : 'Not Specified',
      icon: 'cash-outline' as const,
    },
  ];

  // ==========================================================
  // STATUS ITEMS
  // ==========================================================

  const statusItems = [
    {
      label: 'Verification',
      value: profileData?.verified ? 'Verified' : 'Pending',
      icon: 'shield-checkmark-outline' as const,
      color: profileData?.verified
        ? COLORS.green
        : COLORS.amber,
      background: profileData?.verified
        ? COLORS.greenLight
        : COLORS.amberLight,
    },
    {
      label: 'Profile',
      value: profileData?.profile_completed
        ? 'Complete'
        : 'Incomplete',
      icon: 'person-outline' as const,
      color: profileData?.profile_completed
        ? COLORS.green
        : COLORS.amber,
      background: profileData?.profile_completed
        ? COLORS.greenLight
        : COLORS.amberLight,
    },
    {
      label: 'Face Embedding',
      value: profileData?.embedding_got ? 'Ready' : 'Pending',
      icon: 'scan-outline' as const,
      color: profileData?.embedding_got
        ? COLORS.green
        : COLORS.amber,
      background: profileData?.embedding_got
        ? COLORS.greenLight
        : COLORS.amberLight,
    },
    {
      label: 'Account',
      value: profileData?.status ? 'Active' : 'Inactive',
      icon: 'radio-button-on-outline' as const,
      color: profileData?.status
        ? COLORS.green
        : COLORS.red,
      background: profileData?.status
        ? COLORS.greenLight
        : COLORS.redLight,
    },
  ];

  // ==========================================================
  // LOADING
  // ==========================================================

  if (profileLoading && statusLoading && !user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />
        <Text style={styles.loadingText}>
          Loading profile...
        </Text>
      </View>
    );
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary, COLORS.secondary]}
            />
          }
        >
          <View
            style={[
              styles.mainContent,
              isDesktop && styles.desktopContent,
              isTablet && styles.tabletContent,
              isSmall && styles.mobileContent,
              isVerySmall && styles.tinyContent,
            ]}
          >
            {/* ================================================= */}
            {/* TOP HEADER */}
            {/* ================================================= */}

            <LinearGradient
              colors={['#F4E7E8', '#E9EDF1', '#DCE3E9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.heroBackground,
                isSmall && styles.heroBackgroundSmall,
                { paddingTop: insets.top + 18 }
              ]}
            >
              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.topIcon}
                  onPress={() => router.back()}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="grid-outline"
                    size={21}
                    color={COLORS.secondary}
                  />
                </TouchableOpacity>

                <View style={styles.topActions}>
                  <TouchableOpacity
                    style={styles.topIcon}
                    onPress={handleRefresh}
                    disabled={isRefetching}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="notifications-outline"
                      size={21}
                      color={COLORS.secondary}
                    />
                    <View style={styles.notificationDot} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.topIcon}
                    onPress={() => router.push('/settings' as any)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="settings-outline"
                      size={21}
                      color={COLORS.secondary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.heroBottomShape} />
            </LinearGradient>

            {/* ================================================= */}
            {/* PROFILE IDENTITY CARD */}
            {/* ================================================= */}

            <View style={styles.profileIdentity}>
              <View style={styles.avatarOuter}>
                <View style={styles.avatarMiddle}>
                  <LinearGradient
                    colors={[COLORS.secondary, COLORS.primary]}
                    style={styles.avatarCircle}
                  >
                    <Text style={styles.avatarInitial}>
                      {initials}
                    </Text>
                  </LinearGradient>
                </View>
              </View>

              <TouchableOpacity
                style={styles.avatarEdit}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="create-outline"
                  size={17}
                  color={COLORS.white}
                />
              </TouchableOpacity>

              <Text
                style={[
                  styles.avatarName,
                  isSmall && styles.avatarNameSmall,
                ]}
              >
                {fullName}
              </Text>

              <Text style={styles.avatarRole}>
                {profileData?.designation ||
                  profileData?.role ||
                  'Employee'}
              </Text>

              <View style={styles.profileMeta}>
                {profileData?.employee_code ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="id-card-outline"
                      size={15}
                      color={COLORS.primary}
                    />
                    <Text style={styles.metaText}>
                      {profileData.employee_code}
                    </Text>
                  </View>
                ) : null}

                {profileData?.joining_date ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="calendar-outline"
                      size={15}
                      color={COLORS.green}
                    />
                    <Text style={styles.metaText}>
                      Joined {formatDate(profileData.joining_date)}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.profileStatusRow}>
                {profileData?.verified && (
                  <View style={styles.verifiedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={COLORS.green}
                    />
                    <Text style={styles.verifiedText}>
                      Verified
                    </Text>
                  </View>
                )}

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: profileData?.status
                        ? COLORS.greenLight
                        : COLORS.redLight,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: profileData?.status
                          ? COLORS.green
                          : COLORS.red,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: profileData?.status
                          ? COLORS.green
                          : COLORS.red,
                      },
                    ]}
                  >
                    {profileData?.status ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroDescription}>
                Your employee information and account details
                in one place.
              </Text>
            </View>

            {/* ================================================= */}
            {/* ERROR BANNER */}
            {/* ================================================= */}

            {(profileError || statusError) && (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={COLORS.amber}
                />
                <Text style={styles.errorText}>
                  Some live profile information could not be
                  synchronized.
                </Text>
                <TouchableOpacity onPress={handleRefresh}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ================================================= */}
            {/* ACCOUNT OVERVIEW */}
            {/* ================================================= */}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Account Overview
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Your current profile status
                </Text>
              </View>

              <View style={styles.sectionIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={21}
                  color={COLORS.primary}
                />
              </View>
            </View>

            <View
              style={[
                styles.statusGrid,
                isSmall && styles.statusGridSmall,
                isDesktop && styles.statusGridDesktop,
              ]}
            >
              {statusItems.map((item) => (
                <View
                  key={item.label}
                  style={[
                    styles.statusCard,
                    isSmall && styles.statusCardSmall,
                    isVerySmall && styles.statusCardTiny,
                  ]}
                >
                  <View
                    style={[
                      styles.statusIconBox,
                      { backgroundColor: item.background },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={23}
                      color={item.color}
                    />
                  </View>

                  <Text
                    style={[
                      styles.statusValue,
                      { color: item.color },
                    ]}
                  >
                    {item.value}
                  </Text>

                  <Text style={styles.statusLabel}>
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* ================================================= */}
            {/* CURRENT SHIFT */}
            {/* ================================================= */}

            {hasShiftTiming && (
              <>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      Current Shift
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                      Your assigned working schedule
                    </Text>
                  </View>

                  <View style={styles.sectionIcon}>
                    <Ionicons
                      name="time-outline"
                      size={21}
                      color={COLORS.primary}
                    />
                  </View>
                </View>

                <View style={styles.shiftCard}>
                  <LinearGradient
                    colors={[COLORS.primary, COLORS.primaryDark]}
                    style={styles.shiftTopAccent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  />

                  <View style={styles.shiftHeader}>
                    <View style={styles.shiftIconBox}>
                      <Ionicons
                        name="time-outline"
                        size={23}
                        color={COLORS.white}
                      />
                    </View>

                    <View style={styles.shiftHeaderText}>
                      <Text style={styles.shiftTitle}>
                        {shiftName}
                      </Text>
                      <Text style={styles.shiftSubtitle}>
                        Assigned shift schedule
                      </Text>
                    </View>

                    <View style={styles.shiftTag}>
                      <View style={styles.shiftTagDot} />
                      <Text style={styles.shiftTagText}>
                        Assigned
                      </Text>
                    </View>
                  </View>

                  <View style={styles.shiftDivider} />

                  <View
                    style={[
                      styles.shiftTimeContainer,
                      isSmall && styles.shiftTimeContainerSmall,
                    ]}
                  >
                    <View style={styles.shiftTimeItem}>
                      <View style={styles.shiftTimeIcon}>
                        <Ionicons
                          name="log-in-outline"
                          size={20}
                          color={COLORS.green}
                        />
                      </View>

                      <Text style={styles.shiftTimeLabel}>
                        From Time
                      </Text>

                      <Text style={styles.shiftTimeValue}>
                        {shiftStartTime}
                      </Text>
                    </View>

                    <View style={styles.shiftVerticalDivider} />

                    <View style={styles.shiftTimeItem}>
                      <View
                        style={[
                          styles.shiftTimeIcon,
                          { backgroundColor: COLORS.redLight },
                        ]}
                      >
                        <Ionicons
                          name="log-out-outline"
                          size={20}
                          color={COLORS.primary}
                        />
                      </View>

                      <Text style={styles.shiftTimeLabel}>
                        To Time
                      </Text>

                      <Text style={styles.shiftTimeValue}>
                        {shiftEndTime}
                      </Text>
                    </View>

                    {shiftGracePeriod !== null && (
                      <>
                        <View style={styles.shiftVerticalDivider} />

                        <View style={styles.shiftTimeItem}>
                          <View
                            style={[
                              styles.shiftTimeIcon,
                              { backgroundColor: COLORS.amberLight },
                            ]}
                          >
                            <Ionicons
                              name="timer-outline"
                              size={20}
                              color={COLORS.amber}
                            />
                          </View>

                          <Text style={styles.shiftTimeLabel}>
                            Grace Period
                          </Text>

                          <Text style={styles.shiftTimeValue}>
                            {shiftGracePeriod} min
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                </View>
              </>
            )}

            {/* ================================================= */}
            {/* PERSONAL INFORMATION */}
            {/* ================================================= */}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Personal Information
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Your registered employee details
                </Text>
              </View>

              <View style={styles.sectionIcon}>
                <Ionicons
                  name="person-outline"
                  size={21}
                  color={COLORS.primary}
                />
              </View>
            </View>

            <View style={styles.detailsCard}>
              {profileFields.map((field, index) => (
                <View
                  key={field.label}
                  style={[
                    styles.detailRow,
                    index === profileFields.length - 1 &&
                    styles.detailRowLast,
                    isSmall && styles.detailRowSmall,
                  ]}
                >
                  <View style={styles.detailLeft}>
                    <View style={styles.detailIconBox}>
                      <Ionicons
                        name={field.icon}
                        size={19}
                        color={COLORS.primary}
                      />
                    </View>

                    <Text style={styles.detailLabel}>
                      {field.label}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.detailValue,
                      isSmall && styles.detailValueSmall,
                    ]}
                  >
                    {String(field.value)}
                  </Text>
                </View>
              ))}
            </View>

            {/* ================================================= */}
            {/* LOGOUT */}
            {/* ================================================= */}

            {/* <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.85}
            >
              <View style={styles.logoutIconBox}>
                <Ionicons
                  name="log-out-outline"
                  size={21}
                  color={COLORS.primary}
                />
              </View>

              <Text style={styles.logoutText}>
                Logout
              </Text>

              <Ionicons
                name="chevron-forward"
                size={20}
                color={COLORS.primary}
              />
            </TouchableOpacity> */}

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.85}
            >
              <Ionicons
                name="log-out-outline"
                size={21}
                color="#FFFFFF"
              />

              <Text style={styles.logoutText}>
                Logout
              </Text>
            </TouchableOpacity>

            <Text style={styles.versionText}>
              Employee Portal  •  Version 1.0.0
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

// ============================================================
// RESPONSIVE STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,


  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 45,
  },

  mainContent: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingHorizontal: 28,
  },

  desktopContent: {
    paddingHorizontal: 40,
  },

  tabletContent: {
    paddingHorizontal: 30,
  },

  mobileContent: {
    paddingHorizontal: 16,
  },

  tinyContent: {
    paddingHorizontal: 11,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },

  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: '600',
  },

  // ==========================================================
  // HERO HEADER
  // ==========================================================

  heroBackground: {
    marginHorizontal: -28,
    paddingHorizontal: 28,
    paddingTop: 15,
    paddingBottom: 100,
    minHeight: 200,
    position: 'relative',
    overflow: 'hidden',
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,

  },

  heroBackgroundSmall: {
    marginHorizontal: -16,
    paddingHorizontal: 19,
    paddingTop: 13,
    paddingBottom: 92,
    minHeight: 175,
  },

  heroBottomShape: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.22)',
    top: -120,
    right: -50,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    zIndex: 2,
  },

  topBarTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: 0.3,
  },

  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  topIcon: {
    width: 44,
    height: 44,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.86)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    position: 'relative',
  },

  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.white,
  },

  // ==========================================================
  // PROFILE IDENTITY
  // ==========================================================

  profileIdentity: {
    backgroundColor: COLORS.white,
    // borderTopLeftRadius: 34,
    // borderTopRightRadius: 34,
    marginTop: -68,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 24,
    zIndex: 3,
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 2,
    borderRadius: 34,
  },

  avatarOuter: {
    width: 130,
    height: 130,
    borderRadius: 65,
    padding: 4,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -64,
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 7,
  },

  avatarMiddle: {
    flex: 1,
    width: '100%',
    borderRadius: 60,
    padding: 4,
    backgroundColor: COLORS.secondaryLight,
  },

  avatarCircle: {
    flex: 1,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarInitial: {
    fontSize: 38,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 2,
  },

  avatarEdit: {
    position: 'absolute',
    top: 26,
    left: '50%',
    marginLeft: 30,
    width: 37,
    height: 37,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    elevation: 8,
  },

  avatarName: {
    marginTop: 14,
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.secondary,
    textAlign: 'center',
    letterSpacing: -0.4,
  },

  avatarNameSmall: {
    fontSize: 21,
  },

  avatarRole: {
    marginTop: 5,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.muted,
    textAlign: 'center',
  },

  profileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginTop: 14,
  },

  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  metaText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },

  profileStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 13,
  },

  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.greenLight,
  },

  verifiedText: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: '700',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },

  heroDescription: {
    maxWidth: 360,
    marginTop: 15,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    color: COLORS.muted,
    paddingHorizontal: 8,
  },

  // ==========================================================
  // ERROR
  // ==========================================================

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 14,
    marginTop: 15,
    marginBottom: 6,
    borderRadius: 16,
    backgroundColor: COLORS.amberLight,
  },

  errorText: {
    flex: 1,
    color: '#87520D',
    fontSize: 12,
    fontWeight: '600',
  },

  retryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  // ==========================================================
  // SECTION HEADERS
  // ==========================================================

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: -0.3,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
    fontWeight: '500',
  },

  sectionIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ==========================================================
  // STATUS GRID
  // ==========================================================

  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 13,
  },

  statusGridSmall: {
    gap: 10,
  },

  statusGridDesktop: {
    gap: 18,
  },

  statusCard: {
    flex: 1,
    minWidth: '22%',
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingVertical: 20,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.045,
    shadowRadius: 9,
    elevation: 2,
  },

  statusCardSmall: {
    minWidth: '47%',
    paddingVertical: 17,
  },

  statusCardTiny: {
    minWidth: '47%',
    paddingHorizontal: 5,
  },

  statusIconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },

  statusValue: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  statusLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
    marginTop: 5,
    textAlign: 'center',
  },

  // ==========================================================
  // SHIFT
  // ==========================================================

  shiftCard: {
    backgroundColor: COLORS.white,
    borderRadius: 23,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.045,
    shadowRadius: 11,
    elevation: 2,
  },

  shiftTopAccent: {
    height: 4,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },

  shiftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  shiftIconBox: {
    width: 47,
    height: 47,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  shiftHeaderText: {
    flex: 1,
    marginLeft: 12,
  },

  shiftTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  shiftSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  shiftTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  shiftTagDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },

  shiftTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.green,
  },

  shiftDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 19,
  },

  shiftTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },

  shiftTimeContainerSmall: {
    flexWrap: 'wrap',
    rowGap: 18,
  },

  shiftTimeItem: {
    flex: 1,
    alignItems: 'center',
    minWidth: 80,
  },

  shiftTimeIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.greenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 9,
  },

  shiftTimeLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  shiftTimeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: 5,
    textAlign: 'center',
  },

  shiftVerticalDivider: {
    width: 1,
    height: 65,
    backgroundColor: COLORS.border,
    marginHorizontal: 7,
  },

  // ==========================================================
  // PROFILE DETAILS
  // ==========================================================

  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 5,
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 65,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
    gap: 12,
  },

  detailRowSmall: {
    minHeight: 62,
    gap: 6,
  },

  detailRowLast: {
    borderBottomWidth: 0,
  },

  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },

  detailIconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  detailLabel: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  detailValue: {
    maxWidth: '48%',
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
    flexShrink: 1,
  },

  detailValueSmall: {
    maxWidth: '48%',
    fontSize: 11,
  },

  // ==========================================================
  // LOGOUT
  // ==========================================================

  // logoutBtn: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   justifyContent: 'center',
  //   gap: 12,
  //   backgroundColor: COLORS.white,
  //   borderWidth: 1,
  //   borderColor: '#F0DCDD',
  //   borderRadius: 19,
  //   paddingVertical: 15,
  //   paddingHorizontal: 18,
  //   marginTop: 26,
  //   marginBottom: 26,
  // },

  // logoutIconBox: {
  //   width: 37,
  //   height: 37,
  //   borderRadius: 12,
  //   backgroundColor: COLORS.redLight,
  //   justifyContent: 'center',
  //   alignItems: 'center',
  // },

  // logoutText: {
  //   flex: 1,
  //   color: COLORS.primary,
  //   fontWeight: '800',
  //   fontSize: 14,
  // },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#8E040B',
    borderRadius: 19,
    paddingVertical: 15,
    paddingHorizontal: 18,
    marginTop: 26,
    marginBottom: 26,
  },

  logoutText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },

  versionText: {
    textAlign: 'center',
    color: '#A0A6B2',
    fontSize: 11,
    marginTop: 20,
    marginBottom: 15,
    fontWeight: '500',
  },
});
