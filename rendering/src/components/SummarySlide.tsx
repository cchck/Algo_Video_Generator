import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { SummarySlideProps } from "../types";
import { IconCheck, IconLightning, IconPieChart, IconFlowChain } from "./Icons";

const BULLET_ICONS = [IconLightning, IconFlowChain, IconPieChart, IconCheck, IconCheck];

const shortenLine = (text: string, max = 18): string => {
  if (text.length <= max) return text;
  const m = text.match(/[，。！？—]/);
  if (m && m.index && m.index >= 4 && m.index <= max) {
    return text.slice(0, m.index);
  }
  return text.slice(0, max) + "…";
};

export const SummarySlide = ({
  title,
  lines,
  complexity,
  mood,
}: SummarySlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titlePop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 100 },
  });

  const hasLines = lines && lines.length > 0;
  const isConceptMode = hasLines && !complexity;

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 36,
          width: "100%",
          maxWidth: 1400,
        }}
      >
        {/* Badge */}
        <div
          style={{
            padding: "8px 20px",
            background: "rgba(74, 222, 128, 0.1)",
            borderRadius: 24,
            border: `1px solid ${theme.text.green}40`,
            color: theme.text.green,
            fontSize: theme.fontSize.xs,
            opacity: interpolate(frame, [0, 10], [0, 1], {
              extrapolateRight: "clamp",
            }),
          }}
        >
          核心记忆点
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: isConceptMode ? 44 : theme.fontSize.xl,
            fontWeight: 800,
            color: theme.text.primary,
            textAlign: "center",
            lineHeight: 1.4,
            opacity: titlePop,
            transform: `scale(${interpolate(titlePop, [0, 1], [0.9, 1])})`,
          }}
        >
          {title}
        </div>

        {/* Concept mode: bullet points with icons */}
        {isConceptMode && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              width: "100%",
              marginTop: 8,
            }}
          >
            {lines.map((line, i) => {
              const delay = 20 + i * 12;
              const fade = interpolate(
                frame,
                [delay, delay + 15],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              );
              const BulletIcon = BULLET_ICONS[i % BULLET_ICONS.length];
              return (
                <div
                  key={i}
                  style={{
                    opacity: fade,
                    transform: `translateX(${interpolate(fade, [0, 1], [-16, 0])}px)`,
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    padding: "14px 24px",
                    borderRadius: 12,
                    background: i === 0 ? `${theme.text.accent}08` : "transparent",
                  }}
                >
                  <BulletIcon size={28} color={theme.text.accent} />
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: i === 0 ? 700 : 500,
                      color: i === 0 ? theme.text.primary : `${theme.text.primary}cc`,
                      lineHeight: 1.4,
                    }}
                  >
                    {shortenLine(line)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Algo mode: complexity boxes */}
        {complexity && (
          <div
            style={{
              opacity: interpolate(frame, [20, 35], [0, 1], {
                extrapolateRight: "clamp",
                extrapolateLeft: "clamp",
              }),
              display: "flex",
              gap: 40,
            }}
          >
            <ComplexityBox label="时间复杂度" value={complexity.time} />
            <ComplexityBox label="空间复杂度" value={complexity.space} />
          </div>
        )}

        {/* CTA footer */}
        <div
          style={{
            marginTop: isConceptMode ? 20 : 40,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            opacity: interpolate(frame, [60, 75], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(frame, [60, 75], [10, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
          }}
        >
          <div
            style={{
              width: 60,
              height: 2,
              background: theme.text.accent,
              opacity: 0.4,
              marginBottom: 12,
            }}
          />
          <div
            style={{
              fontSize: theme.fontSize.sm,
              color: theme.text.secondary,
            }}
          >
            关注拉小米，每天进步亿点点
          </div>
        </div>

        {/* CTA buttons */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 32,
            opacity: interpolate(frame, [75, 90], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(frame, [75, 90], [12, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
          }}
        >
          <CtaButton icon="heart" label="点赞" color="#FF6B6B" frame={frame} delay={80} />
          <CtaButton icon="star" label="收藏" color={theme.text.accent} frame={frame} delay={88} />
          <CtaButton icon="plus" label="关注" color="#4ade80" frame={frame} delay={96} />
        </div>
      </div>
    </SlideLayout>
  );
};

const CtaButton = ({
  icon,
  label,
  color,
  frame,
  delay,
}: {
  icon: "heart" | "star" | "plus";
  label: string;
  color: string;
  frame: number;
  delay: number;
}) => {
  const pulse = 1 + Math.sin((frame - delay) * 0.15) * 0.06;
  const appeared = frame > delay;

  const iconPaths: Record<string, string> = {
    heart: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
    star: "M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z",
    plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        opacity: appeared ? 1 : 0,
        transform: `scale(${appeared ? pulse : 0.5})`,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: `2px solid ${color}`,
          background: `${color}15`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width={24} height={24} viewBox="0 0 24 24" fill={color}>
          <path d={iconPaths[icon]} />
        </svg>
      </div>
      <div style={{ fontSize: 14, color, fontWeight: 600 }}>{label}</div>
    </div>
  );
};

const ComplexityBox = ({ label, value }: { label: string; value: string }) => (
  <div
    style={{
      background: theme.bg.card,
      borderRadius: 16,
      padding: "24px 40px",
      border: `1px solid ${theme.bg.cardBorder}`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 8,
    }}
  >
    <div style={{ fontSize: theme.fontSize.xs, color: theme.text.secondary }}>{label}</div>
    <div
      style={{
        fontSize: theme.fontSize.lg,
        fontWeight: 700,
        color: theme.text.accent,
        fontFamily: theme.font.code,
      }}
    >
      {value}
    </div>
  </div>
);
