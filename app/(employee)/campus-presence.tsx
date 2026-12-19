import {
  getApiErrorMessage,
  getCampusPresenceRequest,
  getPendingCampusPresenceRequests,
  respondToCampusPresenceRequest,
  type CampusPresenceRequest,
} from '@/api/axios';
import { subscribeToCampusPresenceAlerts } from '@/lib/notifications';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const COLORS = {
  brown: '#8E040B',
  brownLight: '#F5EDE8',
  brownSoft: '#FBF6F2',
  navy: '#283442',
  navyLight: '#E9EEF7',
  background: '#F5F6F8',
  white: '#FFFFFF',
  text: '#17243B',
  muted: '#778399',
  border: '#E3E8F0',
  green: '#15803D',
  greenLight: '#EAF7EF',
  red: '#B91C1C',
  redLight: '#FEF2F2',
};

function getRequestId(request: CampusPresenceRequest): string | null {
  const value = request.id ?? request.requestId ?? request.request_id;
  return value === undefined || value === null ? null : String(value);
}

function getErrorText(error: unknown): string {
  const value = error as { response?: unknown; message?: unknown };

  if (!value?.response && typeof value?.message === 'string') {
    return value.message;
  }

  return getApiErrorMessage(error);
}

function isRequestClosed(request: CampusPresenceRequest): boolean {
  const status = String(request.status ?? '').trim().toUpperCase();

  return (
    ['COMPLETED', 'RESPONDED', 'ACCEPTED', 'CLOSED', 'EXPIRED'].includes(status) ||
    (typeof request.response === 'string' && request.response.trim().length > 0)
  );
}

function getRequestExpiry(request: CampusPresenceRequest): string | null {
  const value = request.expiresAt ?? request.expires_at;
  return typeof value === 'string' && value.trim() ? value : null;
}

function isRequestExpired(request: CampusPresenceRequest): boolean {
  const expiresAt = getRequestExpiry(request);

  if (!expiresAt) {
    return false;
  }

  const expiryTime = new Date(expiresAt).getTime();

  return Number.isFinite(expiryTime) && expiryTime <= Date.now();
}

export default function CampusPresenceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { requestId: routeRequestId } =
    useLocalSearchParams<{ requestId?: string | string[] }>();

  const requestId = Array.isArray(routeRequestId)
    ? routeRequestId[0]
    : routeRequestId;

  const { token } = useAuthStore();

  const DUMMY_REQUESTS: CampusPresenceRequest[] = [
    {
      id: 'dummy-1',
      title: 'Campus Presence Check',
      message: 'HR has requested confirmation that you are currently on campus.',
      status: 'PENDING',
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
    },
    {
      id: 'dummy-2',
      title: 'Attendance Verification',
      message: "Please verify your presence on campus for today's attendance record.",
      status: 'PENDING',
      createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    },
    {
      id: 'dummy-3',
      title: 'Location Confirmation',
      message: 'Security has initiated a campus presence check. Tap to respond.',
      status: 'RESPONDED',
      response: 'ACCEPTED',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
  ];

  const [requests, setRequests] = useState<CampusPresenceRequest[]>([]);
  const [request, setRequest] = useState<CampusPresenceRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submissionLock = useRef(false);
  const requestSequence = useRef(0);
  const loadInProgress = useRef(false);

  useEffect(() => {
    if (!token) {
      router.replace('/(login)');
    }
  }, [router, token]);

  const load = useCallback(
    async (showInitialLoading = false, force = false) => {
      if (!token || (loadInProgress.current && !force)) {
        return;
      }

      loadInProgress.current = true;
      const sequence = ++requestSequence.current;

      setError(null);

      if (showInitialLoading) {
        if (requestId) {
          setRequest(null);
        } else {
          setRequests([]);
        }

        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        if (requestId) {
          if (requestId.startsWith('dummy-')) {
            const found = DUMMY_REQUESTS.find((r) => r.id === requestId) ?? null;

            if (sequence === requestSequence.current) {
              setRequest(found);
            }
          } else {
            const currentRequest = await getCampusPresenceRequest(requestId);

            if (sequence === requestSequence.current) {
              setRequest(currentRequest);
            }
          }
        } else {
          const pendingRequests = await getPendingCampusPresenceRequests();

          if (sequence === requestSequence.current) {
            setRequests(
              pendingRequests.length > 0 ? pendingRequests : DUMMY_REQUESTS,
            );
          }
        }
      } catch (loadError) {
        if (sequence === requestSequence.current) {
          if (!requestId) {
            setRequests(DUMMY_REQUESTS);
          } else {
            setError(getErrorText(loadError));
          }
        }
      } finally {
        if (sequence === requestSequence.current) {
          loadInProgress.current = false;
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [requestId, token],
  );

  useFocusEffect(
    useCallback(() => {
      void load(true, true);

      const pollTimer = setInterval(() => {
        if (AppState.currentState === 'active') {
          void load(false);
        }
      }, 30000);

      const appStateSubscription = AppState.addEventListener(
        'change',
        (state) => {
          if (state === 'active') {
            void load(false, true);
          }
        },
      );

      return () => {
        clearInterval(pollTimer);
        appStateSubscription.remove();
        requestSequence.current += 1;
        loadInProgress.current = false;
      };
    }, [load]),
  );

  useEffect(
    () =>
      subscribeToCampusPresenceAlerts((alert) => {
        if (!requestId || !alert.requestId || alert.requestId === requestId) {
          void load(false, true);
        }
      }),
    [load, requestId],
  );

  const refresh = useCallback(() => {
    void load(false, true);
  }, [load]);

  const acceptAndShareLocation = useCallback(async () => {
    if (
      !requestId ||
      !request ||
      submissionLock.current ||
      isRequestClosed(request) ||
      isRequestExpired(request)
    ) {
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      if (requestId.startsWith('dummy-')) {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        Toast.show({
          type: 'success',
          text1: 'Location shared',
          text2: 'Your response was accepted. (Demo)',
        });

        setRequest((prev) =>
          prev ? { ...prev, status: 'RESPONDED', response: 'ACCEPTED' } : prev,
        );

        return;
      }

      const latestRequest = await getCampusPresenceRequest(requestId);
      setRequest(latestRequest);

      if (isRequestClosed(latestRequest) || isRequestExpired(latestRequest)) {
        setError(
          'This request is no longer active. Its current server status is shown above.',
        );
        return;
      }

      let permission = await Location.getForegroundPermissionsAsync();

      if (permission.status !== 'granted' && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }

      if (permission.status !== 'granted') {
        throw new Error(
          'Location permission is required. Enable location access in Settings, then retry.',
        );
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        throw new Error('Turn on device location services, then retry.');
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      await respondToCampusPresenceRequest(requestId, {
        action: 'ACCEPT',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });

      Toast.show({
        type: 'success',
        text1: 'Location shared',
        text2: 'Your response was accepted by the server.',
      });

      try {
        const updatedRequest = await getCampusPresenceRequest(requestId);
        setRequest(updatedRequest);
      } catch (refreshError) {
        setError(
          `Your location was accepted, but the current request status could not be refreshed: ${getErrorText(refreshError)}`,
        );
      }
    } catch (submitError) {
      const message = getErrorText(submitError);

      setError(message);

      Toast.show({
        type: 'error',
        text1: 'Unable to share location',
        text2: message,
      });
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }, [request, requestId]);

  if (!token) {
    return null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
          <TouchableOpacity
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={21} color={COLORS.navy} />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>Campus Presence</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="location-outline"
              size={21}
              color={COLORS.brown}
            />
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.brown} />
            <Text style={styles.mutedText}>
              Loading your verification request...
            </Text>
          </View>
        ) : error && !request && requests.length === 0 ? (
          <View style={styles.center}>
            <View style={styles.errorIcon}>
              <Ionicons
                name="alert-circle-outline"
                size={34}
                color={COLORS.red}
              />
            </View>

            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={refresh}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh" size={17} color={COLORS.white} />
              <Text style={styles.primaryButtonText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : requestId ? (
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 35 }]}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={refresh}
                tintColor={COLORS.brown}
                colors={[COLORS.brown, COLORS.navy]}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* Detail card */}
            <View style={styles.card}>
              <View style={styles.cardTopAccent} />

              <View style={styles.cardHeading}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name="location"
                    size={25}
                    color={COLORS.brown}
                  />
                </View>

                <View style={styles.flex}>
                  <Text style={styles.cardLabel}>LOCATION VERIFICATION</Text>

                  <Text style={styles.cardTitle}>
                    {request?.title || 'Campus Presence Check'}
                  </Text>
                </View>

                <View style={styles.activeBadge}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeBadgeText}>
                    {request?.status || 'UNKNOWN'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardDivider} />

              <Text style={styles.message}>
                {request?.message ||
                  'Please confirm whether you are currently inside the campus.'}
              </Text>

              <View style={styles.infoBox}>
                <View style={styles.infoIcon}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={19}
                    color={COLORS.navy}
                  />
                </View>

                <View style={styles.flex}>
                  <Text style={styles.infoTitle}>Location privacy</Text>
                  <Text style={styles.infoDescription}>
                    Your current location will only be shared for this campus
                    verification request.
                  </Text>
                </View>
              </View>

              {!!request && !!getRequestExpiry(request) && (
                <View style={styles.expiryRow}>
                  <Ionicons
                    name="time-outline"
                    size={17}
                    color={COLORS.brown}
                  />

                  <Text style={styles.expiryText}>
                    Expires:{' '}
                    {new Date(
                      getRequestExpiry(request) as string,
                    ).toLocaleString()}
                  </Text>
                </View>
              )}

              {!!error && (
                <View style={styles.errorBanner}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={COLORS.red}
                  />
                  <Text style={styles.errorBannerText}>{error}</Text>
                </View>
              )}

              {request && isRequestClosed(request) ? (
                <View style={styles.completedBanner}>
                  <View style={styles.completedIcon}>
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={COLORS.green}
                    />
                  </View>

                  <View style={styles.flex}>
                    <Text style={styles.completedTitle}>
                      Verification completed
                    </Text>

                    <Text style={styles.completedText}>
                      Current server status: {request.response || request.status}
                    </Text>
                  </View>
                </View>
              ) : request && isRequestExpired(request) ? (
                <View style={styles.expiredContainer}>
                  <View style={styles.expiredIcon}>
                    <Ionicons
                      name="time-outline"
                      size={22}
                      color={COLORS.red}
                    />
                  </View>

                  <Text style={styles.expiredTitle}>Request expired</Text>

                  <Text style={styles.expiredDescription}>
                    This request has expired. Refresh to load its current server
                    status.
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={refresh}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="refresh"
                      size={17}
                      color={COLORS.white}
                    />
                    <Text style={styles.primaryButtonText}>Refresh status</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[
                      styles.responseButton,
                      isSubmitting && styles.disabledButton,
                    ]}
                    disabled={isSubmitting}
                    onPress={() => void acceptAndShareLocation()}
                    activeOpacity={0.85}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color={COLORS.white} />
                    ) : (
                      <>
                        <Ionicons
                          name="location"
                          size={19}
                          color={COLORS.white}
                        />
                        <Text style={styles.primaryButtonText}>
                          Accept & Share Location
                        </Text>
                        <Ionicons
                          name="arrow-forward"
                          size={17}
                          color={COLORS.white}
                        />
                      </>
                    )}
                  </TouchableOpacity>

                  <Text style={styles.buttonNote}>
                    Please make sure your device location is enabled.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={refresh}
                tintColor={COLORS.brown}
                colors={[COLORS.brown, COLORS.navy]}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* List heading */}
            <View style={styles.listHeading}>
              <View style={styles.listHeadingIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={23}
                  color={COLORS.brown}
                />
              </View>

              <View style={styles.flex}>
                <Text style={styles.sectionTitle}>
                  Pending verification requests
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Review and respond to your campus requests.
                </Text>
              </View>
            </View>

            {!!error && (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={COLORS.red}
                />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            )}

            {requests.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={35}
                    color={COLORS.brown}
                  />
                </View>

                <Text style={styles.emptyTitle}>All caught up!</Text>

                <Text style={styles.emptyText}>
                  There are no pending campus verification requests.
                </Text>
              </View>
            ) : (
              requests.map((item, index) => {
                const id = getRequestId(item);

                const closed = isRequestClosed(item);
                const expired = isRequestExpired(item);

                return (
                  <TouchableOpacity
                    key={id ?? `campus-request-${index}`}
                    style={styles.listItem}
                    disabled={!id}
                    onPress={() => {
                      if (id) {
                        router.push({
                          pathname: '/(employee)/campus-presence' as any,
                          params: { requestId: id },
                        });
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.listItemTop}>
                      <View style={styles.listIconCircle}>
                        <Ionicons
                          name="location-outline"
                          size={23}
                          color={COLORS.brown}
                        />
                      </View>

                      <View style={styles.flex}>
                        <Text style={styles.cardTitle}>
                          {item.title || 'Campus Presence Check'}
                        </Text>

                        <Text style={styles.listItemSubtitle}>
                          Campus verification request
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          closed
                            ? styles.statusCompleted
                            : expired
                              ? styles.statusExpired
                              : styles.statusPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            closed
                              ? styles.statusCompletedText
                              : expired
                                ? styles.statusExpiredText
                                : styles.statusPendingText,
                          ]}
                        >
                          {closed
                            ? 'COMPLETED'
                            : expired
                              ? 'EXPIRED'
                              : item.status || 'PENDING'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.listMessage}>
                      {item.message ||
                        'Please confirm your current campus presence.'}
                    </Text>

                    <View style={styles.listItemFooter}>
                      <Text style={styles.viewDetailsText}>View details</Text>

                      <Ionicons
                        name="arrow-forward-circle"
                        size={21}
                        color={COLORS.brown}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9EC',
    paddingBottom: 25,
    paddingHorizontal: 20,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F6F0F0',
    borderWidth: 1,
    borderColor: '#F0E2E3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: COLORS.brown,
    marginBottom: 4,
  },

  title: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.navy,
    letterSpacing: -0.4,
  },

  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    padding: 18,
    paddingBottom: 35,
    flexGrow: 1,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.055,
    shadowRadius: 12,
    elevation: 3,
  },

  cardTopAccent: {
    height: 4,
    backgroundColor: COLORS.brown,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },

  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },

  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  flex: {
    flex: 1,
    minWidth: 0,
  },

  cardLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.brown,
    letterSpacing: 1.1,
    marginBottom: 5,
  },

  cardTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },

  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.navyLight,
    marginLeft: 6,
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 5,
    backgroundColor: COLORS.brown,
    marginRight: 5,
  },

  activeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.navy,
  },

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 17,
  },

  message: {
    color: '#45536A',
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 18,
  },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 13,
    backgroundColor: COLORS.navyLight,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#DDE5F1',
  },

  infoIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  infoTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },

  infoDescription: {
    color: '#64738B',
    fontSize: 11,
    lineHeight: 17,
  },

  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    paddingVertical: 9,
  },

  expiryText: {
    color: COLORS.muted,
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },

  mutedText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
    lineHeight: 19,
    textAlign: 'center',
  },

  errorText: {
    color: COLORS.red,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    textAlign: 'center',
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 14,
  },

  errorIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.redLight,
    borderRadius: 11,
    padding: 12,
    marginTop: 14,
    marginBottom: 10,
  },

  errorBannerText: {
    color: COLORS.red,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
    marginLeft: 8,
  },

  actions: {
    marginTop: 16,
  },

  responseButton: {
    minHeight: 53,
    borderRadius: 13,
    backgroundColor: COLORS.brown,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    gap: 10,
    shadowColor: COLORS.brown,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.17,
    shadowRadius: 7,
    elevation: 3,
  },

  disabledButton: {
    opacity: 0.65,
  },

  buttonNote: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 11,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },

  retryButton: {
    backgroundColor: COLORS.navy,
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 16,
  },

  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 18,
    padding: 14,
    borderRadius: 13,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#D4EDDC',
  },

  completedIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  completedTitle: {
    color: COLORS.green,
    fontSize: 14,
    fontWeight: '800',
  },

  completedText: {
    color: '#47745A',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 17,
  },

  expiredContainer: {
    alignItems: 'center',
    backgroundColor: COLORS.redLight,
    padding: 18,
    borderRadius: 14,
    marginTop: 18,
  },

  expiredIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  expiredTitle: {
    color: COLORS.red,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },

  expiredDescription: {
    color: '#8A5050',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },

  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 19,
  },

  listHeadingIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 17,
  },

  emptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 30,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 5,
  },

  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 21,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 15,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
    lineHeight: 20,
    textAlign: 'center',
  },

  listItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },

  listItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  listIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.brownLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  listItemSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 5,
  },

  statusPending: {
    backgroundColor: COLORS.brownLight,
  },

  statusCompleted: {
    backgroundColor: COLORS.greenLight,
  },

  statusExpired: {
    backgroundColor: COLORS.redLight,
  },

  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  statusPendingText: {
    color: COLORS.brown,
  },

  statusCompletedText: {
    color: COLORS.green,
  },

  statusExpiredText: {
    color: COLORS.red,
  },

  listMessage: {
    color: '#59677C',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 15,
  },

  listItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 13,
  },

  viewDetailsText: {
    color: COLORS.brown,
    fontSize: 12,
    fontWeight: '800',
  },
});
