import { useEffect, useState } from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    StyleSheet,
    View,
} from "react-native";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";

import type { MoodFeel } from "@/storage/models";

export interface MochiCompanionProps {
  mood?: MoodFeel;
  sparks?: number;
  size?: number;
  backgroundColor?: string;
}

export function MochiCompanion({
  mood = "Calm",
  sparks = 0,
  size = 64,
  backgroundColor = "#271E24",
}: MochiCompanionProps) {
  const [breatheScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | null = null;

    const reducedMotionCheck =
      typeof AccessibilityInfo.isReduceMotionEnabled === "function"
        ? AccessibilityInfo.isReduceMotionEnabled()
        : false;

    Promise.resolve(reducedMotionCheck)
      .then((reduced) => {
        if (!active || reduced) return;
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(breatheScale, {
              toValue: 1.045,
              duration: 2400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(breatheScale, {
              toValue: 1,
              duration: 2400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        );
        animation.start();
      })
      .catch(() => {
        // Ignore in headless test environments.
      });

    return () => {
      active = false;
      animation?.stop();
    };
  }, [breatheScale]);

  const hasSunbeam = sparks >= 10;
  const hasFern = sparks >= 25;
  const hasLantern = sparks >= 50;
  const hasStars = sparks >= 100;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
      ]}
    >
      <Animated.View style={{ transform: [{ scale: breatheScale }] }}>
        <Svg
          width={size * 0.9}
          height={size * 0.9}
          viewBox="0 0 80 80"
          accessibilityLabel={`Mochi companion feeling ${mood}`}
        >
          {hasSunbeam ? (
            <Circle cx="40" cy="40" r="36" fill="#FFD9A0" fillOpacity={0.14} />
          ) : null}
          {hasStars ? (
            <>
              <Circle cx="14" cy="14" r="1.5" fill="#FFF3C4" />
              <Circle cx="67" cy="16" r="1.5" fill="#FFF3C4" />
            </>
          ) : null}
          {hasLantern ? (
            <Circle cx="65" cy="60" r="4" fill="#FFB36B" fillOpacity={0.75} />
          ) : null}
          {hasFern ? (
            <Path
              d="M12 64q4-8 10-4q-6 4-10 4Z"
              fill="#7ED09A"
              fillOpacity={0.85}
            />
          ) : null}

          <Path d="M18 31L15 13l16 12M62 31l3-18-16 12" fill="#FFF5F0" />
          <Ellipse cx="40" cy="43" rx="28" ry="24" fill="#FFF5F0" />
          <Ellipse cx="40" cy="52" rx="16" ry="10" fill="#FFE4DC" />

          {mood === "Calm" ? (
            <Path
              d="M28 40q5 5 10 0M42 40q5 5 10 0"
              fill="none"
              stroke="#271816"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ) : mood === "Tired" ? (
            <Path
              d="M28 41h10M42 41h10"
              fill="none"
              stroke="#271816"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ) : mood === "Focused" ? (
            <>
              <Circle cx="33" cy="40" r="2.5" fill="#271816" />
              <Circle cx="47" cy="40" r="2.5" fill="#271816" />
            </>
          ) : (
            <Path
              d="M28 42q5-4 10 0M42 42q5-4 10 0"
              fill="none"
              stroke="#271816"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}

          <Ellipse cx="40" cy="46" rx="3" ry="2" fill="#D9382E" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
