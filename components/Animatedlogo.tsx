// import React, { useEffect, useRef, useState } from "react";
// import {
//   View,
//   Animated,
//   StyleSheet,
//   useColorScheme,
// } from "react-native";

// interface AnimatedLogoProps {
//   onAnimationComplete?: () => void;
//   onLayout?: () => void;
// }

// export default function AnimatedLogo({
//   onAnimationComplete,
//   onLayout,
// }: AnimatedLogoProps) {
//   const colorScheme = useColorScheme();
//   const isDark = colorScheme === "dark";

//   // Start logo at full opacity & scale=1 to match the native splash screen seamlessly
//   const [scale] = useState(() => new Animated.Value(1));
//   const [opacity] = useState(() => new Animated.Value(1));
//   const [textOpacity] = useState(() => new Animated.Value(0));
//   const [textTranslateY] = useState(() => new Animated.Value(15));
//   const onAnimationCompleteRef = useRef(onAnimationComplete);

//   useEffect(() => {
//     onAnimationCompleteRef.current = onAnimationComplete;
//   }, [onAnimationComplete]);

//   useEffect(() => {
//     Animated.parallel([
//       // Branding text fade in immediately over the matching splash logo
//       Animated.timing(textOpacity, {
//         toValue: 1,
//         duration: 700,
//         useNativeDriver: true,
//       }),
//       Animated.timing(textTranslateY, {
//         toValue: 0,
//         duration: 700,
//         useNativeDriver: true,
//       }),
//     ]).start(() => {
//       // Single subtle breathing pulse before entering the app
//       Animated.sequence([
//         Animated.timing(scale, {
//           toValue: 1.06,
//           duration: 600,
//           useNativeDriver: true,
//         }),
//         Animated.timing(scale, {
//           toValue: 1,
//           duration: 600,
//           useNativeDriver: true,
//         }),
//       ]).start(({ finished }) => {
//         if (finished) {
//           onAnimationCompleteRef.current?.();
//         }
//       });
//     });
//   }, [opacity, scale, textOpacity, textTranslateY]);

//   return (
//     <View
//       onLayout={onLayout}
//       style={[
//         styles.container,
//         {
//           backgroundColor: isDark ? "#000000" : "#FFFFFF",
//         },
//       ]}
//     >
//       {/* Existing Attendance Logo */}
//       <Animated.Image
//         source={require("../assets/images/logo1.png")}
//         style={[
//           styles.logo,
//           {
//             opacity,
//             transform: [{ scale }],
//           },
//         ]}
//         resizeMode="contain"
//       />

//       {/* Application Title */}
//       <Animated.Text
//         style={[
//           styles.appTitle,
//           {
//             color: isDark ? "#FFFFFF" : "#172554",
//             opacity: textOpacity,
//             transform: [{ translateY: textTranslateY }],
//           },
//         ]}
//       >
//         Attendance
//       </Animated.Text>

//       {/* Company Branding */}
//       <Animated.View
//         style={{
//           alignItems: "center",
//           opacity: textOpacity,
//           transform: [{ translateY: textTranslateY }],
//         }}
//       >
//         <Animated.Text
//           style={[
//             styles.poweredBy,
//             {
//               color: isDark ? "#AAAAAA" : "#777777",
//             },
//           ]}
//         >
//           Powered by
//         </Animated.Text>

//         <Animated.Text style={styles.brandName}>
//           STACKENZO
//         </Animated.Text>
//       </Animated.View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     alignItems: "center",
//     justifyContent: "center",
//   },

//   logo: {
//     width: 200,
//     height: 200,
//   },

//   appTitle: {
//     fontSize: 27,
//     fontWeight: "700",
//     marginTop: 18,
//     letterSpacing: 0.5,
//   },

//   poweredBy: {
//     fontSize: 12,
//     fontWeight: "400",
//     marginTop: 38,
//     letterSpacing: 1,
//   },

//   brandName: {
//     fontSize: 21,
//     fontWeight: "800",
//     color: "#E8450A",
//     letterSpacing: 2.5,
//     marginTop: 5,
//   },
// });


import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  useColorScheme,
  View,
} from "react-native";

interface AnimatedLogoProps {
  onAnimationComplete?: () => void;
  onLayout?: () => void;
}

// Brand colors (flat, no gradients)
const PRIMARY = "#8E040B";
const SECONDARY = "#283442";

const LOGO_SIZE = 200;
const BAR_WIDTH = 130;

export default function AnimatedLogo({
  onAnimationComplete,
  onLayout,
}: AnimatedLogoProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  // Logo starts at full opacity & scale=1 so it matches the native splash screen seamlessly
  const [scale] = useState(() => new Animated.Value(1));
  const [opacity] = useState(() => new Animated.Value(1));

  // Ripple rings behind the logo
  const [ring1] = useState(() => new Animated.Value(0));
  const [ring2] = useState(() => new Animated.Value(0));

  // Title, underline, branding
  const [titleOpacity] = useState(() => new Animated.Value(0));
  const [titleY] = useState(() => new Animated.Value(18));
  const [lineScale] = useState(() => new Animated.Value(0));
  const [brandOpacity] = useState(() => new Animated.Value(0));
  const [brandY] = useState(() => new Animated.Value(15));

  // Loading bar
  const [progress] = useState(() => new Animated.Value(0));

  const onAnimationCompleteRef = useRef(onAnimationComplete);

  useEffect(() => {
    onAnimationCompleteRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useEffect(() => {
    // Reset (safe if the effect runs twice)
    scale.setValue(1);
    ring1.setValue(0);
    ring2.setValue(0);
    titleOpacity.setValue(0);
    titleY.setValue(18);
    lineScale.setValue(0);
    brandOpacity.setValue(0);
    brandY.setValue(15);
    progress.setValue(0);

    // 1) Ripple rings: two soft waves that keep expanding from the logo
    const ringTiming = (value: Animated.Value) =>
      Animated.timing(value, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      });

    const ringLoop1 = Animated.loop(ringTiming(ring1));
    const ringLoop2 = Animated.sequence([
      Animated.delay(750),
      Animated.loop(ringTiming(ring2)),
    ]);

    // 2) Main timeline
    const main = Animated.parallel([
      // Logo "pop": grow a little, then settle back with a bounce
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.12,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),

      // Title slides up and fades in
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(titleOpacity, {
            toValue: 1,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(titleY, {
            toValue: 0,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Red underline grows from the center
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(lineScale, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // "Powered by STACKENZO" comes in last
      Animated.sequence([
        Animated.delay(900),
        Animated.parallel([
          Animated.timing(brandOpacity, {
            toValue: 1,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(brandY, {
            toValue: 0,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Loading bar fills while everything plays
      Animated.timing(progress, {
        toValue: 1,
        duration: 2100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    ringLoop1.start();
    ringLoop2.start();
    main.start(({ finished }) => {
      ringLoop1.stop();
      ringLoop2.stop();
      if (finished) {
        onAnimationCompleteRef.current?.();
      }
    });

    return () => {
      ringLoop1.stop();
      ringLoop2.stop();
      main.stop();
    };
  }, [
    scale,
    ring1,
    ring2,
    titleOpacity,
    titleY,
    lineScale,
    brandOpacity,
    brandY,
    progress,
  ]);

  const ringStyle = (value: Animated.Value) => ({
    opacity: value.interpolate({
      inputRange: [0, 0.15, 1],
      outputRange: [0, 0.45, 0],
    }),
    transform: [
      {
        scale: value.interpolate({
          inputRange: [0, 1],
          outputRange: [0.8, 1.9],
        }),
      },
    ],
  });

  const barTranslate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-BAR_WIDTH, 0],
  });

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.container,
        {
          backgroundColor: isDark ? "#000000" : "#FFFFFF",
        },
      ]}
    >
      {/* Logo with ripple rings behind it */}
      <View style={styles.logoWrap}>
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, ringStyle(ring1)]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, ringStyle(ring2)]}
        />

        <Animated.Image
          source={require("../assets/images/logo1.png")}
          style={[
            styles.logo,
            {
              opacity,
              transform: [{ scale }],
            },
          ]}
          resizeMode="contain"
        />
      </View>

      {/* Application Title */}
      <Animated.Text
        style={[
          styles.appTitle,
          {
            color: isDark ? "#FFFFFF" : SECONDARY,
            opacity: titleOpacity,
            transform: [{ translateY: titleY }],
          },
        ]}
      >
        Attendance
      </Animated.Text>

      {/* Underline that grows from the center */}
      <Animated.View
        style={[
          styles.underline,
          {
            transform: [{ scaleX: lineScale }],
          },
        ]}
      />

      {/* Company Branding */}
      <Animated.View
        style={{
          alignItems: "center",
          opacity: brandOpacity,
          transform: [{ translateY: brandY }],
        }}
      >
        <Animated.Text
          style={[
            styles.poweredBy,
            {
              color: isDark ? "#AAAAAA" : "#777777",
            },
          ]}
        >
          Powered by
        </Animated.Text>

        <Animated.Text style={styles.brandName}>STACKENZO</Animated.Text>
      </Animated.View>

      {/* Loading bar */}
      <View
        style={[
          styles.barTrack,
          { backgroundColor: isDark ? "#2A2A2A" : "#E3E6EA" },
        ]}
      >
        <Animated.View
          style={[
            styles.barFill,
            {
              transform: [{ translateX: barTranslate }],
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  logoWrap: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },

  ring: {
    position: "absolute",
    width: LOGO_SIZE * 0.8,
    height: LOGO_SIZE * 0.8,
    borderRadius: LOGO_SIZE * 0.4,
    borderWidth: 2,
    borderColor: PRIMARY,
  },

  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },

  appTitle: {
    fontSize: 27,
    fontWeight: "700",
    marginTop: 18,
    letterSpacing: 0.5,
  },

  underline: {
    width: 56,
    height: 3,
    borderRadius: 2,
    backgroundColor: PRIMARY,
    marginTop: 10,
  },

  poweredBy: {
    fontSize: 12,
    fontWeight: "400",
    marginTop: 34,
    letterSpacing: 1,
  },

  brandName: {
    fontSize: 21,
    fontWeight: "800",
    color: "#E8450A",
    letterSpacing: 2.5,
    marginTop: 5,
  },

  barTrack: {
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 34,
  },

  barFill: {
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 2,
    backgroundColor: PRIMARY,
  },
});