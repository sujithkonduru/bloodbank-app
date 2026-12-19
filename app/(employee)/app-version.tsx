import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const COLORS = {
  primary: '#8E040B',
  primaryDark: '#680208',
  primaryLight: '#F7E8E9',
  primarySoft: '#FCF4F4',
  secondary: '#283442',
  secondaryLight: '#E9EDF1',
  background: '#F7F8FA',
  white: '#FFFFFF',
  text: '#283442',
  muted: '#87919D',
  border: '#E9EAF0',
};


export default function AppVersionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isSmall = width <= 480;
  const isTablet = width > 580 && width <= 992;
  const isDesktop = width > 992;
  const appName = Constants.expoConfig?.name ?? 'Attendance';
  const appVersion =
    Constants.nativeAppVersion ??
    Constants.expoConfig?.version ??
    '1.0.0';
  const buildNumber = Constants.nativeBuildVersion ?? '1';
  const sdkVersion =
    Constants.expoConfig?.sdkVersion ?? '57.0.0';

  const versionDetails = [
    {
      label: 'Application Name',
      value: appName,
      icon: 'apps-outline' as const,
    },
    {
      label: 'App Version',
      value: appVersion,
      icon: 'code-slash-outline' as const,
    },
    {
      label: 'Build Number',
      value: buildNumber,
      icon: 'construct-outline' as const,
    },
    {
      label: 'Expo SDK',
      value: sdkVersion,
      icon: 'layers-outline' as const,
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 35 }]}

        >
          <View
            style={[
              styles.mainContent,
              isDesktop && styles.desktopContent,
              isTablet && styles.tabletContent,
              isSmall && styles.mobileContent,
            ]}
          >

            <LinearGradient
              colors={[
                '#F0DFE0',
                '#E9EDF1',
                '#F7F8FA',
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.heroBackground,
                isSmall && styles.heroBackgroundSmall,
                { paddingTop: insets.top + 18 }]}
            >
              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.topIcon}
                  onPress={() => router.back()}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name="arrow-back"
                    size={21}
                    color={COLORS.secondary}
                  />
                </TouchableOpacity>

                <View style={styles.topIcon}>
                  <Ionicons
                    name="information-circle-outline"
                    size={21}
                    color={COLORS.secondary}
                  />
                </View>
              </View>
            </LinearGradient>

            {/* ============================================== */}
            {/* APP INFORMATION CARD */}
            {/* ============================================== */}

            <View style={styles.profileCard}>
              {/* APP LOGO */}

              <View style={styles.logoOuter}>
                <View style={styles.logoInner}>
                  <Image
                    source={require('../../assets/images/logo1.png')}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                </View>
              </View>

              {/* APP NAME */}

              <Text style={styles.appName}>
                {appName}
              </Text>

              <Text style={styles.appSubtitle}>
                Employee Attendance Application
              </Text>

              {/* VERSION BADGE */}

              <View style={styles.versionBadge}>
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={COLORS.primary}
                />

                <Text style={styles.versionBadgeText}>
                  Version {appVersion}
                </Text>
              </View>

              <Text style={styles.heroDescription}>
                Application information and version details
                in one place.
              </Text>
            </View>

            {/* ============================================== */}
            {/* VERSION DETAILS HEADER */}
            {/* ============================================== */}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Version Details
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Your application information
                </Text>
              </View>

              <View style={styles.sectionIcon}>
                <Ionicons
                  name="information-outline"
                  size={21}
                  color={COLORS.primary}
                />
              </View>
            </View>

            {/* ============================================== */}
            {/* VERSION DETAILS */}
            {/* ============================================== */}

            <View style={styles.detailsCard}>
              {versionDetails.map((item, index) => (
                <View
                  key={item.label}
                  style={[
                    styles.detailRow,
                    index === versionDetails.length - 1 &&
                    styles.detailRowLast,
                    isSmall && styles.detailRowSmall,
                  ]}
                >
                  <View style={styles.detailLeft}>
                    <View style={styles.detailIconBox}>
                      <Ionicons
                        name={item.icon}
                        size={19}
                        color={COLORS.primary}
                      />
                    </View>

                    <Text style={styles.detailLabel}>
                      {item.label}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.detailValue,
                      isSmall && styles.detailValueSmall,
                    ]}
                  >
                    {String(item.value)}
                  </Text>
                </View>
              ))}
            </View>

            {/* ============================================== */}
            {/* FOOTER */}
            {/* ============================================== */}

            <View style={styles.footer}>
              <Text style={styles.poweredBy}>
                POWERED BY
              </Text>

              <Text style={styles.brandName}>
                STACKENZO
              </Text>

              <View style={styles.footerDivider} />

              <Text style={styles.copyright}>
                © {new Date().getFullYear()} All rights reserved.
              </Text>
            </View>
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
    paddingBottom: 35,
  },

  mainContent: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 28,
  },

  desktopContent: {
    paddingHorizontal: 40,
  },

  tabletContent: {
    paddingHorizontal: 25,
  },

  mobileContent: {
    paddingHorizontal: 16,
  },

  // ==========================================================
  // HEADER
  // ==========================================================

  heroBackground: {
    marginHorizontal: -28,
    paddingHorizontal: 28,
    paddingTop: 18,
    paddingBottom: 100,
    minHeight: 190,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },

  heroBackgroundSmall: {
    marginHorizontal: -16,
    paddingHorizontal: 19,
    paddingTop: 15,
    paddingBottom: 90,
    minHeight: 170,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
  },

  topBarTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: 0.3,
  },

  topIcon: {
    width: 44,
    height: 44,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.white,
  },

  // ==========================================================
  // APP PROFILE CARD
  // ==========================================================

  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 30,
    marginTop: -65,
    paddingHorizontal: 22,
    paddingBottom: 25,
    alignItems: 'center',
    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.055,
    shadowRadius: 12,
    elevation: 3,

  },

  logoOuter: {
    width: 132,
    height: 132,
    borderRadius: 70,
    padding: 5,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -64,
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 7,
  },

  logoInner: {
    flex: 1,
    width: '100%',
    borderRadius: 60,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    overflow: 'hidden'
  },

  logo: {
    width: '100%',
    height: '100%',
  },

  appName: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 15,
  },

  appSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    fontWeight: '500',
    marginTop: 6,
    textAlign: 'center',
  },

  versionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    marginTop: 15,
  },

  versionBadgeText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  heroDescription: {
    maxWidth: 330,
    marginTop: 15,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    color: COLORS.muted,
  },

  // ==========================================================
  // SECTION HEADER
  // ==========================================================

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 5,
    marginRight: 5,
    marginTop: 29,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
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
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ==========================================================
  // VERSION DETAILS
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
    shadowRadius: 9,
    elevation: 2,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 67,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F4',
    gap: 10,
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
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  detailLabel: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 13,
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
  // FOOTER
  // ==========================================================

  footer: {
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 12,
  },

  poweredBy: {
    fontSize: 11,
    color: COLORS.muted,
    letterSpacing: 2,
    fontWeight: '600',
  },

  brandName: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 3,
    marginTop: 5,
  },

  footerDivider: {
    width: 40,
    height: 3,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 12,
  },

  copyright: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 10,
  },
});
