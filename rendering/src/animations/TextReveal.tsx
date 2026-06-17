import { interpolate, useCurrentFrame, spring, useVideoConfig } from "remotion";
import { theme } from "../theme";

interface TextRevealProps {
  text: string;
  delay?: number;
  style?: "large" | "normal" | "small" | "highlight";
}

const styleMap = {
  large: { fontSize: 48, fontWeight: 700, color: theme.text.primary },
  normal: { fontSize: 28, fontWeight: 400, color: theme.text.primary },
  small: { fontSize: 22, fontWeight: 400, color: theme.text.secondary },
  highlight: { fontSize: 36, fontWeight: 700, color: theme.text.accent },
} as const;

export const TextReveal = ({
  text,
  delay = 0,
  style = "normal",
}: TextRevealProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const opacity = interpolate(progress, [0, 1], [0, 1]);
  const scale = interpolate(progress, [0, 1], [0.95, 1]);

  const s = styleMap[style];

  return (
    <div
      style={{
        opacity,
        transform: `scale(${scale})`,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        color: s.color,
        fontFamily: theme.font.body,
        lineHeight: 1.5,
        whiteSpace: "pre-line",
        maxWidth: "100%",
        wordBreak: "break-word",
        textAlign: "center",
      }}
    >
      {text}
    </div>
  );
};
