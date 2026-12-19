import React, { useEffect, useRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextInput,
  TouchableWithoutFeedback,
  View,
  ViewStyle,
} from 'react-native';

export interface KeyboardWrapperProps {
  children: React.ReactNode;
  /**
   * Set to true for form screens that do not already render their own ScrollView.
   * Keep false (default) when wrapping a root layout or a screen that already has a ScrollView/FlatList.
   */
  scrollable?: boolean;
  /**
   * Set to true inside React Native <Modal> windows, where Android's
   * softwareKeyboardLayoutMode="resize" does not resize the modal window.
   */
  isModal?: boolean;
  /**
   * Dismiss keyboard when tapping outside input fields. Defaults to true when scrollable is false,
   * or relies on ScrollView keyboardShouldPersistTaps="handled" when scrollable is true.
   */
  dismissOnTapOutside?: boolean;
  keyboardVerticalOffset?: number;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * Reusable keyboard handling wrapper that keeps the focused TextInput visible
 * above the software keyboard on both Android and iOS without altering layout design.
 */
export default function KeyboardWrapper({
  children,
  scrollable = false,
  isModal = false,
  dismissOnTapOutside = true,
  keyboardVerticalOffset = 0,
  style,
  contentContainerStyle,
}: KeyboardWrapperProps) {
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!scrollable) {
      return;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';

    const subscription = Keyboard.addListener(showEvent, (event) => {
      const focusedInput = TextInput.State.currentlyFocusedInput?.();
      if (!focusedInput || !scrollRef.current) {
        return;
      }

      const keyboardTop = event.endCoordinates.screenY;
      focusedInput.measureInWindow((_x, y, _width, height) => {
        const inputBottom = y + height;
        const buffer = 24;
        if (inputBottom + buffer > keyboardTop) {
          const scrollDelta = inputBottom + buffer - keyboardTop;
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollDelta),
            animated: true,
          });
        }
      });
    });

    return () => {
      subscription.remove();
    };
  }, [scrollable]);

  // On Android, root activity uses softwareKeyboardLayoutMode="resize".
  // Using behavior="height" inside Modal ensures modals also resize above the keyboard.
  const behavior =
    Platform.OS === 'ios'
      ? 'padding'
      : isModal
        ? 'height'
        : undefined;

  const content = scrollable ? (
    <ScrollView
      ref={scrollRef}
      style={styles.flex}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : dismissOnTapOutside ? (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.flex}>{children}</View>
    </TouchableWithoutFeedback>
  ) : (
    <View style={styles.flex}>{children}</View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, style]}
      behavior={behavior}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {content}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});