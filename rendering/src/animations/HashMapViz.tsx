import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface HashMapEntry {
  key: string | number;
  value: string | number;
}

interface HashMapVizProps {
  entries: HashMapEntry[];
  highlightKey?: string | number;
  delay?: number;
}

export const HashMapViz = ({
  entries,
  highlightKey,
  delay = 0,
}: HashMapVizProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        padding: 16,
        border: `2px solid ${theme.bg.cardBorder}`,
        borderRadius: 12,
        background: theme.bg.card,
        minWidth: 320,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "0 12px 8px",
          borderBottom: `1px solid ${theme.bg.cardBorder}`,
          fontSize: 14,
          color: theme.text.secondary,
          fontWeight: 600,
        }}
      >
        <span>Key</span>
        <span>Value</span>
      </div>

      {entries.map((entry, i) => {
        const itemDelay = delay + i * 5;
        const appear = spring({
          frame: frame - itemDelay,
          fps,
          config: { damping: 15, stiffness: 150 },
        });

        const hl = String(entry.key) === String(highlightKey);
        const glowPulse = hl ? 6 + Math.sin(frame * 0.12) * 4 : 0;
        const bgColor = hl
          ? theme.text.accent + "20"
          : theme.bg.card;
        const borderColor = hl ? theme.text.accent : "transparent";

        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 16px",
              background: bgColor,
              border: `2px solid ${borderColor}`,
              borderRadius: 8,
              opacity: interpolate(appear, [0, 1], [0, 1]),
              transform: `translateX(${interpolate(appear, [0, 1], [-20, 0])}px)`,
              boxShadow: hl
                ? `0 0 ${glowPulse}px ${theme.text.accent}60`
                : "none",
            }}
          >
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                fontFamily: theme.font.code,
                color: hl ? theme.text.accent : theme.text.blue,
              }}
            >
              {entry.key}
            </div>

            <div
              style={{
                fontSize: 16,
                color: theme.text.secondary,
                margin: "0 12px",
              }}
            >
              →
            </div>

            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                fontFamily: theme.font.code,
                color: hl ? theme.text.accent : theme.text.primary,
              }}
            >
              {entry.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};
