import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface StackQueueVizProps {
  values: (string | number)[];
  mode?: "stack" | "queue";
  highlightIndex?: number;
  label?: string;
  delay?: number;
}

export const StackQueueViz = ({
  values,
  mode = "stack",
  highlightIndex,
  label,
  delay = 0,
}: StackQueueVizProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isStack = mode === "stack";
  const displayValues = isStack ? [...values].reverse() : values;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
      }}
    >
      {label && (
        <div
          style={{
            fontSize: theme.fontSize.sm,
            color: theme.text.secondary,
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          {label}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: isStack ? "column" : "row",
          gap: 4,
          padding: 8,
          border: `2px solid ${theme.bg.cardBorder}`,
          borderRadius: 12,
          background: theme.bg.card,
          minWidth: isStack ? 80 : undefined,
          minHeight: isStack ? undefined : 80,
          alignItems: "center",
        }}
      >
        {displayValues.map((val, i) => {
          const realIndex = isStack ? values.length - 1 - i : i;
          const itemDelay = delay + i * 4;
          const appear = spring({
            frame: frame - itemDelay,
            fps,
            config: { damping: 15, stiffness: 150 },
          });

          const hl = highlightIndex === realIndex;
          const bgColor = hl
            ? theme.text.accent + "30"
            : theme.bg.card;
          const borderColor = hl ? theme.text.accent : theme.bg.cardBorder;
          const textColor = hl ? theme.text.accent : theme.text.primary;

          return (
            <div
              key={i}
              style={{
                width: 64,
                height: 48,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: bgColor,
                border: `2px solid ${borderColor}`,
                borderRadius: 8,
                fontSize: 24,
                fontWeight: 700,
                fontFamily: theme.font.code,
                color: textColor,
                opacity: interpolate(appear, [0, 1], [0, 1]),
                transform: `scale(${interpolate(appear, [0, 1], [0.8, 1])})`,
              }}
            >
              {val}
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: isStack ? "center" : "space-between",
          width: isStack ? undefined : "100%",
          gap: 8,
        }}
      >
        {isStack ? (
          <div style={{ fontSize: 14, color: theme.text.secondary }}>
            ← top
          </div>
        ) : (
          <>
            <div style={{ fontSize: 14, color: theme.text.secondary }}>
              front →
            </div>
            <div style={{ fontSize: 14, color: theme.text.secondary }}>
              ← back
            </div>
          </>
        )}
      </div>
    </div>
  );
};
