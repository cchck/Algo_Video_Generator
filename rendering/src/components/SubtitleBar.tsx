import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { theme } from "../theme";
import type { SentenceTimestamp } from "../types";

interface SubtitleBarProps {
  sentences: string[];
  totalFrames: number;
  timestamps?: SentenceTimestamp[];
}

function computeSentenceOffsets(
  sentences: string[],
  totalFrames: number
): number[] {
  const totalChars = sentences.reduce((sum, s) => sum + Math.max(s.length, 1), 0);
  const offsets: number[] = [];
  let accumulated = 0;
  for (const s of sentences) {
    offsets.push(Math.round((accumulated / totalChars) * totalFrames));
    accumulated += Math.max(s.length, 1);
  }
  return offsets;
}

function timestampsToOffsets(
  timestamps: SentenceTimestamp[],
  fps: number
): number[] {
  return timestamps.map((t) => Math.round(t.start * fps));
}

export const SubtitleBar = ({ sentences, totalFrames, timestamps }: SubtitleBarProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (sentences.length === 0) return null;

  const offsets =
    timestamps && timestamps.length === sentences.length
      ? timestampsToOffsets(timestamps, fps)
      : computeSentenceOffsets(sentences, totalFrames);

  let currentIndex = 0;
  for (let i = offsets.length - 1; i >= 0; i--) {
    if (frame >= offsets[i]) {
      currentIndex = i;
      break;
    }
  }

  const text = sentences[currentIndex];
  const sentenceStart = offsets[currentIndex];
  const localFrame = frame - sentenceStart;

  const fadeIn = spring({
    frame: localFrame,
    fps,
    config: { damping: 20, stiffness: 200 },
  });
  const opacity = interpolate(fadeIn, [0, 1], [0, 1]);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 40,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          opacity,
          background: "rgba(0, 0, 0, 0.65)",
          borderRadius: 8,
          padding: "10px 28px",
          maxWidth: "80%",
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontSize: 34,
            fontWeight: 600,
            fontFamily: theme.font.body,
            textAlign: "center",
            lineHeight: 1.5,
            textShadow: "0 1px 4px rgba(0,0,0,0.5)",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};

export { computeSentenceOffsets };
