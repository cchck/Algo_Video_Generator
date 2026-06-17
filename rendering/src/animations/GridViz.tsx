import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface GridVizProps {
  grid: (string | number)[][];
  highlightCells?: [number, number][];
  highlightColor?: string;
  cellSize?: number;
  delay?: number;
}

export const GridViz = ({
  grid,
  highlightCells = [],
  highlightColor = theme.text.accent,
  cellSize: cellSizeProp = 56,
  delay = 0,
}: GridVizProps) => {
  // Auto-shrink for large grids
  const cols = grid[0]?.length ?? 0;
  const rows = grid.length;
  const maxCellW = cols > 0 ? Math.floor(800 / cols) - 4 : cellSizeProp;
  const maxCellH = rows > 0 ? Math.floor(500 / rows) - 4 : cellSizeProp;
  const cellSize = Math.min(cellSizeProp, maxCellW, maxCellH, 56);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isHighlighted = (r: number, c: number) =>
    highlightCells.some(([hr, hc]) => hr === r && hc === c);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {grid.map((row, r) => (
        <div key={r} style={{ display: "flex", gap: 2 }}>
          {row.map((val, c) => {
            const cellDelay = delay + (r * row.length + c) * 2;
            const appear = spring({
              frame: frame - cellDelay,
              fps,
              config: { damping: 15, stiffness: 150 },
            });
            const hl = isHighlighted(r, c);
            const bgColor = hl
              ? highlightColor + "30"
              : theme.bg.card;
            const borderColor = hl ? highlightColor : theme.bg.cardBorder;
            const textColor = hl ? highlightColor : theme.text.primary;

            return (
              <div
                key={c}
                style={{
                  width: cellSize,
                  height: cellSize,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: bgColor,
                  border: `2px solid ${borderColor}`,
                  borderRadius: 6,
                  fontSize: 22,
                  fontWeight: 700,
                  fontFamily: theme.font.code,
                  color: textColor,
                  opacity: interpolate(appear, [0, 1], [0, 1]),
                  transform: `scale(${interpolate(appear, [0, 1], [0.7, 1])})`,
                }}
              >
                {val}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};
