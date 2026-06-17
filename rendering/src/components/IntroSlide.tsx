import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { theme, type Mood } from "../theme";
import { Background } from "./Background";

const CS_TERMS = [
  "哈希表", "二叉树", "动态规划", "双指针",
  "DFS", "栈", "排序", "贪心",
  "回溯", "滑动窗口", "堆", "二分查找",
];

const AI_TERMS = [
  "Transformer", "Fine-tuning", "Embedding",
  "Prompt", "Agent", "RLHF",
  "Diffusion", "LoRA", "CoT",
  "MoE", "向量数据库", "多模态",
];

const FLY_DIRS = [
  { x: -160, y: -200, rot: -22 },
  { x: 140, y: -180, rot: 20 },
  { x: -100, y: -220, rot: -15 },
  { x: 180, y: -160, rot: 25 },
  { x: -140, y: -190, rot: -20 },
  { x: 120, y: -210, rot: 18 },
  { x: -180, y: -170, rot: -25 },
  { x: 100, y: -200, rot: 14 },
  { x: -120, y: -185, rot: -18 },
  { x: 150, y: -195, rot: 22 },
  { x: -90, y: -210, rot: -12 },
  { x: 130, y: -175, rot: 16 },
];

interface IntroSlideProps {
  seriesName: string;
  episode: string;
  subtitle: string;
  keyword?: string;
  mood?: Mood;
  track?: "algo" | "concept";
}

export const IntroSlide = ({
  seriesName,
  episode,
  keyword = "算法",
  mood = "intro",
  track = "algo",
}: IntroSlideProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const flipTerms = track === "concept"
    ? AI_TERMS.filter((t) => t !== keyword)
    : CS_TERMS.filter((t) => t !== keyword);
  const leadText = track === "concept" ? "今天聊聊" : "今天我们讲";

  // --- Phase 1: Title typing ---
  const charCount = seriesName.length;
  const charsVisible = Math.floor(
    interpolate(frame, [0, charCount * 3], [0, charCount], {
      extrapolateRight: "clamp",
    })
  );
  const cursorVisible = frame % 20 < 12 && charsVisible < charCount;
  const titleDone = charCount * 3;

  const labelOpacity = interpolate(
    frame,
    [titleDone, titleDone + 10],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // --- Phase 2: Flip card (fast → slow) ---
  const FLIP_START = titleDone + 8;
  const allTerms = [...flipTerms, keyword];
  const termCount = allTerms.length;

  const flipSchedule: number[] = [];
  {
    let f = 0;
    let gap = 3;
    for (let i = 0; i < termCount - 1; i++) {
      flipSchedule.push(FLIP_START + Math.round(f));
      f += gap;
      gap = Math.min(gap * 1.25, 14);
    }
  }
  const lastFlipFrame =
    flipSchedule.length > 0 ? flipSchedule[flipSchedule.length - 1] : FLIP_START;
  const FLIP_ACTUAL_END = lastFlipFrame + 10;

  const FLY_FRAMES = 6;
  let activeIdx = 0;
  let flyProgress = 1;
  let prevIdx = -1;

  if (frame >= FLIP_START) {
    for (let i = 0; i < flipSchedule.length; i++) {
      if (frame >= flipSchedule[i]) {
        prevIdx = i;
        activeIdx = i + 1;
        flyProgress = Math.min((frame - flipSchedule[i]) / FLY_FRAMES, 1);
      }
    }
  }

  activeIdx = Math.min(activeIdx, termCount - 1);
  const landed = activeIdx >= termCount - 1 && flyProgress >= 1;
  const showCard = frame >= FLIP_START - 3;

  const easedFly = 1 - Math.pow(1 - flyProgress, 2);
  const dir =
    prevIdx >= 0 ? FLY_DIRS[prevIdx % FLY_DIRS.length] : FLY_DIRS[0];

  const glowSize = landed
    ? 16 + Math.sin((frame - FLIP_ACTUAL_END) * 0.1) * 8
    : 0;
  const landPop = spring({
    frame: frame - FLIP_ACTUAL_END,
    fps,
    config: { damping: 8, stiffness: 180 },
  });
  const cardScale = landed ? interpolate(landPop, [0, 1], [1.1, 1]) : 1;

  const epAppear = spring({
    frame: frame - FLIP_ACTUAL_END - 6,
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  const cardOpacity = interpolate(
    frame,
    [FLIP_START - 3, FLIP_START + 2],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const accentColor = track === "concept" ? "#60a5fa" : theme.text.accent;

  const cardBg = (isLanded: boolean): React.CSSProperties => ({
    background: isLanded
      ? `${accentColor}1f`
      : "rgba(255,255,255,0.05)",
    border: `2px solid ${isLanded ? accentColor : "#444"}`,
    borderRadius: 16,
    padding: "20px 64px",
    minWidth: 180,
    textAlign: "center" as const,
    boxShadow: isLanded
      ? `0 0 ${glowSize}px ${accentColor}66, 0 0 ${glowSize * 2}px ${accentColor}26`
      : "0 4px 20px rgba(0,0,0,0.3)",
  });

  const termText = (isLanded: boolean): React.CSSProperties => ({
    fontSize: 72,
    fontWeight: 800,
    fontFamily: theme.font.title,
    color: isLanded ? accentColor : theme.text.primary,
    letterSpacing: 6,
    lineHeight: 1.2,
    whiteSpace: "nowrap" as const,
    textShadow: isLanded ? `0 0 20px ${accentColor}80` : "none",
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: theme.bg.primary,
        position: "relative",
        gap: 0,
      }}
    >
      <Background mood={mood} />

      {/* Series name */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          fontSize: 72,
          fontWeight: 800,
          fontFamily: theme.font.title,
          color: accentColor,
          letterSpacing: 4,
        }}
      >
        {seriesName.slice(0, charsVisible)}
        {cursorVisible && (
          <span style={{ color: accentColor, opacity: 0.8 }}>▌</span>
        )}
      </div>

      {/* Divider */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: 80,
          height: 2,
          background: accentColor,
          marginTop: 20,
          marginBottom: 24,
          opacity: labelOpacity * 0.5,
        }}
      />

      {/* Lead text */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          fontSize: theme.fontSize.md,
          color: theme.text.secondary,
          fontWeight: 500,
          marginBottom: 16,
          opacity: labelOpacity,
          transform: `translateY(${interpolate(labelOpacity, [0, 1], [8, 0])}px)`,
        }}
      >
        {leadText}
      </div>

      {/* Flip card area */}
      {showCard && (
        <div
          style={{
            position: "relative",
            zIndex: 1,
            opacity: cardOpacity,
            minWidth: 420,
            height: 120,
            perspective: 800,
          }}
        >
          {/* Outgoing card */}
          {prevIdx >= 0 && flyProgress < 1 && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `
                  translateX(${dir.x * easedFly}px)
                  translateY(${dir.y * easedFly}px)
                  rotate(${dir.rot * easedFly}deg)
                  scale(${1 - easedFly * 0.3})
                `,
                opacity: 1 - easedFly,
              }}
            >
              <div style={cardBg(false)}>
                <div style={termText(false)}>{allTerms[prevIdx]}</div>
              </div>
            </div>
          )}

          {/* Current card */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `
                translateY(${(1 - Math.min(flyProgress * 1.5, 1)) * 35}px)
                scale(${cardScale * (0.93 + Math.min(flyProgress * 1.5, 1) * 0.07)})
              `,
              opacity: Math.min(flyProgress * 2, 1),
            }}
          >
            <div style={cardBg(landed)}>
              <div style={termText(landed)}>{allTerms[activeIdx]}</div>
            </div>
          </div>
        </div>
      )}

      {/* Episode label */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          marginTop: 32,
          fontSize: theme.fontSize.md,
          fontWeight: 600,
          color: theme.text.primary,
          opacity: epAppear,
          transform: `translateY(${interpolate(epAppear, [0, 1], [12, 0])}px)`,
        }}
      >
        {episode}
      </div>
    </div>
  );
};
