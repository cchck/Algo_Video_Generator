/**
 * SVG scene compositions for concept video slides.
 *
 * Each scene is a full-width animated illustration driven by Remotion's
 * useCurrentFrame(). No text narration — only short labels inside the
 * illustration itself (e.g. step names, arrow labels).
 */

import React from "react";
import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { theme } from "../theme";

interface SceneProps {
  width?: number;
  height?: number;
}

// ─── Document → Cards (chunking) ─────────────────────────────

export const SceneDocToCards = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const docSlide = interpolate(frame, [0, 30], [0, -120], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scissorPop = spring({ frame: frame - 15, fps, config: { damping: 10 } });
  const cards = [0, 1, 2, 3, 4];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Document on the left */}
      <g transform={`translate(${100 + docSlide}, 60)`}>
        <rect width={180} height={260} rx={8} fill={`${theme.text.accent}12`} stroke={theme.text.accent} strokeWidth={2} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={20} y={30 + i * 28} width={140 - (i % 3) * 30} height={8} rx={4} fill={`${theme.text.accent}30`} />
        ))}
        <text x={90} y={20} textAnchor="middle" fill={theme.text.secondary} fontSize={14} fontFamily={theme.font.body}>
          文档
        </text>
      </g>

      {/* Scissors in the middle */}
      <g
        transform={`translate(350, 180)`}
        opacity={scissorPop}
        style={{ transformOrigin: "350px 180px" }}
      >
        <circle r={32} fill={`${theme.text.accent}15`} stroke={theme.text.accent} strokeWidth={2} />
        <text textAnchor="middle" dy={6} fill={theme.text.accent} fontSize={28}>✂</text>
      </g>

      {/* Arrow */}
      <line x1={400} y1={190} x2={480} y2={190} stroke={theme.text.accent} strokeWidth={2} opacity={scissorPop} markerEnd="url(#arrowScene)" />

      {/* Cards spreading out */}
      {cards.map((i) => {
        const delay = 25 + i * 6;
        const cardPop = spring({ frame: frame - delay, fps, config: { damping: 12 } });
        const x = 520 + (i % 3) * 140;
        const y = 50 + Math.floor(i / 3) * 170;
        const rotation = interpolate(cardPop, [0, 1], [15, 0]);

        return (
          <g key={i} transform={`translate(${x}, ${y})`} opacity={cardPop}>
            <g transform={`rotate(${rotation})`}>
              <rect width={120} height={140} rx={8} fill={`${theme.text.accent}10`} stroke={theme.text.accent} strokeWidth={1.5} />
              {[0, 1, 2].map((j) => (
                <rect key={j} x={14} y={20 + j * 22} width={92 - j * 20} height={6} rx={3} fill={`${theme.text.accent}25`} />
              ))}
              <text x={60} y={110} textAnchor="middle" fill={theme.text.secondary} fontSize={12} fontFamily={theme.font.code}>
                chunk {i + 1}
              </text>
            </g>
          </g>
        );
      })}

      <defs>
        <marker id="arrowScene" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0 0l7 3-7 3z" fill={theme.text.accent} />
        </marker>
      </defs>
    </svg>
  );
};

// ─── Vector Space (embedding) ────────────────────────────────

export const SceneVectorSpace = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const points = [
    { x: 300, y: 100, group: 0 },
    { x: 340, y: 130, group: 0 },
    { x: 280, y: 140, group: 0 },
    { x: 700, y: 80, group: 1 },
    { x: 740, y: 120, group: 1 },
    { x: 680, y: 110, group: 1 },
    { x: 500, y: 280, group: 2 },
    { x: 540, y: 310, group: 2 },
    { x: 520, y: 250, group: 2 },
  ];

  const groupColors = [theme.text.accent, theme.text.green, theme.text.blue];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Axes */}
      <line x1={100} y1={360} x2={1100} y2={360} stroke={`${theme.text.secondary}40`} strokeWidth={1} />
      <line x1={100} y1={360} x2={100} y2={40} stroke={`${theme.text.secondary}40`} strokeWidth={1} />

      {/* Grid lines */}
      {[0, 1, 2, 3].map((i) => (
        <React.Fragment key={i}>
          <line x1={100} y1={360 - i * 80} x2={1100} y2={360 - i * 80} stroke={`${theme.text.secondary}15`} strokeWidth={1} />
          <line x1={100 + i * 250} y1={40} x2={100 + i * 250} y2={360} stroke={`${theme.text.secondary}15`} strokeWidth={1} />
        </React.Fragment>
      ))}

      {/* Cluster circles */}
      {[
        { cx: 310, cy: 120, group: 0 },
        { cx: 710, cy: 100, group: 1 },
        { cx: 520, cy: 280, group: 2 },
      ].map((c, i) => {
        const pulseFade = interpolate(frame, [20 + i * 10, 40 + i * 10], [0, 0.12], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <circle
            key={i}
            cx={c.cx}
            cy={c.cy}
            r={80}
            fill={groupColors[c.group]}
            opacity={pulseFade}
          />
        );
      })}

      {/* Points flying in */}
      {points.map((p, i) => {
        const pop = spring({ frame: frame - 8 - i * 3, fps, config: { damping: 10 } });
        const startY = -30;
        const y = interpolate(pop, [0, 1], [startY, p.y]);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={y}
            r={8}
            fill={groupColors[p.group]}
            opacity={pop * 0.9}
          />
        );
      })}

      {/* Labels */}
      <text x={310} y={200} textAnchor="middle" fill={groupColors[0]} fontSize={14} fontFamily={theme.font.code}
        opacity={interpolate(frame, [40, 55], [0, 0.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
        相似内容
      </text>
      <text x={710} y={180} textAnchor="middle" fill={groupColors[1]} fontSize={14} fontFamily={theme.font.code}
        opacity={interpolate(frame, [50, 65], [0, 0.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
        相似内容
      </text>
    </svg>
  );
};

// ─── Database (storage) ──────────────────────────────────────

export const SceneDatabase = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dbPop = spring({ frame: frame - 5, fps, config: { damping: 12 } });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Cards on the left */}
      {[0, 1, 2].map((i) => {
        const pop = spring({ frame: frame - i * 5, fps, config: { damping: 14 } });
        const x = 120;
        const y = 80 + i * 110;
        const flyX = interpolate(frame, [20 + i * 8, 45 + i * 8], [x, 500], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const flyOpacity = interpolate(frame, [40 + i * 8, 50 + i * 8], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <g key={i} opacity={frame < 20 + i * 8 ? pop : flyOpacity}>
            <rect x={flyX} y={y} width={100} height={80} rx={6} fill={`${theme.text.accent}12`} stroke={theme.text.accent} strokeWidth={1.5} />
            <rect x={flyX + 12} y={y + 16} width={76} height={5} rx={2.5} fill={`${theme.text.accent}30`} />
            <rect x={flyX + 12} y={y + 28} width={50} height={5} rx={2.5} fill={`${theme.text.accent}20`} />
          </g>
        );
      })}

      {/* Arrow */}
      <line x1={380} y1={200} x2={520} y2={200} stroke={theme.text.accent} strokeWidth={2}
        opacity={interpolate(frame, [15, 25], [0, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        markerEnd="url(#arrowScene)" />

      {/* Database cylinder */}
      <g transform={`translate(600, 80)`} opacity={dbPop}>
        <ellipse cx={200} cy={30} rx={160} ry={30} fill={`${theme.text.accent}08`} stroke={theme.text.accent} strokeWidth={2} />
        <rect x={40} y={30} width={320} height={220} fill={`${theme.text.accent}06`} stroke={theme.text.accent} strokeWidth={2} />
        <ellipse cx={200} cy={250} rx={160} ry={30} fill={`${theme.text.accent}08`} stroke={theme.text.accent} strokeWidth={2} />
        <ellipse cx={200} cy={140} rx={160} ry={30} fill="none" stroke={theme.text.accent} strokeWidth={1} opacity={0.3} />

        {/* Rows inside */}
        {[0, 1, 2, 3].map((i) => {
          const rowPop = spring({ frame: frame - 35 - i * 6, fps, config: { damping: 10 } });
          return (
            <g key={i} opacity={rowPop}>
              <rect x={80} y={70 + i * 40} width={240} height={20} rx={4} fill={`${theme.text.accent}15`} />
              <circle cx={100} cy={80 + i * 40} r={4} fill={theme.text.accent} opacity={0.6} />
            </g>
          );
        })}

        <text x={200} y={290} textAnchor="middle" fill={theme.text.secondary} fontSize={16} fontFamily={theme.font.code}>
          向量数据库
        </text>
      </g>
    </svg>
  );
};

// ─── Search / Retrieval ──────────────────────────────────────

export const SceneSearch = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const queryPop = spring({ frame, fps, config: { damping: 12 } });
  const scanLine = interpolate(frame, [15, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const results = [
    { x: 700, y: 80, hit: true },
    { x: 850, y: 160, hit: true },
    { x: 780, y: 280, hit: true },
    { x: 950, y: 120, hit: false },
    { x: 900, y: 300, hit: false },
    { x: 1050, y: 200, hit: false },
  ];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Query on the left */}
      <g transform="translate(80, 140)" opacity={queryPop}>
        <rect width={220} height={100} rx={12} fill={`${theme.text.blue}12`} stroke={theme.text.blue} strokeWidth={2} />
        <text x={110} y={40} textAnchor="middle" fill={theme.text.blue} fontSize={16} fontFamily={theme.font.body}>
          用户问题
        </text>
        <text x={110} y={70} textAnchor="middle" fill={theme.text.blue} fontSize={24}>?</text>
      </g>

      {/* Scanning beam */}
      <line
        x1={320}
        y1={190}
        x2={interpolate(scanLine, [0, 1], [320, 650])}
        y2={190}
        stroke={theme.text.accent}
        strokeWidth={3}
        opacity={interpolate(scanLine, [0, 0.1, 0.9, 1], [0, 0.8, 0.8, 0])}
        strokeDasharray="8 4"
      />

      {/* Search icon on beam */}
      <circle
        cx={interpolate(scanLine, [0, 1], [320, 650])}
        cy={190}
        r={16}
        fill={theme.text.accent}
        opacity={interpolate(scanLine, [0, 0.05, 0.9, 1], [0, 0.8, 0.8, 0])}
      />

      {/* Result cards */}
      {results.map((r, i) => {
        const hitDelay = r.hit ? 40 + i * 5 : 60;
        const pop = spring({ frame: frame - hitDelay, fps, config: { damping: 10 } });
        const glowColor = r.hit ? theme.text.green : theme.text.secondary;

        return (
          <g key={i} opacity={pop}>
            <rect
              x={r.x}
              y={r.y}
              width={100}
              height={70}
              rx={8}
              fill={r.hit ? `${theme.text.green}12` : `${theme.text.secondary}08`}
              stroke={r.hit ? theme.text.green : `${theme.text.secondary}30`}
              strokeWidth={r.hit ? 2 : 1}
            />
            {r.hit && (
              <circle cx={r.x + 80} cy={r.y + 15} r={8} fill={theme.text.green} opacity={0.8}>
                {/* Pulse effect via scale trick */}
              </circle>
            )}
            <rect x={r.x + 12} y={r.y + 20} width={76} height={5} rx={2.5} fill={`${glowColor}30`} />
            <rect x={r.x + 12} y={r.y + 32} width={50} height={5} rx={2.5} fill={`${glowColor}20`} />
          </g>
        );
      })}
    </svg>
  );
};

// ─── Generate (prompt → answer) ──────────────────────────────

export const SceneGenerate = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardsFade = spring({ frame, fps, config: { damping: 14 } });
  const plusFade = spring({ frame: frame - 15, fps, config: { damping: 10 } });
  const promptFade = spring({ frame: frame - 25, fps, config: { damping: 10 } });
  const answerFade = spring({ frame: frame - 40, fps, config: { damping: 12 } });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Retrieved cards */}
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={cardsFade} transform={`translate(${60 + i * 120}, ${100 + i * 30})`}>
          <rect width={100} height={70} rx={6} fill={`${theme.text.green}12`} stroke={theme.text.green} strokeWidth={1.5} />
          <rect x={10} y={15} width={80} height={5} rx={2.5} fill={`${theme.text.green}30`} />
          <rect x={10} y={26} width={55} height={5} rx={2.5} fill={`${theme.text.green}20`} />
        </g>
      ))}

      {/* Plus sign */}
      <g opacity={plusFade}>
        <text x={430} y={200} textAnchor="middle" fill={theme.text.accent} fontSize={40} fontWeight="bold">+</text>
      </g>

      {/* Question box */}
      <g transform="translate(470, 140)" opacity={plusFade}>
        <rect width={120} height={70} rx={8} fill={`${theme.text.blue}12`} stroke={theme.text.blue} strokeWidth={1.5} />
        <text x={60} y={42} textAnchor="middle" fill={theme.text.blue} fontSize={28}>?</text>
      </g>

      {/* Arrow to prompt */}
      <line x1={610} y1={185} x2={670} y2={185} stroke={theme.text.accent} strokeWidth={2} opacity={promptFade} markerEnd="url(#arrowScene)" />

      {/* Prompt box */}
      <g transform="translate(690, 110)" opacity={promptFade}>
        <rect width={160} height={150} rx={12} fill={`${theme.text.accent}08`} stroke={theme.text.accent} strokeWidth={2} />
        <text x={80} y={30} textAnchor="middle" fill={theme.text.accent} fontSize={14} fontFamily={theme.font.code}>prompt</text>
        {[0, 1, 2, 3, 4].map((j) => (
          <rect key={j} x={16} y={48 + j * 18} width={128 - (j % 2) * 30} height={6} rx={3} fill={`${theme.text.accent}20`} />
        ))}
      </g>

      {/* Arrow to answer */}
      <line x1={870} y1={185} x2={930} y2={185} stroke={theme.text.accent} strokeWidth={2} opacity={answerFade} markerEnd="url(#arrowScene)" />

      {/* AI answer */}
      <g transform="translate(950, 120)" opacity={answerFade}>
        <rect width={200} height={140} rx={12} fill={`${theme.text.green}10`} stroke={theme.text.green} strokeWidth={2} />
        <text x={100} y={30} textAnchor="middle" fill={theme.text.green} fontSize={14} fontFamily={theme.font.code}>AI 回答</text>
        {[0, 1, 2, 3].map((j) => (
          <rect key={j} x={16} y={48 + j * 20} width={168 - (j % 3) * 25} height={6} rx={3} fill={`${theme.text.green}25`} />
        ))}
        {/* Source citation */}
        <rect x={16} y={115} width={80} height={14} rx={4} fill={`${theme.text.blue}15`} />
        <text x={56} y={126} textAnchor="middle" fill={theme.text.blue} fontSize={9} fontFamily={theme.font.code}>[来源 p.3]</text>
      </g>

      <defs>
        <marker id="arrowScene" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0 0l7 3-7 3z" fill={theme.text.accent} />
        </marker>
      </defs>
    </svg>
  );
};

// ─── Comparison (left vs right) ──────────────────────────────

export const SceneComparison = ({
  width = 1200,
  height = 400,
  leftLabel = "Without",
  rightLabel = "With",
  leftColor,
  rightColor,
}: SceneProps & { leftLabel?: string; rightLabel?: string; leftColor?: string; rightColor?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lc = leftColor ?? theme.text.highlight;
  const rc = rightColor ?? theme.text.green;

  const leftPop = spring({ frame, fps, config: { damping: 12 } });
  const rightPop = spring({ frame: frame - 15, fps, config: { damping: 12 } });
  const vsFade = interpolate(frame, [10, 25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Left panel */}
      <g opacity={leftPop}>
        <rect x={60} y={40} width={480} height={310} rx={16} fill={`${lc}06`} stroke={`${lc}40`} strokeWidth={2} />
        <text x={300} y={80} textAnchor="middle" fill={lc} fontSize={20} fontWeight="bold" fontFamily={theme.font.body}>
          {leftLabel}
        </text>
        {/* X marks */}
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${160 + i * 100}, 160)`}>
            <circle r={24} fill={`${lc}15`} stroke={lc} strokeWidth={1.5} />
            <text textAnchor="middle" dy={7} fill={lc} fontSize={24}>✗</text>
          </g>
        ))}
        <rect x={140} y={240} width={280} height={40} rx={8} fill={`${lc}08`} />
        <rect x={160} y={252} width={200} height={6} rx={3} fill={`${lc}20`} />
        <rect x={160} y={264} width={120} height={6} rx={3} fill={`${lc}15`} />
      </g>

      {/* VS divider */}
      <g opacity={vsFade}>
        <line x1={600} y1={60} x2={600} y2={340} stroke={`${theme.text.secondary}30`} strokeWidth={1} strokeDasharray="6 4" />
        <circle cx={600} cy={200} r={24} fill={theme.bg.card} stroke={theme.text.accent} strokeWidth={2} />
        <text x={600} y={206} textAnchor="middle" fill={theme.text.accent} fontSize={14} fontWeight="bold">VS</text>
      </g>

      {/* Right panel */}
      <g opacity={rightPop}>
        <rect x={660} y={40} width={480} height={310} rx={16} fill={`${rc}06`} stroke={`${rc}40`} strokeWidth={2} />
        <text x={900} y={80} textAnchor="middle" fill={rc} fontSize={20} fontWeight="bold" fontFamily={theme.font.body}>
          {rightLabel}
        </text>
        {/* Check marks */}
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${760 + i * 100}, 160)`}>
            <circle r={24} fill={`${rc}15`} stroke={rc} strokeWidth={1.5} />
            <text textAnchor="middle" dy={7} fill={rc} fontSize={24}>✓</text>
          </g>
        ))}
        <rect x={740} y={240} width={280} height={40} rx={8} fill={`${rc}08`} />
        <rect x={760} y={252} width={200} height={6} rx={3} fill={`${rc}25`} />
        <rect x={760} y={264} width={160} height={6} rx={3} fill={`${rc}20`} />
      </g>
    </svg>
  );
};

// ─── Book → Open Book (closed vs open exam) ──────────────────

export const SceneBookExam = ({ width = 1200, height = 400 }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const closedPop = spring({ frame, fps, config: { damping: 12 } });
  const openPop = spring({ frame: frame - 20, fps, config: { damping: 12 } });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Closed book side */}
      <g opacity={closedPop} transform="translate(100, 60)">
        <rect width={400} height={280} rx={16} fill={`${theme.text.highlight}06`} stroke={`${theme.text.highlight}40`} strokeWidth={2} />
        <text x={200} y={40} textAnchor="middle" fill={theme.text.highlight} fontSize={18} fontWeight="bold">闭卷</text>
        {/* Stressed student icon */}
        <circle cx={200} cy={130} r={40} fill={`${theme.text.highlight}12`} stroke={theme.text.highlight} strokeWidth={2} />
        <text x={200} y={138} textAnchor="middle" fontSize={36}>😰</text>
        {/* Empty desk */}
        <rect x={80} y={200} width={240} height={50} rx={4} fill={`${theme.text.secondary}10`} stroke={`${theme.text.secondary}30`} strokeWidth={1} />
        <text x={200} y={232} textAnchor="middle" fill={theme.text.secondary} fontSize={14}>空桌子</text>
      </g>

      {/* Arrow */}
      <g opacity={openPop}>
        <line x1={540} y1={200} x2={620} y2={200} stroke={theme.text.accent} strokeWidth={2} markerEnd="url(#arrowScene)" />
      </g>

      {/* Open book side */}
      <g opacity={openPop} transform="translate(660, 60)">
        <rect width={400} height={280} rx={16} fill={`${theme.text.green}06`} stroke={`${theme.text.green}40`} strokeWidth={2} />
        <text x={200} y={40} textAnchor="middle" fill={theme.text.green} fontSize={18} fontWeight="bold">开卷</text>
        {/* Happy student icon */}
        <circle cx={200} cy={130} r={40} fill={`${theme.text.green}12`} stroke={theme.text.green} strokeWidth={2} />
        <text x={200} y={138} textAnchor="middle" fontSize={36}>😊</text>
        {/* Desk with books */}
        <rect x={80} y={200} width={240} height={50} rx={4} fill={`${theme.text.green}10`} stroke={`${theme.text.green}30`} strokeWidth={1} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={100 + i * 60} y={190} width={40} height={55} rx={3} fill={`${theme.text.accent}15`} stroke={theme.text.accent} strokeWidth={1} />
        ))}
      </g>

      <defs>
        <marker id="arrowScene" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0 0l7 3-7 3z" fill={theme.text.accent} />
        </marker>
      </defs>
    </svg>
  );
};

// ─── Flow Pipeline (5-step overview) ─────────────────────────

export const SceneFlowPipeline = ({
  width = 1200,
  height = 400,
  steps = ["切书", "建索引", "存向量库", "检索", "生成"],
  activeStep,
}: SceneProps & { steps?: string[]; activeStep?: number | null }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stepW = 160;
  const gap = 40;
  const totalW = steps.length * stepW + (steps.length - 1) * gap;
  const startX = (width - totalW) / 2;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {steps.map((step, i) => {
        const delay = 5 + i * 8;
        const pop = spring({ frame: frame - delay, fps, config: { damping: 12 } });
        const x = startX + i * (stepW + gap);
        const y = 120;
        const isActive = activeStep === i + 1;
        const isPast = activeStep !== null && activeStep !== undefined && i + 1 < activeStep;
        const color = isActive ? theme.text.accent : isPast ? `${theme.text.accent}80` : `${theme.text.secondary}60`;

        return (
          <React.Fragment key={i}>
            <g opacity={pop}>
              <rect
                x={x}
                y={y}
                width={stepW}
                height={stepW}
                rx={20}
                fill={isActive ? `${theme.text.accent}12` : `${theme.text.secondary}08`}
                stroke={color}
                strokeWidth={isActive ? 3 : 1.5}
              />
              <text
                x={x + stepW / 2}
                y={y + stepW / 2 - 10}
                textAnchor="middle"
                fill={color}
                fontSize={36}
                fontWeight="bold"
                fontFamily={theme.font.body}
              >
                {i + 1}
              </text>
              <text
                x={x + stepW / 2}
                y={y + stepW / 2 + 25}
                textAnchor="middle"
                fill={isActive ? theme.text.primary : theme.text.secondary}
                fontSize={18}
                fontWeight={isActive ? "bold" : "normal"}
                fontFamily={theme.font.body}
              >
                {step}
              </text>
            </g>

            {/* Arrow between steps */}
            {i < steps.length - 1 && (
              <line
                x1={x + stepW + 4}
                y1={y + stepW / 2}
                x2={x + stepW + gap - 4}
                y2={y + stepW / 2}
                stroke={color}
                strokeWidth={2}
                opacity={pop * 0.6}
                markerEnd="url(#arrowScene)"
              />
            )}
          </React.Fragment>
        );
      })}

      <defs>
        <marker id="arrowScene" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0 0l7 3-7 3z" fill={theme.text.accent} />
        </marker>
      </defs>
    </svg>
  );
};

// ─── Scene picker — matches visual_hint keywords to scenes ───

type SceneComponent = React.FC<SceneProps & Record<string, unknown>>;

const SCENE_MATCHERS: Array<{ keywords: string[]; scene: SceneComponent; props?: Record<string, unknown> }> = [
  { keywords: ["切", "切书", "切片", "chunk", "切成"], scene: SceneDocToCards },
  { keywords: ["坐标", "向量", "embedding", "空间", "聚集"], scene: SceneVectorSpace },
  { keywords: ["数据库", "存进", "存储", "索引结构"], scene: SceneDatabase },
  { keywords: ["检索", "搜索", "命中", "找出", "最近"], scene: SceneSearch },
  { keywords: ["生成", "prompt", "综合作答", "拼进", "输出答案"], scene: SceneGenerate },
  { keywords: ["对比", "vs", "差距", "比较", "闭卷", "开卷"], scene: SceneComparison },
  { keywords: ["考试", "闭卷", "开卷", "翻书"], scene: SceneBookExam },
  { keywords: ["五步", "5步", "流程", "串联"], scene: SceneFlowPipeline as SceneComponent },
];

export const pickScene = (
  visualHint: string | undefined,
  stepName: string | null | undefined
): { Scene: SceneComponent; props: Record<string, unknown> } | null => {
  const haystack = `${visualHint ?? ""} ${stepName ?? ""}`.toLowerCase();
  for (const m of SCENE_MATCHERS) {
    if (m.keywords.some((k) => haystack.includes(k))) {
      return { Scene: m.scene, props: m.props ?? {} };
    }
  }
  return null;
};
