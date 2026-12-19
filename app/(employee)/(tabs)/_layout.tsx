import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  white: '#FFFFFF',
  inactive: '#9AA1AA',
};

const TAB_ICONS: Record<string, any> = {
  index: {
    active: 'home',
    inactive: 'home-outline',
    label: 'Home',
  },
  attendance: {
    active: 'time',
    inactive: 'time-outline',
    label: 'Attendance',
  },
  requests: {
    active: 'document-text',
    inactive: 'document-text-outline',
    label: 'Requests',
  },
  more: {
    active: 'ellipsis-horizontal',
    inactive: 'ellipsis-horizontal',
    label: 'More',
  },
};

function CustomTabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();

  const [barWidth, setBarWidth] = useState(0);

  const animatedX = useRef(new Animated.Value(0)).current;

  // Only four visible tabs
  const routes = state.routes.filter(
    (route: any) => TAB_ICONS[route.name]
  );

  // Current screen
  const currentRoute = state.routes[state.index];

  // Check whether current screen belongs to a visible tab
  const currentVisibleIndex = routes.findIndex(
    (route: any) => route.key === currentRoute.key
  );

  // Find More tab position
  const moreIndex = routes.findIndex(
    (route: any) => route.name === 'more'
  );

  // Hidden routes should keep More active
  const activeIndex =
    currentVisibleIndex !== -1
      ? currentVisibleIndex
      : moreIndex !== -1
        ? moreIndex
        : 0;

  const tabWidth = barWidth / 4;

  const indicatorWidth = Math.min(tabWidth - 12, 120);

  // Smooth sliding animation
  useEffect(() => {
    if (!barWidth) return;

    const position =
      activeIndex * tabWidth +
      (tabWidth - indicatorWidth) / 2;

    Animated.spring(animatedX, {
      toValue: position,
      useNativeDriver: true,
      damping: 22,
      stiffness: 160,
      mass: 0.7,
    }).start();

  }, [activeIndex, barWidth, tabWidth, indicatorWidth, animatedX]);

  // Get actual navigation bar width
  const onBarLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={onBarLayout}
      style={[
        styles.tabBar,
        {
          bottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {/* SLIDING ACTIVE PILL */}
      {barWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activeIndicator,
            {
              width: indicatorWidth,
              transform: [{ translateX: animatedX }],
            },
          ]}
        />
      )}

      {/* FOUR TAB ITEMS */}
      {routes.map((route: any, index: number) => {
        const focused = activeIndex === index;

        const tab = TAB_ICONS[route.name];

        const handlePress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!focused || currentRoute.key !== route.key) {
            if (!event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          }
        };

        const handleLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            onPress={handlePress}
            onLongPress={handleLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            style={styles.tabItem}
          >
            {/* ICON */}
            <View style={styles.iconBox}>
              <Ionicons
                name={focused ? tab.active : tab.inactive}
                size={23}
                color={
                  focused
                    ? COLORS.white
                    : COLORS.secondary
                }
              />
            </View>

            {/* LABEL */}
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: focused
                    ? COLORS.white
                    : COLORS.secondary,
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: COLORS.white,
        },
      }}
    >
      {/* VISIBLE TABS */}
      <Tabs.Screen name="index" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="more" />

      {/* HIDDEN ROUTES */}
      <Tabs.Screen
        name="leave"
        options={{ href: null }}
      />

      <Tabs.Screen
        name="permissions"
        options={{ href: null }}
      />

      <Tabs.Screen
        name="notifications"
        options={{ href: null }}
      />

      <Tabs.Screen
        name="profile"
        options={{ href: null }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',

    left: 16,
    right: 16,

    height: 76,

    flexDirection: 'row',
    alignItems: 'center',

    backgroundColor: COLORS.white,

    borderRadius: 22,
    borderTopWidth: 0,

    elevation: 10,

    shadowColor: COLORS.secondary,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.12,
    shadowRadius: 10,

    overflow: 'visible',
  },

  // ANIMATED SLIDING PILL
  activeIndicator: {
    position: 'absolute',

    left: 0,
    top: 7,

    height: 62,

    borderRadius: 50,

    backgroundColor: COLORS.primary,

    zIndex: 0,
  },

  // FIXED TAB POSITION
  tabItem: {
    flex: 1,

    height: 76,

    alignItems: 'center',
    justifyContent: 'center',

    zIndex: 1,
  },

  // ICON POSITION
  iconBox: {
    width: 32,
    height: 32,

    alignItems: 'center',
    justifyContent: 'center',
  },

  // LABEL POSITION
  label: {
    fontSize: 8,
    fontWeight: '700',

    marginTop: 1,
  },
});
