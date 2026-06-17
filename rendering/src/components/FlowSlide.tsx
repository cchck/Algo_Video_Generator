import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { FlowSlideProps } from "../types";
import { getStepIcon } from "./Icons";
import { pickScene } from "./VisualScenes";

interface Props extends FlowSlideProps {
  mood?: Mood;
}

export const FlowSlide = ({
  step_index,
  step_total,
  step_name,
  step_en,
  step_description,
  text,
  visual_hint,
  mood,
}: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 100 } });

  const isOverview = step_index === null;
  const StepIcon = getStepIcon(step_name);
  const sceneMatch = pickScene(visual_hint, step_name);

  const iconPop = spring({
    frame: frame - 5,
    fps,
    config: { damping: 12, stiffness: 120 },
  });

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1500,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Step progress bar */}
        {!isOverview && step_total > 0 && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {Array.from({ length: step_total }).map((_, i) => {
              const isActive = i + 1 === step_index;
              const isPast = step_index !== null && i + 1 < step_index;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 2,
                    background: isActive
                      ? theme.text.accent
                      : isPast
                        ? `${theme.text.accent}60`
                        : "#222",
                    boxShadow: isActive
                      ? `0 0 12px ${theme.text.accent}60`
                      : "none",
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Header: icon + step name */}
        <div
          style={{
            display: "flex",
            gap: 24,
            alignItems: "center",
            opacity: pop,
            transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
          }}
        >
          {/* Step icon */}
          {StepIcon && !isOverview && (
            <div
              style={{
                flexShrink: 0,
                width: 72,
                height: 72,
                borderRadius: 18,
                background: `${theme.text.accent}10`,
                border: `2px solid ${theme.text.accent}30`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: iconPop,
                transform: `scale(${interpolate(iconPop, [0, 1], [0.6, 1])})`,
              }}
            >
              <StepIcon size={40} color={theme.text.accent} />
            </div>
          )}

          {/* Step label */}
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            {!isOverview && (
              <span
                style={{
                  fontSize: 18,
                  color: theme.text.accent,
                  fontWeight: 700,
                  fontFamily: theme.font.code,
                  letterSpacing: 2,
                }}
              >
                {step_index}/{step_total}
              </span>
            )}
            <span
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: theme.text.primary,
                lineHeight: 1.1,
              }}
            >
              {step_name ?? "流程"}
            </span>
            {step_en && (
              <span
                style={{
                  fontSize: 24,
                  color: `${theme.text.accent}80`,
                  fontFamily: theme.font.code,
                }}
              >
                {step_en}
              </span>
            )}
          </div>
        </div>

        {/* SVG visual scene — the main content area */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 380,
            opacity: interpolate(frame, [8, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {sceneMatch ? (
            <sceneMatch.Scene width={1400} height={380} {...sceneMatch.props} />
          ) : (
            /* Fallback: large icon if no scene matched */
            StepIcon ? (
              <div
                style={{
                  opacity: 0.15,
                  transform: `scale(${interpolate(frame, [10, 40], [0.8, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })})`,
                }}
              >
                <StepIcon size={280} color={theme.text.accent} />
              </div>
            ) : null
          )}
        </div>
      </div>
    </SlideLayout>
  );
};
