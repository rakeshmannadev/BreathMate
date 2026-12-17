import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SymbolView } from 'expo-symbols';
import Svg, { Circle, Ellipse, Path, Polygon } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { ErrorStateView } from '@/components/common/StateViews';
import { useAppTheme } from '@/hooks/use-app-theme';
import type { MoodFeel } from '@/storage/models';
import { useOnboardingStore } from '@/stores/onboarding.store';
import {
  AppRadii,
  AppSpacing,
  AppTypography,
  MIN_TOUCH_TARGET,
} from '@/theme/tokens';

const MOODS = [
  { label: 'Calm', iosIcon: 'face.smiling', icon: 'sentiment_satisfied' },
  { label: 'Stressed', iosIcon: 'exclamationmark.circle', icon: 'sentiment_stressed' },
  { label: 'Tired', iosIcon: 'moon.zzz', icon: 'bedtime' },
  { label: 'Focused', iosIcon: 'bolt', icon: 'bolt' },
  { label: 'Anxious', iosIcon: 'bolt.heart', icon: 'waves' },
] as const;

const MOOD_DIALOGUES: Record<MoodFeel, string> = {
  Calm: 'Purrfect. Let’s keep that starry stillness with Gentle Paced Breathing.',
  Stressed: 'I’ll curl up beside you. 4-7-8 Breathing will melt the noise.',
  Tired: 'Sleepyhead! Let’s try a soft Gentle Paced Breathing lift.',
  Focused: 'Laser eyes! Box Breathing will lock in your clarity.',
  Anxious: 'Deep breath in, longer breath out. Extended Exhale has got you.',
};

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const storeError = useOnboardingStore((s) => s.error);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodFeel>('Stressed');
  const [reduceMotion, setReduceMotion] = useState(false);
  const moonOffset = useSharedValue(0);
  const moonRotation = useSharedValue(0);
  const catScale = useSharedValue(1);
  const catOffset = useSharedValue(0);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        // Keep the default motion when the platform cannot report preference.
      });

    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setReduceMotion(enabled);
      }
    );

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      moonOffset.value = 0;
      moonRotation.value = 0;
      catScale.value = 1;
      catOffset.value = 0;
      return;
    }

    moonOffset.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    moonRotation.value = withRepeat(
      withSequence(
        withTiming(2, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 2500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    catScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    catOffset.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [catOffset, catScale, moonOffset, moonRotation, reduceMotion]);

  const moonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: moonOffset.value },
      { rotate: `${moonRotation.value}deg` },
    ],
  }));
  const catAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: catOffset.value },
      { scale: catScale.value },
    ],
  }));

  const handleSkip = async () => {
    setSubmitting(true);
    const ok = await completeOnboarding();
    setSubmitting(false);
    if (ok) {
      router.replace('/(tabs)');
    }
  };

  const handleGetStarted = async () => {
    const trimmedName = name.trim();
    const parsedAge = age.trim() ? Number.parseInt(age.trim(), 10) : undefined;
    const validAge =
      parsedAge !== undefined &&
      Number.isInteger(parsedAge) &&
      parsedAge >= 1 &&
      parsedAge <= 150
        ? parsedAge
        : undefined;

    setSubmitting(true);
    const ok = await completeOnboarding({
      ...(trimmedName ? { userName: trimmedName } : {}),
      ...(validAge !== undefined ? { userAge: validAge } : {}),
      initialMood: selectedMood,
    });
    setSubmitting(false);
    if (ok) {
      router.replace('/(tabs)');
    }
  };

  return (
    <ScreenContainer scroll={false} contentStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={[styles.version, { color: theme.accent }]}>
          PURR.OS // v2.4
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          onPress={handleSkip}
          disabled={submitting}
          hitSlop={8}
        >
          <Text style={[styles.skip, { color: theme.textSecondary }]}>
            SKIP &gt;&gt;
          </Text>
        </Pressable>
      </View>

      <View style={styles.moonStage}>
        <Animated.View
          accessibilityLabel="Mochi resting on a crescent moon"
          style={[styles.moonAnimated, moonAnimatedStyle]}
        >
          <Svg width={320} height={150} viewBox="0 0 320 150">
            <Circle cx="34" cy="28" r="2" fill="#6DD6E2" />
            <Circle cx="282" cy="34" r="2.5" fill="#FFB4AB" />
            <Circle cx="72" cy="112" r="1.5" fill="#F7F2F4" />
            <Circle cx="250" cy="116" r="2" fill="#6DD6E2" />
            <Path d="M110 92 A 52 52 0 1 0 206 104 A 42 42 0 1 1 110 92 Z" fill="#FFB4AB" opacity={0.92} />
          </Svg>
          <Animated.View
            accessibilityLabel="Mochi"
            style={[styles.catAnimated, catAnimatedStyle]}
          >
            <Svg width={110} height={82} viewBox="0 0 110 82">
              <Path d="M76 70 Q96 66 92 48" fill="none" stroke="#FFF5F0" strokeWidth="7" strokeLinecap="round" />
              <Polygon points="20,36 14,10 37,24" fill="#FFF5F0" />
              <Polygon points="22,31 18,16 32,25" fill="#FFB4AB" />
              <Polygon points="72,36 78,10 55,24" fill="#FFF5F0" />
              <Polygon points="70,31 74,16 60,25" fill="#FFB4AB" />
              <Ellipse cx="46" cy="52" rx="34" ry="26" fill="#FFF5F0" />
              <Ellipse cx="25" cy="53" rx="4.5" ry="2.5" fill="#FFB4AB" />
              <Ellipse cx="67" cy="53" rx="4.5" ry="2.5" fill="#FFB4AB" />
              <Path d="M28 46 Q34 51 40 46" fill="none" stroke="#271816" strokeWidth="2.5" strokeLinecap="round" />
              <Path d="M52 46 Q58 51 64 46" fill="none" stroke="#271816" strokeWidth="2.5" strokeLinecap="round" />
              <Polygon points="43,51 49,51 46,54" fill="#D9382E" />
              <Path d="M41 56 Q43.5 58 46 56 Q48.5 58 51 56" fill="none" stroke="#271816" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>

      <View
        style={[
          styles.dialogueBubble,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.dialogueText, { color: theme.accent }]}>
          {selectedMood === 'Stressed'
            ? '"Mrrp... welcome to the quiet side. Tell me who\'s breathing with me tonight?"'
            : `"${MOOD_DIALOGUES[selectedMood]}"`}
        </Text>
      </View>

      <View
        style={[
          styles.introductionCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.introductionLine}>
          <Text style={[styles.introductionText, { color: theme.text }]}>
            Hi Mochi, I&apos;m
          </Text>
          <TextInput
            accessibilityLabel="Your name"
            value={name}
            onChangeText={setName}
            placeholder="Maya"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.nameInput,
              {
                color: theme.accent,
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}
          />
          <Text style={[styles.introductionText, { color: theme.text }]}>
            and I&apos;m
          </Text>
          <TextInput
            accessibilityLabel="Your age"
            value={age}
            onChangeText={(text) => setAge(text.replace(/[^0-9]/g, ''))}
            placeholder="26"
            placeholderTextColor={theme.textMuted}
            keyboardType="number-pad"
            maxLength={3}
            style={[
              styles.ageInput,
              {
                color: '#6DD6E2',
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}
          />
          <Text style={[styles.introductionText, { color: theme.text }]}>
            years old.
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.moodSection}>
          <Text style={[styles.moodLegend, { color: theme.textSecondary }]}>
            RIGHT NOW MY MIND FEELS:
          </Text>
          <View style={styles.moodRow}>
            {MOODS.map((mood) => {
              const selected = selectedMood === mood.label;
              return (
                <Pressable
                  key={mood.label}
                  accessibilityRole="button"
                  accessibilityLabel={mood.label}
                  accessibilityState={{ selected }}
                  onPress={() => setSelectedMood(mood.label)}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: selected ? '#FFFFFF' : theme.surfaceMuted,
                      borderColor: selected ? '#FFFFFF' : theme.border,
                    },
                  ]}
                >
                  <SymbolView
                    name={{
                      ios: mood.iosIcon,
                      android: mood.icon,
                      web: mood.icon,
                    }}
                    tintColor={selected ? '#161317' : theme.textSecondary}
                    size={17}
                  />
                  <Text
                    style={[
                      styles.moodText,
                      { color: selected ? '#161317' : theme.textSecondary },
                    ]}
                  >
                    {mood.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {storeError ? <ErrorStateView message={storeError} /> : null}

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Wake up and breathe"
          accessibilityState={{ disabled: submitting }}
          disabled={submitting}
          onPress={handleGetStarted}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: theme.accent,
              opacity: submitting ? 0.6 : pressed ? 0.86 : 1,
            },
          ]}
        >
          <Text style={[styles.ctaText, { color: theme.accentText }]}>
            {submitting ? 'Starting…' : 'Wake up & breathe'}
          </Text>
          <SymbolView
            name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
            tintColor={theme.accentText}
            size={20}
          />
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    height: '100%',
    gap: AppSpacing.lg,
    paddingBottom: 72,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  version: {
    ...AppTypography.label,
    fontSize: 12,
  },
  skip: {
    ...AppTypography.label,
    fontSize: 12,
  },
  moonStage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 150,
  },
  moonAnimated: {
    width: 320,
    height: 150,
  },
  catAnimated: {
    position: 'absolute',
    left: 105,
    top: 25,
    width: 110,
    height: 82,
  },
  dialogueBubble: {
    marginTop: -20,
    borderRadius: AppRadii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.md,
    paddingVertical: AppSpacing.sm,
  },
  dialogueText: {
    ...AppTypography.label,
    fontVariant: ['tabular-nums'],
  },
  introductionCard: {
    borderRadius: AppRadii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: AppSpacing.lg,
    gap: AppSpacing.md,
  },
  introductionLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 6,
    rowGap: 8,
  },
  introductionText: {
    ...AppTypography.subtitle,
  },
  nameInput: {
    height: 36,
    width: 104,
    borderRadius: AppRadii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    ...AppTypography.label,
  },
  ageInput: {
    height: 36,
    width: 64,
    borderRadius: AppRadii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    ...AppTypography.label,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  moodSection: {
    gap: AppSpacing.sm,
  },
  moodLegend: {
    ...AppTypography.label,
    fontSize: 12,
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppSpacing.sm,
  },
  moodChip: {
    minHeight: 40,
    borderRadius: AppRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: AppSpacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  moodText: {
    ...AppTypography.label,
    fontSize: 12,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 20,
  },
  cta: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: AppRadii.pill,
    paddingHorizontal: AppSpacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: AppSpacing.sm,
  },
  ctaText: {
    ...AppTypography.label,
  },
});
