// import { Ionicons } from '@expo/vector-icons';
// import { useRouter } from 'expo-router';
// import { useCallback, useEffect, useRef, useState } from 'react';
// import {
//   ActivityIndicator,
//   KeyboardAvoidingView,
//   Platform,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   useWindowDimensions,
//   View,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import Toast from 'react-native-toast-message';

// import { forgotPassword } from '@/api/axios';
// import {
//   getForgotPasswordError,
//   isPasswordResetLinkUnsupported,
//   isValidEmail,
//   normalizeEmail,
// } from '@/lib/passwordReset';

// const RESEND_COOLDOWN_SECONDS = 60;

// export default function ForgotPasswordScreen() {
//   const router = useRouter();
//   const emailInputRef = useRef<TextInput>(null);
//   const submissionLock = useRef(false);
//   const focusEmailOnReturn = useRef(false);

//   const [email, setEmail] = useState('');
//   const [emailError, setEmailError] = useState<string | null>(null);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [sentTo, setSentTo] = useState<string | null>(null);
//   const [resendCooldown, setResendCooldown] = useState(0);
//   const [serverNotice, setServerNotice] = useState<string | null>(null);
//   const [isEmailFocused, setIsEmailFocused] = useState(false);

//   useEffect(() => {
//     if (resendCooldown <= 0) {
//       return;
//     }

//     const timer = setTimeout(() => {
//       setResendCooldown((seconds) => Math.max(0, seconds - 1));
//     }, 1000);

//     return () => clearTimeout(timer);
//   }, [resendCooldown]);

//   useEffect(() => {
//     if (sentTo !== null || !focusEmailOnReturn.current) {
//       return;
//     }

//     focusEmailOnReturn.current = false;
//     const timer = setTimeout(() => emailInputRef.current?.focus(), 0);

//     return () => clearTimeout(timer);
//   }, [sentTo]);

//   const goToLogin = useCallback(() => {
//     if (router.canGoBack()) {
//       router.back();
//       return;
//     }

//     router.replace('/(login)');
//   }, [router]);

//   const submitRequest = useCallback(async () => {
//     if (submissionLock.current) {
//       return;
//     }

//     const normalizedEmail = normalizeEmail(email);

//     if (!normalizedEmail) {
//       setEmailError('Enter your work email address.');
//       emailInputRef.current?.focus();
//       return;
//     }

//     if (!isValidEmail(normalizedEmail)) {
//       setEmailError('Enter a valid email address, for example name@company.com.');
//       emailInputRef.current?.focus();
//       return;
//     }

//     submissionLock.current = true;
//     setEmailError(null);
//     setIsSubmitting(true);

//     try {
//       await forgotPassword(normalizedEmail);

//       setSentTo(normalizedEmail);
//       setResendCooldown(RESEND_COOLDOWN_SECONDS);
//       setServerNotice(null);

//       Toast.show({
//         type: 'success',
//         text1: 'Reset link requested',
//         text2: 'Check the inbox for that address.',
//         visibilityTime: 5000,
//       });
//     } catch (error: any) {
//       const unsupported = isPasswordResetLinkUnsupported(error);
//       const message = getForgotPasswordError(error);

//       Toast.show({
//         type: unsupported ? 'info' : 'error',
//         text1: unsupported ? 'Reset not available' : 'Request not sent',
//         text2: message,
//         visibilityTime: 7000,
//       });

//       if (unsupported) {
//         /**
//          * The address may well be valid; the server simply has no
//          * email-based reset endpoint. Never mark the field invalid.
//          */
//         setEmailError(null);
//         setServerNotice(message);
//       } else if (Number(error?.response?.status) === 400) {
//         setEmailError(message);
//       }
//     } finally {
//       submissionLock.current = false;
//       setIsSubmitting(false);
//     }
//   }, [email]);

//   const handleChangeEmail = useCallback(() => {
//     focusEmailOnReturn.current = true;
//     setSentTo(null);
//     setResendCooldown(0);
//     setEmailError(null);
//   }, []);

//   const isResendBlocked = isSubmitting || resendCooldown > 0;


//   const { width } = useWindowDimensions();

//   const isSmall = width <= 480;
//   const isTiny = width <= 360;

//   const cardWidth = Math.min(
//     width - (isTiny ? 28 : isSmall ? 40 : 64),
//     420
//   );

//   const particles = [
//     { top: '5%', left: '15%', size: 7 },
//     { top: '12%', left: '82%', size: 6 },
//     { top: '25%', left: '8%', size: 8 },
//     { top: '18%', left: '92%', size: 5 },
//     { top: '40%', left: '18%', size: 6 },
//     { top: '35%', left: '88%', size: 7 },
//     { top: '60%', left: '10%', size: 8 },
//     { top: '55%', left: '93%', size: 6 },
//     { top: '78%', left: '20%', size: 7 },
//     { top: '85%', left: '80%', size: 8 },
//     { top: '92%', left: '45%', size: 6 },
//     { top: '8%', left: '48%', size: 5 },
//     { top: '72%', left: '68%', size: 7 },
//     { top: '30%', left: '72%', size: 6 },
//   ];


//   return (
//     // <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
//     //   <KeyboardAvoidingView
//     //     style={styles.flex}
//     //     behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//     //   >
//     //     <ScrollView
//     //       contentContainerStyle={styles.scrollContent}
//     //       keyboardShouldPersistTaps="handled"
//     //       showsVerticalScrollIndicator={false}
//     //     >
//     //       <View style={styles.content}>
//     //         <View style={styles.topBar}>
//     //           <TouchableOpacity
//     //             style={styles.iconButton}
//     //             onPress={goToLogin}
//     //             accessibilityRole="button"
//     //             accessibilityLabel="Back to sign in"
//     //             hitSlop={8}
//     //           >
//     //             <Ionicons
//     //               name="arrow-back"
//     //               size={22}
//     //               color={AuthColors.textPrimary}
//     //             />
//     //           </TouchableOpacity>
//     //         </View>

//     //         <Text style={styles.title} accessibilityRole="header">
//     //           Forgot password
//     //         </Text>
//     //         <Text style={styles.description}>
//     //           Enter the work email on your attendance account. We will send a
//     //           reset link to that inbox.
//     //         </Text>

//     //         {sentTo ? (
//     //           <View>
//     //             <View
//     //               style={styles.recordPanel}
//     //               accessibilityLiveRegion="polite"
//     //             >
//     //               <View style={styles.recordHeader}>
//     //                 <View style={styles.statusDot} />
//     //                 <Text style={styles.recordLabel}>Reset link sent</Text>
//     //               </View>

//     //               <Text
//     //                 style={styles.recordValue}
//     //                 numberOfLines={1}
//     //                 ellipsizeMode="middle"
//     //               >
//     //                 {sentTo}
//     //               </Text>

//     //               <View style={styles.recordDivider} />

//     //               <View style={styles.recordActions}>
//     //                 <TouchableOpacity
//     //                   onPress={handleChangeEmail}
//     //                   disabled={isSubmitting}
//     //                   accessibilityRole="button"
//     //                   accessibilityLabel="Change the email address"
//     //                   hitSlop={6}
//     //                 >
//     //                   <Text style={styles.recordAction}>Change email</Text>
//     //                 </TouchableOpacity>

//     //                 <TouchableOpacity
//     //                   onPress={submitRequest}
//     //                   disabled={isResendBlocked}
//     //                   accessibilityRole="button"
//     //                   accessibilityLabel={
//     //                     resendCooldown > 0
//     //                       ? `Send the link again in ${resendCooldown} seconds`
//     //                       : 'Send the link again'
//     //                   }
//     //                   accessibilityState={{
//     //                     disabled: isResendBlocked,
//     //                     busy: isSubmitting,
//     //                   }}
//     //                   hitSlop={6}
//     //                 >
//     //                   {isSubmitting ? (
//     //                     <ActivityIndicator
//     //                       size="small"
//     //                       color={AuthColors.primaryText}
//     //                     />
//     //                   ) : (
//     //                     <Text
//     //                       style={[
//     //                         styles.recordAction,
//     //                         isResendBlocked && styles.recordActionDisabled,
//     //                       ]}
//     //                     >
//     //                       {resendCooldown > 0
//     //                         ? `Send again in ${resendCooldown}s`
//     //                         : 'Send again'}
//     //                     </Text>
//     //                   )}
//     //                 </TouchableOpacity>
//     //               </View>
//     //             </View>

//     //             <Text style={styles.helperText}>
//     //               Open the link on this device to choose a new password.
//     //             </Text>
//     //           </View>
//     //         ) : (
//     //           <View>
//     //             <Text style={styles.label} nativeID="forgot-email-label">
//     //               Work email
//     //             </Text>

//     //             <TextInput
//     //               ref={emailInputRef}
//     //               style={[styles.input, emailError && styles.inputError]}
//     //               placeholder="name@company.com"
//     //               placeholderTextColor={AuthColors.textSubtle}
//     //               value={email}
//     //               onChangeText={(value) => {
//     //                 setEmail(value);
//     //                 if (emailError) {
//     //                   setEmailError(null);
//     //                 }
//     //               }}
//     //               autoCapitalize="none"
//     //               autoCorrect={false}
//     //               autoComplete="email"
//     //               textContentType="emailAddress"
//     //               inputMode="email"
//     //               keyboardType="email-address"
//     //               returnKeyType="send"
//     //               onSubmitEditing={submitRequest}
//     //               editable={!isSubmitting}
//     //               accessibilityLabel="Work email"
//     //               accessibilityHint="The reset link is sent to this address"
//     //               accessibilityLabelledBy="forgot-email-label"
//     //             />

//     //             {emailError ? (
//     //               <Text
//     //                 style={styles.errorText}
//     //                 accessibilityLiveRegion="polite"
//     //               >
//     //                 {emailError}
//     //               </Text>
//     //             ) : (
//     //               <Text style={styles.helperText}>
//     //                 Use the address registered by HR.
//     //               </Text>
//     //             )}

//     //             {serverNotice ? (
//     //               <View
//     //                 style={styles.noticePanel}
//     //                 accessibilityLiveRegion="polite"
//     //               >
//     //                 <Ionicons
//     //                   name="information-circle-outline"
//     //                   size={18}
//     //                   color={AuthColors.warning}
//     //                 />
//     //                 <Text style={styles.noticeText}>{serverNotice}</Text>
//     //               </View>
//     //             ) : null}

//     //             <TouchableOpacity
//     //               style={[
//     //                 styles.primaryButton,
//     //                 isSubmitting && styles.primaryButtonDisabled,
//     //               ]}
//     //               onPress={submitRequest}
//     //               disabled={isSubmitting}
//     //               accessibilityRole="button"
//     //               accessibilityLabel="Send reset link"
//     //               accessibilityState={{
//     //                 disabled: isSubmitting,
//     //                 busy: isSubmitting,
//     //               }}
//     //               activeOpacity={0.8}
//     //             >
//     //               {isSubmitting ? (
//     //                 <ActivityIndicator color="#fff" />
//     //               ) : (
//     //                 <Text style={styles.primaryButtonText}>
//     //                   Send reset link
//     //                 </Text>
//     //               )}
//     //             </TouchableOpacity>
//     //           </View>
//     //         )}

//     //         <TouchableOpacity
//     //           style={styles.secondaryButton}
//     //           onPress={goToLogin}
//     //           accessibilityRole="link"
//     //           accessibilityLabel="Back to sign in"
//     //           activeOpacity={0.8}
//     //         >
//     //           <Ionicons
//     //             name="arrow-back"
//     //             size={18}
//     //             color={AuthColors.primaryText}
//     //           />
//     //           <Text style={styles.secondaryButtonText}>Back to sign in</Text>
//     //         </TouchableOpacity>
//     //       </View>
//     //     </ScrollView>
//     //   </KeyboardAvoidingView>
//     // </SafeAreaView>

//     <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
//       <KeyboardAvoidingView
//         style={styles.flex}
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//       >
//         <ScrollView
//           contentContainerStyle={styles.scrollContent}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}
//         >
//           {/* Background particles */}
//           <View style={StyleSheet.absoluteFill} pointerEvents="none">
//             {particles.map((particle, index) => (
//               <View
//                 key={index}
//                 style={[
//                   styles.particle,
//                   {
//                     top: particle.top as any,
//                     left: particle.left as any,
//                     width: particle.size,
//                     height: particle.size,
//                   },
//                 ]}
//               />
//             ))}
//           </View>

//           {/* Main card */}
//           <View style={[styles.card, { width: cardWidth }]}>

//             {/* Back button */}
//             <View style={styles.topBar}>
//               <TouchableOpacity
//                 style={styles.iconButton}
//                 onPress={goToLogin}
//                 accessibilityRole="button"
//                 accessibilityLabel="Back to sign in"
//               >
//                 <Ionicons
//                   name="arrow-back"
//                   size={20}
//                   color="#642209"
//                 />
//               </TouchableOpacity>
//             </View>

//             {/* Key icon */}
//             <View style={styles.iconContainer}>
//               <Ionicons
//                 name="key"
//                 size={28}
//                 color="#642209"
//               />
//             </View>

//             {/* Heading */}
//             <Text style={[styles.title, isSmall && styles.smallTitle]}>
//               Forgot password?
//             </Text>

//             <Text style={styles.description}>
//               We'll send you instructions to reset your password.
//             </Text>

//             {sentTo ? (
//               <View>
//                 <View style={styles.recordPanel}>
//                   <View style={styles.recordHeader}>
//                     <View style={styles.statusDot} />
//                     <Text style={styles.recordLabel}>
//                       Reset link sent
//                     </Text>
//                   </View>

//                   <Text
//                     style={styles.recordValue}
//                     numberOfLines={1}
//                     ellipsizeMode="middle"
//                   >
//                     {sentTo}
//                   </Text>

//                   <View style={styles.recordDivider} />

//                   <View style={styles.recordActions}>
//                     <TouchableOpacity
//                       onPress={handleChangeEmail}
//                       disabled={isSubmitting}
//                     >
//                       <Text style={styles.recordAction}>
//                         Change email
//                       </Text>
//                     </TouchableOpacity>

//                     <TouchableOpacity
//                       onPress={submitRequest}
//                       disabled={isResendBlocked}
//                     >
//                       {isSubmitting ? (
//                         <ActivityIndicator color="#642209" />
//                       ) : (
//                         <Text style={[
//                           styles.recordAction,
//                           isResendBlocked && styles.recordActionDisabled
//                         ]}>
//                           {resendCooldown > 0
//                             ? `Send again in ${resendCooldown}s`
//                             : 'Send again'}
//                         </Text>
//                       )}
//                     </TouchableOpacity>
//                   </View>
//                 </View>

//                 <Text style={styles.helperText}>
//                   Open the link on this device to choose a new password.
//                 </Text>
//               </View>
//             ) : (
//               <View>
//                 {/* Email label */}
//                 <Text style={styles.label}>
//                   Email address
//                 </Text>

//                 {/* Email input */}
//                 <View style={[
//                   styles.inputContainer,
//                   emailError && styles.inputError
//                 ]}>
//                   <View style={styles.iconWrapper}>
//                     <Ionicons
//                       name="mail-outline"
//                       size={18}
//                       color="#642209"
//                     />
//                   </View>

//                   <TextInput
//                     ref={emailInputRef}
//                     style={styles.input}
//                     placeholder="Enter your email"
//                     placeholderTextColor="#A69A95"
//                     value={email}
//                     onChangeText={(value) => {
//                       setEmail(value);
//                       if (emailError) setEmailError(null);
//                     }}
//                     autoCapitalize="none"
//                     autoCorrect={false}
//                     keyboardType="email-address"
//                     returnKeyType="send"
//                     onSubmitEditing={submitRequest}
//                     editable={!isSubmitting}
//                   />
//                 </View>

//                 {emailError ? (
//                   <Text style={styles.errorText}>
//                     {emailError}
//                   </Text>
//                 ) : (
//                   <Text style={styles.helperText}>
//                     Enter the email registered with your account.
//                   </Text>
//                 )}

//                 {serverNotice ? (
//                   <View style={styles.noticePanel}>
//                     <Ionicons
//                       name="information-circle-outline"
//                       size={18}
//                       color="#642209"
//                     />
//                     <Text style={styles.noticeText}>
//                       {serverNotice}
//                     </Text>
//                   </View>
//                 ) : null}

//                 {/* Reset button */}
//                 <TouchableOpacity
//                   style={[
//                     styles.primaryButton,
//                     isSubmitting && styles.primaryButtonDisabled
//                   ]}
//                   onPress={submitRequest}
//                   disabled={isSubmitting}
//                   activeOpacity={0.8}
//                 >
//                   {isSubmitting ? (
//                     <ActivityIndicator color="#FFFFFF" />
//                   ) : (
//                     <Text style={styles.primaryButtonText}>
//                       Reset password
//                     </Text>
//                   )}
//                 </TouchableOpacity>
//               </View>
//             )}

//             {/* Bottom navigation */}
//             <TouchableOpacity
//               style={styles.secondaryButton}
//               onPress={goToLogin}
//               activeOpacity={0.8}
//             >
//               <Ionicons
//                 name="arrow-back"
//                 size={16}
//                 color="#642209"
//               />
//               <Text style={styles.secondaryButtonText}>
//                 Back to sign in
//               </Text>
//             </TouchableOpacity>

//           </View>

//           {/* Footer */}
//           <View style={styles.footer}>
//             <Text style={styles.footerText}>
//               Secure account recovery
//             </Text>
//             <Ionicons name="shield-checkmark" size={16} color="#642209" />
//           </View>

//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// // const styles = StyleSheet.create({
// //   safeArea: {
// //     flex: 1,
// //     backgroundColor: AuthColors.background,
// //   },
// //   flex: {
// //     flex: 1,
// //   },
// //   scrollContent: {
// //     flexGrow: 1,
// //     paddingHorizontal: AuthSpacing.xxl,
// //     paddingTop: AuthSpacing.md,
// //     paddingBottom: AuthSpacing.xxxl,
// //   },
// //   content: {
// //     width: '100%',
// //     maxWidth: AuthLayout.maxContentWidth,
// //     alignSelf: 'center',
// //   },
// //   topBar: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     minHeight: AuthLayout.iconButtonSize,
// //     marginBottom: AuthSpacing.xxl,
// //   },
// //   iconButton: {
// //     width: AuthLayout.iconButtonSize,
// //     height: AuthLayout.iconButtonSize,
// //     borderRadius: AuthRadius.control,
// //     backgroundColor: AuthColors.surface,
// //     borderWidth: 1,
// //     borderColor: AuthColors.border,
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //   },
// //   title: {
// //     fontSize: 26,
// //     lineHeight: 32,
// //     fontWeight: '700',
// //     letterSpacing: -0.3,
// //     color: AuthColors.textPrimary,
// //   },
// //   description: {
// //     marginTop: AuthSpacing.sm,
// //     marginBottom: AuthSpacing.xxl,
// //     fontSize: 15,
// //     lineHeight: 22,
// //     color: AuthColors.textMuted,
// //   },
// //   label: {
// //     marginBottom: AuthSpacing.sm,
// //     fontSize: 13,
// //     lineHeight: 18,
// //     fontWeight: '600',
// //     color: AuthColors.textSecondary,
// //   },
// //   input: {
// //     minHeight: AuthLayout.controlHeight,
// //     paddingHorizontal: AuthSpacing.lg,
// //     paddingVertical: 14,
// //     borderRadius: AuthRadius.control,
// //     borderWidth: 1,
// //     borderColor: AuthColors.border,
// //     backgroundColor: AuthColors.surface,
// //     color: AuthColors.textPrimary,
// //     fontSize: 16,
// //   },
// //   inputError: {
// //     borderColor: AuthColors.danger,
// //     backgroundColor: AuthColors.dangerSoft,
// //   },
// //   helperText: {
// //     marginTop: AuthSpacing.sm,
// //     fontSize: 12,
// //     lineHeight: 18,
// //     color: AuthColors.textSubtle,
// //   },
// //   errorText: {
// //     marginTop: AuthSpacing.sm,
// //     fontSize: 12,
// //     lineHeight: 18,
// //     color: AuthColors.danger,
// //   },
// //   noticePanel: {
// //     flexDirection: 'row',
// //     alignItems: 'flex-start',
// //     gap: AuthSpacing.sm,
// //     marginTop: AuthSpacing.lg,
// //     padding: AuthSpacing.md,
// //     borderRadius: AuthRadius.panel,
// //     borderWidth: 1,
// //     borderColor: AuthColors.warningBorder,
// //     backgroundColor: AuthColors.warningSoft,
// //   },
// //   noticeText: {
// //     flex: 1,
// //     fontSize: 12,
// //     lineHeight: 18,
// //     color: AuthColors.warning,
// //   },
// //   primaryButton: {
// //     marginTop: AuthSpacing.xl,
// //     minHeight: AuthLayout.controlHeight,
// //     borderRadius: AuthRadius.control,
// //     backgroundColor: AuthColors.primary,
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //     paddingHorizontal: AuthSpacing.lg,
// //   },
// //   primaryButtonDisabled: {
// //     backgroundColor: AuthColors.disabled,
// //   },
// //   primaryButtonText: {
// //     color: '#fff',
// //     fontSize: 16,
// //     fontWeight: '700',
// //   },
// //   recordPanel: {
// //     borderRadius: AuthRadius.panel,
// //     borderWidth: 1,
// //     borderColor: AuthColors.successBorder,
// //     backgroundColor: AuthColors.successSoft,
// //     padding: AuthSpacing.lg,
// //   },
// //   recordHeader: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     gap: AuthSpacing.sm,
// //   },
// //   statusDot: {
// //     width: 8,
// //     height: 8,
// //     borderRadius: 4,
// //     backgroundColor: AuthColors.success,
// //   },
// //   recordLabel: {
// //     fontSize: 13,
// //     fontWeight: '700',
// //     color: AuthColors.success,
// //   },
// //   recordValue: {
// //     marginTop: AuthSpacing.sm,
// //     fontSize: 15,
// //     lineHeight: 20,
// //     fontWeight: '600',
// //     color: AuthColors.textPrimary,
// //   },
// //   recordDivider: {
// //     height: 1,
// //     marginTop: AuthSpacing.lg,
// //     backgroundColor: AuthColors.successDivider,
// //   },
// //   recordActions: {
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     justifyContent: 'space-between',
// //     marginTop: AuthSpacing.md,
// //     minHeight: 24,
// //   },
// //   recordAction: {
// //     fontSize: 13,
// //     fontWeight: '700',
// //     color: AuthColors.primaryText,
// //   },
// //   recordActionDisabled: {
// //     color: AuthColors.textSubtle,
// //   },
// //   secondaryButton: {
// //     marginTop: AuthSpacing.xxl,
// //     minHeight: AuthLayout.controlHeight,
// //     borderRadius: AuthRadius.control,
// //     borderWidth: 1,
// //     borderColor: AuthColors.border,
// //     backgroundColor: AuthColors.surface,
// //     flexDirection: 'row',
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //     gap: AuthSpacing.sm,
// //   },
// //   secondaryButtonText: {
// //     fontSize: 15,
// //     fontWeight: '600',
// //     color: AuthColors.primaryText,
// //   },
// // });

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: '#FFFFFF',
//   },

//   flex: {
//     flex: 1,
//   },

//   scrollContent: {
//     flexGrow: 1,
//     minHeight: '100%',
//     paddingHorizontal: 14,
//     paddingVertical: 30,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   // Decorative background particles
//   particle: {
//     position: 'absolute',
//     borderRadius: 50,
//     backgroundColor: '#642209',
//     opacity: 0.12,
//     shadowColor: '#642209',
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 3,
//   },

//   // Main card
//   card: {
//     maxWidth: 420,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E8DCD7',
//     borderRadius: 8,
//     paddingHorizontal: 30,
//     paddingVertical: 26,
//     alignSelf: 'center',

//     shadowColor: '#642209',
//     shadowOffset: {
//       width: 0,
//       height: 5,
//     },
//     shadowOpacity: 0.06,
//     shadowRadius: 18,
//     elevation: 3,
//   },

//   topBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 12,
//   },

//   iconButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 8,
//     backgroundColor: '#F8F2EF',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   // Key icon
//   iconContainer: {
//     width: 54,
//     height: 54,
//     borderRadius: 27,
//     backgroundColor: '#F6ECE7',
//     alignSelf: 'center',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 15,
//   },

//   title: {
//     fontSize: 27,
//     lineHeight: 35,
//     fontWeight: '700',
//     color: 'black',
//     textAlign: 'center',
//     letterSpacing: -0.6,
//   },

//   smallTitle: {
//     fontSize: 23,
//     lineHeight: 30,
//   },

//   description: {
//     fontSize: 13,
//     lineHeight: 20,
//     color: '#746f6d',
//     textAlign: 'center',
//     marginTop: 7,
//     marginBottom: 28,
//   },

//   // Email
//   label: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: 'black',
//     marginBottom: 9,
//   },

//   iconWrapper: {
//     width: 45,
//     height: '100%',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },


//   inputContainer: {
//     height: 49,
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#E9E5E2',

//   },

//   input: {
//     flex: 1,
//     height: '100%',
//     paddingHorizontal: 10,
//     color: '#25211F',
//     fontSize: 16,
//   },

//   inputError: {
//     borderColor: '#C0392B',
//     backgroundColor: '#FFF8F6',
//   },

//   helperText: {
//     fontSize: 11,
//     lineHeight: 17,
//     color: '#A39791',
//     marginTop: 8,
//   },

//   errorText: {
//     fontSize: 12,
//     color: '#C0392B',
//     marginTop: 7,
//   },

//   // Reset button
//   primaryButton: {
//     minHeight: 48,
//     backgroundColor: '#642209',
//     borderRadius: 6,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginTop: 19,
//     paddingHorizontal: 16,

//     shadowColor: '#642209',
//     shadowOffset: {
//       width: 0,
//       height: 4,
//     },
//     shadowOpacity: 0.2,
//     shadowRadius: 7,
//     elevation: 4,
//   },

//   primaryButtonDisabled: {
//     opacity: 0.6,
//   },

//   primaryButtonText: {
//     color: '#FFFFFF',
//     fontSize: 14,
//     fontWeight: '700',
//     letterSpacing: 0.3,
//   },

//   // Success panel
//   recordPanel: {
//     borderWidth: 1,
//     borderColor: '#E3D4CC',
//     backgroundColor: '#FBF7F4',
//     borderRadius: 8,
//     padding: 15,
//   },

//   recordHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },

//   statusDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: '#642209',
//   },

//   recordLabel: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: '#642209',
//   },

//   recordValue: {
//     marginTop: 12,
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#642209',
//   },

//   recordDivider: {
//     height: 1,
//     backgroundColor: '#E8DCD7',
//     marginTop: 15,
//   },

//   recordActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginTop: 13,
//   },

//   recordAction: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#642209',
//   },

//   recordActionDisabled: {
//     opacity: 0.4,
//   },

//   noticePanel: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 8,
//     marginTop: 15,
//     padding: 12,
//     borderRadius: 6,
//     backgroundColor: '#F8F2EF',
//   },

//   noticeText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 18,
//     color: '#642209',
//   },

//   // Back to login
//   secondaryButton: {
//     minHeight: 42,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//     marginTop: 19,
//   },

//   secondaryButtonText: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: '#642209',
//   },

//   footer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     marginTop: 25,
//   },

//   footerText: {
//     fontSize: 11,
//     color: '#A39791',
//   },
// });



import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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

import { forgotPassword } from '@/api/axios';
import {
  getForgotPasswordError,
  isPasswordResetLinkUnsupported,
  isValidEmail,
  normalizeEmail,
} from '@/lib/passwordReset';

const RESEND_COOLDOWN_SECONDS = 60;

// Brand colors (flat, no gradients)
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

// Wrapper: gives this screen its own SafeAreaProvider so
// useSafeAreaInsets never throws "No safe area value available".
export default function ForgotPasswordScreen() {
  return (
    <SafeAreaProvider>
      <ForgotPasswordContent />
    </SafeAreaProvider>
  );
}

function ForgotPasswordContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const emailInputRef = useRef<TextInput>(null);
  const submissionLock = useRef(false);
  const focusEmailOnReturn = useRef(false);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [serverNotice, setServerNotice] = useState<string | null>(null);
  const [isEmailFocused, setIsEmailFocused] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setResendCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (sentTo !== null || !focusEmailOnReturn.current) {
      return;
    }

    focusEmailOnReturn.current = false;
    const timer = setTimeout(() => emailInputRef.current?.focus(), 0);

    return () => clearTimeout(timer);
  }, [sentTo]);

  const goToLogin = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(login)');
  }, [router]);

  const submitRequest = useCallback(async () => {
    if (submissionLock.current) {
      return;
    }

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      setEmailError('Enter your work email address.');
      emailInputRef.current?.focus();
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setEmailError('Enter a valid email address, for example name@company.com.');
      emailInputRef.current?.focus();
      return;
    }

    submissionLock.current = true;
    setEmailError(null);
    setIsSubmitting(true);

    try {
      await forgotPassword(normalizedEmail);

      setSentTo(normalizedEmail);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setServerNotice(null);

      Toast.show({
        type: 'success',
        text1: 'Reset link requested',
        text2: 'Check the inbox for that address.',
        visibilityTime: 5000,
      });
    } catch (error: any) {
      const unsupported = isPasswordResetLinkUnsupported(error);
      const message = getForgotPasswordError(error);

      Toast.show({
        type: unsupported ? 'info' : 'error',
        text1: unsupported ? 'Reset not available' : 'Request not sent',
        text2: message,
        visibilityTime: 7000,
      });

      if (unsupported) {
        /**
         * The address may well be valid; the server simply has no
         * email-based reset endpoint. Never mark the field invalid.
         */
        setEmailError(null);
        setServerNotice(message);
      } else if (Number(error?.response?.status) === 400) {
        setEmailError(message);
      }
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }, [email]);

  const handleChangeEmail = useCallback(() => {
    focusEmailOnReturn.current = true;
    setSentTo(null);
    setResendCooldown(0);
    setEmailError(null);
  }, []);

  const isResendBlocked = isSubmitting || resendCooldown > 0;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.secondary} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
            <View style={styles.circleBig} pointerEvents="none" />
            <View style={styles.circleSmall} pointerEvents="none" />

            <TouchableOpacity
              style={styles.backButton}
              onPress={goToLogin}
              accessibilityRole="button"
              accessibilityLabel="Back to sign in"
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.heroCenter}>
              <View style={styles.keyBox}>
                <Ionicons name="key" size={30} color={COLORS.primary} />
              </View>
              <Text style={styles.heroTitle} accessibilityRole="header">
                Forgot password?
              </Text>
              <Text style={styles.heroSubtitle}>
                We'll send you instructions to reset your password.
              </Text>
            </View>
          </View>

          {/* Form card */}
          <View style={styles.formWrap}>
            <View style={styles.card}>
              {sentTo ? (
                <View>
                  <View style={styles.recordPanel}>
                    <View style={styles.recordHeader}>
                      <View style={styles.statusDot} />
                      <Text style={styles.recordLabel}>Reset link sent</Text>
                    </View>

                    <Text
                      style={styles.recordValue}
                      numberOfLines={1}
                      ellipsizeMode="middle"
                    >
                      {sentTo}
                    </Text>

                    <View style={styles.recordDivider} />

                    <View style={styles.recordActions}>
                      <TouchableOpacity
                        onPress={handleChangeEmail}
                        disabled={isSubmitting}
                        hitSlop={8}
                      >
                        <Text style={styles.recordAction}>Change email</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={submitRequest}
                        disabled={isResendBlocked}
                        hitSlop={8}
                      >
                        {isSubmitting ? (
                          <ActivityIndicator
                            size="small"
                            color={COLORS.primary}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.recordAction,
                              isResendBlocked && styles.recordActionDisabled,
                            ]}
                          >
                            {resendCooldown > 0
                              ? `Send again in ${resendCooldown}s`
                              : 'Send again'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.helperText}>
                    Open the link on this device to choose a new password.
                  </Text>
                </View>
              ) : (
                <View>
                  <Text style={styles.label}>Email address</Text>

                  <View
                    style={[
                      styles.inputContainer,
                      isEmailFocused && styles.inputFocused,
                      !!emailError && styles.inputError,
                    ]}
                  >
                    <View style={styles.iconWrapper}>
                      <Ionicons
                        name="mail-outline"
                        size={18}
                        color={COLORS.primary}
                      />
                    </View>

                    <TextInput
                      ref={emailInputRef}
                      style={styles.input}
                      placeholder="Enter your email"
                      placeholderTextColor={COLORS.placeholder}
                      value={email}
                      onChangeText={(value) => {
                        setEmail(value);
                        if (emailError) setEmailError(null);
                      }}
                      onFocus={() => setIsEmailFocused(true)}
                      onBlur={() => setIsEmailFocused(false)}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      returnKeyType="send"
                      onSubmitEditing={submitRequest}
                      editable={!isSubmitting}
                    />
                  </View>

                  {emailError ? (
                    <Text style={styles.errorText}>{emailError}</Text>
                  ) : (
                    <Text style={styles.helperText}>
                      Enter the email registered with your account.
                    </Text>
                  )}

                  {serverNotice ? (
                    <View style={styles.noticePanel}>
                      <Ionicons
                        name="information-circle-outline"
                        size={18}
                        color={COLORS.secondary}
                      />
                      <Text style={styles.noticeText}>{serverNotice}</Text>
                    </View>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      isSubmitting && styles.primaryButtonDisabled,
                    ]}
                    onPress={submitRequest}
                    disabled={isSubmitting}
                    activeOpacity={0.85}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color={COLORS.white} />
                    ) : (
                      <Text style={styles.primaryButtonText}>
                        Reset password
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={goToLogin}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={16} color={COLORS.secondary} />
                <Text style={styles.secondaryButtonText}>Back to sign in</Text>
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Ionicons
                name="shield-checkmark"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.footerText}>Secure account recovery</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Hero (flat slate block)
  hero: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingBottom: 78,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
  },
  circleBig: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: COLORS.white,
    opacity: 0.05,
  },
  circleSmall: {
    position: 'absolute',
    bottom: 20,
    left: -35,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primary,
    opacity: 0.35,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    marginTop: 8,
  },
  keyBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    paddingHorizontal: 12,
  },

  // Form card (overlaps hero, flat, no shadow)
  formWrap: {
    marginTop: -46,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.white,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 12,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
    marginBottom: 8,
  },
  inputContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  inputError: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.tintRed,
  },
  iconWrapper: {
    width: 46,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingLeft: 10,
    color: COLORS.secondary,
    fontSize: 16,

  },
  helperText: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.muted,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // Notice
  noticePanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.tintSlate,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.secondary,
  },

  // Reset button (solid primary)
  primaryButton: {
    height: 54,
    marginTop: 20,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Success panel
  recordPanel: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.tintSlate,
    borderRadius: 16,
    padding: 16,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  recordLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  recordValue: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  recordDivider: {
    height: 1,
    marginTop: 14,
    backgroundColor: COLORS.border,
  },
  recordActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    minHeight: 24,
  },
  recordAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  recordActionDisabled: {
    opacity: 0.4,
  },

  // Back to login
  secondaryButton: {
    minHeight: 46,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 22,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.muted,
  },
});