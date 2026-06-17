import { useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { SlideLayout, Tag } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { TitleSlideProps, ZigzagGrid } from "../types";

const difficultyColor = (tag: string) => {
  const lower = tag.toLowerCase();
  if (lower === "easy") return theme.tag.easy;
  if (lower === "medium") return theme.tag.medium;
  if (lower === "hard") return theme.tag.hard;
  return theme.text.accent;
};

const buildZigzagPositions = (chars: string, numRows: number) => {
  const positions: { char: string; row: number; col: number }[] = [];
  if (numRows <= 1) {
    for (let i = 0; i < chars.length; i++) {
      positions.push({ char: chars[i], row: 0, col: i });
    }
    return positions;
  }
  const colMap: number[] = new Array(chars.length).fill(0);
  let row = 0;
  let goingDown = true;
  let col = 0;
  for (let i = 0; i < chars.length; i++) {
    colMap[i] = col;
    positions.push({ char: chars[i], row, col });
    col++;
    if (row === 0) goingDown = true;
    if (row === numRows - 1) goingDown = false;
    row += goingDown ? 1 : -1;
  }
  return positions;
};

const ROW_COLORS = [
  "#FF6B6B", // red
  theme.text.accent, // gold
  "#4ade80", // green
  "#60a5fa", // blue
  "#c084fc", // purple
];

const ZigzagVisual = ({
  grid,
  frame,
  startFrame,
}: {
  grid: ZigzagGrid;
  frame: number;
  startFrame: number;
}) => {
  const positions = buildZigzagPositions(grid.chars, grid.numRows);
  const maxCol = Math.max(...positions.map((p) => p.col));
  const cellW = Math.min(72, Math.floor(1100 / (maxCol + 1)));
  const cellH = 68;

  const phase2Start = startFrame + positions.length * 3 + 20;
  const showReadOrder = frame >= phase2Start;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 20,
        alignItems: "flex-start",
        width: "100%",
      }}
    >
      {/* Grid */}
      <div
        style={{
          position: "relative",
          width: (maxCol + 1) * cellW,
          height: grid.numRows * cellH,
        }}
      >
        {positions.map((p, i) => {
          const charDelay = startFrame + i * 3;
          const appear = interpolate(frame, [charDelay, charDelay + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const rowColor = ROW_COLORS[p.row % ROW_COLORS.length];
          const isHighlighted = showReadOrder;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: p.col * cellW,
                top: p.row * cellH,
                width: cellW - 4,
                height: cellH - 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: appear,
                transform: `scale(${interpolate(appear, [0, 1], [0.3, 1])})`,
              }}
            >
              <div
                style={{
                  width: cellW - 8,
                  height: cellH - 8,
                  borderRadius: 10,
                  background: isHighlighted
                    ? `${rowColor}20`
                    : "rgba(255,255,255,0.05)",
                  border: `2px solid ${isHighlighted ? rowColor : "rgba(255,255,255,0.12)"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 700,
                  fontFamily: theme.font.code,
                  color: isHighlighted ? rowColor : theme.text.primary,
                  boxShadow: isHighlighted
                    ? `0 0 12px ${rowColor}40`
                    : "none",
                }}
              >
                {p.char}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row read-out labels */}
      {showReadOrder && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            marginTop: 8,
          }}
        >
          {Array.from({ length: grid.numRows }, (_, r) => {
            const rowChars = positions
              .filter((p) => p.row === r)
              .sort((a, b) => a.col - b.col)
              .map((p) => p.char)
              .join("");
            const rowDelay = phase2Start + r * 10;
            const rowFade = interpolate(
              frame,
              [rowDelay, rowDelay + 12],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            const color = ROW_COLORS[r % ROW_COLORS.length];
            return (
              <div
                key={r}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  opacity: rowFade,
                  transform: `translateX(${interpolate(rowFade, [0, 1], [-10, 0])}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 16,
                    color: theme.text.secondary,
                    fontFamily: theme.font.code,
                    minWidth: 50,
                  }}
                >
                  第{r + 1}行
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    fontFamily: theme.font.code,
                    color,
                    letterSpacing: 4,
                  }}
                >
                  {rowChars}
                </div>
              </div>
            );
          })}
          {/* Combined result */}
          {(() => {
            const resultDelay = phase2Start + grid.numRows * 10 + 10;
            const resultFade = interpolate(
              frame,
              [resultDelay, resultDelay + 15],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            return (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 8,
                  opacity: resultFade,
                }}
              >
                <div
                  style={{
                    fontSize: 16,
                    color: theme.text.secondary,
                    minWidth: 50,
                  }}
                >
                  拼接→
                </div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 800,
                    fontFamily: theme.font.code,
                    color: theme.text.primary,
                    letterSpacing: 3,
                    padding: "4px 16px",
                    background: `${theme.text.accent}15`,
                    borderRadius: 8,
                    border: `1px solid ${theme.text.accent}30`,
                  }}
                >
                  {grid.result}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export const TitleSlide = ({
  title,
  tags,
  episode,
  problem_text,
  example,
  zigzag_grid,
  mood,
}: TitleSlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerPop = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 100 },
  });

  const problemFade = interpolate(frame, [15, 35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const exampleFade = interpolate(frame, [30, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const hasVisualGrid = !!zigzag_grid;

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 0,
          width: "100%",
          maxWidth: 1400,
          padding: "0 40px",
        }}
      >
        {/* Row: EP label + tags */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: headerPop,
          }}
        >
          {episode && (
            <div
              style={{
                fontSize: 42,
                fontWeight: 800,
                color: theme.text.accent,
                fontFamily: theme.font.title,
                letterSpacing: 2,
              }}
            >
              {episode}
            </div>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            {tags.map((tag, i) => (
              <div
                key={tag}
                style={{
                  opacity: interpolate(
                    frame,
                    [8 + i * 4, 16 + i * 4],
                    [0, 1],
                    { extrapolateRight: "clamp", extrapolateLeft: "clamp" }
                  ),
                }}
              >
                <Tag text={tag} color={difficultyColor(tag)} />
              </div>
            ))}
          </div>
        </div>

        {/* Subtitle — script title, small */}
        <div
          style={{
            fontSize: theme.fontSize.sm,
            color: theme.text.secondary,
            marginTop: 12,
            opacity: interpolate(headerPop, [0, 1], [0, 0.7]),
          }}
        >
          {title}
        </div>

        {/* Divider */}
        <div
          style={{
            width: 60,
            height: 2,
            background: theme.text.accent,
            marginTop: hasVisualGrid ? 16 : 28,
            marginBottom: hasVisualGrid ? 16 : 28,
            opacity: problemFade * 0.4,
          }}
        />

        {/* Problem text */}
        {problem_text && (
          <div
            style={{
              fontSize: hasVisualGrid ? 24 : theme.fontSize.md,
              color: theme.text.primary,
              lineHeight: 1.8,
              maxWidth: 1200,
              opacity: problemFade,
              transform: `translateY(${interpolate(problemFade, [0, 1], [12, 0])}px)`,
            }}
          >
            {problem_text}
          </div>
        )}

        {/* Zigzag grid visualization */}
        {zigzag_grid && (
          <div
            style={{
              marginTop: 20,
              opacity: exampleFade,
              transform: `translateY(${interpolate(exampleFade, [0, 1], [12, 0])}px)`,
              width: "100%",
            }}
          >
            <ZigzagVisual
              grid={zigzag_grid}
              frame={frame}
              startFrame={35}
            />
          </div>
        )}

        {/* Example — code block style (hidden when zigzag_grid is present) */}
        {example && !hasVisualGrid && (
          <div
            style={{
              opacity: exampleFade,
              transform: `translateY(${interpolate(exampleFade, [0, 1], [12, 0])}px)`,
              background: "rgba(255,215,0,0.04)",
              borderRadius: 12,
              padding: "24px 36px",
              border: `1px solid rgba(255,215,0,0.15)`,
              marginTop: 28,
              alignSelf: "flex-start",
            }}
          >
            <div
              style={{
                fontFamily: theme.font.code,
                fontSize: theme.fontSize.sm,
                color: theme.text.accent,
                lineHeight: 2,
                whiteSpace: "pre-line",
              }}
            >
              <div>
                <span style={{ color: theme.text.secondary }}>输入: </span>
                {example.input}
              </div>
              <div>
                <span style={{ color: theme.text.secondary }}>输出: </span>
                {example.output}
              </div>
            </div>
          </div>
        )}
      </div>
    </SlideLayout>
  );
};
