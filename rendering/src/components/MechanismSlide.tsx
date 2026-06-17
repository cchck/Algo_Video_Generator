import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { MechanismSlideProps } from "../types";
import { pickScene, SceneFlowPipeline } from "./VisualScenes";

interface Props extends MechanismSlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

const extractTitle = (body: string): string => {
  const first = body.split(/[。！？\n]/)[0]?.trim() ?? "";
  if (first.length <= 20) return first;
  const m = first.match(/[：:——](.+)/);
  if (m && m[1].length <= 20) return m[1].trim();
  return first.slice(0, 18) + "…";
};

export const MechanismSlide = ({
  body,
  visual_hint,
  mood,
}: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titlePop = spring({ frame, fps, config: { damping: 12, stiffness: 100 } });
  const sceneFade = interpolate(frame, [8, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const title = extractTitle(body);
  const sceneMatch = pickScene(visual_hint, null);

  const isOverviewSlide = /五步|5步|全过程|流程/.test(body + (visual_hint ?? ""));

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1500,
          display: "flex",
          flexDirection: "column",
          gap: 24,
          alignItems: "center",
        }}
      >
        {/* Badge */}
        <span
          style={{
            alignSelf: "flex-start",
            padding: "6px 16px",
            borderRadius: 20,
            border: `1px solid ${theme.text.blue}40`,
            background: `${theme.text.blue}15`,
            color: theme.text.blue,
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: 2,
            opacity: titlePop,
          }}
        >
          细节
        </span>

        {/* Title — one short line */}
        <div
          style={{
            alignSelf: "flex-start",
            fontSize: 48,
            fontWeight: 800,
            color: theme.text.primary,
            lineHeight: 1.2,
            opacity: titlePop,
            transform: `translateY(${interpolate(titlePop, [0, 1], [8, 0])}px)`,
          }}
        >
          {title}
        </div>

        {/* SVG visual — the main content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 400,
            width: "100%",
            opacity: sceneFade,
          }}
        >
          {isOverviewSlide ? (
            <SceneFlowPipeline width={1400} height={400} />
          ) : sceneMatch ? (
            <sceneMatch.Scene width={1400} height={400} {...sceneMatch.props} />
          ) : (
            /* Fallback: decorative element */
            <div
              style={{
                width: 300,
                height: 300,
                borderRadius: "50%",
                border: `3px solid ${theme.text.blue}20`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: 0.3,
              }}
            >
              <div
                style={{
                  width: 200,
                  height: 200,
                  borderRadius: "50%",
                  border: `2px solid ${theme.text.blue}15`,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </SlideLayout>
  );
};
