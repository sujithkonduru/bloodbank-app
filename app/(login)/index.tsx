// import { api, getApiErrorMessage } from '@/api/axios';
// import logo from '@/assets/images/logo1.png';
// import OTPModal from '@/components/OTPModal';
// import {
//   getNotificationPermissionStatusAsync,
//   registerForPushNotificationsAsync,
//   requestNotificationPermissionAsync,
// } from '@/lib/notifications';
// import { useAuthStore } from '@/store/authStore';
// import { Ionicons } from '@expo/vector-icons';
// import { Image } from 'expo-image';
// import * as Location from 'expo-location';
// import { useRouter } from 'expo-router';
// import React, {
//   useCallback,
//   useEffect,
//   useRef,
//   useState
// } from 'react';
// import {
//   ActivityIndicator,
//   Animated,
//   AppState,
//   KeyboardAvoidingView,
//   Linking,
//   Platform,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   useWindowDimensions,
//   View,
// } from 'react-native';
// import Toast from 'react-native-toast-message';

// export default function LoginScreen() {
//   const router = useRouter();

//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [isLoading, setIsLoading] = useState(false);
//   const [showOtpModal, setShowOtpModal] = useState(false);
//   const [showPassword, setShowPassword] = useState(false);
//   const [permissionConsent, setPermissionConsent] = useState(false);
//   const [locationPermissionStatus, setLocationPermissionStatus] = useState<string | null>(null);
//   const [notificationPermissionStatus, setNotificationPermissionStatus] = useState<string | null>(null);
//   const [permissionFlowInProgress, setPermissionFlowInProgress] = useState(false);
//   const permissionFlowLock = React.useRef(false);
//   const [isPasswordFocus, setIsPasswordFoucs] = useState(false)

//   const {
//     setAuthSuccess,
//     setPendingEmail,
//     pendingEmail,
//   } = useAuthStore();

//   const syncPermissionStatuses = useCallback(async () => {
//     try {
//       const locationPermission =
//         await Location.getForegroundPermissionsAsync();
//       setLocationPermissionStatus(locationPermission.status);
//     } catch {
//       setLocationPermissionStatus('unavailable');
//     }

//     const notificationPermission =
//       await getNotificationPermissionStatusAsync();
//     setNotificationPermissionStatus(notificationPermission.status);
//   }, []);

//   const requestLocationPermission = useCallback(async () => {
//     try {
//       const { status, canAskAgain } =
//         await Location.getForegroundPermissionsAsync();

//       if (status === 'granted') {
//         setLocationPermissionStatus(status);
//         return status;
//       }

//       if (status === 'denied' && !canAskAgain) {
//         setLocationPermissionStatus(status);
//         Toast.show({
//           type: 'info',
//           text1: 'Location Access Needed',
//           text2: 'Please enable location permission in device settings for attendance tracking.',
//         });
//         return status;
//       }

//       const result = await Location.requestForegroundPermissionsAsync();
//       setLocationPermissionStatus(result.status);

//       if (result.status !== 'granted') {
//         Toast.show({
//           type: 'info',
//           text1: 'Location Permission Denied',
//           text2: 'Attendance location checks may be unavailable until you enable it in Settings.',
//         });
//       }

//       return result.status;
//     } catch {
//       setLocationPermissionStatus('unavailable');
//       return 'unavailable';
//     }
//   }, []);

//   const requestNotificationPermission = useCallback(async () => {
//     const result = await requestNotificationPermissionAsync();
//     setNotificationPermissionStatus(result.status);

//     if (result.status === 'denied' && !result.canAskAgain) {
//       Toast.show({
//         type: 'info',
//         text1: 'Notifications Disabled',
//         text2: 'Enable notifications in Settings to receive attendance alerts.',
//       });
//     } else if (result.status === 'denied') {
//       Toast.show({
//         type: 'info',
//         text1: 'Notification Permission Denied',
//         text2: 'You can enable notifications later from the device settings.',
//       });
//     }

//     return result.status;
//   }, []);

//   const handlePermissionConsentChange = useCallback(
//     async (nextValue: boolean) => {
//       setPermissionConsent(nextValue);

//       if (!nextValue) {
//         return;
//       }

//       if (permissionFlowLock.current) {
//         return;
//       }

//       permissionFlowLock.current = true;
//       setPermissionFlowInProgress(true);

//       try {
//         await requestLocationPermission();
//         await requestNotificationPermission();
//       } finally {
//         permissionFlowLock.current = false;
//         setPermissionFlowInProgress(false);
//       }
//     },
//     [requestLocationPermission, requestNotificationPermission]
//   );

//   useEffect(() => {
//     const initialCheck = setTimeout(() => {
//       void syncPermissionStatuses();
//     }, 0);

//     const subscription = AppState.addEventListener('change', (nextState) => {
//       if (nextState === 'active') {
//         setTimeout(() => {
//           void syncPermissionStatuses();
//         }, 0);
//       }
//     });

//     return () => {
//       clearTimeout(initialCheck);
//       subscription?.remove();
//     };
//   }, [syncPermissionStatuses]);

//   const formatPermissionState = (status: string | null) => {
//     switch (status) {
//       case 'granted':
//         return 'Granted';
//       case 'denied':
//         return 'Denied';
//       case 'restricted':
//         return 'Restricted';
//       case 'limited':
//         return 'Limited';
//       case 'undetermined':
//         return 'Not yet requested';
//       case 'unavailable':
//         return 'Unavailable';
//       default:
//         return 'Not checked';
//     }
//   };

//   const handleLogin = async () => {
//     /**
//      * Prevent duplicate login requests.
//      */
//     if (isLoading) {
//       return;
//     }

//     if (!permissionConsent) {
//       Toast.show({
//         type: 'error',
//         text1: 'Permission Required',
//         text2: 'Please agree to the required permissions before logging in.',
//       });

//       return;
//     }

//     /**
//      * Normalize input.
//      */
//     const normalizedEmail = email.trim().toLowerCase();
//     const normalizedPassword = password.trim();

//     /**
//      * Validate email/password.
//      */
//     if (!normalizedEmail || !normalizedPassword) {
//       Toast.show({
//         type: 'error',
//         text1: 'Validation Error',
//         text2: 'Please enter both email and password',
//       });

//       return;
//     }

//     if (!normalizedEmail.includes('@')) {
//       Toast.show({
//         type: 'error',
//         text1: 'Invalid Email',
//         text2: 'Please enter a valid email address',
//       });

//       return;
//     }

//     setIsLoading(true);

//     try {
//       console.log(
//         '📤 Login attempt for:',
//         normalizedEmail
//       );

//       const payload = {
//         email: normalizedEmail,
//         password: normalizedPassword,
//       };

//       console.log('📤 Login payload:', {
//         email: normalizedEmail,
//         password: '***',
//       });

//       /**
//        * Login API.
//        */
//       const response = await api.post(
//         '/api/hr/userLogin',
//         payload
//       );

//       /**
//        * Support the different token names that
//        * your backend may return.
//        */
//       const token =
//         response.data?.Logintoken ||
//         response.data?.token ||
//         response.data?.data?.token ||
//         response.data?.accessToken;

//       /**
//        * Token is required for authenticated requests.
//        */
//       if (!token) {
//         throw new Error(
//           'No authentication token returned from server.'
//         );
//       }

//       console.log(
//         '✅ Login successful. Token received.'
//       );

//       /**
//        * Save JWT locally on THIS device.
//        *
//        * Mobile A → its own SecureStore
//        * Mobile B → its own SecureStore
//        *
//        * This does not log out another mobile.
//        */
//       await setAuthSuccess(token);

//       /**
//        * Get the logged-in user from Zustand.
//        *
//        * This is important because the push token must be
//        * associated with the USER, while the token itself
//        * belongs to the CURRENT DEVICE.
//        */
//       const userId = response.data?.data?.user_id;

//       /**
//        * IMPORTANT:
//        *
//        * Push notification registration must NEVER
//        * make login fail.
//        *
//        * On Android Expo Go this function will simply
//        * return null because remote push notifications
//        * require a development/standalone build.
//        */
//       try {
//         const pushToken =
//           await registerForPushNotificationsAsync(
//             userId
//           );

//         if (pushToken) {
//           console.log(
//             '✅ Current device Expo Push Token registration confirmed.'
//           );
//         } else {
//           console.log(
//             'ℹ️ No push token registered on this device.'
//           );
//         }
//       } catch (registrationError) {
//         /**
//          * Do NOT show notification failure as a
//          * login failure.
//          */
//         console.warn(
//           '⚠️ Push notification registration failed:',
//           getApiErrorMessage(registrationError),
//         );
//       }

//       /**
//        * Login successful.
//        */
//       Toast.show({
//         type: 'success',
//         text1: 'Login Successful',
//         text2: 'Welcome back!',
//       });

//       /**
//        * Navigate to employee dashboard.
//        */
//       router.replace('/(employee)/(tabs)');
//     } catch (error: any) {
//       /**
//        * Server returned a response.
//        */
//       if (error?.response) {
//         const responseMessage = String(
//           error.response.data?.message ?? ''
//         ).toLowerCase();

//         /**
//          * Email verification required.
//          */
//         const verificationRequired =
//           error.response.status === 401 &&
//           (
//             responseMessage.includes(
//               'verification'
//             ) ||
//             !!error.response.data?.Verification_token
//           );

//         if (verificationRequired) {
//           setPendingEmail(normalizedEmail);

//           Toast.show({
//             type: 'info',
//             text1: 'Verification Required',
//             text2:
//               'Please verify your email with the OTP sent to your inbox.',
//           });

//           setShowOtpModal(true);

//           return;
//         }

//         /**
//          * Normal backend login error.
//          */
//         Toast.show({
//           type: 'error',
//           text1: 'Login Failed',
//           text2: getApiErrorMessage(error),
//           visibilityTime: 5000,
//         });
//       } else {
//         /**
//          * Network/setup error.
//          */
//         Toast.show({
//           type: 'error',
//           text1: error?.request
//             ? 'Network Error'
//             : 'Error',
//           text2: getApiErrorMessage(error),
//           visibilityTime: 5000,
//         });
//       }
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   /**
//    * OTP verification succeeded.
//    *
//    * Login is attempted again using the same
//    * email/password entered by the user.
//    */
//   const handleVerifyOTPSuccess = async () => {
//     setShowOtpModal(false);

//     await handleLogin();
//   };

//   const { width } = useWindowDimensions();
//   const isDesktop = width >= 760;
//   const responsiveStyles = getResponsiveStyles(width);
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const slideAnim = useRef(new Animated.Value(35)).current;
//   const floatAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(fadeAnim, {
//         toValue: 1,
//         duration: 900,
//         useNativeDriver: true,
//       }),
//       Animated.spring(slideAnim, {
//         toValue: 0,
//         friction: 8,
//         tension: 45,
//         useNativeDriver: true,
//       }),
//     ]).start();

//     // Animated.loop(
//     //   Animated.sequence([
//     //     Animated.timing(floatAnim, {
//     //       toValue: -8,
//     //       duration: 1800,
//     //       easing: Easing.inOut(Easing.ease),
//     //       useNativeDriver: true,
//     //     }),
//     //     Animated.timing(floatAnim, {
//     //       toValue: 0,
//     //       duration: 1800,
//     //       easing: Easing.inOut(Easing.ease),
//     //       useNativeDriver: true,
//     //     }),
//     //   ])
//     // ).start();
//   }, []);

//   return (
//     // <KeyboardAvoidingView
//     //   style={styles.container}
//     //   behavior={
//     //     Platform.OS === 'ios'
//     //       ? 'padding'
//     //       : 'height'
//     //   }
//     // >
//     //   <ScrollView
//     //     contentContainerStyle={
//     //       styles.scrollContainer
//     //     }
//     //     keyboardShouldPersistTaps="handled"
//     //     showsVerticalScrollIndicator={false}
//     //   >
//     //     <Image
//     //       source={logo}
//     //       style={styles.logo}
//     //       contentFit="contain"
//     //     />

//     //     <View style={styles.formContainer}>
//     //       <Text style={styles.title}>
//     //         Attendance Login
//     //       </Text>

//     //       <TextInput
//     //         style={styles.input}
//     //         placeholderTextColor="#94a3b8"
//     //         placeholder="Email"
//     //         value={email}
//     //         onChangeText={setEmail}
//     //         autoCapitalize="none"
//     //         keyboardType="email-address"
//     //         autoCorrect={false}
//     //         autoComplete="email"
//     //         editable={!isLoading}
//     //       />

//     //       <View
//     //         style={styles.passwordContainer}
//     //       >
//     //         <TextInput
//     //           style={styles.passwordInput}
//     //           placeholderTextColor="#94a3b8"
//     //           placeholder="Password"
//     //           value={password}
//     //           onChangeText={setPassword}
//     //           secureTextEntry={!showPassword}
//     //           autoCorrect={false}
//     //           autoComplete="password"
//     //           editable={!isLoading}
//     //         />

//     //         <TouchableOpacity
//     //           style={styles.eyeIcon}
//     //           onPress={() =>
//     //             setShowPassword(
//     //               !showPassword
//     //             )
//     //           }
//     //           disabled={isLoading}
//     //         >
//     //           <Ionicons
//     //             name={
//     //               showPassword
//     //                 ? 'eye-off'
//     //                 : 'eye'
//     //             }
//     //             size={22}
//     //             color="#94a3b8"
//     //           />
//     //         </TouchableOpacity>
//     //       </View>

//     //       <TouchableOpacity
//     //         style={styles.forgotPasswordButton}
//     //         onPress={() =>
//     //           router.push('/(login)/forgot-password')
//     //         }
//     //         disabled={isLoading}
//     //         accessibilityRole="link"
//     //         accessibilityLabel="Forgot password"
//     //         accessibilityHint="Opens the password reset request screen"
//     //         hitSlop={6}
//     //       >
//     //         <Text
//     //           style={[
//     //             styles.forgotPasswordText,
//     //             isLoading &&
//     //             styles.forgotPasswordTextDisabled,
//     //           ]}
//     //         >
//     //           Forgot password?
//     //         </Text>
//     //       </TouchableOpacity>

//     //       <View style={styles.permissionContainer}>
//     //         <TouchableOpacity
//     //           style={styles.checkboxRow}
//     //           onPress={() =>
//     //             handlePermissionConsentChange(!permissionConsent)
//     //           }
//     //           disabled={permissionFlowInProgress || isLoading}
//     //           activeOpacity={0.8}
//     //         >
//     //           <View
//     //             style={[
//     //               styles.checkbox,
//     //               permissionConsent && styles.checkboxChecked,
//     //             ]}
//     //           >
//     //             {permissionConsent && (
//     //               <Ionicons
//     //                 name="checkmark"
//     //                 size={16}
//     //                 color="#fff"
//     //               />
//     //             )}
//     //           </View>

//     //           <Text style={styles.permissionText}>
//     //             I agree to grant the required Location and Notification permissions for attendance tracking and alerts.
//     //             {'\n'}
//     //             <Text style={styles.permissionRequired}>Required to continue</Text>
//     //           </Text>
//     //         </TouchableOpacity>

//     //         <View style={styles.permissionStatusBlock}>
//     //           <Text style={styles.permissionStatusText}>
//     //             Location: {formatPermissionState(locationPermissionStatus)}
//     //           </Text>
//     //           <Text style={styles.permissionStatusText}>
//     //             Notifications: {formatPermissionState(notificationPermissionStatus)}
//     //           </Text>
//     //         </View>

//     //         {(locationPermissionStatus === 'denied' ||
//     //           notificationPermissionStatus === 'denied') && (
//     //             <TouchableOpacity
//     //               style={styles.settingsButton}
//     //               onPress={() => Linking.openSettings()}
//     //             >
//     //               <Text style={styles.settingsButtonText}>
//     //                 Open device settings
//     //               </Text>
//     //             </TouchableOpacity>
//     //           )}
//     //       </View>

//     //       <TouchableOpacity
//     //         style={[
//     //           styles.primaryBtn,
//     //           (isLoading ||
//     //             permissionFlowInProgress ||
//     //             !permissionConsent) &&
//     //           styles.disabledBtn,
//     //         ]}
//     //         onPress={handleLogin}
//     //         disabled={
//     //           isLoading ||
//     //           permissionFlowInProgress ||
//     //           !permissionConsent
//     //         }
//     //         activeOpacity={0.7}
//     //       >
//     //         {isLoading ? (
//     //           <ActivityIndicator color="#fff" />
//     //         ) : (
//     //           <Text style={styles.btnText}>
//     //             Login
//     //           </Text>
//     //         )}
//     //       </TouchableOpacity>

//     //       <Link
//     //         href="/(login)/register"
//     //         asChild
//     //       >
//     //         {/* <TouchableOpacity
//     //           style={styles.linkBtn}
//     //           disabled={isLoading}
//     //         > 
//     //           <Text style={styles.linkText}>
//     //             Don&apos;t have an account? Register
//     //           </Text>
//     //         </TouchableOpacity> */}
//     //       </Link>
//     //     </View>
//     //   </ScrollView>

//     //   <OTPModal
//     //     visible={showOtpModal}
//     //     email={
//     //       pendingEmail || email
//     //     }
//     //     onClose={() =>
//     //       setShowOtpModal(false)
//     //     }
//     //     onSuccess={
//     //       handleVerifyOTPSuccess
//     //     }
//     //   />

//     //   <Toast />
//     // </KeyboardAvoidingView>

//     <KeyboardAvoidingView
//       style={styles.container}
//       behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//     >
//       <ScrollView
//         contentContainerStyle={[
//           styles.scrollContainer,
//         ]}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         <View
//           style={[
//             styles.mainLayout,
//             isDesktop && styles.desktopLayout,
//             width >= 992 && styles.desktopLayout,
//             responsiveStyles.mainLayout,

//           ]}
//         >
//           {/* LEFT LOGIN SECTION */}

//           <View style={styles.leftSection}>
//             <Animated.View
//               style={{
//                 opacity: fadeAnim,
//                 transform: [{ translateY: slideAnim }],
//               }}
//             >
//               {/* LOGO */}
//               <Image
//                 source={logo}
//                 style={styles.logo}
//                 contentFit="contain"
//               />

//               {/* FORM */}
//               <View style={styles.formContainer}>
//                 <Text style={styles.title}>
//                   Login to Dashboard
//                 </Text>

//                 <Text style={styles.subtitle}>
//                   Fill the below form to login
//                 </Text>

//                 {/* EMAIL */}
//                 <View style={styles.fieldGroup}>
//                   <Text style={styles.label}>Email</Text>

//                   <TextInput
//                     style={styles.input}
//                     placeholder="Enter email address"
//                     placeholderTextColor="#A7A09C"
//                     value={email}
//                     onChangeText={setEmail}
//                     autoCapitalize="none"
//                     keyboardType="email-address"
//                     autoCorrect={false}
//                     autoComplete="email"
//                     editable={!isLoading}
//                   />
//                 </View>

//                 {/* PASSWORD */}
//                 <View style={styles.fieldGroup}>
//                   <Text style={styles.label}>Password</Text>

//                   <View style={styles.passwordContainer}>
//                     <TextInput
//                       style={[styles.passwordInput, isPasswordFocus && styles.passwordInputActive]}
//                       placeholder="Enter Password"
//                       placeholderTextColor="#A7A09C"
//                       value={password}
//                       onFocus={() => setIsPasswordFoucs(true)}
//                       onBlur={() => setIsPasswordFoucs(false)}
//                       onChangeText={setPassword}
//                       secureTextEntry={!showPassword}
//                       autoCorrect={false}
//                       autoComplete="password"
//                       editable={!isLoading}
//                     />

//                     <TouchableOpacity
//                       style={styles.eyeIcon}
//                       onPress={() => setShowPassword(!showPassword)}
//                       disabled={isLoading}
//                     >
//                       <Ionicons
//                         name={showPassword ? 'eye-off' : 'eye'}
//                         size={20}
//                         color="#A7A09C"
//                       />
//                     </TouchableOpacity>
//                   </View>
//                 </View>

//                 {/* FORGOT PASSWORD */}
//                 <TouchableOpacity
//                   style={styles.forgotPasswordButton}
//                   onPress={() =>
//                     router.push('/(login)/forgot-password')
//                   }
//                   disabled={isLoading}
//                 >
//                   <Text style={styles.forgotPasswordText}>
//                     Forgot Password?
//                   </Text>
//                 </TouchableOpacity>

//                 {/* PERMISSIONS */}
//                 <View style={styles.permissionContainer}>
//                   <TouchableOpacity
//                     style={styles.checkboxRow}
//                     onPress={() =>
//                       handlePermissionConsentChange(!permissionConsent)
//                     }
//                     disabled={permissionFlowInProgress || isLoading}
//                     activeOpacity={0.8}
//                   >
//                     <View
//                       style={[
//                         styles.checkbox,
//                         permissionConsent && styles.checkboxChecked,
//                       ]}
//                     >
//                       {permissionConsent && (
//                         <Ionicons
//                           name="checkmark"
//                           size={15}
//                           color="#fff"
//                         />
//                       )}
//                     </View>

//                     <Text style={styles.permissionText}>
//                       I agree to grant the required Location and
//                       Notification permissions for attendance tracking
//                       and alerts.
//                       {'\n'}
//                       <Text style={styles.permissionRequired}>
//                         Required to continue
//                       </Text>
//                     </Text>
//                   </TouchableOpacity>

//                   <View style={styles.permissionStatusBlock}>
//                     <Text style={styles.permissionStatusText}>
//                       Location: {formatPermissionState(locationPermissionStatus)}
//                     </Text>

//                     <Text style={styles.permissionStatusText}>
//                       Notifications: {formatPermissionState(notificationPermissionStatus)}
//                     </Text>
//                   </View>

//                   {(locationPermissionStatus === 'denied' ||
//                     notificationPermissionStatus === 'denied') && (
//                       <TouchableOpacity
//                         style={styles.settingsButton}
//                         onPress={() => Linking.openSettings()}
//                       >
//                         <Text style={styles.settingsButtonText}>
//                           Open device settings
//                         </Text>
//                       </TouchableOpacity>
//                     )}
//                 </View>

//                 {/* LOGIN BUTTON */}
//                 <TouchableOpacity
//                   style={[
//                     styles.primaryBtn,
//                     (isLoading ||
//                       permissionFlowInProgress ||
//                       !permissionConsent) &&
//                     styles.disabledBtn,
//                   ]}
//                   onPress={handleLogin}
//                   disabled={
//                     isLoading ||
//                     permissionFlowInProgress ||
//                     !permissionConsent
//                   }
//                   activeOpacity={0.8}
//                 >
//                   {isLoading ? (
//                     <ActivityIndicator color="#fff" />
//                   ) : (
//                     <Text style={styles.btnText}>Login</Text>
//                   )}
//                 </TouchableOpacity>
//               </View>
//             </Animated.View>
//           </View>


//           {/* RIGHT DASHBOARD PREVIEW */}
//           {isDesktop && (
//             <View style={styles.rightSection}>
//               <Animated.View
//                 style={[
//                   styles.previewContent,
//                   {
//                     opacity: fadeAnim,
//                     transform: [
//                       { translateY: slideAnim },
//                       { translateY: floatAnim },
//                     ],
//                   },
//                 ]}
//               >
//                 <View style={styles.previewHeading}>
//                   <View style={styles.previewTag}>
//                     <Text style={styles.previewTagText}>
//                       ATTENDANCE MANAGEMENT SYSTEM
//                     </Text>
//                   </View>

//                   <Text style={styles.previewTitle}>
//                     Manage your workforce
//                     {'\n'}
//                     more professionally
//                   </Text>

//                   <Text style={styles.previewDescription}>
//                     Smart attendance monitoring and workforce
//                     management in one place.
//                   </Text>
//                 </View>

//                 {/* DASHBOARD MOCKUP */}
//                 <View style={styles.dashboard}>
//                   {/* SIDEBAR */}
//                   <View style={styles.sidebar}>
//                     <View style={styles.sidebarLogo}>
//                       <View style={styles.logoIcon}>
//                         <Ionicons
//                           name="scan-outline"
//                           size={17}
//                           color="#fff"
//                         />
//                       </View>

//                       <View>
//                         <Text style={styles.brandName}>IQMS</Text>
//                         <Text style={styles.brandSub}>
//                           Attendance
//                         </Text>
//                       </View>
//                     </View>

//                     <View style={styles.companyBox}>
//                       <Ionicons
//                         name="business-outline"
//                         size={17}
//                         color="#642209"
//                       />
//                       <View style={{ flex: 1 }}>
//                         <Text style={styles.companyName}>
//                           Main Office
//                         </Text>
//                         <Text style={styles.companySub}>
//                           Management
//                         </Text>
//                       </View>
//                     </View>

//                     <Text style={styles.menuLabel}>MENU</Text>

//                     {[
//                       { icon: 'grid-outline', label: 'Overview', active: true },
//                       { icon: 'people-outline', label: 'Employees' },
//                       { icon: 'calendar-outline', label: 'Attendance' },
//                       { icon: 'time-outline', label: 'Reports' },
//                       { icon: 'settings-outline', label: 'Settings' },
//                     ].map((item, index) => (
//                       <View
//                         key={index}
//                         style={[
//                           styles.menuItem,
//                           item.active && styles.activeMenuItem,
//                         ]}
//                       >
//                         <Ionicons
//                           name={item.icon as any}
//                           size={15}
//                           color={item.active ? '#642209' : '#8D929A'}
//                         />
//                         <Text
//                           style={[
//                             styles.menuText,
//                             item.active && styles.activeMenuText,
//                           ]}
//                         >
//                           {item.label}
//                         </Text>
//                       </View>
//                     ))}
//                   </View>

//                   {/* MAIN DASHBOARD */}
//                   <View style={styles.dashboardMain}>
//                     <View style={styles.dashboardTop}>
//                       <View>
//                         <Text style={styles.welcomeText}>
//                           Welcome to Overview
//                         </Text>
//                         <Text style={styles.dashboardSub}>
//                           Your attendance dashboard
//                         </Text>
//                       </View>

//                       {/* <View style={styles.avatar}>
//                         <Ionicons
//                           name="person"
//                           size={17}
//                           color="#642209"
//                         />
//                       </View> */}
//                     </View>

//                     {/* STATISTICS */}
//                     <View style={styles.statsRow}>
//                       <View style={styles.statCard}>
//                         <Text style={styles.statLabel}>
//                           Total Employees
//                         </Text>
//                         <Text style={styles.statNumber}>128</Text>
//                         <Ionicons
//                           name="people-outline"
//                           size={18}
//                           color="#642209"
//                         />
//                       </View>

//                       <View style={styles.statCard}>
//                         <Text style={styles.statLabel}>
//                           Present Today
//                         </Text>
//                         <Text style={styles.statNumber}>112</Text>
//                         <Ionicons
//                           name="checkmark-circle-outline"
//                           size={18}
//                           color="#36A879"
//                         />
//                       </View>
//                     </View>

//                     <View style={styles.statsRow}>
//                       <View style={styles.statCard}>
//                         <Text style={styles.statLabel}>
//                           Absent Today
//                         </Text>
//                         <Text style={styles.statNumber}>08</Text>
//                         <Ionicons
//                           name="close-circle-outline"
//                           size={18}
//                           color="#DC7373"
//                         />
//                       </View>

//                       <View style={styles.statCard}>
//                         <Text style={styles.statLabel}>
//                           Late Arrivals
//                         </Text>
//                         <Text style={styles.statNumber}>08</Text>
//                         <Ionicons
//                           name="time-outline"
//                           size={18}
//                           color="#D69B43"
//                         />
//                       </View>
//                     </View>


//                     <View style={styles.scheduleCard}>
//                       <Text style={styles.scheduleTitle}>
//                         Recent Attendance
//                       </Text>

//                       <View style={styles.scheduleHeader}>
//                         <Text style={styles.tableHeader}>EMPLOYEE</Text>
//                         <Text style={styles.tableHeader}>TIME</Text>
//                         <Text style={styles.tableHeader}>STATUS</Text>
//                       </View>

//                       {[
//                         { name: 'John Smith', time: '09:00 AM', status: 'Present' },
//                         { name: 'Sarah Wilson', time: '09:15 AM', status: 'Present' },
//                         { name: 'David Brown', time: '09:45 AM', status: 'Late' },
//                         { name: 'Emily Davis', time: '09:05 AM', status: 'Present' },
//                       ].map((person, index) => (
//                         <View key={index} style={styles.tableRow}>
//                           <Text style={styles.tableName}>
//                             {person.name}
//                           </Text>
//                           <Text style={styles.tableTime}>
//                             {person.time}
//                           </Text>
//                           <View
//                             style={[
//                               styles.statusBadge,
//                               person.status === 'Late' && styles.lateBadge,
//                             ]}
//                           >
//                             <Text
//                               style={[
//                                 styles.statusText,
//                                 person.status === 'Late' && styles.lateText,
//                               ]}
//                             >
//                               {person.status}
//                             </Text>
//                           </View>
//                         </View>
//                       ))}
//                     </View>
//                   </View>
//                 </View>
//               </Animated.View>


//             </View>
//           )}
//         </View>
//       </ScrollView>

//       <OTPModal
//         visible={showOtpModal}
//         email={pendingEmail || email}
//         onClose={() => setShowOtpModal(false)}
//         onSuccess={handleVerifyOTPSuccess}
//       />

//       <Toast />
//     </KeyboardAvoidingView>
//   );
// }

// // ==========================================
// // RESPONSIVE STYLES
// // ==========================================

// const getResponsiveStyles = (width: number) => {
//   return StyleSheet.create({

//     // 1400px+
//     ...(width >= 1400 && {
//       mainLayout: {
//         paddingHorizontal: 30,
//         paddingVertical: 30,
//       },
//       leftSection: {
//         paddingHorizontal: 35,
//       },
//       formContainer: {
//         maxWidth: 460,
//       },
//       rightSection: {
//         minHeight: 620,
//         padding: 30,
//       },
//     }),

//     // 1200px - 1399px
//     ...(width >= 1200 && width < 1400 && {
//       mainLayout: {
//         paddingHorizontal: 35,
//       },
//       leftSection: {
//         paddingHorizontal: 25,
//       },
//       formContainer: {
//         maxWidth: 430,
//       },
//       rightSection: {
//         minHeight: 570,
//         padding: 22,
//       },
//     }),

//     // 992px - 1199px
//     ...(width >= 992 && width < 1200 && {
//       mainLayout: {
//         paddingHorizontal: 15,
//       },
//       leftSection: {
//         paddingHorizontal: 12,
//       },
//       formContainer: {
//         maxWidth: 390,
//       },
//       logo: {
//         marginBottom: 35,
//       },
//       rightSection: {
//         minHeight: 530,
//         padding: 12,
//       },
//       sidebar: {
//         width: 100,
//         minWidth: 100,
//         padding: 8,
//       },
//       dashboardMain: {
//         padding: 9,
//       },
//       previewTitle: {
//         fontSize: 21,
//         lineHeight: 28,
//       },
//     }),

//     // 768px - 991px
//     ...(width >= 768 && width < 992 && {
//       mainLayout: {
//         flexDirection: 'column',
//         paddingHorizontal: 35,
//         paddingVertical: 30,
//       },
//       leftSection: {
//         flex: 0,
//         paddingHorizontal: 15,
//       },
//       formContainer: {
//         maxWidth: 520,
//       },
//       logo: {
//         marginBottom: 30,
//       },
//       rightSection: {
//         minHeight: 450,
//         marginTop: 35,
//         padding: 20,
//       },
//       previewTitle: {
//         fontSize: 23,
//       },
//     }),

//     // 580px - 767px
//     ...(width >= 580 && width < 768 && {
//       mainLayout: {
//         paddingHorizontal: 25,
//         paddingVertical: 25,
//       },
//       leftSection: {
//         paddingHorizontal: 10,
//       },
//       formContainer: {
//         maxWidth: 480,
//       },
//       logo: {
//         width: 120,
//         height: 60,
//         marginBottom: 30,
//       },
//       title: {
//         fontSize: 25,
//       },
//       subtitle: {
//         marginBottom: 24,
//       },
//     }),

//     // 480px - 579px
//     ...(width >= 480 && width < 580 && {
//       mainLayout: {
//         paddingHorizontal: 20,
//         paddingVertical: 20,
//       },
//       leftSection: {
//         paddingHorizontal: 5,
//       },
//       logo: {
//         width: 115,
//         height: 55,
//         marginBottom: 30,
//       },
//       title: {
//         fontSize: 24,
//       },
//       subtitle: {
//         fontSize: 12,
//         marginBottom: 23,
//       },
//       input: {
//         height: 47,
//       },
//     }),

//     // 430px - 479px
//     ...(width >= 430 && width < 480 && {
//       mainLayout: {
//         paddingHorizontal: 18,
//         paddingVertical: 20,
//       },
//       leftSection: {
//         paddingHorizontal: 3,
//       },
//       logo: {
//         width: 110,
//         height: 55,
//         marginBottom: 25,
//       },
//       formContainer: {
//         maxWidth: 440,
//       },
//       title: {
//         fontSize: 23,
//       },
//       subtitle: {
//         fontSize: 12,
//         marginBottom: 22,
//       },
//       input: {
//         height: 46,
//       },
//     }),

//     // 390px - 429px
//     ...(width >= 390 && width < 430 && {
//       mainLayout: {
//         paddingHorizontal: 16,
//         paddingVertical: 18,
//       },
//       leftSection: {
//         paddingHorizontal: 2,
//         paddingVertical: 12,
//       },
//       logo: {
//         width: 105,
//         height: 50,
//         marginBottom: 24,
//       },
//       title: {
//         fontSize: 22,
//       },
//       subtitle: {
//         fontSize: 12,
//         marginBottom: 20,
//       },
//       fieldGroup: {
//         marginBottom: 14,
//       },
//       input: {
//         height: 46,
//         fontSize: 12,
//       },
//       permissionContainer: {
//         padding: 10,
//       },
//     }),

//     // 320px - 389px
//     ...(width < 390 && {
//       mainLayout: {
//         paddingHorizontal: 14,
//         paddingVertical: 15,
//       },
//       leftSection: {
//         paddingHorizontal: 0,
//         paddingVertical: 10,
//       },
//       logo: {
//         width: 95,
//         height: 48,
//         marginBottom: 20,
//       },
//       formContainer: {
//         maxWidth: 440,
//       },
//       title: {
//         fontSize: 21,
//       },
//       subtitle: {
//         fontSize: 11,
//         marginBottom: 19,
//       },
//       fieldGroup: {
//         marginBottom: 13,
//       },
//       label: {
//         fontSize: 12,
//       },
//       input: {
//         height: 44,
//         fontSize: 12,
//         paddingHorizontal: 11,
//       },
//       passwordContainer: {
//         height: 44,
//       },
//       passwordInput: {
//         fontSize: 12,
//         paddingHorizontal: 11,
//       },
//       eyeIcon: {
//         paddingHorizontal: 11,
//       },
//       forgotPasswordText: {
//         fontSize: 11,
//       },
//       permissionContainer: {
//         padding: 9,
//       },
//       permissionText: {
//         fontSize: 11,
//         lineHeight: 17,
//       },
//       permissionStatusText: {
//         fontSize: 10,
//       },
//       primaryBtn: {
//         height: 46,
//       },
//     }),

//   });
// };


// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#FFFFFF',
//   },

//   scrollContainer: {
//     flexGrow: 1,
//     justifyContent: 'center',
//   },

//   desktopScroll: {
//     padding: 12,
//   },

//   mainLayout: {
//     flex: 1,
//     backgroundColor: '#FFFFFF',
//     paddingHorizontal: 25,
//     paddingVertical: 35,
//   },

//   desktopLayout: {
//     flexDirection: 'row',
//     minHeight: 570,
//     padding: 0,
//   },

//   // LEFT SECTION
//   leftSection: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 25,
//     paddingVertical: 15,
//   },

//   logo: {
//     width: 130,
//     height: 65,
//     alignSelf: 'center',
//     marginBottom: 55,
//   },

//   formContainer: {
//     width: '100%',
//     maxWidth: 440,
//     alignSelf: 'center',
//   },

//   title: {
//     fontSize: 27,
//     fontWeight: '700',
//     color: '#25211F',
//     letterSpacing: -0.7,
//   },

//   subtitle: {
//     fontSize: 13,
//     color: '#99918C',
//     marginTop: 7,
//     marginBottom: 30,
//   },

//   fieldGroup: {
//     marginBottom: 16,
//   },

//   label: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: '#403732',
//     marginBottom: 8,
//   },

//   input: {
//     height: 49,
//     backgroundColor: '#FFFFFF',
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#E9E5E2',
//     paddingHorizontal: 14,
//     color: '#25211F',
//     fontSize: 14,
//   },

//   passwordContainer: {
//     height: 49,
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#E9E5E2',
//   },

//   passwordInput: {
//     flex: 1,
//     height: '100%',
//     paddingHorizontal: 14,
//     color: '#25211F',
//     fontSize: 14,
//   },
//   passwordInputActive: {
//     borderWidth: 2,
//     borderColor: '#642209',
//   },

//   eyeIcon: {
//     paddingHorizontal: 14,
//     height: '100%',
//     justifyContent: 'center',
//   },

//   forgotPasswordButton: {
//     alignSelf: 'flex-end',
//     marginTop: -3,
//     marginBottom: 17,
//     paddingVertical: 8,
//   },

//   forgotPasswordText: {
//     color: '#642209',
//     fontSize: 12,
//     fontWeight: '600',
//   },

//   // PERMISSION
//   permissionContainer: {
//     backgroundColor: '#FCFAF9',
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#EAE2DD',
//     padding: 12,
//     marginBottom: 15,
//   },

//   checkboxRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 10,
//   },

//   checkbox: {
//     width: 21,
//     height: 21,
//     borderRadius: 5,
//     borderWidth: 1.5,
//     borderColor: '#BBA99F',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginTop: 2,
//   },

//   checkboxChecked: {
//     backgroundColor: '#642209',
//     borderColor: '#642209',
//   },

//   permissionText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 18,
//     color: '#514640',
//   },

//   permissionRequired: {
//     color: '#642209',
//     fontSize: 11,
//     fontWeight: '700',
//   },

//   permissionStatusBlock: {
//     marginTop: 12,
//     paddingTop: 10,
//     borderTopWidth: 1,
//     borderTopColor: '#EAE2DD',
//     gap: 5,
//   },

//   permissionStatusText: {
//     color: '#786D67',
//     fontSize: 11,
//   },

//   settingsButton: {
//     alignSelf: 'flex-start',
//     marginTop: 10,
//     padding: 9,
//     borderRadius: 6,
//     backgroundColor: '#F2EAE5',
//   },

//   settingsButtonText: {
//     color: '#642209',
//     fontSize: 11,
//     fontWeight: '700',
//   },

//   // LOGIN BUTTON
//   primaryBtn: {
//     height: 49,
//     backgroundColor: '#642209',
//     borderRadius: 9,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 5,
//     shadowColor: '#642209',
//     shadowOffset: { width: 0, height: 5 },
//     shadowOpacity: 0.18,
//     shadowRadius: 10,
//     elevation: 4,
//   },

//   disabledBtn: {
//     opacity: 0.5,
//   },

//   btnText: {
//     color: '#FFFFFF',
//     fontSize: 14,
//     fontWeight: '700',
//     letterSpacing: 0.4,
//   },

//   // RIGHT PREVIEW
//   rightSection: {
//     flex: 1,
//     minHeight: 570,
//     backgroundColor: '#F2EFEC',
//     borderRadius: 20,
//     overflow: 'hidden',
//     padding: 25,
//     justifyContent: 'center',
//   },

//   previewContent: {
//     width: '100%',
//     maxWidth: 650,
//     alignSelf: 'center',
//   },

//   previewHeading: {
//     paddingHorizontal: 15,
//     marginBottom: 25,
//   },

//   previewTag: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 20,
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//     alignSelf: 'flex-start',
//     marginBottom: 13,
//   },

//   previewTagText: {
//     fontSize: 9,
//     color: '#642209',
//     fontWeight: '700',
//     letterSpacing: 0.8,
//   },

//   previewTitle: {
//     color: '#352B26',
//     fontSize: 24,
//     fontWeight: '700',
//     lineHeight: 32,
//     letterSpacing: -0.7,
//   },

//   previewDescription: {
//     color: '#8B817B',
//     fontSize: 11,
//     lineHeight: 18,
//     marginTop: 8,
//   },

//   // DASHBOARD
//   dashboard: {
//     flexDirection: 'row',
//     width: '100%',
//     minHeight: 355,
//     backgroundColor: '#FFFFFF',
//     borderRadius: 13,
//     overflow: 'hidden',
//     shadowColor: '#4A3022',
//     shadowOffset: { width: 0, height: 10 },
//     shadowOpacity: 0.08,
//     shadowRadius: 20,
//     elevation: 5,
//   },

//   sidebar: {
//     width: '25%',
//     minWidth: 115,
//     backgroundColor: '#FFFFFF',
//     borderRightWidth: 1,
//     borderRightColor: '#F0ECE9',
//     padding: 12,
//   },

//   sidebarLogo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     marginBottom: 23,
//   },

//   logoIcon: {
//     width: 28,
//     height: 28,
//     borderRadius: 7,
//     backgroundColor: '#642209',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   brandName: {
//     fontSize: 11,
//     color: '#352B26',
//     fontWeight: '800',
//   },

//   brandSub: {
//     fontSize: 8,
//     color: '#9B918A',
//   },

//   companyBox: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     backgroundColor: '#F8F5F3',
//     padding: 8,
//     borderRadius: 7,
//     marginBottom: 23,
//   },

//   companyName: {
//     fontSize: 9,
//     fontWeight: '700',
//     color: '#3A302B',
//   },

//   companySub: {
//     fontSize: 8,
//     color: '#A19892',
//     marginTop: 3,
//   },

//   menuLabel: {
//     fontSize: 8,
//     fontWeight: '700',
//     color: '#B4AAA4',
//     marginBottom: 10,
//     letterSpacing: 1,
//   },

//   menuItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     paddingVertical: 11,
//     paddingHorizontal: 6,
//     borderRadius: 6,
//     marginBottom: 4,
//   },

//   activeMenuItem: {
//     backgroundColor: '#F5EEEA',
//   },

//   menuText: {
//     fontSize: 9,
//     color: '#817770',
//   },

//   activeMenuText: {
//     color: '#642209',
//     fontWeight: '700',
//   },

//   // DASHBOARD MAIN
//   dashboardMain: {
//     flex: 1,
//     padding: 13,
//     backgroundColor: '#FCFBFA',
//   },

//   dashboardTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 17,
//   },

//   welcomeText: {
//     fontSize: 13,
//     color: '#352B26',
//     fontWeight: '700',
//   },

//   dashboardSub: {
//     fontSize: 9,
//     color: '#A49A94',
//     marginTop: 4,
//   },

//   avatar: {
//     width: 30,
//     height: 30,
//     borderRadius: 15,
//     backgroundColor: '#F1E8E3',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   statsRow: {
//     flexDirection: 'row',
//     gap: 9,
//     marginBottom: 9,
//   },

//   statCard: {
//     flex: 1,
//     minHeight: 76,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#F0EBE8',
//     borderRadius: 8,
//     padding: 10,
//     justifyContent: 'space-between',
//   },

//   statLabel: {
//     color: '#918780',
//     fontSize: 9,
//   },

//   statNumber: {
//     color: '#352B26',
//     fontSize: 21,
//     fontWeight: '800',
//   },

//   // ATTENDANCE TABLE
//   scheduleCard: {
//     marginTop: 8,
//     backgroundColor: '#FFFFFF',
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: '#F0EBE8',
//     padding: 10,
//   },

//   scheduleTitle: {
//     fontSize: 11,
//     fontWeight: '700',
//     color: '#352B26',
//     marginBottom: 14,
//   },

//   scheduleHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     borderBottomWidth: 1,
//     borderBottomColor: '#F0ECE9',
//     paddingBottom: 8,
//   },

//   tableHeader: {
//     fontSize: 8,
//     color: '#A49A94',
//     fontWeight: '700',
//   },

//   tableRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 11,
//     borderBottomWidth: 1,
//     borderBottomColor: '#F7F4F2',
//   },

//   tableName: {
//     flex: 1,
//     fontSize: 9,
//     color: '#554A44',
//   },

//   tableTime: {
//     flex: 1,
//     fontSize: 9,
//     color: '#817770',
//     textAlign: 'center',
//   },

//   statusBadge: {
//     backgroundColor: '#EAF5EF',
//     paddingHorizontal: 7,
//     paddingVertical: 4,
//     borderRadius: 5,
//   },

//   statusText: {
//     fontSize: 8,
//     color: '#31976A',
//     fontWeight: '700',
//   },

//   lateBadge: {
//     backgroundColor: '#FBF0E4',
//   },

//   lateText: {
//     color: '#C58A43',
//   },

//   heartDecoration: {
//     position: 'absolute',
//     bottom: 12,
//     right: 10,
//     opacity: 0.85,
//   },

//   // ==========================================
//   // RESPONSIVE STYLES
//   // ==========================================


// });


// // const styles = StyleSheet.create({
// //   container: {
// //     flex: 1,
// //     backgroundColor: '#f8fafc',
// //   },

// //   scrollContainer: {
// //     flexGrow: 1,
// //     justifyContent: 'center',
// //     paddingHorizontal: 24,
// //   },

// //   logo: {
// //     width: 150,
// //     height: 80,
// //     alignSelf: 'center',
// //     marginBottom: 20,
// //   },

// //   formContainer: {
// //     width: '100%',
// //   },

// //   title: {
// //     fontSize: 26,
// //     fontWeight: 'bold',
// //     color: '#000000',
// //     marginBottom: 32,
// //     textAlign: 'center',
// //   },

// //   input: {
// //     backgroundColor: '#fff',
// //     color: '#0f172a',
// //     padding: 16,
// //     borderRadius: 12,
// //     marginBottom: 16,
// //     borderWidth: 1,
// //     borderColor: '#e2e8f0',
// //     fontSize: 16,
// //   },

// //   passwordContainer: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     backgroundColor: '#fff',
// //     borderRadius: 12,
// //     marginBottom: 16,
// //     borderWidth: 1,
// //     borderColor: '#e2e8f0',
// //   },

// //   passwordInput: {
// //     flex: 1,
// //     color: '#0f172a',
// //     padding: 16,
// //     fontSize: 16,
// //   },

// //   eyeIcon: {
// //     padding: 16,
// //   },

// //   forgotPasswordButton: {
// //     alignSelf: 'flex-end',
// //     justifyContent: 'center',
// //     minHeight: 44,
// //     marginTop: -8,
// //     marginBottom: 4,
// //     paddingHorizontal: 4,
// //   },

// //   forgotPasswordText: {
// //     fontSize: 14,
// //     fontWeight: '600',
// //     color: '#1d4ed8',
// //   },

// //   forgotPasswordTextDisabled: {
// //     opacity: 0.5,
// //   },

// //   permissionContainer: {
// //     backgroundColor: '#ffffff',
// //     borderRadius: 12,
// //     borderWidth: 1,
// //     borderColor: '#e2e8f0',
// //     padding: 14,
// //     marginBottom: 18,
// //   },

// //   checkboxRow: {
// //     flexDirection: 'row',
// //     alignItems: 'flex-start',
// //     gap: 12,
// //   },

// //   checkbox: {
// //     width: 22,
// //     height: 22,
// //     borderRadius: 6,
// //     borderWidth: 2,
// //     borderColor: '#cbd5e1',
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //     marginTop: 2,
// //   },

// //   checkboxChecked: {
// //     backgroundColor: '#3b82f6',
// //     borderColor: '#3b82f6',
// //   },

// //   permissionText: {
// //     flex: 1,
// //     color: '#0f172a',
// //     fontSize: 14,
// //     lineHeight: 20,
// //   },

// //   permissionRequired: {
// //     color: '#dc2626',
// //     fontSize: 12,
// //     fontWeight: '600',
// //   },

// //   permissionStatusBlock: {
// //     marginTop: 10,
// //     paddingTop: 10,
// //     borderTopWidth: 1,
// //     borderTopColor: '#e2e8f0',
// //     gap: 4,
// //   },

// //   permissionStatusText: {
// //     color: '#475569',
// //     fontSize: 12,
// //   },

// //   settingsButton: {
// //     marginTop: 10,
// //     alignSelf: 'flex-start',
// //     backgroundColor: '#eff6ff',
// //     paddingHorizontal: 10,
// //     paddingVertical: 8,
// //     borderRadius: 8,
// //   },

// //   settingsButtonText: {
// //     color: '#1d4ed8',
// //     fontWeight: '600',
// //     fontSize: 12,
// //   },

// //   primaryBtn: {
// //     backgroundColor: '#3b82f6',
// //     padding: 16,
// //     borderRadius: 12,
// //     alignItems: 'center',
// //     marginTop: 8,
// //   },

// //   disabledBtn: {
// //     opacity: 0.7,
// //   },

// //   btnText: {
// //     color: '#fff',
// //     fontSize: 16,
// //     fontWeight: 'bold',
// //   },

// //   linkBtn: {
// //     marginTop: 24,
// //     alignItems: 'center',
// //   },

// //   linkText: {
// //     color: '#3b82f6',
// //     fontSize: 15,
// //     fontWeight: '500',
// //   },
// // });



import { api, getApiErrorMessage } from '@/api/axios';
import logo from '@/assets/images/logo1.png';
import OTPModal from '@/components/OTPModal';
import {
  getNotificationPermissionStatusAsync,
  registerForPushNotificationsAsync,
  requestNotificationPermissionAsync,
} from '@/lib/notifications';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

/* ============================================================
   COLORS  (only these two brand colors + neutrals)
============================================================ */

const COLORS = {
  primary: '#8E040B',
  secondary: '#283442',
  white: '#FFFFFF',
  background: '#F4F5F7',
  border: '#E3E6EA',
  muted: '#7C8691',
  placeholder: '#A3ABB4',
  tintRed: '#F9EDEE',
  tintSlate: '#EDF0F3',
};

/**
 * The screen is wrapped in its own SafeAreaProvider so
 * useSafeAreaInsets() always has a value, even if the root
 * layout does not render one. A nested provider is harmless.
 */
export default function LoginScreen() {
  return (
    <SafeAreaProvider>
      <LoginContent />
    </SafeAreaProvider>
  );
}

function LoginContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [permissionConsent, setPermissionConsent] = useState(false);
  const [locationPermissionStatus, setLocationPermissionStatus] = useState<string | null>(null);
  const [notificationPermissionStatus, setNotificationPermissionStatus] = useState<string | null>(null);
  const [permissionFlowInProgress, setPermissionFlowInProgress] = useState(false);
  const permissionFlowLock = React.useRef(false);
  const [isEmailFocus, setIsEmailFocus] = useState(false);
  const [isPasswordFocus, setIsPasswordFoucs] = useState(false)

  const {
    setAuthSuccess,
    setPendingEmail,
    pendingEmail,
  } = useAuthStore();

  const syncPermissionStatuses = useCallback(async () => {
    try {
      const locationPermission =
        await Location.getForegroundPermissionsAsync();
      setLocationPermissionStatus(locationPermission.status);
    } catch {
      setLocationPermissionStatus('unavailable');
    }

    const notificationPermission =
      await getNotificationPermissionStatusAsync();
    setNotificationPermissionStatus(notificationPermission.status);
  }, []);

  const requestLocationPermission = useCallback(async () => {
    try {
      const { status, canAskAgain } =
        await Location.getForegroundPermissionsAsync();

      if (status === 'granted') {
        setLocationPermissionStatus(status);
        return status;
      }

      if (status === 'denied' && !canAskAgain) {
        setLocationPermissionStatus(status);
        Toast.show({
          type: 'info',
          text1: 'Location Access Needed',
          text2: 'Please enable location permission in device settings for attendance tracking.',
        });
        return status;
      }

      const result = await Location.requestForegroundPermissionsAsync();
      setLocationPermissionStatus(result.status);

      if (result.status !== 'granted') {
        Toast.show({
          type: 'info',
          text1: 'Location Permission Denied',
          text2: 'Attendance location checks may be unavailable until you enable it in Settings.',
        });
      }

      return result.status;
    } catch {
      setLocationPermissionStatus('unavailable');
      return 'unavailable';
    }
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    const result = await requestNotificationPermissionAsync();
    setNotificationPermissionStatus(result.status);

    if (result.status === 'denied' && !result.canAskAgain) {
      Toast.show({
        type: 'info',
        text1: 'Notifications Disabled',
        text2: 'Enable notifications in Settings to receive attendance alerts.',
      });
    } else if (result.status === 'denied') {
      Toast.show({
        type: 'info',
        text1: 'Notification Permission Denied',
        text2: 'You can enable notifications later from the device settings.',
      });
    }

    return result.status;
  }, []);

  const handlePermissionConsentChange = useCallback(
    async (nextValue: boolean) => {
      setPermissionConsent(nextValue);

      if (!nextValue) {
        return;
      }

      if (permissionFlowLock.current) {
        return;
      }

      permissionFlowLock.current = true;
      setPermissionFlowInProgress(true);

      try {
        await requestLocationPermission();
        await requestNotificationPermission();
      } finally {
        permissionFlowLock.current = false;
        setPermissionFlowInProgress(false);
      }
    },
    [requestLocationPermission, requestNotificationPermission]
  );

  useEffect(() => {
    const initialCheck = setTimeout(() => {
      void syncPermissionStatuses();
    }, 0);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setTimeout(() => {
          void syncPermissionStatuses();
        }, 0);
      }
    });

    return () => {
      clearTimeout(initialCheck);
      subscription?.remove();
    };
  }, [syncPermissionStatuses]);

  const formatPermissionState = (status: string | null) => {
    switch (status) {
      case 'granted':
        return 'Granted';
      case 'denied':
        return 'Denied';
      case 'restricted':
        return 'Restricted';
      case 'limited':
        return 'Limited';
      case 'undetermined':
        return 'Not yet requested';
      case 'unavailable':
        return 'Unavailable';
      default:
        return 'Not checked';
    }
  };

  const handleLogin = async () => {
    /**
     * Prevent duplicate login requests.
     */
    if (isLoading) {
      return;
    }

    if (!permissionConsent) {
      Toast.show({
        type: 'error',
        text1: 'Permission Required',
        text2: 'Please agree to the required permissions before logging in.',
      });

      return;
    }

    /**
     * Normalize input.
     */
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    /**
     * Validate email/password.
     */
    if (!normalizedEmail || !normalizedPassword) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please enter both email and password',
      });

      return;
    }

    if (!normalizedEmail.includes('@')) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Email',
        text2: 'Please enter a valid email address',
      });

      return;
    }

    setIsLoading(true);

    try {
      console.log(
        '📤 Login attempt for:',
        normalizedEmail
      );

      const payload = {
        email: normalizedEmail,
        password: normalizedPassword,
      };

      console.log('📤 Login payload:', {
        email: normalizedEmail,
        password: '***',
      });

      /**
       * Login API.
       */
      const response = await api.post(
        '/api/hr/userLogin',
        payload
      );

      /**
       * Support the different token names that
       * your backend may return.
       */
      const token =
        response.data?.Logintoken ||
        response.data?.token ||
        response.data?.data?.token ||
        response.data?.accessToken;

      /**
       * Token is required for authenticated requests.
       */
      if (!token) {
        throw new Error(
          'No authentication token returned from server.'
        );
      }

      console.log(
        '✅ Login successful. Token received.'
      );

      /**
       * Save JWT locally on THIS device.
       *
       * Mobile A → its own SecureStore
       * Mobile B → its own SecureStore
       *
       * This does not log out another mobile.
       */
      await setAuthSuccess(token);

      /**
       * Get the logged-in user from Zustand.
       *
       * This is important because the push token must be
       * associated with the USER, while the token itself
       * belongs to the CURRENT DEVICE.
       */
      const userId = response.data?.data?.user_id;

      /**
       * IMPORTANT:
       *
       * Push notification registration must NEVER
       * make login fail.
       *
       * On Android Expo Go this function will simply
       * return null because remote push notifications
       * require a development/standalone build.
       */
      try {
        const pushToken =
          await registerForPushNotificationsAsync(
            userId
          );

        if (pushToken) {
          console.log(
            '✅ Current device Expo Push Token registration confirmed.'
          );
        } else {
          console.log(
            'ℹ️ No push token registered on this device.'
          );
        }
      } catch (registrationError) {
        /**
         * Do NOT show notification failure as a
         * login failure.
         */
        console.warn(
          '⚠️ Push notification registration failed:',
          getApiErrorMessage(registrationError),
        );
      }

      /**
       * Login successful.
       */
      Toast.show({
        type: 'success',
        text1: 'Login Successful',
        text2: 'Welcome back!',
      });

      /**
       * Navigate to employee dashboard.
       */
      router.replace('/(employee)/(tabs)');
    } catch (error: any) {
      /**
       * Server returned a response.
       */
      if (error?.response) {
        const responseMessage = String(
          error.response.data?.message ?? ''
        ).toLowerCase();

        /**
         * Email verification required.
         */
        const verificationRequired =
          error.response.status === 401 &&
          (
            responseMessage.includes(
              'verification'
            ) ||
            !!error.response.data?.Verification_token
          );

        if (verificationRequired) {
          setPendingEmail(normalizedEmail);

          Toast.show({
            type: 'info',
            text1: 'Verification Required',
            text2:
              'Please verify your email with the OTP sent to your inbox.',
          });

          setShowOtpModal(true);

          return;
        }

        /**
         * Normal backend login error.
         */
        Toast.show({
          type: 'error',
          text1: 'Login Failed',
          text2: getApiErrorMessage(error),
          visibilityTime: 5000,
        });
      } else {
        /**
         * Network/setup error.
         */
        Toast.show({
          type: 'error',
          text1: error?.request
            ? 'Network Error'
            : 'Error',
          text2: getApiErrorMessage(error),
          visibilityTime: 5000,
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * OTP verification succeeded.
   *
   * Login is attempted again using the same
   * email/password entered by the user.
   */
  const handleVerifyOTPSuccess = async () => {
    setShowOtpModal(false);

    await handleLogin();
  };

  /* ----------------------------------------------------------
     ENTRANCE ANIMATION
  ---------------------------------------------------------- */

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(35)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  /* ----------------------------------------------------------
     PERMISSION STATUS ROW
  ---------------------------------------------------------- */

  const renderPermissionStatus = (
    label: string,
    status: string | null,
    iconName: keyof typeof Ionicons.glyphMap
  ) => {
    const granted = status === 'granted';

    return (
      <View style={styles.statusRow}>
        <Ionicons
          name={granted ? 'checkmark-circle' : iconName}
          size={16}
          color={granted ? COLORS.secondary : COLORS.primary}
        />

        <Text style={styles.statusText}>
          {label}: {formatPermissionState(status)}
        </Text>
      </View>
    );
  };

  /* ----------------------------------------------------------
     RENDER
  ---------------------------------------------------------- */

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ================= HERO ================= */}

        <View
          style={[
            styles.hero,
            { paddingTop: insets.top + 32 },
          ]}
        >
          {/* flat decoration circles (no gradients) */}
          <View style={styles.circleOne} />
          <View style={styles.circleTwo} />

          <Animated.View
            style={[
              styles.heroContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.logoBox}>
              <Image
                source={logo}
                style={styles.logo}
                contentFit="contain"
              />
            </View>

            <Text style={styles.heroTitle}>Attendance</Text>
            <Text style={styles.heroSubtitle}>Employee Portal</Text>
          </Animated.View>
        </View>

        {/* ================= FORM CARD ================= */}

        <View style={styles.formWrap}>
          <Animated.View
            style={[
              styles.formCard,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.title}>Login to Dashboard</Text>

            <Text style={styles.subtitle}>
              Fill the below form to login
            </Text>

            {/* EMAIL */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>

              <View
                style={[
                  styles.inputBox,
                  isEmailFocus && styles.inputBoxActive,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={19}
                  color={isEmailFocus ? COLORS.primary : COLORS.placeholder}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter email address"
                  placeholderTextColor={COLORS.placeholder}
                  value={email}
                  onFocus={() => setIsEmailFocus(true)}
                  onBlur={() => setIsEmailFocus(false)}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>
            </View>

            {/* PASSWORD */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>

              <View
                style={[
                  styles.inputBox,
                  isPasswordFocus && styles.inputBoxActive,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color={isPasswordFocus ? COLORS.primary : COLORS.placeholder}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter Password"
                  placeholderTextColor={COLORS.placeholder}
                  value={password}
                  onFocus={() => setIsPasswordFoucs(true)}
                  onBlur={() => setIsPasswordFoucs(false)}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCorrect={false}
                  autoComplete="password"
                  editable={!isLoading}
                />

                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* FORGOT PASSWORD */}
            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={() =>
                router.push('/(login)/forgot-password')
              }
              disabled={isLoading}
            >
              <Text style={styles.forgotPasswordText}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            {/* PERMISSIONS */}
            <View style={styles.permissionContainer}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() =>
                  handlePermissionConsentChange(!permissionConsent)
                }
                disabled={permissionFlowInProgress || isLoading}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkbox,
                    permissionConsent && styles.checkboxChecked,
                  ]}
                >
                  {permissionConsent && (
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color="#fff"
                    />
                  )}
                </View>

                <Text style={styles.permissionText}>
                  I agree to grant the required Location and
                  Notification permissions for attendance tracking
                  and alerts.
                  {'\n'}
                  <Text style={styles.permissionRequired}>
                    Required to continue
                  </Text>
                </Text>
              </TouchableOpacity>

              <View style={styles.permissionStatusBlock}>
                {renderPermissionStatus(
                  'Location',
                  locationPermissionStatus,
                  'location-outline'
                )}

                {renderPermissionStatus(
                  'Notifications',
                  notificationPermissionStatus,
                  'notifications-outline'
                )}
              </View>

              {(locationPermissionStatus === 'denied' ||
                notificationPermissionStatus === 'denied') && (
                  <TouchableOpacity
                    style={styles.settingsButton}
                    onPress={() => Linking.openSettings()}
                  >
                    <Text style={styles.settingsButtonText}>
                      Open device settings
                    </Text>
                  </TouchableOpacity>
                )}
            </View>

            {/* LOGIN BUTTON */}
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (isLoading ||
                  permissionFlowInProgress ||
                  !permissionConsent) &&
                styles.disabledBtn,
              ]}
              onPress={handleLogin}
              disabled={
                isLoading ||
                permissionFlowInProgress ||
                !permissionConsent
              }
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Login</Text>
              )}
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.footerText}>
            v1.0.0 • Attendance Management
          </Text>
        </View>
      </ScrollView>

      <OTPModal
        visible={showOtpModal}
        email={pendingEmail || email}
        onClose={() => setShowOtpModal(false)}
        onSuccess={handleVerifyOTPSuccess}
      />

      <Toast />
    </KeyboardAvoidingView>
  );
}

/* ============================================================
   STYLES  (flat colors only — no gradients, no elevation)
============================================================ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContainer: {
    flexGrow: 1,
  },

  /* HERO */

  hero: {
    backgroundColor: COLORS.primary,
    paddingBottom: 78,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
    alignItems: 'center',
  },

  circleOne: {
    position: 'absolute',
    top: -50,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: COLORS.primary,
    opacity: 0.35,
  },

  circleTwo: {
    position: 'absolute',
    bottom: -40,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.white,
    opacity: 0.06,
  },

  heroContent: {
    alignItems: 'center',
  },

  logoBox: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginBottom: 18,
  },

  logo: {
    width: 110,
    height: 56,
  },

  heroTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: -0.5,
  },

  heroSubtitle: {
    fontSize: 13,
    color: COLORS.white,
    opacity: 0.7,
    marginTop: 4,
  },

  /* FORM */

  formWrap: {
    marginTop: -46,
    paddingHorizontal: 20,
    alignItems: 'center',
  },

  formCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
  },

  title: {
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.secondary,
    letterSpacing: -0.5,
  },

  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 6,
    marginBottom: 22,
  },

  fieldGroup: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
    marginBottom: 8,
  },

  inputBox: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },

  inputBoxActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: COLORS.secondary,
    padding: 0,
    paddingLeft: 10,
  },

  eyeIcon: {
    height: '100%',
    justifyContent: 'center',
  },

  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 14,
    paddingVertical: 6,
  },

  forgotPasswordText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  /* PERMISSIONS */

  permissionContainer: {
    backgroundColor: COLORS.tintSlate,
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
  },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },

  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  permissionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.secondary,
  },

  permissionRequired: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  permissionStatusBlock: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 7,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  statusText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 12,
  },

  settingsButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.tintRed,
  },

  settingsButtonText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  /* BUTTON */

  primaryBtn: {
    height: 54,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  disabledBtn: {
    opacity: 0.5,
  },

  btnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  footerText: {
    marginTop: 22,
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
  },
});