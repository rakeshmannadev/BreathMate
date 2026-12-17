import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";

import type { SessionSnapshot } from "@/domain/breathing/sessionEngine";
import type {
  BreathingPhase,
  BreathingPhaseType,
} from "@/domain/breathing/types";
import { AppSpacing, AppTypography } from "@/theme/tokens";

const PHASE_LABELS: Record<BreathingPhaseType, string> = {
  inhale: "inhale",
  hold: "hold",
  exhale: "exhale",
  rest: "rest",
};

interface Point {
  x: number;
  y: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(p1: Point, p2: Point, t: number): Point {
  return { x: lerp(p1.x, p2.x, t), y: lerp(p1.y, p2.y, t) };
}

function computeLungFillLevel(
  snapshot: SessionSnapshot,
  reduceMotion: boolean,
): number {
  if (reduceMotion) return 0.6;
  const { phase, phaseProgress } = snapshot;
  switch (phase.visualState) {
    case "expand":
      return phaseProgress;
    case "hold":
      return 1;
    case "contract":
      return 1 - phaseProgress;
    case "rest":
      return 0;
  }
}

function getPolygonVertices(phaseCount: number): Point[] {
  if (phaseCount === 3) {
    // Inverted equilateral triangle matching the 4-7-8 reference experience
    return [
      { x: 150, y: 248 }, // bottom apex
      { x: 32, y: 44 }, // top-left
      { x: 268, y: 44 }, // top-right
    ];
  }
  // 4-phase diamond (e.g. Box Breathing)
  return [
    { x: 150, y: 248 },
    { x: 42, y: 146 },
    { x: 150, y: 44 },
    { x: 258, y: 146 },
  ];
}

function formatEdgeLabel(phase: BreathingPhase): string {
  const name = PHASE_LABELS[phase.type];
  return `${name} · ${phase.durationSeconds} sec`;
}

// Original minimalist lung & trachea paths centered around (150, 138)
const TRACHEA_PATH =
  "M146 92 C146 89 154 89 154 92 L154 114 L163 122 C164 123 162 126 160 124 L150 116 L140 124 C138 126 136 123 137 122 L146 114 Z";
const LEFT_LUNG_PATH =
  "M143 114 C134 113 122 124 118 140 C114 155 113 171 120 176 C126 180 137 177 143 173 C145 171 146 167 146 160 L146 122 C146 117 145 114 143 114 Z";
const RIGHT_LUNG_PATH =
  "M157 114 C166 113 178 124 182 140 C186 155 187 171 180 176 C174 180 163 177 157 173 C155 171 154 167 154 160 L154 122 C154 117 155 114 157 114 Z";

const LUNG_TOP_Y = 113;
const LUNG_BOTTOM_Y = 180;
const LUNG_HEIGHT = LUNG_BOTTOM_Y - LUNG_TOP_Y;

export interface BreathingGuideVisualProps {
  snapshot: SessionSnapshot;
  phases: readonly BreathingPhase[];
}

export function BreathingGuideVisual({
  snapshot,
  phases,
}: BreathingGuideVisualProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const handleSvgLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setContainerSize((prev) =>
        prev && prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    }
  };

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        // Ignore if unavailable.
      });

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        setReduceMotion(enabled);
      },
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const fillLevel = computeLungFillLevel(snapshot, reduceMotion);
  const fillHeight = Math.max(0, Math.min(1, fillLevel)) * LUNG_HEIGHT;
  const fillTopY = LUNG_BOTTOM_Y - fillHeight;

  const countdown = Math.max(0, Math.ceil(snapshot.phaseRemainingSeconds));
  const phaseLabel = PHASE_LABELS[snapshot.phaseType];

  const isPolygon = phases.length >= 3;
  const vertices = isPolygon ? getPolygonVertices(phases.length) : [];

  const ASPECT = 300 / 272;
  const availWidth = containerSize?.width ?? Math.max(260, winWidth - 32);
  const availHeight = containerSize?.height ?? Math.max(240, winHeight * 0.48);
  const svgWidth = Math.min(availWidth, availHeight * ASPECT, 520);
  const svgHeight = svgWidth / ASPECT;

  // Compute dot position for 2-phase circular loop or N-gon edges
  let dotPoint: Point = { x: 150, y: 248 };
  if (isPolygon) {
    const start = vertices[snapshot.phaseIndex % vertices.length];
    const end = vertices[(snapshot.phaseIndex + 1) % vertices.length];
    dotPoint = lerpPoint(
      start,
      end,
      reduceMotion ? 0.5 : snapshot.phaseProgress,
    );
  } else {
    const angleRad =
      Math.PI / 2 + (reduceMotion ? 0 : snapshot.cycleProgress) * Math.PI * 2;
    dotPoint = {
      x: 150 + 96 * Math.cos(angleRad),
      y: 146 + 96 * Math.sin(angleRad),
    };
  }

  return (
    <View style={styles.container}>
      <View style={styles.svgWrapper} onLayout={handleSvgLayout}>
        <Svg
          width={svgWidth}
          height={svgHeight}
          viewBox="0 0 300 272"
          accessibilityLabel={`Breathing guide: ${phaseLabel}, ${countdown} seconds remaining`}
        >
          <Defs>
            <ClipPath id="lungFillClip">
              <Path d={LEFT_LUNG_PATH} />
              <Path d={RIGHT_LUNG_PATH} />
            </ClipPath>
          </Defs>

          {/* Geometric path for 3+ phases (triangle for 4-7-8, diamond for Box) */}
          {isPolygon ? (
            <G>
              {phases.map((phase, idx) => {
                const start = vertices[idx % vertices.length];
                const end = vertices[(idx + 1) % vertices.length];
                const isCompleted = idx < snapshot.phaseIndex;
                const isActive = idx === snapshot.phaseIndex;

                // Perpendicular normal for tick marks & label offset
                const dx = end.x - start.x;
                const dy = end.y - start.y;
                const len = Math.hypot(dx, dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;
                const mid = lerpPoint(start, end, 0.5);

                // Push label outward from center (150, 146)
                const outwardSign =
                  (mid.x - 150) * nx + (mid.y - 146) * ny >= 0 ? 1 : -1;
                const labelOffset = phases.length === 3 ? 16 : 18;
                const labelPos = {
                  x: mid.x + nx * outwardSign * labelOffset,
                  y: mid.y + ny * outwardSign * labelOffset,
                };

                let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
                if (angleDeg > 90 || angleDeg < -90) {
                  angleDeg += 180;
                }

                const ticks = Math.max(
                  0,
                  Math.floor(phase.durationSeconds) - 1,
                );

                return (
                  <G key={phase.id}>
                    {/* Base muted edge */}
                    <Line
                      x1={start.x}
                      y1={start.y}
                      x2={end.x}
                      y2={end.y}
                      stroke="#FFFFFF"
                      strokeOpacity={isCompleted ? 0.65 : 0.22}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />

                    {/* Second tick marks */}
                    {Array.from({ length: ticks }).map((_, tickIdx) => {
                      const t = (tickIdx + 1) / phase.durationSeconds;
                      const pt = lerpPoint(start, end, t);
                      return (
                        <Line
                          key={`${phase.id}-tick-${tickIdx + 1}`}
                          x1={pt.x - nx * 3}
                          y1={pt.y - ny * 3}
                          x2={pt.x + nx * 3}
                          y2={pt.y + ny * 3}
                          stroke="#FFFFFF"
                          strokeOpacity={0.32}
                          strokeWidth={1}
                        />
                      );
                    })}

                    {/* Illuminated active progress segment */}
                    {isActive ? (
                      <Line
                        x1={start.x}
                        y1={start.y}
                        x2={dotPoint.x}
                        y2={dotPoint.y}
                        stroke="#FFFFFF"
                        strokeOpacity={0.92}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                    ) : null}

                    {/* Edge duration label */}
                    <SvgText
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fillOpacity={isActive ? 0.95 : 0.62}
                      fontSize={11}
                      fontWeight={isActive ? "600" : "400"}
                      textAnchor="middle"
                      alignmentBaseline="middle"
                      rotation={angleDeg}
                      origin={`${labelPos.x}, ${labelPos.y}`}
                    >
                      {formatEdgeLabel(phase)}
                    </SvgText>
                  </G>
                );
              })}

              {/* Phase-transition vertex dots joining each line */}
              {vertices.map((vertex, idx) => {
                const reached = idx <= snapshot.phaseIndex;
                return (
                  <G key={`vertex-dot-${idx}`}>
                    <Circle
                      cx={vertex.x}
                      cy={vertex.y}
                      r={7}
                      fill="#FFFFFF"
                      fillOpacity={reached ? 0.28 : 0.12}
                    />
                    <Circle
                      cx={vertex.x}
                      cy={vertex.y}
                      r={3.5}
                      fill="#FFFFFF"
                      fillOpacity={reached ? 0.95 : 0.55}
                    />
                  </G>
                );
              })}
            </G>
          ) : (
            /* Circular path for 2-phase techniques */
            <G>
              <Circle
                cx={150}
                cy={146}
                r={96}
                stroke="#FFFFFF"
                strokeOpacity={0.25}
                strokeWidth={2}
                fill="none"
              />
              {[
                { x: 150, y: 242, reached: true },
                { x: 150, y: 50, reached: snapshot.phaseIndex >= 1 },
              ].map((pt, idx) => (
                <G key={`circle-node-${idx}`}>
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={7}
                    fill="#FFFFFF"
                    fillOpacity={pt.reached ? 0.28 : 0.12}
                  />
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={3.5}
                    fill="#FFFFFF"
                    fillOpacity={pt.reached ? 0.95 : 0.55}
                  />
                </G>
              ))}
              <SvgText
                x={150}
                y={30}
                fill="#FFFFFF"
                fillOpacity={0.75}
                fontSize={11}
                textAnchor="middle"
              >
                {phases.map(formatEdgeLabel).join("   ·   ")}
              </SvgText>
            </G>
          )}

          {/* Central lung silhouette + dynamic bottom-to-top fill */}
          <Path d={TRACHEA_PATH} fill="#FFFFFF" fillOpacity={0.45} />
          <Path d={LEFT_LUNG_PATH} fill="#FFFFFF" fillOpacity={0.22} />
          <Path d={RIGHT_LUNG_PATH} fill="#FFFFFF" fillOpacity={0.22} />
          <G clipPath="url(#lungFillClip)">
            <Rect
              x={100}
              y={fillTopY}
              width={100}
              height={fillHeight}
              fill="#FFFFFF"
              fillOpacity={0.95}
            />
          </G>

          {/* Moving glowing dot */}
          {!reduceMotion ? (
            <G>
              <Circle
                cx={dotPoint.x}
                cy={dotPoint.y}
                r={12}
                fill="#FFFFFF"
                fillOpacity={0.24}
              />
              <Circle
                cx={dotPoint.x}
                cy={dotPoint.y}
                r={5.5}
                fill="#FFFFFF"
                fillOpacity={1}
              />
            </G>
          ) : null}
        </Svg>
      </View>

      {/* Editorial phase, countdown & instruction below the visual */}
      <View style={styles.readout}>
        <Text style={styles.phaseLabel}>{phaseLabel}</Text>
        <Text testID="phase-countdown" style={styles.countdown}>
          {countdown}
        </Text>
        <Text accessibilityLiveRegion="polite" style={styles.instruction}>
          {snapshot.phase.instruction}
        </Text>
      </View>

      {reduceMotion ? (
        <Text style={styles.reducedMotionNote}>Reduced motion active</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AppSpacing.sm,
  },
  svgWrapper: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  readout: {
    alignItems: "center",
    gap: AppSpacing.xs,
    paddingHorizontal: AppSpacing.lg,
  },
  phaseLabel: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "600",
    color: "#FFFFFF",
    letterSpacing: 0.4,
  },
  countdown: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  instruction: {
    ...AppTypography.body,
    color: "rgba(255, 255, 255, 0.84)",
    textAlign: "center",
  },
  reducedMotionNote: {
    ...AppTypography.caption,
    color: "rgba(255, 255, 255, 0.62)",
  },
});
