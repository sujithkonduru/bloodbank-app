import {
  CAMERA_STATUS_POLL_INTERVAL_MS,
  getCameraOperationalStatus,
  getCameraStatusErrorMessage,
  type CameraOperationalStatus,
  type CameraStatusRecord,
  type CameraStatusSnapshot,
} from '@/api/cameraStatus';
import { Fonts } from '@/constants/theme';
import { useCameraStatus } from '@/hooks/useEmployeeApi';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const PRIMARY = '#8E040B';
const SECONDARY = '#283442';
const BACKGROUND = '#F5F6F8';
const WHITE = '#FFFFFF';

const STATUS_TONES: Record<
  CameraOperationalStatus,
  { color: string; label: string }
> = {
  ACTIVE: { color: '#15966B', label: 'Active' },
  STOPPED: { color: PRIMARY, label: 'Stopped' },
  UNKNOWN: { color: '#B7791F', label: 'Unknown' },
};

function formatCheckedAt(
  snapshot: CameraStatusSnapshot | undefined,
  updatedAt: number,
): string {
  if (!snapshot) return 'Not checked yet';

  const rawTimestamp = snapshot.checked_at;
  const parsed = rawTimestamp
    ? new Date(rawTimestamp)
    : updatedAt > 0
      ? new Date(updatedAt)
      : null;

  if (!parsed || Number.isNaN(parsed.getTime())) {
    return 'Not checked yet';
  }

  return parsed.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

function SummaryStat({
  value,
  label,
  tone = 'neutral',
}: {
  value: number;
  label: string;
  tone?: 'neutral' | 'active' | 'stopped';
}) {
  return (
    <View style={styles.stat}>
      <View
        style={[
          styles.statCircle,
          tone === 'active' && styles.activeCircle,
          tone === 'stopped' && styles.stoppedCircle,
        ]}
      >
        <Text
          style={[
            styles.statValue,
            tone === 'active' && styles.statValueActive,
            tone === 'stopped' && styles.statValueStopped,
          ]}
        >
          {value}
        </Text>
      </View>

      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function CameraRow({ camera }: { camera: CameraStatusRecord }) {
  const operationalStatus = getCameraOperationalStatus(camera.status);
  const tone = STATUS_TONES[operationalStatus];

  const shortId =
    camera.camera_id.length > 12
      ? camera.camera_id.slice(0, 8)
      : camera.camera_id;

  const httpLabel =
    camera.http_status === null ? '—' : String(camera.http_status);

  return (
    <View
      style={styles.cameraRow}
      accessible
      accessibilityLabel={`${camera.camera_name}, ${tone.label}, HTTP ${httpLabel}`}
    >
      <View style={styles.cameraIcon}>
        <Ionicons
          name="videocam-outline"
          size={23}
          color={PRIMARY}
        />
      </View>

      <View style={styles.cameraIdentity}>
        <Text style={styles.cameraName} numberOfLines={1}>
          {camera.camera_name}
        </Text>

        <Text style={styles.cameraId} numberOfLines={1}>
          ID: {shortId}
        </Text>
      </View>

      <View style={styles.cameraRight}>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: `${tone.color}14` },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: tone.color },
            ]}
          />

          <Text
            style={[styles.statusLabel, { color: tone.color }]}
            numberOfLines={1}
          >
            {tone.label}
          </Text>
        </View>

        <Text style={styles.httpCode}>HTTP {httpLabel}</Text>
      </View>
    </View>
  );
}

export default function CameraAvailabilityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isFocused = useIsFocused();

  const refreshLock = useRef(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const { data, dataUpdatedAt, error, isLoading, refetch } =
    useCameraStatus(isFocused);

  const handleRefresh = useCallback(async () => {
    if (refreshLock.current) return;

    refreshLock.current = true;
    setIsManualRefreshing(true);

    try {
      await refetch();
    } finally {
      refreshLock.current = false;
      setIsManualRefreshing(false);
    }
  }, [refetch]);

  const cameras = data?.cameras ?? [];
  const total = data?.total_cameras ?? cameras.length;
  const active = data?.active ?? 0;
  const stopped = data?.stopped ?? 0;
  const unknown = Math.max(total - active - stopped, 0);

  const hasRatio = active + stopped + unknown > 0;

  const errorMessage = error
    ? getCameraStatusErrorMessage(error)
    : null;

  const showInitialLoading = isLoading || (!data && !error);
  const lastChecked = formatCheckedAt(data, dataUpdatedAt);

  const autoRefreshSeconds = Math.round(
    CAMERA_STATUS_POLL_INTERVAL_MS / 1000,
  );

  return (

    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        {/* HEADER */}

        <View style={styles.heroBackground}>
          <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
            <TouchableOpacity
              style={styles.headerIcon}
              onPress={() => router.back()}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={21}
                color={SECONDARY}
              />
            </TouchableOpacity>

            <View style={styles.headerText}>
              <Text style={styles.title}>
                Camera Availability
              </Text>

              <Text style={styles.headerMeta}>
                {showInitialLoading
                  ? 'Checking camera status...'
                  : `Last checked ${lastChecked}`}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.headerIcon}
              onPress={() => void handleRefresh()}
              disabled={isManualRefreshing || showInitialLoading}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Refresh camera status"
            >
              {isManualRefreshing ? (
                <ActivityIndicator size="small" color={PRIMARY} />
              ) : (
                <Ionicons
                  name="refresh-outline"
                  size={21}
                  color={PRIMARY}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* LOADING */}

        {showInitialLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={PRIMARY} />
            <Text style={styles.centerText}>
              Checking camera status...
            </Text>
          </View>
        ) : errorMessage && !data ? (
          /* ERROR */

          <View style={styles.center}>
            <View style={styles.errorIcon}>
              <Ionicons
                name="cloud-offline-outline"
                size={38}
                color={PRIMARY}
              />
            </View>

            <Text style={styles.errorTitle}>
              Camera status unavailable
            </Text>

            <Text style={styles.errorBody}>
              {errorMessage}
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => void handleRefresh()}
              disabled={isManualRefreshing}
              accessibilityRole="button"
            >
              {isManualRefreshing ? (
                <ActivityIndicator color={WHITE} />
              ) : (
                <Text style={styles.retryButtonText}>
                  Try again
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* MAIN CONTENT */

          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isManualRefreshing}
                onRefresh={() => void handleRefresh()}
                tintColor={PRIMARY}
                colors={[PRIMARY, SECONDARY]}
              />
            }
          >
            {/* REFRESH ERROR */}

            {errorMessage && data ? (
              <View style={styles.staleBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={19}
                  color="#B7791F"
                />

                <View style={styles.staleText}>
                  <Text style={styles.staleTitle}>
                    Refresh failed
                  </Text>

                  <Text style={styles.staleBody}>
                    {errorMessage} The last successful check is shown below.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.staleRetry}
                  onPress={() => void handleRefresh()}
                  disabled={isManualRefreshing}
                >
                  <Text style={styles.staleRetryText}>
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* OVERVIEW HEADING */}

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>
                  Camera Overview
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Monitor your camera network
                </Text>
              </View>

              <View style={styles.sectionIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={21}
                  color={PRIMARY}
                />
              </View>
            </View>

            {/* SUMMARY CARD */}

            <View style={styles.summaryCard}>
              <View style={styles.summaryTrack}>
                <SummaryStat
                  value={total}
                  label="Total"
                />

                <SummaryStat
                  value={active}
                  label="Active"
                  tone="active"
                />

                <SummaryStat
                  value={stopped}
                  label="Stopped"
                  tone="stopped"
                />
              </View>

              {/* RATIO BAR */}

              <View style={styles.ratioTrack}>
                {hasRatio ? (
                  <>
                    {active > 0 && (
                      <View
                        style={[
                          styles.ratioSegment,
                          styles.ratioActive,
                          { flex: active },
                        ]}
                      />
                    )}

                    {stopped > 0 && (
                      <View
                        style={[
                          styles.ratioSegment,
                          styles.ratioStopped,
                          { flex: stopped },
                        ]}
                      />
                    )}

                    {unknown > 0 && (
                      <View
                        style={[
                          styles.ratioSegment,
                          styles.ratioUnknown,
                          { flex: unknown },
                        ]}
                      />
                    )}
                  </>
                ) : null}
              </View>

              <View style={styles.summaryFooter}>
                <View style={styles.autoRefresh}>
                  <Ionicons
                    name="sync-outline"
                    size={14}
                    color={PRIMARY}
                  />

                  <Text style={styles.summaryFooterText}>
                    Auto-refresh {autoRefreshSeconds}s
                  </Text>
                </View>

                <Text style={styles.summaryFooterText}>
                  {cameras.length} cameras listed
                </Text>
              </View>
            </View>

            {/* CAMERA LIST HEADING */}

            <View style={[styles.sectionHeading, styles.listHeading]}>
              <View>
                <Text style={styles.sectionTitle}>
                  Registered Cameras
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Live camera connection status
                </Text>
              </View>

              <View style={styles.cameraCountBadge}>
                <Text style={styles.cameraCountText}>
                  {cameras.length}
                </Text>
              </View>
            </View>

            {/* EMPTY STATE */}

            {cameras.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="videocam-off-outline"
                    size={34}
                    color={PRIMARY}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No cameras reported
                </Text>

                <Text style={styles.emptyBody}>
                  The camera service returned an empty list.
                  Pull down to check again.
                </Text>
              </View>
            ) : (
              /* REGISTERED CAMERAS */

              <View style={styles.registerCard}>
                <View style={styles.registerHeader}>
                  <Text style={styles.registerHeaderTitle}>
                    Camera Details
                  </Text>

                  <Text style={styles.registerHeaderSubtitle}>
                    STATUS / HTTP
                  </Text>
                </View>

                {cameras.map((camera, index) => (
                  <React.Fragment key={camera.camera_id}>
                    {index > 0 && (
                      <View style={styles.rowDivider} />
                    )}

                    <CameraRow camera={camera} />
                  </React.Fragment>
                ))}
              </View>
            )}

            {/* FOOTER */}

            <View style={styles.footer}>
              <Ionicons
                name="shield-checkmark-outline"
                size={15}
                color={PRIMARY}
              />

              <Text style={styles.footerText}>
                Camera Monitoring System
              </Text>
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>




  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  // HEADER

  heroBackground: {
    backgroundColor: WHITE,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9EC',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 25,
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#F6F0F0',
    borderWidth: 1,
    borderColor: '#F0E2E3',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
    marginLeft: 13,
  },

  title: {
    fontSize: 20,
    fontWeight: '600',
    color: SECONDARY,
    letterSpacing: 0.2,
  },

  headerMeta: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '500',
    color: '#89919B',
  },

  // MAIN CONTENT

  content: {
    paddingHorizontal: 20,
    paddingTop: 23,
    paddingBottom: 40,
    flexGrow: 1,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  centerText: {
    marginTop: 12,
    fontSize: 13,
    color: SECONDARY,
    fontWeight: '500',
  },

  // SECTION HEADINGS

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    marginLeft: 5,
    marginRight: 5,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: SECONDARY,
  },

  sectionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: '#89919B',
    fontWeight: '500',
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F4E9EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // SUMMARY CARD

  summaryCard: {
    backgroundColor: WHITE,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEDF0',
    marginBottom: 27,
    shadowColor: SECONDARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },

  summaryTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#F8F8FA',
    borderRadius: 16,
    paddingVertical: 17,
  },

  stat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statCircle: {
    width: 57,
    height: 57,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: '#DDE1E6',
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeCircle: {
    borderColor: '#15966B',
    backgroundColor: '#EAF7F1',
  },

  stoppedCircle: {
    borderColor: PRIMARY,
    backgroundColor: '#F9ECEE',
  },

  statValue: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    color: SECONDARY,
    fontVariant: ['tabular-nums'],
  },

  statValueActive: {
    color: '#15966B',
  },

  statValueStopped: {
    color: PRIMARY,
  },

  statLabel: {
    marginTop: 9,
    fontSize: 12,
    fontWeight: '600',
    color: '#737D88',
  },

  // RATIO

  ratioTrack: {
    flexDirection: 'row',
    height: 7,
    marginTop: 17,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#E9EDF1',
  },

  ratioSegment: {
    height: '100%',
  },

  ratioActive: {
    backgroundColor: '#15966B',
  },

  ratioStopped: {
    backgroundColor: PRIMARY,
  },

  ratioUnknown: {
    backgroundColor: '#C6CDD5',
  },

  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 6,
    marginTop: 13,
  },

  autoRefresh: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  summaryFooterText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#929BA5',
  },

  // CAMERA LIST

  listHeading: {
    marginBottom: 15,
    marginLeft: 5,
    marginRight: 5,
  },

  cameraCountBadge: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 9,
    borderRadius: 12,
    backgroundColor: '#F4E9EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cameraCountText: {
    fontSize: 14,
    fontWeight: '800',
    color: PRIMARY,
  },

  registerCard: {
    paddingHorizontal: 15,
    backgroundColor: WHITE,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#EBEDF0',
    shadowColor: SECONDARY,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  registerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
  },

  registerHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: SECONDARY,
  },

  registerHeaderSubtitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#9AA2AB',
    letterSpacing: 0.8,
  },

  // CAMERA ROW

  cameraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 78,
    paddingVertical: 12,
  },

  cameraIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#F8EEEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  cameraIdentity: {
    flex: 1,
    paddingRight: 6,
    minWidth: 0,
  },

  cameraName: {
    fontSize: 14,
    fontWeight: '800',
    color: SECONDARY,
  },

  cameraId: {
    marginTop: 5,
    fontSize: 10,
    color: '#929BA5',
    fontFamily: Fonts?.mono,
  },

  cameraRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusLabel: {
    fontSize: 10,
    fontWeight: '800',
  },

  httpCode: {
    fontSize: 10,
    fontWeight: '600',
    color: '#929BA5',
    fontFamily: Fonts?.mono,
  },

  rowDivider: {
    height: 1,
    backgroundColor: '#F0F1F3',
  },

  // EMPTY STATE

  emptyCard: {
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 35,
    backgroundColor: WHITE,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#EBEDF0',
  },

  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 21,
    backgroundColor: '#F8EEEE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: '800',
    color: SECONDARY,
  },

  emptyBody: {
    marginTop: 7,
    fontSize: 12,
    lineHeight: 19,
    color: '#89919B',
    textAlign: 'center',
  },

  // ERROR

  errorIcon: {
    width: 75,
    height: 75,
    borderRadius: 23,
    backgroundColor: '#F8EEEE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorTitle: {
    marginTop: 16,
    fontSize: 17,
    fontWeight: '800',
    color: SECONDARY,
  },

  errorBody: {
    marginTop: 7,
    maxWidth: 300,
    fontSize: 13,
    lineHeight: 20,
    color: '#89919B',
    textAlign: 'center',
  },

  retryButton: {
    minWidth: 125,
    marginTop: 19,
    paddingHorizontal: 23,
    paddingVertical: 13,
    borderRadius: 11,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },

  retryButtonText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '800',
  },

  // STALE ERROR

  staleBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 17,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F3D9A6',
    backgroundColor: '#FFFAF0',
  },

  staleText: {
    flex: 1,
  },

  staleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#A16207',
  },

  staleBody: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 17,
    color: '#94621D',
  },

  staleRetry: {
    paddingHorizontal: 5,
    paddingVertical: 7,
  },

  staleRetryText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#A16207',
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 27,
    paddingBottom: 10,
  },

  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#929BA5',
    letterSpacing: 0.3,
  },
});
