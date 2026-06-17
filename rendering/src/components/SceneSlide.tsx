import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { SceneSlideProps } from "../types";
import { IconCheck, IconCross } from "./Icons";

interface Props extends SceneSlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

const isPositiveBeat = (text: string): boolean =>
  /能|可以|成功|准确|正确|告诉|指出|回答了|答对/.test(text);

const isNegativeBeat = (text: string): boolean =>
  /不能|无法|失败|错|瞎猜|答不上|不知道|没见过|没有|只能/.test(text);

const extractShortLabel = (text: string): string => {
  if (text.length <= 12) return text;
  const m = text.match(/(?:[，。！？—])/);
  if (m && m.index && m.index >= 4 && m.index <= 16) {
    return text.slice(0, m.index);
  }
  return text.slice(0, 12) + "…";
};

export const SceneSlide = ({
  beats,
  mood,
  durationInFrames,
  sentenceOffsets,
}: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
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

  // Split beats into negative (left) and positive (right) for comparison layout
  const negBeats = beats.filter((b) => isNegativeBeat(b.text));
  const posBeats = beats.filter((b) => isPositiveBeat(b.text));
  const hasComparison = negBeats.length > 0 && posBeats.length > 0;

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
        {/* Badge */}
        <div
          style={{
            alignSelf: "flex-start",
            padding: "8px 20px",
            borderRadius: 24,
            border: `1px solid ${theme.text.accent}40`,
            background: `${theme.text.accent}15`,
            color: theme.text.accent,
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: 2,
          }}
        >
          场景
        </div>

        {hasComparison ? (
          /* Comparison layout: left panel (bad) vs right panel (good) */
          <div
            style={{
              flex: 1,
              display: "flex",
              gap: 32,
              minHeight: 450,
            }}
          >
            {/* Left: negative */}
            <ComparisonPanel
              beats={negBeats}
              color={theme.text.highlight}
              icon="cross"
              frame={frame}
              fps={fps}
              delay={0}
              activeGlobal={activeIdx}
              allBeats={beats}
            />

            {/* VS divider */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                opacity: interpolate(frame, [15, 30], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <div style={{ width: 2, flex: 1, background: `${theme.text.secondary}20` }} />
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  border: `2px solid ${theme.text.accent}`,
                  background: theme.bg.card,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  fontWeight: 800,
                  color: theme.text.accent,
                }}
              >
                VS
              </div>
              <div style={{ width: 2, flex: 1, background: `${theme.text.secondary}20` }} />
            </div>

            {/* Right: positive */}
            <ComparisonPanel
              beats={posBeats}
              color={theme.text.green}
              icon="check"
              frame={frame}
              fps={fps}
              delay={15}
              activeGlobal={activeIdx}
              allBeats={beats}
            />
          </div>
        ) : (
          /* Fallback: card list with icons */
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              flex: 1,
            }}
          >
            {beats.map((b, i) => {
              const isActive = i === activeIdx;
              const hasAppeared = i <= activeIdx;
              const appearStart = offsets[i] ?? 0;
              const cardPop = spring({
                frame: frame - appearStart,
                fps,
                config: { damping: 14, stiffness: 120 },
              });

              return (
                <div
                  key={i}
                  style={{
                    opacity: hasAppeared ? cardPop : 0,
                    transform: `translateX(${interpolate(
                      hasAppeared ? cardPop : 0,
                      [0, 1],
                      [-20, 0]
                    )}px)`,
                    display: "flex",
                    gap: 20,
                    alignItems: "center",
                    padding: "20px 28px",
                    borderRadius: 16,
                    background: isActive ? `${theme.text.accent}08` : "transparent",
                    border: isActive ? `2px solid ${theme.text.accent}30` : "2px solid transparent",
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      border: `2px solid ${theme.text.accent}50`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      color: theme.text.accent,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </div>
                  <div
                    style={{
                      fontSize: isActive ? 36 : 30,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? theme.text.primary : theme.text.secondary,
                      lineHeight: 1.3,
                    }}
                  >
                    {extractShortLabel(b.text)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SlideLayout>
  );
};

const ComparisonPanel = ({
  beats,
  color,
  icon,
  frame,
  fps,
  delay,
  activeGlobal,
  allBeats,
}: {
  beats: Array<{ text: string; visual?: string }>;
  color: string;
  icon: "check" | "cross";
  frame: number;
  fps: number;
  delay: number;
  activeGlobal: number;
  allBeats: Array<{ text: string; visual?: string }>;
}) => {
  const panelPop = spring({
    frame: frame - delay,
    fps,
    config: { damping: 12 },
  });

  return (
    <div
      style={{
        flex: 1,
        padding: "32px 28px",
        borderRadius: 20,
        background: `${color}06`,
        border: `2px solid ${color}25`,
        display: "flex",
        flexDirection: "column",
        gap: 24,
        opacity: panelPop,
        transform: `translateY(${interpolate(panelPop, [0, 1], [16, 0])}px)`,
      }}
    >
      {beats.map((b, i) => {
        const globalIdx = allBeats.indexOf(b);
        const isActive = globalIdx === activeGlobal;
        const beatDelay = delay + 10 + i * 8;
        const itemPop = spring({
          frame: frame - beatDelay,
          fps,
          config: { damping: 10 },
        });

        return (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 16,
              alignItems: "center",
              opacity: itemPop,
              transform: `translateX(${interpolate(itemPop, [0, 1], [-12, 0])}px)`,
            }}
          >
            {icon === "check" ? (
              <IconCheck size={32} color={color} />
            ) : (
              <IconCross size={32} color={color} />
            )}
            <div
              style={{
                fontSize: isActive ? 32 : 26,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? theme.text.primary : `${theme.text.primary}aa`,
                lineHeight: 1.3,
              }}
            >
              {extractShortLabel(b.text)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
