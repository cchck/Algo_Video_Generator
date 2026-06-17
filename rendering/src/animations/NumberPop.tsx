import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface NumberPopProps {
  value: string | number;
  label?: string;
  delay?: number;
  color?: string;
}

export const NumberPop = ({
  value,
  label,
  delay = 0,
  color = theme.text.accent,
}: NumberPopProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame: frame - delay,
    fps,
    config: { damping: 12, stiffness: 200 },
  });

  const scale = interpolate(pop, [0, 1], [0.3, 1]);
  const opacity = interpolate(pop, [0, 0.5], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        opacity,
        transform: `scale(${scale})`,
      }}
    >
      <div
        style={{
          fontSize: 72,
          fontWeight: 800,
          color,
          fontFamily: theme.font.code,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      {label && (
        <div
          style={{
            fontSize: 22,
            color: theme.text.secondary,
            fontFamily: theme.font.body,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
