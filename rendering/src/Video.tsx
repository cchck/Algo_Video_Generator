import { AbsoluteFill, Sequence, Audio, staticFile } from "remotion";
import "./fonts"; // Ensure Google Fonts are loaded before rendering
import { HookSlide } from "./components/HookSlide";
import { IntroSlide } from "./components/IntroSlide";
import { TitleSlide } from "./components/TitleSlide";
import { ProblemSlide } from "./components/ProblemSlide";
import { InsightSlide } from "./components/InsightSlide";
import { WalkthroughSlide } from "./components/WalkthroughSlide";
import { CodeSlide } from "./components/CodeSlide";
import { ComparisonSlide } from "./components/ComparisonSlide";
import { SummarySlide } from "./components/SummarySlide";
import { SceneSlide } from "./components/SceneSlide";
import { AnalogySlide } from "./components/AnalogySlide";
import { FlowSlide } from "./components/FlowSlide";
import { MechanismSlide } from "./components/MechanismSlide";
import { TimelineSlide } from "./components/TimelineSlide";
import { IconGridSlide } from "./components/IconGridSlide";
import { MascotSlide } from "./components/MascotSlide";
import { SubtitleBar, computeSentenceOffsets } from "./components/SubtitleBar";
import type { SentenceTimestamp } from "./types";
import { SlideTransition } from "./components/SlideTransition";
import { WalkingCharacter } from "./components/WalkingCharacter";
import type { SlideData, VideoData } from "./types";
import { SLIDE_MOOD_MAP } from "./theme";

const slideComponents: Record<string, React.FC<any>> = {
  HookSlide,
  IntroSlide,
  TitleSlide,
  ProblemSlide,
  InsightSlide,
  WalkthroughSlide,
  CodeSlide,
  ComparisonSlide,
  SummarySlide,
  // Concept track
  SceneSlide,
  AnalogySlide,
  FlowSlide,
  MechanismSlide,
  TimelineSlide,
  IconGridSlide,
  MascotSlide,
};

export const AlgoVideo = ({ data }: { data: VideoData }) => {
  const slideOffsets: number[] = [];
  let offset = 0;
  for (const slide of data.slides) {
    slideOffsets.push(offset);
    offset += slide.durationInFrames;
  }
  const totalFrames = offset;

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      {data.slides.map((slide: SlideData, i: number) => {
        const Component = slideComponents[slide.type];
        if (!Component) return null;

        const mood = SLIDE_MOOD_MAP[slide.type];
        let extraProps: Record<string, unknown> = mood ? { mood } : {};
        const TIMING_AWARE = new Set([
          "WalkthroughSlide",
          "CodeSlide",
          "SceneSlide",
          "AnalogySlide",
          "TimelineSlide",
          "IconGridSlide",
          "MascotSlide",
        ]);
        if (TIMING_AWARE.has(slide.type) && slide.subtitles) {
          const ts = slide.sentenceTimestamps;
          const offsets =
            ts && ts.length === slide.subtitles.length
              ? ts.map((t: SentenceTimestamp) => Math.round(t.start * 30))
              : computeSentenceOffsets(slide.subtitles, slide.durationInFrames);
          extraProps = {
            ...extraProps,
            durationInFrames: slide.durationInFrames,
            sentenceOffsets: offsets,
            narrativeStart: slide.voice_over_narrative[0],
          };
        }

        return (
          <Sequence
            key={i}
            from={slideOffsets[i]}
            durationInFrames={slide.durationInFrames}
            name={`${slide.type}-${slide.index}`}
          >
            <SlideTransition durationInFrames={slide.durationInFrames}>
              <Component {...slide.props} {...extraProps} />
            </SlideTransition>
          </Sequence>
        );
      })}

      {data.slides.map((slide: SlideData, i: number) => {
        const subs = slide.subtitles;
        if (!subs || subs.length === 0) return null;
        return (
          <Sequence
            key={`sub-${i}`}
            from={slideOffsets[i]}
            durationInFrames={slide.durationInFrames}
          >
            <SubtitleBar
              sentences={subs}
              totalFrames={slide.durationInFrames}
              timestamps={slide.sentenceTimestamps}
            />
          </Sequence>
        );
      })}

      {data.audioFiles.map((audioFile, i) => {
        if (i >= data.slides.length) return null;
        return (
          <Sequence
            key={`audio-${i}`}
            from={slideOffsets[i]}
            durationInFrames={data.slides[i].durationInFrames}
          >
            <Audio src={staticFile(audioFile)} />
          </Sequence>
        );
      })}

      <AbsoluteFill style={{ pointerEvents: "none", zIndex: 10 }}>
        <WalkingCharacter totalFrames={totalFrames} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
