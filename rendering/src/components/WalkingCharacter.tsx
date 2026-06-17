import { useCurrentFrame, interpolate } from "remotion";

const PX = 3;

const B = "#000000";
const F = "#F5DEB3";
const G = "#FFD700";
const D = "#B8860B";
const E = "#1a1a1a";
const _ = null;

type Pixel = string | null;

const WALK_FRAMES: Pixel[][][] = [
  [
    [_, _, _, B, B, B, _, _, _],
    [_, _, B, B, B, B, B, _, _],
    [_, G, B, F, F, F, B, G, _],
    [_, G, F, E, F, E, F, G, _],
    [_, _, _, F, F, F, _, _, _],
    [_, G, G, G, G, G, G, G, _],
    [_, _, G, G, G, G, G, _, _],
    [_, _, G, G, G, G, G, _, _],
    [_, _, _, G, _, G, _, _, _],
    [_, _, _, G, _, G, _, _, _],
    [_, _, _, D, _, D, _, _, _],
  ],
  [
    [_, _, _, B, B, B, _, _, _],
    [_, _, B, B, B, B, B, _, _],
    [_, G, B, F, F, F, B, G, _],
    [_, G, F, E, F, E, F, G, _],
    [_, _, _, F, F, F, _, _, _],
    [_, G, G, G, G, G, G, G, _],
    [_, _, G, G, G, G, G, _, _],
    [_, _, G, G, G, G, G, _, _],
    [_, _, G, _, _, _, G, _, _],
    [_, _, G, _, _, _, G, _, _],
    [_, _, D, _, _, _, D, _, _],
  ],
];

const CHAR_W = 9 * PX;
const CHAR_H = 11 * PX;

export const WalkingCharacter = ({
  totalFrames,
}: {
  totalFrames: number;
}) => {
  const frame = useCurrentFrame();

  const x = interpolate(frame, [0, totalFrames], [60, 1920 - 60 - CHAR_W], {
    extrapolateRight: "clamp",
  });

  const bounce = Math.sin(frame * 0.5) * 1.5;
  const walkIdx = Math.floor(frame / 6) % 2;
  const pixels = WALK_FRAMES[walkIdx];

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: CHAR_H + 12,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: 3,
          left: 0,
          width: x + CHAR_W / 2,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, rgba(255,215,0,0.15) 30%, #FFD700 100%)`,
          borderRadius: 1,
        }}
      />

      <svg
        width={CHAR_W}
        height={CHAR_H}
        style={{
          position: "absolute",
          left: x,
          bottom: 5 + bounce,
          filter: "drop-shadow(0 0 6px rgba(255,215,0,0.35))",
        }}
      >
        {pixels.map((row, r) =>
          row.map((color, c) =>
            color ? (
              <rect
                key={`${r}-${c}`}
                x={c * PX}
                y={r * PX}
                width={PX}
                height={PX}
                fill={color}
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};
