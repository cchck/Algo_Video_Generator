import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { theme } from "../theme";
import type { HookSlideProps } from "../types";

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: theme.tag.easy,
  Medium: theme.tag.medium,
  Hard: theme.tag.hard,
  Concept: theme.text.accent,
};

export const HookSlide = ({
  hook_text,
  difficulty,
  episode,
  code_preview,
  beats,
  durationInFrames,
  sentenceOffsets,
}: HookSlideProps & {
  durationInFrames?: number;
  sentenceOffsets?: number[];
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const diffColor = DIFFICULTY_COLORS[difficulty] ?? theme.text.accent;

  const isConcept = beats && beats.length > 0;

  if (isConcept) {
    return (
      <ConceptHook
        beats={beats}
        episode={episode}
        diffColor={diffColor}
        frame={frame}
        fps={fps}
        durationInFrames={durationInFrames}
        sentenceOffsets={sentenceOffsets}
      />
    );
  }

  // ─── Original algo hook ────────────────────────────────────
  const codeLines = (code_preview ?? "").split("\n").filter((l) => l.trim());

  const textPop = spring({
    frame: frame - 8,
    fps,
    config: { damping: 10, stiffness: 180 },
  });
  const textScale = interpolate(textPop, [0, 1], [1.3, 1]);
  const textOpacity = interpolate(textPop, [0, 0.4], [0, 1], {
    extrapolateRight: "clamp",
  });
  const badgeOpacity = interpolate(frame, [4, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const epOpacity = interpolate(frame, [55, 68], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const epY = interpolate(frame, [55, 68], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const vignetteIntensity = 0.6 + Math.sin(frame * 0.08) * 0.1;

  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: "#000000",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: interpolate(frame, [0, 10, 60, 80], [0, 0.12, 0.12, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          filter: "blur(2px)",
        }}
      >
        {codeLines.slice(0, 12).map((line, i) => {
          const yBase = 80 + i * 80;
          const scrollX = (frame * (2 + i * 0.5)) % 2400 - 400;
          const stagger = interpolate(frame, [i * 2, i * 2 + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: scrollX,
                top: yBase,
                fontSize: 20,
                fontFamily: theme.font.code,
                color: i % 3 === 0 ? theme.text.accent : theme.text.primary,
                whiteSpace: "nowrap",
                opacity: stagger * 0.6,
              }}
            >
              {line}
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, transparent 30%, ${diffColor}08 60%, #000000 100%)`,
          opacity: vignetteIntensity,
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          padding: "0 160px",
        }}
      >
        <div
          style={{
            opacity: badgeOpacity,
            padding: "6px 24px",
            borderRadius: 24,
            border: `2px solid ${diffColor}`,
            background: `${diffColor}15`,
            fontSize: 20,
            fontWeight: 700,
            color: diffColor,
            fontFamily: theme.font.body,
            letterSpacing: 2,
          }}
        >
          {difficulty}
        </div>

        <div
          style={{
            opacity: textOpacity,
            transform: `scale(${textScale})`,
            fontSize: 64,
            fontWeight: 900,
            color: theme.text.primary,
            fontFamily: theme.font.title,
            textAlign: "center",
            lineHeight: 1.3,
            maxWidth: 1200,
            textShadow: `0 0 40px ${diffColor}30`,
          }}
        >
          {hook_text}
        </div>

        <div
          style={{
            opacity: epOpacity,
            transform: `translateY(${epY}px)`,
            fontSize: 24,
            color: theme.text.secondary,
            fontFamily: theme.font.body,
            fontWeight: 500,
            letterSpacing: 1,
          }}
        >
          {episode}
        </div>
      </div>

      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            [i === 0 ? "top" : "bottom"]: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${diffColor}, transparent)`,
            opacity: interpolate(frame, [6, 15], [0, 0.6], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      ))}
    </div>
  );
};

// ─── Concept Hook: sequential beat reveals ───────────────────

const ConceptHook = ({
  beats,
  episode,
  diffColor,
  frame,
  fps,
  durationInFrames,
  sentenceOffsets,
}: {
  beats: Array<{ text: string; visual?: string }>;
  episode: string;
  diffColor: string;
  frame: number;
  fps: number;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}) => {
  const total = durationInFrames ?? 300;

  const offsets =
    sentenceOffsets && sentenceOffsets.length === beats.length
      ? sentenceOffsets
      : beats.map((_, i) => Math.floor((total * i) / beats.length));

  let activeIdx = 0;
  for (let i = offsets.length - 1; i >= 0; i--) {
    if (frame >= offsets[i]) {
      activeIdx = i;
      break;
    }
  }

  const isLastBeat = activeIdx === beats.length - 1;
  const activeBeat = beats[activeIdx];
  const activeStart = offsets[activeIdx];

  const textPop = spring({
    frame: frame - activeStart,
    fps,
    config: { damping: 10, stiffness: 150 },
  });

  const vignetteIntensity = 0.5 + Math.sin(frame * 0.06) * 0.1;

  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: "#000000",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Radial vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, transparent 20%, ${diffColor}06 50%, #000000 100%)`,
          opacity: vignetteIntensity,
        }}
      />

      {/* Pulsing ring behind last beat */}
      {isLastBeat && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: 500,
            height: 500,
            borderRadius: "50%",
            border: `3px solid ${diffColor}`,
            opacity: 0.08 + Math.sin(frame * 0.1) * 0.04,
          }}
        />
      )}

      {/* Main content */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 32,
          padding: "0 200px",
        }}
      >
        {/* Beat text — one at a time */}
        <div
          style={{
            opacity: textPop,
            transform: isLastBeat
              ? `scale(${interpolate(textPop, [0, 1], [0.7, 1])})`
              : `translateY(${interpolate(textPop, [0, 1], [20, 0])}px)`,
            fontSize: isLastBeat ? 120 : 48,
            fontWeight: 900,
            color: theme.text.primary,
            fontFamily: theme.font.title,
            textAlign: "center",
            lineHeight: 1.3,
            maxWidth: 1400,
            textShadow: isLastBeat
              ? `0 0 60px ${diffColor}40, 0 0 120px ${diffColor}20`
              : `0 0 30px ${diffColor}15`,
          }}
        >
          {activeBeat?.text}
        </div>

        {/* Beat indicator dots */}
        <div
          style={{
            display: "flex",
            gap: 12,
            opacity: interpolate(frame, [5, 15], [0, 0.6], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {beats.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === activeIdx ? 28 : 8,
                height: 8,
                borderRadius: 4,
                background:
                  i === activeIdx
                    ? diffColor
                    : i < activeIdx
                      ? `${diffColor}60`
                      : "#333",
              }}
            />
          ))}
        </div>
      </div>

      {/* Episode label at bottom */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 22,
          color: theme.text.secondary,
          fontFamily: theme.font.body,
          fontWeight: 500,
          letterSpacing: 1,
          opacity: interpolate(frame, [10, 25], [0, 0.7], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {episode}
      </div>

      {/* Edge accent lines */}
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            [i === 0 ? "top" : "bottom"]: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${diffColor}, transparent)`,
            opacity: interpolate(frame, [6, 15], [0, 0.5], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      ))}
    </div>
  );
};
