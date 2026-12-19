import {
  BackendNotification,
  getApiErrorMessage,
  getNotifications,
} from '@/api/axios';
import { useAuthStore } from '@/store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCheck,
  Clock,
  Inbox,
  Info,
  RefreshCw,
} from 'lucide-react-native';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import Toast from 'react-native-toast-message';

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',

  background: '#F5F6F8',
  white: '#FFFFFF',

  text: '#283442',
  muted: '#89919B',

  border: '#E9EDEF',
  lightPrimary: '#F9EEEE',
  lightSecondary: '#EEF1F4',

  redLight: '#FCEEEF',
  green: '#168653',
  greenLight: '#EAF6EF',
  blue: '#476D9A',
  blueLight: '#EDF3F9',
  orange: '#C17B35',
  orangeLight: '#FBF3E9',
};

function timeAgo(value?: number) {
  if (!value) return '';

  const diff = Date.now() - value;
  const mins = Math.floor(diff / 60000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);

  if (hrs < 24) return `${hrs}h ago`;

  return `${Math.floor(hrs / 24)}d ago`;
}

function getTimestamp(n: BackendNotification): number {
  if (typeof n.timestamp === 'number') {
    return n.timestamp;
  }

  const raw =
    n.created_at ||
    n.createdAt ||
    n.time ||
    n.updated_at;

  const parsed = raw ? new Date(raw).getTime() : 0;

  return Number.isNaN(parsed) ? 0 : parsed;
}

export default function NotificationsScreen() {
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [notifications, setNotifications] =
    useState<BackendNotification[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const isSmall = width <= 360;
  const isMobile = width <= 580;

  const responsivePadding =
    width <= 360 ? 12 :
      width <= 480 ? 15 :
        width <= 580 ? 18 :
          width <= 768 ? 22 :
            width <= 992 ? 25 :
              width <= 1200 ? 28 :
                width <= 1400 ? 32 : 36;

  const loadNotifications = useCallback(
    async (refresh = false) => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      if (refresh) {
        setRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getNotifications();

        const list = Array.isArray(result?.notifications)
          ? result.notifications
          : [];

        setNotifications(
          [...list].sort(
            (a, b) => getTimestamp(b) - getTimestamp(a)
          )
        );

        setHasError(false);
      } catch (error) {
        console.error('Failed to load notifications:', error);

        setHasError(true);

        Toast.show({
          type: 'error',
          text1: 'Could Not Load Notifications',
          text2: getApiErrorMessage(error),
        });
      } finally {
        setIsLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),

      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 45,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [notifications, fadeAnim, slideAnim]);

  const unreadCount = notifications.filter(
    (n) => n.is_read === false
  ).length;

  const readCount = notifications.length - unreadCount;

  const filteredNotifications =
    filter === 'unread'
      ? notifications.filter((n) => n.is_read === false)
      : notifications;

  const getIcon = (type: string) => {
    const value = type.toLowerCase();

    if (
      value.includes('reject') ||
      value.includes('error')
    ) {
      return (
        <AlertCircle
          size={21}
          color={COLORS.primary}
        />
      );
    }

    if (
      value.includes('approve') ||
      value.includes('success')
    ) {
      return (
        <CheckCheck
          size={21}
          color={COLORS.green}
        />
      );
    }

    if (
      value.includes('leave') ||
      value.includes('attendance')
    ) {
      return (
        <Calendar
          size={21}
          color={COLORS.blue}
        />
      );
    }

    return (
      <Info
        size={21}
        color={COLORS.secondary}
      />
    );
  };

  const getIconBackground = (type: string) => {
    const value = type.toLowerCase();

    if (
      value.includes('reject') ||
      value.includes('error')
    ) {
      return COLORS.redLight;
    }

    if (
      value.includes('approve') ||
      value.includes('success')
    ) {
      return COLORS.greenLight;
    }

    if (
      value.includes('leave') ||
      value.includes('attendance')
    ) {
      return COLORS.blueLight;
    }

    return COLORS.lightSecondary;
  };

  const renderNotification = (
    n: BackendNotification,
    index: number
  ) => {
    const ts = getTimestamp(n);

    const title =
      n.action ||
      n.type ||
      'Notification';

    const message =
      n.message ||
      n.rejection_reason ||
      'You have a new notification.';

    const unread = n.is_read === false;

    return (
      <Animated.View
        key={n.id || String(index)}
        style={[
          styles.notificationCard,
          unread && styles.unreadCard,
          {
            opacity: fadeAnim,
            transform: [
              {
                translateY: slideAnim,
              },
            ],
          },
        ]}
      >
        <View style={styles.cardContent}>
          <View
            style={[
              styles.cardIcon,
              {
                backgroundColor: getIconBackground(title),
              },
            ]}
          >
            {getIcon(title)}
          </View>

          <View style={styles.cardDetails}>
            <View style={styles.cardTitleRow}>
              <Text
                style={styles.cardTitle}
                numberOfLines={2}
              >
                {title}
              </Text>

              {unread && (
                <View style={styles.unreadBadge}>
                  <View style={styles.unreadDot} />

                  <Text style={styles.unreadBadgeText}>
                    NEW
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.cardMessage}>
              {message}
            </Text>

            {!!ts && (
              <View style={styles.timeContainer}>
                <Clock
                  size={13}
                  color={COLORS.muted}
                />

                <Text style={styles.cardTime}>
                  {timeAgo(ts)}
                </Text>
              </View>
            )}
          </View>

          {unread && (
            <View style={styles.unreadIndicator} />
          )}
        </View>
      </Animated.View>
    );
  };

  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.emptyTitle}>
            Loading notifications...
          </Text>
        </View>
      );
    }

    if (hasError) {
      return (
        <View style={styles.emptyContainer}>
          <View
            style={[
              styles.emptyIcon,
              { backgroundColor: COLORS.redLight },
            ]}
          >
            <AlertCircle
              size={32}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Something went wrong
          </Text>

          <Text style={styles.emptyDescription}>
            Could not load notifications. Please try again.
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => loadNotifications(true)}
          >
            <RefreshCw
              size={16}
              color={COLORS.white}
            />

            <Text style={styles.retryText}>
              Try Again
            </Text>
          </Pressable>
        </View>
      );
    }

    if (filteredNotifications.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Inbox
              size={34}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            {filter === 'unread'
              ? 'All caught up!'
              : 'No notifications yet'}
          </Text>

          <Text style={styles.emptyDescription}>
            {filter === 'unread'
              ? 'You have no unread notifications.'
              : 'Your latest updates will appear here.'}
          </Text>
        </View>
      );
    }

    return null;
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: responsivePadding,
            paddingTop: insets.top + 25,
            paddingBottom: insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadNotifications(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary, COLORS.secondary]}
          />
        }
      >
        <View
          style={[
            styles.contentWrapper,
            {
              maxWidth: 1440,
            },
          ]}
        >
          {/* HEADER */}

          <View
            style={[
              styles.headerCard,
              isMobile && styles.mobileHeaderCard,
            ]}
          >
            <View style={styles.headerTop}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Bell
                    size={23}
                    color={COLORS.primary}
                  />

                  {unreadCount > 0 && (
                    <View style={styles.headerNotificationDot} />
                  )}
                </View>

                <View style={styles.headerText}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        styles.headerTitle,
                        isSmall && { fontSize: 21 },
                      ]}
                    >
                      Notifications
                    </Text>

                    <View style={styles.totalBadge}>
                      <Text style={styles.totalBadgeText}>
                        {notifications.length}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.headerSubtitle}>
                    Stay updated with your latest activities
                  </Text>
                </View>
              </View>

              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />

                <Text style={styles.liveText}>
                  LIVE
                </Text>
              </View>
            </View>

            {/* STATISTICS */}

            <View
              style={[
                styles.statsContainer,
                isSmall && styles.smallStatsContainer,
              ]}
            >
              <View style={styles.statItem}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: COLORS.lightSecondary },
                  ]}
                >
                  <Inbox
                    size={18}
                    color={COLORS.secondary}
                  />
                </View>

                <View>
                  <Text style={styles.statNumber}>
                    {notifications.length}
                  </Text>

                  <Text style={styles.statLabel}>
                    Total
                  </Text>
                </View>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: COLORS.redLight },
                  ]}
                >
                  <Bell
                    size={18}
                    color={COLORS.primary}
                  />
                </View>

                <View>
                  <Text style={styles.statNumber}>
                    {unreadCount}
                  </Text>

                  <Text style={styles.statLabel}>
                    Unread
                  </Text>
                </View>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: COLORS.greenLight },
                  ]}
                >
                  <CheckCheck
                    size={18}
                    color={COLORS.green}
                  />
                </View>

                <View>
                  <Text style={styles.statNumber}>
                    {readCount}
                  </Text>

                  <Text style={styles.statLabel}>
                    Read
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* NOTIFICATION SECTION */}

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Recent Activity
              </Text>

              <Text style={styles.sectionSubtitle}>
                Your latest updates and alerts
              </Text>
            </View>

            <View style={styles.activityBadge}>
              <Text style={styles.activityBadgeText}>
                {filteredNotifications.length} ITEMS
              </Text>
            </View>
          </View>

          {/* FILTERS */}

          <View style={styles.filterOuter}>
            <Pressable
              onPress={() => setFilter('all')}
              style={[
                styles.filterButton,
                filter === 'all' && styles.activeFilter,
              ]}
            >
              <Inbox
                size={17}
                color={
                  filter === 'all'
                    ? COLORS.white
                    : COLORS.secondary
                }
              />

              <Text
                style={[
                  styles.filterText,
                  filter === 'all' && styles.activeFilterText,
                ]}
              >
                All Notifications
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFilter('unread')}
              style={[
                styles.filterButton,
                filter === 'unread' && styles.activeFilter,
              ]}
            >
              <Bell
                size={17}
                color={
                  filter === 'unread'
                    ? COLORS.white
                    : COLORS.secondary
                }
              />

              <Text
                style={[
                  styles.filterText,
                  filter === 'unread' && styles.activeFilterText,
                ]}
              >
                Unread
              </Text>

              <View
                style={[
                  styles.filterNumber,
                  filter === 'unread' && styles.activeFilterNumber,
                ]}
              >
                <Text
                  style={[
                    styles.filterNumberText,
                    filter === 'unread' && styles.activeNumberText,
                  ]}
                >
                  {unreadCount}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* CONTENT */}

          {isLoading || hasError || filteredNotifications.length === 0 ? (
            renderEmptyState()
          ) : (
            <View style={styles.notificationList}>
              {filteredNotifications.map(renderNotification)}
            </View>
          )}

          {/* FOOTER */}

          {!isLoading && !hasError && notifications.length > 0 && (
            <View style={styles.footer}>
              <View style={styles.footerLine} />

              <Text style={styles.footerText}>
                You're all caught up with your notifications.
              </Text>

              <View style={styles.footerLine} />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  mainScroll: {
    flex: 1,
    width: '100%',
  },

  scrollContent: {
    flexGrow: 1,
    paddingTop: 25,
    paddingBottom: 45,
    width: '100%',
    alignItems: 'center',
  },

  contentWrapper: {
    width: '100%',
    alignSelf: 'center',
  },

  // HEADER

  headerCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 25,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#F0E8E5',

    shadowColor: COLORS.secondary,
    shadowOpacity: 0.045,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 1,
  },

  mobileHeaderCard: {
    padding: 17,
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
    borderRadius: 17,
    backgroundColor: COLORS.lightPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  headerNotificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },

  headerText: {
    flex: 1,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexWrap: 'wrap',
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.secondary,
    letterSpacing: -0.6,
  },

  totalBadge: {
    backgroundColor: COLORS.lightPrimary,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },

  totalBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },

  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 30,
    marginLeft: 8,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 10,
    backgroundColor: COLORS.green,
  },

  liveText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.green,
  },

  // STATISTICS

  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: 25,
    paddingTop: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  smallStatsContainer: {
    marginTop: 20,
    paddingTop: 18,
  },

  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  statIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  statNumber: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
    marginTop: 2,
  },

  statDivider: {
    height: 37,
    width: 1,
    backgroundColor: COLORS.border,
  },

  // SECTION

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: -0.4,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  activityBadge: {
    backgroundColor: COLORS.lightSecondary,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },

  activityBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: 0.5,
  },

  // FILTERS

  filterOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    flexWrap: 'wrap',
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  activeFilter: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,

    shadowColor: COLORS.primary,
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 1,
  },

  filterText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  activeFilterText: {
    color: COLORS.white,
  },

  filterNumber: {
    minWidth: 21,
    height: 21,
    borderRadius: 7,
    backgroundColor: COLORS.lightPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },

  filterNumberText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },

  activeFilterNumber: {
    backgroundColor: COLORS.white,
  },

  activeNumberText: {
    color: COLORS.primary,
  },

  // NOTIFICATION LIST

  notificationList: {
    width: '100%',
    gap: 13,
  },

  notificationCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 19,
    borderWidth: 1,
    borderColor: COLORS.border,

    shadowColor: COLORS.secondary,
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 1,
  },

  unreadCard: {
    backgroundColor: '#FFFBFB',
    borderColor: '#EBD0D1',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },

  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },

  cardIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardDetails: {
    flex: 1,
    minWidth: 0,
  },

  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },

  cardTitle: {
    color: COLORS.secondary,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },

  unreadBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.lightPrimary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  unreadDot: {
    width: 5,
    height: 5,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  unreadBadgeText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
  },

  cardMessage: {
    color: '#68727D',
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 12,
  },

  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  cardTime: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },

  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    marginTop: 5,
  },

  // EMPTY STATE

  emptyContainer: {
    minHeight: 280,
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIcon: {
    width: 73,
    height: 73,
    backgroundColor: COLORS.lightPrimary,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 19,
  },

  emptyTitle: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 9,
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 300,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 28,
    marginBottom: 15,
  },

  footerLine: {
    height: 1,
    flex: 1,
    backgroundColor: '#E3E6E9',
  },

  footerText: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '500',
  },
});
