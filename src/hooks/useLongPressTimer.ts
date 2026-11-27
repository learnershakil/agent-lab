import { useRef, useState, useMemo, useEffect } from 'react';
import { Animated, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

interface UseLongPressOptions {
  durationMs?: number;
  onShortPress?: () => void;
  onLongPressComplete: () => void;
}

/**
 * Shared 3-second long-press hook with progress bar animation, haptic milestones,
 * and release-after-trigger guard so short-tap never fires after long-press completes.
 */
export function useLongPressTimer({
  durationMs = 3000,
  onShortPress,
  onLongPressComplete,
}: UseLongPressOptions) {
  const [isPressing, setIsPressing] = useState(false);
  const [progressAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(0);
  const triggeredRef = useRef(false);

  const cleanupTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (hapticIntervalRef.current) {
      clearInterval(hapticIntervalRef.current);
      hapticIntervalRef.current = null;
    }
  };

  useEffect(() => cleanupTimers, []);

  const onPressIn = () => {
    triggeredRef.current = false;
    startTimeRef.current = Date.now();
    setIsPressing(true);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    Animated.spring(scaleAnim, { toValue: 0.98, useNativeDriver: true }).start();
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: durationMs,
      useNativeDriver: false,
    }).start();

    hapticIntervalRef.current = setInterval(() => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }, 750);

    timerRef.current = setTimeout(() => {
      triggeredRef.current = true;
      cleanupTimers();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
      setIsPressing(false);
      onLongPressComplete();
    }, durationMs);
  };

  const onPressOut = () => {
    const elapsed = Date.now() - startTimeRef.current;
    cleanupTimers();

    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: false,
    }).start();

    setIsPressing(false);

    if (!triggeredRef.current && elapsed < 600 && onShortPress) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      onShortPress();
    }
  };

  const progressWidth = useMemo(
    () =>
      progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      }),
    [progressAnim]
  );

  return { isPressing, scaleAnim, progressWidth, onPressIn, onPressOut };
}
