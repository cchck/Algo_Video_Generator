import { useCurrentFrame, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { ProblemSlideProps } from "../types";

export const ProblemSlide = ({ problem_text, example, mood }: ProblemSlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();

  const textOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: "clamp",
  });

  const exampleOpacity = interpolate(frame, [20, 40], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <SlideLayout justify="flex-start" mood={mood}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 48,
          width: "100%",
          marginTop: 40,
        }}
      >
        <div
          style={{
            padding: "8px 20px",
            background: "rgba(96, 165, 250, 0.1)",
            borderRadius: 24,
            border: `1px solid ${theme.text.blue}40`,
            color: theme.text.blue,
            fontSize: theme.fontSize.xs,
            alignSelf: "flex-start",
          }}
        >
          题目描述
        </div>

        <div
          style={{
            fontSize: theme.fontSize.md,
            color: theme.text.primary,
            lineHeight: 1.8,
            opacity: textOpacity,
          }}
        >
          {problem_text}
        </div>

        <div
          style={{
            opacity: exampleOpacity,
            background: theme.code.bg,
            borderRadius: 16,
            padding: "32px 40px",
            border: `1px solid ${theme.bg.cardBorder}`,
          }}
        >
          <div
            style={{
              fontSize: theme.fontSize.sm,
              color: theme.text.secondary,
              marginBottom: 16,
            }}
          >
            示例
          </div>
          <div
            style={{
              fontFamily: theme.font.code,
              fontSize: theme.fontSize.sm,
              color: theme.text.accent,
              lineHeight: 1.8,
            }}
          >
            <div>输入: {example.input}</div>
            <div>输出: {example.output}</div>
          </div>
        </div>
      </div>
    </SlideLayout>
  );
};
