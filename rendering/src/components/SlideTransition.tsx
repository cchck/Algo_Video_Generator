import type { ReactNode } from "react";
import { useCurrentFrame, interpolate } from "remotion";

interface SlideTransitionProps {
  children: ReactNode;
  durationInFrames: number;
}

const FADE_FRAMES = 6;

export const SlideTransition = ({
  children,
  durationInFrames,
}: SlideTransitionProps) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, FADE_FRAMES], [0, 1], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - FADE_FRAMES, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp" }
  );
  const opacity = Math.min(fadeIn, fadeOut);

  const scaleIn = interpolate(frame, [0, FADE_FRAMES], [0.97, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity,
        transform: `scale(${scaleIn})`,
      }}
    >
      {children}
    </div>
  );
};
