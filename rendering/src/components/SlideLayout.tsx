import type { ReactNode } from "react";
import { theme, type Mood } from "../theme";
import { Background } from "./Background";

interface SlideLayoutProps {
  children: ReactNode;
  justify?: "center" | "flex-start" | "space-between";
  mood?: Mood;
}

export const SlideLayout = ({
  children,
  justify = "center",
  mood,
}: SlideLayoutProps) => {
  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: theme.bg.primary,
        display: "flex",
        flexDirection: "column",
        justifyContent: justify,
        alignItems: "center",
        padding: "80px 120px",
        fontFamily: theme.font.body,
        overflow: "hidden",
        position: "relative",
      }}
    >
      <Background mood={mood} />
      <div
        style={{
          position: "absolute",
          top: 28,
          right: 36,
          zIndex: 2,
          fontSize: 14,
          color: "rgba(255,215,0,0.25)",
          fontFamily: theme.font.body,
          fontWeight: 600,
          letterSpacing: 1,
          pointerEvents: "none",
        }}
      >
        拉小米带你学算法
      </div>
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: justify,
          alignItems: "center",
          flex: 1,
          width: "100%",
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const Tag = ({
  text,
  color = theme.text.accent,
}: {
  text: string;
  color?: string;
}) => (
  <div
    style={{
      padding: "6px 16px",
      borderRadius: 20,
      border: `1px solid ${color}`,
      color,
      fontSize: theme.fontSize.xs,
      fontWeight: 500,
    }}
  >
    {text}
  </div>
);
