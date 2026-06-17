import { useCurrentFrame, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { AnalogySlideProps } from "../types";

interface Props extends AnalogySlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

export const AnalogySlide = ({
  analogy_title,
  mapping,
  beats,
  mood,
  durationInFrames,
  sentenceOffsets,
}: Props) => {
  const frame = useCurrentFrame();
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
  const activeBeat = beats[activeIdx];

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1500,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              border: `1px solid ${theme.text.green}40`,
              color: theme.text.green,
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: 2,
            }}
          >
            类比
          </span>
          <span style={{ fontSize: 36, fontWeight: 800, color: theme.text.primary }}>
            {analogy_title}
          </span>
        </div>

        {/* Mapping table — reveals progressively */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 60px 1fr",
            gap: 16,
            marginTop: 20,
          }}
        >
          <div
            style={{
              fontSize: 18,
              color: theme.text.secondary,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            概念
          </div>
          <div />
          <div
            style={{
              fontSize: 18,
              color: theme.text.secondary,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            类比
          </div>
          {mapping.map((m, i) => {
            // Stable reveal: fade in once at the start of the slide and stay.
            // Don't tie revealStart to activeIdx — that caused the whole
            // mapping to flash off and back on whenever the narration moved
            // to the next beat.
            const revealStart = (offsets[0] ?? 0) + 6;
            const fade = interpolate(
              frame,
              [revealStart + i * 8, revealStart + i * 8 + 20],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            return (
              <div
                key={i}
                style={{ display: "contents", opacity: fade }}
              >
                <div
                  style={{
                    fontSize: 24,
                    color: theme.text.primary,
                    padding: "12px 20px",
                    background: theme.bg.card,
                    borderRadius: 8,
                    opacity: fade,
                  }}
                >
                  {m.concept}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 24,
                    color: theme.text.accent,
                    opacity: fade,
                  }}
                >
                  →
                </div>
                <div
                  style={{
                    fontSize: 24,
                    color: theme.text.accent,
                    padding: "12px 20px",
                    background: "rgba(255,215,0,0.08)",
                    borderRadius: 8,
                    border: `1px solid ${theme.text.accent}30`,
                    opacity: fade,
                  }}
                >
                  {m.analogy}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SlideLayout>
  );
};
