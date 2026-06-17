import { useCurrentFrame, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { TimelineSlideProps } from "../types";

interface Props extends TimelineSlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

export const TimelineSlide = ({
  events,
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
  const highlightedYear = activeBeat?.highlighted_year;

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1700,
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              border: `1px solid ${theme.text.accent}40`,
              background: `${theme.text.accent}15`,
              color: theme.text.accent,
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: 2,
            }}
          >
            演进史
          </span>
        </div>

        {/* Horizontal timeline */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 0,
            padding: "60px 20px 20px 20px",
            background: "rgba(255,215,0,0.04)",
            borderRadius: 16,
            position: "relative",
          }}
        >
          {/* Connecting line */}
          <div
            style={{
              position: "absolute",
              left: 60,
              right: 60,
              top: 88,
              height: 2,
              background: `${theme.text.accent}40`,
              zIndex: 0,
            }}
          />

          {events.map((e, i) => {
            const isActive = e.year === highlightedYear;
            const fade = interpolate(
              frame,
              [i * 6, i * 6 + 20],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            const dotColor = e.is_birth
              ? theme.text.green
              : e.is_current_frontier
                ? theme.text.highlight
                : theme.text.accent;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  position: "relative",
                  zIndex: 1,
                  opacity: fade,
                }}
              >
                {/* Year above */}
                <div
                  style={{
                    fontSize: isActive ? 28 : 22,
                    fontWeight: isActive ? 900 : 600,
                    color: isActive ? theme.text.primary : theme.text.secondary,
                    marginBottom: 8,
                    fontFamily: theme.font.code,
                    transition: "all 0.3s",
                  }}
                >
                  {e.year}
                  {e.month ? `.${e.month}` : ""}
                </div>
                {/* Dot */}
                <div
                  style={{
                    width: isActive ? 28 : 16,
                    height: isActive ? 28 : 16,
                    borderRadius: "50%",
                    background: dotColor,
                    border: `3px solid ${isActive ? "#fff" : "transparent"}`,
                    boxShadow: isActive
                      ? `0 0 20px ${dotColor}, 0 0 40px ${dotColor}80`
                      : "none",
                    transition: "all 0.3s",
                  }}
                />
                {/* Label */}
                <div
                  style={{
                    marginTop: 12,
                    fontSize: 13,
                    color: isActive ? theme.text.primary : theme.text.secondary,
                    fontWeight: isActive ? 700 : 500,
                    textAlign: "center",
                    minHeight: 60,
                    maxWidth: 150,
                    lineHeight: 1.4,
                  }}
                >
                  {e.event.length > 30
                    ? e.event.slice(0, 28) + "…"
                    : e.event}
                </div>
                {e.is_birth && (
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 11,
                      color: theme.text.green,
                      fontWeight: 700,
                    }}
                  >
                    诞生
                  </div>
                )}
                {e.is_current_frontier && (
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 11,
                      color: theme.text.highlight,
                      fontWeight: 700,
                    }}
                  >
                    当前前沿
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Active event significance */}
        {highlightedYear && (
          <div
            style={{
              fontSize: 20,
              color: theme.text.secondary,
              fontStyle: "italic",
              padding: "12px 20px",
              background: theme.bg.card,
              borderRadius: 8,
              borderLeft: `3px solid ${theme.text.accent}`,
            }}
          >
            {
              events.find((e) => e.year === highlightedYear)?.significance ?? ""
            }
          </div>
        )}
      </div>
    </SlideLayout>
  );
};
