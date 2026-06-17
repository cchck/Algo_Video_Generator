import { useCurrentFrame, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import { Mascot } from "./Mascot/Mascot";
import type { MascotSlideProps } from "../types";

const shorten = (text: string, max = 20): string => {
  if (text.length <= max) return text;
  const m = text.match(/[，。！？—]/);
  if (m && m.index && m.index >= 4 && m.index <= max) {
    return text.slice(0, m.index);
  }
  return text.slice(0, max) + "…";
};

interface Props extends MascotSlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

export const MascotSlide = ({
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

  // Bubble fade for active beat
  const beatStart = offsets[activeIdx];
  const bubbleFade = interpolate(frame, [beatStart, beatStart + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1500,
          display: "flex",
          alignItems: "center",
          gap: 60,
        }}
      >
        {/* Mascot on the left */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <Mascot pose={activeBeat?.pose ?? "thinking"} size={380} />
        </div>

        {/* Speech bubble on the right */}
        <div
          style={{
            flex: 1,
            position: "relative",
            opacity: bubbleFade,
            transform: `translateX(${interpolate(bubbleFade, [0, 1], [-16, 0])}px)`,
          }}
        >
          {/* Bubble tail pointing left */}
          <div
            style={{
              position: "absolute",
              left: -18,
              top: 60,
              width: 0,
              height: 0,
              borderTop: "16px solid transparent",
              borderBottom: "16px solid transparent",
              borderRight: `20px solid ${theme.bg.card}`,
            }}
          />
          <div
            style={{
              background: theme.bg.card,
              border: `2px solid ${theme.text.accent}`,
              borderRadius: 24,
              padding: "40px 48px",
              fontSize: 38,
              fontWeight: 600,
              color: theme.text.primary,
              lineHeight: 1.5,
              boxShadow: `0 0 40px ${theme.text.accent}20`,
            }}
          >
            {shorten(activeBeat?.text ?? "", 20)}
          </div>
          {/* Beat dots */}
          {beats.length > 1 && (
            <div
              style={{
                display: "flex",
                gap: 8,
                marginTop: 20,
                paddingLeft: 8,
              }}
            >
              {beats.map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: i === activeIdx ? 24 : 8,
                    height: 8,
                    borderRadius: 4,
                    background:
                      i === activeIdx
                        ? theme.text.accent
                        : i < activeIdx
                          ? `${theme.text.accent}60`
                          : "#333",
                    transition: "all 0.3s",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </SlideLayout>
  );
};
