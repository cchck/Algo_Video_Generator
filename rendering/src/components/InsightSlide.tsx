import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { InsightSlideProps } from "../types";

export const InsightSlide = ({ heading, subtext, mood }: InsightSlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 100 },
  });

  const subtextOpacity = interpolate(frame, [20, 35], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 24,
        }}
      >
        <div
          style={{
            padding: "8px 20px",
            background: "rgba(240, 208, 128, 0.1)",
            borderRadius: 24,
            border: `1px solid ${theme.text.accent}40`,
            color: theme.text.accent,
            fontSize: theme.fontSize.xs,
            opacity: interpolate(frame, [0, 10], [0, 1], {
              extrapolateRight: "clamp",
            }),
          }}
        >
          核心问题
        </div>

        <div
          style={{
            fontSize: theme.fontSize.xxl,
            fontWeight: 800,
            color: theme.text.primary,
            textAlign: "center",
            lineHeight: 1.3,
            opacity: pop,
            transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
          }}
        >
          {heading}
        </div>

        <div
          style={{
            fontSize: theme.fontSize.md,
            color: theme.text.secondary,
            textAlign: "center",
            opacity: subtextOpacity,
          }}
        >
          {subtext}
        </div>
      </div>
    </SlideLayout>
  );
};
