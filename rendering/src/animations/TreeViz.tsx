import { spring, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { theme } from "../theme";

interface TreeVizProps {
  nodes: (string | number | null)[];
  highlightIndices?: number[];
  edgeHighlights?: [number, number][];
  labels?: Record<number, string>;
  delay?: number;
}

interface NodePos {
  x: number;
  y: number;
  value: string | number;
  index: number;
}

const NODE_RADIUS = 28;
const LEVEL_HEIGHT = 90;

function layoutTree(nodes: (string | number | null)[]): NodePos[] {
  const positions: NodePos[] = [];
  const maxDepth = Math.floor(Math.log2(nodes.length)) + 1;
  const totalWidth = 800;

  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i] === null || nodes[i] === undefined) continue;
    const depth = Math.floor(Math.log2(i + 1));
    const posInLevel = i - (Math.pow(2, depth) - 1);
    const nodesInLevel = Math.pow(2, depth);
    const spacing = totalWidth / (nodesInLevel + 1);
    positions.push({
      x: spacing * (posInLevel + 1),
      y: 40 + depth * LEVEL_HEIGHT,
      value: nodes[i]!,
      index: i,
    });
  }
  return positions;
}

function getParentIndex(i: number): number {
  return Math.floor((i - 1) / 2);
}

export const TreeViz = ({
  nodes,
  highlightIndices = [],
  edgeHighlights = [],
  labels = {},
  delay = 0,
}: TreeVizProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const positions = layoutTree(nodes);
  const posMap = new Map(positions.map((p) => [p.index, p]));

  const totalHeight = 40 + (Math.floor(Math.log2(nodes.length)) + 1) * LEVEL_HEIGHT + 20;

  const edges: { from: NodePos; to: NodePos; highlighted: boolean }[] = [];
  for (const pos of positions) {
    if (pos.index === 0) continue;
    const parentIdx = getParentIndex(pos.index);
    const parent = posMap.get(parentIdx);
    if (parent) {
      const highlighted = edgeHighlights.some(
        ([a, b]) =>
          (a === parentIdx && b === pos.index) ||
          (b === parentIdx && a === pos.index)
      );
      edges.push({ from: parent, to: pos, highlighted });
    }
  }

  return (
    <div
      style={{
        position: "relative",
        width: 800,
        height: totalHeight,
      }}
    >
      <svg
        width={800}
        height={totalHeight}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {edges.map((edge, i) => {
          const edgeDelay = delay + i * 2;
          const appear = spring({
            frame: frame - edgeDelay,
            fps,
            config: { damping: 20, stiffness: 100 },
          });
          const opacity = interpolate(appear, [0, 1], [0, 0.6]);
          return (
            <line
              key={`edge-${i}`}
              x1={edge.from.x}
              y1={edge.from.y}
              x2={edge.from.x + (edge.to.x - edge.from.x) * appear}
              y2={edge.from.y + (edge.to.y - edge.from.y) * appear}
              stroke={edge.highlighted ? theme.text.accent : theme.bg.cardBorder}
              strokeWidth={edge.highlighted ? 3 : 2}
              opacity={opacity}
            />
          );
        })}
      </svg>

      {positions.map((pos, i) => {
        const nodeDelay = delay + i * 4;
        const appear = spring({
          frame: frame - nodeDelay,
          fps,
          config: { damping: 15, stiffness: 150 },
        });
        const isHighlighted = highlightIndices.includes(pos.index);
        const scale = interpolate(appear, [0, 1], [0.5, 1]);
        const opacity = interpolate(appear, [0, 1], [0, 1]);
        const borderColor = isHighlighted ? theme.text.accent : theme.bg.cardBorder;
        const bgColor = isHighlighted
          ? theme.text.accent + "25"
          : theme.bg.card;

        return (
          <div key={pos.index}>
            <div
              style={{
                position: "absolute",
                left: pos.x - NODE_RADIUS,
                top: pos.y - NODE_RADIUS,
                width: NODE_RADIUS * 2,
                height: NODE_RADIUS * 2,
                borderRadius: "50%",
                background: bgColor,
                border: `2px solid ${borderColor}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontWeight: 700,
                fontFamily: theme.font.code,
                color: isHighlighted ? theme.text.accent : theme.text.primary,
                opacity,
                transform: `scale(${scale})`,
              }}
            >
              {pos.value}
            </div>
            {labels[pos.index] && (
              <div
                style={{
                  position: "absolute",
                  left: pos.x - 30,
                  top: pos.y + NODE_RADIUS + 4,
                  width: 60,
                  textAlign: "center",
                  fontSize: 14,
                  color: theme.text.accent,
                  fontWeight: 600,
                  opacity,
                }}
              >
                {labels[pos.index]}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
