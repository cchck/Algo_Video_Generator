# algoVideo — AI 驱动的算法 & 概念讲解视频自动生成

全自动视频生产线：从选题 → 脚本 → 分镜 → 配音 → 字幕 → 渲染 → 封面 → 发布文案，一条命令搞定。

两条视频线：
- **Algo track** — LeetCode 算法题讲解（系列名：拉小米带你学算法）
- **Concept track** — AI/CS 概念科普（系列名：拉小米带你学AI）

## 技术栈

| 层 | 技术 |
|---|---|
| 脚本生成 | Claude API (Opus/Sonnet) |
| 分镜设计 | Claude API (Sonnet) → JSON slide 结构 |
| 视频渲染 | [Remotion](https://www.remotion.dev/) (React → MP4) |
| 配音 | MiniMax TTS / Edge TTS |
| 字幕对齐 | faster-whisper (small model) |
| 语言 | Python + TypeScript/React |

## 项目结构

```
algoVideo/
├── main.py                 # Algo track 主入口 & CLI
├── config.py               # 全局配置（API keys, 模型, 品牌名）
├── .env                    # API keys（不入库）
├── .current_job.json       # 当前工作的 track + slug
│
├── algo/                   # Algo track
│   ├── agents/             # 脚本、分镜 Agent
│   ├── prompts/            # Prompt 模板
│   ├── schemas/            # Slide JSON schema
│   ├── tools/              # LeetCode 抓题等工具
│   └── output/             # 每题一个目录 (0001/, 0006/, ...)
│       └── {id}/
│           ├── draft/      # script.md, slides.json, timestamps.json, video_data.json
│           ├── audio/      # slide_001.mp3, slide_002.mp3, ...
│           └── video/      # algo_video.mp4, thumbnail.png
│
├── concept/                # Concept track
│   ├── prompts/            # 研究、脚本、发布文案 Prompt
│   │   └── knowledge/      # 每个概念的知识库 YAML
│   ├── pipeline.py         # Concept track 主入口
│   └── output/             # 每个概念一个目录 (rag/, ...)
│       └── {slug}/
│           ├── draft/      # script.json, slides.json, publish.json, ...
│           ├── audio/      # slide_001.mp3, ...
│           └── video/      # {slug}.mp4, thumbnail.png
│
├── shared/                 # 公共模块
│   ├── timestamp.py        # Whisper 字幕对齐
│   ├── subtitle_generator.py
│   └── tts_*.py            # TTS 引擎
│
└── rendering/              # Remotion 视频渲染
    ├── src/
    │   ├── Video.tsx        # 主视频组合
    │   ├── Thumbnail.tsx    # 封面图组件
    │   ├── theme.ts         # 主题色、字体
    │   └── components/      # 所有 Slide 组件
    │       ├── TitleSlide.tsx
    │       ├── IntroSlide.tsx
    │       ├── HookSlide.tsx
    │       ├── WalkthroughSlide.tsx
    │       ├── CodeSlide.tsx
    │       ├── InsightSlide.tsx
    │       ├── SummarySlide.tsx
    │       ├── FlowSlide.tsx       # Concept: 流程步骤
    │       ├── MechanismSlide.tsx   # Concept: 机制讲解
    │       ├── SceneSlide.tsx       # Concept: 场景对比
    │       ├── AnalogySlide.tsx     # Concept: 类比映射
    │       ├── TimelineSlide.tsx    # Concept: 时间线
    │       ├── IconGridSlide.tsx    # Concept: 产品网格
    │       ├── MascotSlide.tsx      # Concept: 吉祥物对话
    │       ├── Icons.tsx            # SVG 图标库
    │       ├── VisualScenes.tsx     # SVG 场景动画
    │       └── SubtitleBar.tsx      # 字幕条
    └── public/              # Remotion 静态资源

```

## 快速开始

### 1. 环境准备

```bash
# Python 依赖
pip install -r requirements.txt

# Node 依赖（Remotion 渲染）
cd rendering && npm install && cd ..

# 配置 API keys
cp .env.example .env
# 编辑 .env，填入：
#   ANTHROPIC_API_KEY=sk-ant-...
#   DASHSCOPE_API_KEY=...       （MiniMax TTS 用，可选）
#   MINIMAX_VOICE_ID=...        （可选）
```

### 2. 系统依赖

- **Node.js** >= 18
- **Python** >= 3.9
- **ffmpeg**（字幕烧录用）

---

## Algo Track 命令

从 LeetCode 题目到完整视频，完整流程：

```bash
# 一键跑完全部流程（推荐）
python3 main.py all <题号或题目名>
# 例：python3 main.py all 6

# 或者分步执行：
python3 main.py fetch <题号>       # Step 1: 抓题（LeetCode）
python3 main.py script             # Step 2: 生成脚本（Claude Opus）
python3 main.py slides             # Step 3: 设计分镜（Claude Sonnet）
python3 main.py tts                # Step 4: 语音合成（MiniMax / Edge TTS）
python3 main.py timestamps         # Step 4.5: Whisper 字幕对齐
python3 main.py render             # Step 5: Remotion 渲染 + 封面图 + 发布文案
python3 main.py subtitle           # Step 6: 字幕烧录（ffmpeg）
```

### 单 slide 重做

```bash
python3 main.py regen-slide <slide_index>   # 重新设计某一页 slide
python3 main.py regen-audio <slide_index>   # 重新合成某一页配音
```

### 预览

```bash
python3 main.py preview                     # 打开 Remotion Studio 预览
```

---

## Concept Track 命令

AI/CS 概念科普视频，完整流程：

```bash
# 一键跑完全部流程（推荐）
python3 main.py concept all <slug>
# 例：python3 main.py concept all rag

# 或者分步执行：
python3 main.py concept add "<标题>"             # 添加选题到队列
python3 main.py concept list                     # 查看所有选题及状态
python3 main.py concept evaluate "<标题>"        # 快速评估选题可行性（不写文件）
python3 main.py concept new <slug>               # 创建空知识库模板
python3 main.py concept research <slug>          # Claude 生成知识库 YAML
python3 main.py concept script <slug>            # 生成脚本（Claude Opus）
python3 main.py concept slides [slug]            # 设计分镜
python3 main.py concept tts [slug]               # 语音合成
python3 main.py concept timestamps [slug]        # Whisper 字幕对齐
python3 main.py concept render [slug]            # 渲染视频 + 封面图 + 发布文案
```

> `[slug]` 可省略，会自动读取 `.current_job.json` 中的当前 job。

---

## 产出文件

每次渲染完成后，输出目录包含：

| 文件 | 说明 |
|---|---|
| `video/*.mp4` | 最终视频（1920×1080, 30fps） |
| `video/thumbnail.png` | 封面图（1920×1080） |
| `draft/publish.json` | 发布文案（标题、简介、标签） |
| `draft/script.md` | 完整脚本文本 |
| `draft/slides.json` | 分镜结构 |
| `draft/timestamps.json` | 逐句时间戳 |

---

## 配置

编辑 `config.py` 修改：

- `SERIES_NAME` / `CONCEPT_SERIES_NAME` — 系列品牌名
- `SCRIPT_MODEL` — 脚本生成模型（默认 Claude Opus）
- `SLIDE_DESIGN_MODEL` — 分镜设计模型（默认 Claude Sonnet）
- `TTS_ENGINE` — TTS 引擎（minimax / fish_audio / edge_tts）
- `TARGET_SCRIPT_CHARS` — 目标脚本字数
- `MAX_SLIDES` / `MIN_SLIDES` — 分镜页数范围

---

## License

MIT
