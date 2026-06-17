import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { ComparisonSlideProps } from "../types";

export const ComparisonSlide = ({ left, right, mood }: ComparisonSlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftAppear = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 100 },
  });

  const rightAppear = spring({
    frame: frame - 15,
    fps,
    config: { damping: 15, stiffness: 100 },
  });

  const vsOpacity = interpolate(frame, [20, 30], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 60,
          width: "100%",
        }}
      >
        <Card
          label={left.label}
          value={left.value}
          opacity={leftAppear}
          color={theme.text.highlight}
          borderColor="#ff6b6b40"
        />

        <div
          style={{
            fontSize: theme.fontSize.lg,
            fontWeight: 800,
            color: theme.text.secondary,
            opacity: vsOpacity,
          }}
        >
          VS
        </div>

        <Card
          label={right.label}
          value={right.value}
          opacity={rightAppear}
          color={theme.text.green}
          borderColor="#4ade8040"
        />
      </div>
    </SlideLayout>
  );
};

const Card = ({
  label,
  value,
  opacity,
  color,
  borderColor,
}: {
  label: string;
  value: string;
  opacity: number;
  color: string;
  borderColor: string;
}) => (
  <div
    style={{
      flex: 1,
      opacity,
      background: theme.bg.card,
      borderRadius: 20,
      padding: "48px 40px",
      border: `1px solid ${borderColor}`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 20,
    }}
  >
    <div
      style={{
        fontSize: theme.fontSize.sm,
        color: theme.text.secondary,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: theme.fontSize.xl,
        fontWeight: 800,
        color,
        fontFamily: theme.font.code,
        textAlign: "center",
        wordBreak: "break-word",
        maxWidth: "100%",
      }}
    >
      {value}
    </div>
  </div>
);
