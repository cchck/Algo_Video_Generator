import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface ArrayVizProps {
  values: (string | number)[];
  highlightIndices?: number[];
  highlightColor?: string;
  pointers?: { index: number; label: string }[];
  delay?: number;
}

export const ArrayViz = ({
  values,
  highlightIndices = [],
  highlightColor = theme.text.accent,
  pointers = [],
  delay = 0,
}: ArrayVizProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Auto-shrink cells for large arrays (>10 elements)
  const cellSize = values.length > 14 ? 40 : values.length > 10 ? 52 : 64;
  const fontSize = values.length > 14 ? 18 : values.length > 10 ? 22 : 28;
  const indexFontSize = values.length > 14 ? 10 : 14;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 24,
      }}
    >
      <div style={{ display: "flex", gap: 4 }}>
        {values.map((val, i) => {
          const cellDelay = delay + i * 3;
          const appear = spring({
            frame: frame - cellDelay,
            fps,
            config: { damping: 15, stiffness: 150 },
          });

          const isHighlighted = highlightIndices.includes(i);
          const glowPulse = isHighlighted
            ? 6 + Math.sin(frame * 0.12) * 4
            : 0;

          const bgColor = isHighlighted
            ? highlightColor + "33"
            : `${theme.bg.card}`;
          const borderColor = isHighlighted ? highlightColor : theme.bg.cardBorder;
          const textColor = isHighlighted ? highlightColor : theme.text.primary;

          return (
            <div
              key={i}
              style={{
                opacity: interpolate(appear, [0, 1], [0, 1]),
                transform: `scale(${interpolate(appear, [0, 1], [0.8, 1])})`,
                width: cellSize,
                height: cellSize,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: bgColor,
                border: `2px solid ${borderColor}`,
                borderRadius: 8,
                fontSize,
                fontWeight: 700,
                color: textColor,
                fontFamily: theme.font.code,
                position: "relative",
                boxShadow: isHighlighted
                  ? `0 0 ${glowPulse}px ${highlightColor}60`
                  : "none",
              }}
            >
              {val}
              <div
                style={{
                  position: "absolute",
                  bottom: -18,
                  fontSize: indexFontSize,
                  color: theme.text.secondary,
                }}
              >
                {i}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pointer row: same flex layout as cells so pointers align naturally */}
      {pointers.length > 0 && (
        <div style={{ display: "flex", gap: 4 }}>
          {values.map((_val, i) => {
            // Find all pointers pointing at this index
            const ptrsHere = pointers.filter((p) => p.index === i);
            const ptrAppear = spring({
              frame: frame - delay - 10,
              fps,
              config: { damping: 15, stiffness: 120 },
            });
            return (
              <div
                key={i}
                style={{
                  width: cellSize,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 2,
                  opacity: ptrsHere.length > 0 ? interpolate(ptrAppear, [0, 1], [0, 1]) : 0,
                }}
              >
                {ptrsHere.length > 0 && (
                  <>
                    <div style={{ color: theme.text.accent, fontSize: 16, lineHeight: 1 }}>▲</div>
                    {ptrsHere.map((p) => (
                      <div
                        key={p.label}
                        style={{
                          color: theme.text.accent,
                          fontSize: 14,
                          fontWeight: 700,
                          fontFamily: theme.font.code,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.label}
                      </div>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
