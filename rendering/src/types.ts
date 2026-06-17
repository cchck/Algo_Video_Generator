export interface SlideBase {
  index: number;
  type: string;
  voice_over_narrative: [number, number];
  voice_over_text?: string;
  durationInFrames: number;
}

export interface HookBeat {
  text: string;
  visual?: string;
}

export interface HookSlideProps {
  hook_text: string;
  difficulty: string;
  episode: string;
  code_preview?: string;
  beats?: HookBeat[];
}

export interface IntroSlideProps {
  seriesName: string;
  episode: string;
  subtitle: string;
  keyword?: string;
}

export interface ZigzagGrid {
  chars: string;
  numRows: number;
  result: string;
}

export interface TitleSlideProps {
  title: string;
  tags: string[];
  episode?: string;
  problem_text?: string;
  example?: {
    input: string;
    output: string;
  };
  zigzag_grid?: ZigzagGrid;
}

export interface ProblemSlideProps {
  problem_text: string;
  example: {
    input: string;
    output: string;
  };
}

export interface InsightSlideProps {
  heading: string;
  subtext: string;
}

export interface AnimationStep {
  step: number;
  action: string;
  [key: string]: unknown;
}

export interface WalkthroughSlideProps {
  title: string;
  animations: AnimationStep[];
  durationInFrames?: number;
  sentenceOffsets?: number[];
  narrativeStart?: number;
}

export interface CodeHighlight {
  lines: number[];
  label?: string;
}

export interface CodeSlideProps {
  code: string;
  highlights: (number[] | CodeHighlight)[];
}

export interface ComparisonSlideProps {
  left: { label: string; value: string };
  right: { label: string; value: string };
}

export interface SummarySlideProps {
  title: string;
  complexity?: {
    time: string;
    space: string;
  } | null;
  lines?: string[];
}

// ─── Concept track slide types ─────────────────────────────────

export interface SceneBeat {
  text: string;
  visual?: string;
}

export interface SceneSlideProps {
  beats: SceneBeat[];
}

export interface AnalogyMapping {
  concept: string;
  analogy: string;
}

export interface AnalogySlideProps {
  analogy_title: string;
  description?: string;
  mapping: AnalogyMapping[];
  beats: SceneBeat[];
}

export interface FlowSlideProps {
  step_index: number | null;
  step_total: number;
  step_name: string | null;
  step_en: string | null;
  step_description: string | null;
  text: string;
  visual_hint?: string;
}

export interface MechanismSlideProps {
  body: string;
  visual_hint?: string;
}

export interface TimelineEvent {
  year: number;
  month?: number | null;
  event: string;
  significance?: string;
  is_birth?: boolean;
  is_current_frontier?: boolean;
}

export interface TimelineBeat {
  text: string;
  highlighted_year?: number | null;
  visual?: string;
}

export interface TimelineSlideProps {
  events: TimelineEvent[];
  beats: TimelineBeat[];
}

export interface IconGridBeat {
  text: string;
  highlight?: string[];
  visual?: string;
}

export interface IconGridSlideProps {
  products: string[];
  beats: IconGridBeat[];
}

export type MascotPose =
  | "idle"
  | "thinking"
  | "pointing"
  | "lightbulb"
  | "ok"
  | "surprised"
  | "waving";

export interface MascotBeat {
  text: string;
  pose: MascotPose;
  visual?: string;
}

export interface MascotSlideProps {
  beats: MascotBeat[];
}

export type SlideProps =
  | HookSlideProps
  | IntroSlideProps
  | TitleSlideProps
  | ProblemSlideProps
  | InsightSlideProps
  | WalkthroughSlideProps
  | CodeSlideProps
  | ComparisonSlideProps
  | SummarySlideProps
  | SceneSlideProps
  | AnalogySlideProps
  | FlowSlideProps
  | MechanismSlideProps
  | TimelineSlideProps
  | IconGridSlideProps
  | MascotSlideProps;

export interface SentenceTimestamp {
  sentence: string;
  start: number;
  end: number;
}

export interface SlideData extends SlideBase {
  props: SlideProps;
  subtitles?: string[];
  sentenceTimestamps?: SentenceTimestamp[];
}

export interface VideoData {
  title: string;
  problem: {
    id: string;
    difficulty: string;
    tags: string[];
  };
  slides: SlideData[];
  audioFiles: string[];
}
