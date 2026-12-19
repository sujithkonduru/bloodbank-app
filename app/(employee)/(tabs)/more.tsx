

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type MoreItem = {
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  color: string;
  background: string;
};

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  background: '#F6F7F8',
  white: '#FFFFFF',
  muted: '#929BA4',
  border: '#EDF0F2',
  lightPrimary: '#F9EEEE',
};

const ITEMS: MoreItem[] = [
  {
    label: 'Leave',
    subtitle: 'Apply for and track leave',
    icon: 'airplane-outline',
    route: '/leave',
    color: '#8E040B',
    background: '#F9EEEE',
  },
  {
    label: 'Workoff',
    subtitle: 'Use earned workoff days for leave',
    icon: 'briefcase-outline',
    route: '/(employee)/workoff',
    color: '#476D9A',
    background: '#EDF3F9',
  },
  {
    label: 'Permission',
    subtitle: 'Request time within your shift',
    icon: 'exit-outline',
    route: '/permissions',
    color: '#B27A3C',
    background: '#FAF2E8',
  },
  {
    label: 'Campus Presence',
    subtitle: 'Respond to pending campus checks',
    icon: 'location-outline',
    route: '/(employee)/campus-presence',
    color: '#398B75',
    background: '#EAF5F1',
  },
  {
    label: 'Camera Availability',
    subtitle: 'Live status of attendance cameras',
    icon: 'videocam-outline',
    route: '/(employee)/camera-availability',
    color: '#6574A5',
    background: '#EEF0F9',
  },
  {
    label: 'Alerts',
    subtitle: 'Notifications and updates',
    icon: 'notifications-outline',
    route: '/notifications',
    color: '#8E040B',
    background: '#F9EEEE',
  },
  {
    label: 'Profile',
    subtitle: 'Your account and settings',
    icon: 'person-outline',
    route: '/profile',
    color: '#398B75',
    background: '#EAF5F1',
  },
  {
    label: 'App Version',
    subtitle: 'Version and build information',
    icon: 'information-circle-outline',
    route: '/(employee)/app-version',
    color: '#6574A5',
    background: '#EEF0F9',
  },
];

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const isSmall = width <= 360;
  const isMobile = width <= 580;

  const horizontalPadding =
    width <= 360 ? 12 :
      width <= 480 ? 15 :
        width <= 580 ? 18 :
          width <= 768 ? 22 :
            width <= 992 ? 25 :
              width <= 1200 ? 28 :
                width <= 1400 ? 32 : 36;

  const handleNavigation = (route: string) => {
    router.push(route as any);
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: insets.top + 24,
              paddingBottom: insets.bottom + 90,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentWrapper}>

            {/* HEADER */}

            <View style={styles.headerCard}>
              <View style={styles.headerTop}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIcon}>
                    <Ionicons
                      name="grid-outline"
                      size={23}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.headerText}>
                    <Text
                      style={[
                        styles.headerTitle,
                        isSmall && { fontSize: 20 },
                      ]}
                    >
                      More
                    </Text>

                    <Text style={styles.headerSubtitle}>
                      Explore all employee services
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* SECTION TITLE */}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  All Services
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Access your employee tools
                </Text>
              </View>

              <View style={styles.sortContainer}>
                <Ionicons
                  name="swap-vertical-outline"
                  size={14}
                  color={COLORS.secondary}
                />

                <Text style={styles.sortText}>
                  A-Z
                </Text>
              </View>
            </View>

            {/* SERVICE LIST */}

            <View style={styles.listContainer}>
              {ITEMS.map((item, index) => (
                <React.Fragment key={item.route}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleNavigation(item.route)}
                    style={[
                      styles.serviceRow,
                      isMobile && styles.mobileServiceRow,
                    ]}
                  >
                    {/* ICON */}

                    <View
                      style={[
                        styles.rowIcon,
                        {
                          backgroundColor: item.background,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={22}
                        color={item.color}
                      />
                    </View>

                    {/* TEXT */}

                    <View style={styles.rowText}>
                      <Text
                        style={styles.rowLabel}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>

                      <Text
                        style={styles.rowSubtitle}
                        numberOfLines={2}
                      >
                        {item.subtitle}
                      </Text>
                    </View>

                    {/* ARROW */}

                    <View style={styles.arrowButton}>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={COLORS.secondary}
                      />
                    </View>
                  </TouchableOpacity>

                  {index !== ITEMS.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </React.Fragment>
              ))}
            </View>

            {/* FOOTER */}

            <View style={styles.footer}>
              <Ionicons
                name="shield-checkmark-outline"
                size={16}
                color={COLORS.primary}
              />

              <Text style={styles.footerText}>
                Your employee services in one place
              </Text>
            </View>

          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollView: {
    flex: 1,
    width: '100%',
  },

  scrollContent: {
    flexGrow: 1,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },

  contentWrapper: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    marginBottom: 29,
  },

  // HEADER

  headerCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 27,
    borderWidth: 1,
    borderColor: COLORS.border,

    shadowColor: COLORS.secondary,
    shadowOpacity: 0.045,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 1,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 13,
  },

  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 16,
    backgroundColor: COLORS.lightPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 27,
    fontWeight: '600',
    color: COLORS.secondary,
    letterSpacing: -0.5,
  },

  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  headerCount: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 13,
    minWidth: 55,
    paddingHorizontal: 9,
    paddingVertical: 8,
    marginLeft: 10,
  },

  headerCountNumber: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },

  headerCountLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.5,
    marginTop: 2,
  },

  // SECTION HEADER

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    marginLeft: 10,
    marginRight: 10,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: -0.3,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },

  sortText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  // LIST

  listContainer: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 19,
    paddingHorizontal: 17,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,

    shadowColor: COLORS.secondary,
    shadowOpacity: 0.035,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 1,
  },

  serviceRow: {
    width: '100%',
    minHeight: 79,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 13,
  },

  mobileServiceRow: {
    minHeight: 76,
    gap: 11,
  },

  rowIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rowText: {
    flex: 1,
    minWidth: 0,
  },

  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.secondary,
    marginBottom: 4,
  },

  rowSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
  },

  arrowButton: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: '#F5F6F7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  rowDivider: {
    height: 1,
    backgroundColor: '#F0F1F2',
    marginLeft: 55,
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '500',
  },
});
