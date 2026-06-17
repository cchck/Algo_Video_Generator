export const theme = {
  bg: {
    primary: "#000000",
    card: "#111111",
    cardBorder: "#333333",
  },
  text: {
    primary: "#ffffff",
    secondary: "#888888",
    accent: "#FFD700",
    highlight: "#FF4444",
    green: "#4ade80",
    blue: "#60a5fa",
  },
  tag: {
    easy: "#4ade80",
    medium: "#FFD700",
    hard: "#FF4444",
  },
  code: {
    bg: "#0a0a0a",
    highlight: "rgba(255, 215, 0, 0.12)",
    highlightBorder: "#FFD700",
  },
  font: {
    title: "Noto Sans SC, sans-serif",
    body: "Noto Sans SC, sans-serif",
    code: "JetBrains Mono, Fira Code, monospace",
  },
  fontSize: {
    xs: 18,
    sm: 22,
    md: 28,
    lg: 40,
    xl: 56,
    xxl: 72,
  },
} as const;

export type Theme = typeof theme;

export type Mood =
  | "neutral"
  | "intro"
  | "highlight"
  | "focus"
  | "versus"
  | "victory";

export interface MoodConfig {
  gridColor: string;
  gridOpacity: number;
  orb1Color: string;
  orb2Color: string;
  orbScale: number;
  vignetteColor: string;
  vignetteStrength: number;
  particleColor: string;
  particleCount: number;
  particleSpeed: number;
  /** Subtle full-screen ambient color overlay */
  ambientColor: string;
}

export const MOOD_CONFIGS: Record<Mood, MoodConfig> = {
  neutral: {
    gridColor: "rgba(255,215,0,0.07)",
    gridOpacity: 1,
    orb1Color: "rgba(255,215,0,0.06)",
    orb2Color: "rgba(255,215,0,0.04)",
    orbScale: 1,
    vignetteColor: "rgba(0,0,0,0.35)",
    vignetteStrength: 1,
    particleColor: "rgba(255,215,0,0.15)",
    particleCount: 3,
    particleSpeed: 0.5,
    ambientColor: "transparent",
  },
  intro: {
    gridColor: "rgba(255,215,0,0.12)",
    gridOpacity: 1.2,
    orb1Color: "rgba(255,215,0,0.18)",
    orb2Color: "rgba(255,180,0,0.12)",
    orbScale: 1.6,
    vignetteColor: "rgba(30,20,0,0.3)",
    vignetteStrength: 0.9,
    particleColor: "rgba(255,215,0,0.35)",
    particleCount: 12,
    particleSpeed: 0.6,
    ambientColor: "rgba(255,200,0,0.03)",
  },
  highlight: {
    gridColor: "rgba(255,180,0,0.12)",
    gridOpacity: 1.3,
    orb1Color: "rgba(255,200,0,0.20)",
    orb2Color: "rgba(255,140,0,0.14)",
    orbScale: 1.5,
    vignetteColor: "rgba(50,25,0,0.35)",
    vignetteStrength: 1.1,
    particleColor: "rgba(255,200,0,0.4)",
    particleCount: 14,
    particleSpeed: 0.9,
    ambientColor: "rgba(255,180,0,0.04)",
  },
  focus: {
    gridColor: "rgba(80,140,255,0.08)",
    gridOpacity: 0.8,
    orb1Color: "rgba(96,165,250,0.14)",
    orb2Color: "rgba(60,120,220,0.08)",
    orbScale: 0.9,
    vignetteColor: "rgba(0,0,30,0.55)",
    vignetteStrength: 1.5,
    particleColor: "rgba(96,165,250,0.25)",
    particleCount: 6,
    particleSpeed: 0.3,
    ambientColor: "rgba(40,60,120,0.06)",
  },
  versus: {
    gridColor: "rgba(255,80,80,0.06)",
    gridOpacity: 0.9,
    orb1Color: "rgba(255,68,68,0.16)",
    orb2Color: "rgba(74,222,128,0.16)",
    orbScale: 1.4,
    vignetteColor: "rgba(0,0,0,0.45)",
    vignetteStrength: 1.2,
    particleColor: "rgba(255,200,100,0.25)",
    particleCount: 8,
    particleSpeed: 0.7,
    ambientColor: "rgba(80,30,30,0.04)",
  },
  victory: {
    gridColor: "rgba(74,222,128,0.10)",
    gridOpacity: 1.1,
    orb1Color: "rgba(74,222,128,0.20)",
    orb2Color: "rgba(255,215,0,0.16)",
    orbScale: 1.8,
    vignetteColor: "rgba(0,25,0,0.3)",
    vignetteStrength: 0.8,
    particleColor: "rgba(74,222,128,0.35)",
    particleCount: 16,
    particleSpeed: 1.2,
    ambientColor: "rgba(30,80,30,0.05)",
  },
};

export const SLIDE_MOOD_MAP: Record<string, Mood> = {
  // Algo track
  TitleSlide: "neutral",
  InsightSlide: "highlight",
  WalkthroughSlide: "neutral",
  CodeSlide: "focus",
  ComparisonSlide: "versus",
  SummarySlide: "victory",
  // Concept track
  SceneSlide: "neutral",
  AnalogySlide: "highlight",
  FlowSlide: "focus",
  MechanismSlide: "focus",
  TimelineSlide: "intro",
  IconGridSlide: "victory",
  MascotSlide: "highlight",
};
