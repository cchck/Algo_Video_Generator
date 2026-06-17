import { Composition } from "remotion";
import { AlgoVideo } from "./Video";
import { ThumbnailComp, type ThumbnailProps } from "./Thumbnail";
import { MascotShowcase } from "./MascotShowcase";
import type { VideoData } from "./types";

const sampleData: VideoData = {
  title: "阶乘末尾零的个数",
  problem: { id: "172", difficulty: "Medium", tags: ["Math"] },
  slides: [
    {
      index: -1,
      type: "HookSlide",
      voice_over_narrative: [-1, -1],
      durationInFrames: 90,
      props: {
        hook_text: "大厂高频题，你能几分钟写出来？",
        difficulty: "Medium",
        episode: "EP.172 | Factorial Trailing Zeroes",
        code_preview:
          "def trailingZeroes(n: int) -> int:\n    count = 0\n    while n >= 5:\n        n //= 5\n        count += n\n    return count",
      },
    },
    {
      index: 0,
      type: "IntroSlide",
      voice_over_narrative: [-1, -1],
      durationInFrames: 210,
      props: {
        seriesName: "拉小米带你学算法",
        episode: "EP.172 | Factorial Trailing Zeroes",
        subtitle: "",
        keyword: "数学",
      },
    },
    {
      index: 1,
      type: "TitleSlide",
      voice_over_narrative: [0, 1],
      durationInFrames: 180,
      props: {
        title: "阶乘末尾零的个数",
        tags: ["Medium", "数学", "字节面试"],
        episode: "EP.172 | Factorial Trailing Zeroes",
        problem_text: "给你一个整数 n，算出 n 的阶乘结果末尾有多少个零。",
        example: { input: "n = 5", output: "1  (5! = 120，末尾1个零)" },
      },
    },
    {
      index: 2,
      type: "InsightSlide",
      voice_over_narrative: [6, 9],
      durationInFrames: 150,
      props: { heading: "尾部有多少个连续的 0？", subtext: "数学 · 数论 · 阶乘" },
    },
    {
      index: 3,
      type: "WalkthroughSlide",
      voice_over_narrative: [10, 12],
      durationInFrames: 240,
      props: {
        title: "用 n = 25 走一遍",
        animations: [
          { step: 1, action: "show_number", value: "25", label: "n = 25" },
          { step: 2, action: "show_equation", equation: "25 ÷ 5 = 5", highlight_result: true },
          { step: 3, action: "show_equation", equation: "5 ÷ 5 = 1", highlight_result: true },
          { step: 4, action: "show_result", value: "6", label: "5 + 1 = 6 个零" },
        ],
      },
    },
    {
      index: 4,
      type: "WalkthroughSlide",
      voice_over_narrative: [13, 15],
      durationInFrames: 300,
      props: {
        title: "数据结构演示",
        animations: [
          {
            step: 1,
            action: "show_tree",
            nodes: [5, 3, 8, 1, 4, null, 9],
            highlight_indices: [0, 2],
            labels: { "0": "root", "2": "target" },
          },
          { step: 2, action: "clear" },
          {
            step: 3,
            action: "show_stack",
            values: [1, 2, 3, 5],
            mode: "stack",
            highlight_index: 3,
            label: "调用栈",
          },
          { step: 4, action: "clear" },
          {
            step: 5,
            action: "show_hashmap",
            entries: [
              { key: "a", value: 1 },
              { key: "b", value: 2 },
              { key: "c", value: 3 },
            ],
            highlight_key: "b",
          },
          { step: 6, action: "clear" },
          {
            step: 7,
            action: "show_grid",
            grid: [
              [1, 0, 1],
              [0, 1, 0],
              [1, 0, 1],
            ],
            highlight_cells: [
              [0, 0],
              [1, 1],
              [2, 2],
            ],
          },
        ],
      },
    },
    {
      index: 5,
      type: "CodeSlide",
      voice_over_narrative: [16, 20],
      durationInFrames: 210,
      props: {
        code: "def trailingZeroes(n: int) -> int:\n    count = 0\n    while n >= 5:\n        n //= 5\n        count += n\n    return count",
        highlights: [
          { lines: [2], label: "计数器初始化" },
          { lines: [3], label: "不断除以5" },
          { lines: [4, 5], label: "累加每层5的个数" },
          { lines: [6], label: "返回总零数" },
        ],
      },
    },
    {
      index: 6,
      type: "ComparisonSlide",
      voice_over_narrative: [21, 23],
      durationInFrames: 150,
      props: {
        left: { label: "暴力法", value: "O(n)" },
        right: { label: "数5法", value: "O(log₅n)" },
      },
    },
    {
      index: 7,
      type: "SummarySlide",
      voice_over_narrative: [24, 27],
      durationInFrames: 150,
      props: {
        title: "数阶乘的零 = 数有多少个5",
        complexity: { time: "O(log n)", space: "O(1)" },
      },
    },
  ],
  audioFiles: [],
};

const sampleThumbnail: ThumbnailProps = {
  title: "阶乘末尾零的个数",
  difficulty: "Medium",
  keyword: "数学 · 数论",
  episode: "EP.172 | Factorial Trailing Zeroes",
  complexity: { time: "O(log n)", space: "O(1)" },
  code_preview:
    "def trailingZeroes(n: int) -> int:\n    count = 0\n    while n >= 5:\n        n //= 5\n        count += n\n    return count",
};

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="AlgoVideo"
        component={AlgoVideo}
        durationInFrames={1200}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ data: sampleData }}
        calculateMetadata={({ props }) => {
          const totalFrames = props.data.slides.reduce(
            (sum: number, s: { durationInFrames: number }) =>
              sum + s.durationInFrames,
            0
          );
          return { durationInFrames: totalFrames || 1200 };
        }}
      />
      <Composition
        id="Thumbnail"
        component={ThumbnailComp}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
        defaultProps={sampleThumbnail}
      />
      <Composition
        id="MascotShowcase"
        component={MascotShowcase}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
