import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

const CONFETTI_COLORS = [
  '#D9382E',
  '#FFD9A0',
  '#6DD6E2',
  '#7ED09A',
  '#FFE4DC',
  '#FFB36B',
] as const;

interface ConfettiPieceConfig {
  id: number;
  xRatio: number;
  driftX: number;
  size: number;
  delayMs: number;
  durationMs: number;
  color: string;
  rotateEndDeg: number;
}

const CONFETTI_PIECES: readonly ConfettiPieceConfig[] = Array.from(
  { length: 24 },
  (_, index) => ({
    id: index,
    xRatio: (index + 0.5) / 24,
    driftX: ((index % 5) - 2) * 18,
    size: 7 + (index % 3) * 3,
    delayMs: (index % 6) * 110,
    durationMs: 2200 + (index % 4) * 350,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    rotateEndDeg: (index % 2 === 0 ? 1 : -1) * (180 + (index % 4) * 90),
  })
);

export function ConfettiCelebration() {
  const { width, height } = useWindowDimensions();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [progressValues] = useState(() =>
    CONFETTI_PIECES.map(() => new Animated.Value(0))
  );

  useEffect(() => {
    let active = true;
    const animations: Animated.CompositeAnimation[] = [];

    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled?.())
      .then((reduced) => {
        if (!active || reduced) {
          if (active && reduced) setReduceMotion(true);
          return;
        }
        CONFETTI_PIECES.forEach((piece, index) => {
          const anim = Animated.sequence([
            Animated.delay(piece.delayMs),
            Animated.timing(progressValues[index], {
              toValue: 1,
              duration: piece.durationMs,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]);
          animations.push(anim);
          anim.start();
        });
      })
      .catch(() => {
        // Ignore in headless test environments.
      });

    return () => {
      active = false;
      animations.forEach((a) => a.stop());
    };
  }, [progressValues]);

  if (reduceMotion) {
    return null;
  }

  return (
    <View
      testID="session-complete-confetti"
      pointerEvents="none"
      style={styles.overlay}
    >
      {CONFETTI_PIECES.map((piece, index) => {
        const progress = progressValues[index];
        const translateY = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [-24, height * 0.72],
        });
        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, piece.driftX],
        });
        const rotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${piece.rotateEndDeg}deg`],
        });
        const opacity = progress.interpolate({
          inputRange: [0, 0.12, 0.78, 1],
          outputRange: [0, 1, 0.9, 0],
        });

        return (
          <Animated.View
            key={piece.id}
            style={[
              styles.piece,
              {
                left: piece.xRatio * width,
                width: piece.size,
                height: piece.size * 0.65,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 10,
  },
  piece: {
    position: 'absolute',
    top: 0,
    borderRadius: 2,
  },
});
