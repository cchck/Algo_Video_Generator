/**
 * SVG icon library for concept video slides.
 *
 * Each icon is a React component that accepts size and color props.
 * All icons use a 24x24 viewBox by default; `size` scales the rendered element.
 */

import React from "react";

interface IconProps {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

const Icon = ({
  size = 48,
  color = "#FFD700",
  style,
  children,
  viewBox = "0 0 24 24",
}: IconProps & { children: React.ReactNode; viewBox?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    style={style}
  >
    {children}
  </svg>
);

// ─── Document / File ─────────────────────────────────────────

export const IconDocument = (p: IconProps) => (
  <Icon {...p}>
    <path
      d="M6 2a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6H6z"
      stroke={p.color ?? "#FFD700"}
      strokeWidth={1.5}
      fill={`${p.color ?? "#FFD700"}15`}
    />
    <path d="M14 2v6h6" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} />
    <path d="M8 13h8M8 17h5" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} strokeLinecap="round" />
  </Icon>
);

export const IconDocumentStack = (p: IconProps) => (
  <Icon {...p}>
    <rect x={7} y={4} width={12} height={16} rx={1.5} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}10`} />
    <rect x={5} y={2} width={12} height={16} rx={1.5} stroke={p.color ?? "#FFD700"} strokeWidth={1.2} fill={`${p.color ?? "#FFD700"}08`} />
    <path d="M10 10h6M10 13h4" stroke={p.color ?? "#FFD700"} strokeWidth={1.2} strokeLinecap="round" />
  </Icon>
);

// ─── Scissors / Cut ──────────────────────────────────────────

export const IconScissors = (p: IconProps) => (
  <Icon {...p}>
    <circle cx={6} cy={6} r={3} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill="none" />
    <circle cx={6} cy={18} r={3} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill="none" />
    <path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} strokeLinecap="round" />
  </Icon>
);

// ─── Grid / Cards ────────────────────────────────────────────

export const IconCards = (p: IconProps) => (
  <Icon {...p}>
    <rect x={2} y={3} width={7} height={8} rx={1} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}15`} />
    <rect x={11} y={3} width={7} height={8} rx={1} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}10`} />
    <rect x={2} y={13} width={7} height={8} rx={1} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}10`} />
    <rect x={11} y={13} width={7} height={8} rx={1} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}08`} />
  </Icon>
);

// ─── Coordinate / Vector Space ───────────────────────────────

export const IconVectorSpace = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 21V3M3 21h18" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} strokeLinecap="round" />
    <circle cx={8} cy={8} r={2} fill={p.color ?? "#FFD700"} opacity={0.8} />
    <circle cx={14} cy={12} r={2} fill={p.color ?? "#FFD700"} opacity={0.5} />
    <circle cx={10} cy={16} r={2} fill={p.color ?? "#FFD700"} opacity={0.6} />
    <circle cx={17} cy={7} r={2} fill={p.color ?? "#FFD700"} opacity={0.4} />
    <path d="M8 8l6 4" stroke={p.color ?? "#FFD700"} strokeWidth={0.8} strokeDasharray="2 2" opacity={0.4} />
  </Icon>
);

// ─── Database ────────────────────────────────────────────────

export const IconDatabase = (p: IconProps) => (
  <Icon {...p}>
    <ellipse cx={12} cy={5} rx={8} ry={3} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}15`} />
    <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} />
    <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} />
  </Icon>
);

// ─── Search / Magnifier ──────────────────────────────────────

export const IconSearch = (p: IconProps) => (
  <Icon {...p}>
    <circle cx={11} cy={11} r={7} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}10`} />
    <path d="M21 21l-4.35-4.35" stroke={p.color ?? "#FFD700"} strokeWidth={2} strokeLinecap="round" />
  </Icon>
);

// ─── Brain / AI ──────────────────────────────────────────────

export const IconBrain = (p: IconProps) => (
  <Icon {...p}>
    <path
      d="M12 2C9 2 6.5 4 6.5 7c0 1.5.5 2.8 1.5 3.8-.5 1-1 2.2-1 3.2 0 3 2 5 5 5s5-2 5-5c0-1-.5-2.2-1-3.2 1-1 1.5-2.3 1.5-3.8 0-3-2.5-5-5.5-5z"
      stroke={p.color ?? "#FFD700"}
      strokeWidth={1.5}
      fill={`${p.color ?? "#FFD700"}12`}
    />
    <path d="M12 7v10M9 10h6M9 14h6" stroke={p.color ?? "#FFD700"} strokeWidth={1} strokeLinecap="round" opacity={0.6} />
  </Icon>
);

// ─── Sparkles / Generate ─────────────────────────────────────

export const IconSparkles = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z" fill={p.color ?? "#FFD700"} opacity={0.8} />
    <path d="M19 14l.75 2.75L22.5 17.5l-2.75.75L19 21l-.75-2.75L15.5 17.5l2.75-.75L19 14z" fill={p.color ?? "#FFD700"} opacity={0.5} />
    <path d="M5 17l.5 1.5L7 19l-1.5.5L5 21l-.5-1.5L3 19l1.5-.5L5 17z" fill={p.color ?? "#FFD700"} opacity={0.4} />
  </Icon>
);

// ─── Arrow Right ─────────────────────────────────────────────

export const IconArrowRight = (p: IconProps) => (
  <Icon {...p} viewBox="0 0 32 24">
    <path d="M2 12h24M20 6l6 6-6 6" stroke={p.color ?? "#FFD700"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Icon>
);

// ─── Check / Success ─────────────────────────────────────────

export const IconCheck = (p: IconProps) => (
  <Icon {...p}>
    <circle cx={12} cy={12} r={10} stroke={p.color ?? "#4ade80"} strokeWidth={1.5} fill={`${p.color ?? "#4ade80"}15`} />
    <path d="M8 12l3 3 5-5" stroke={p.color ?? "#4ade80"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Icon>
);

// ─── Cross / Fail ────────────────────────────────────────────

export const IconCross = (p: IconProps) => (
  <Icon {...p}>
    <circle cx={12} cy={12} r={10} stroke={p.color ?? "#FF4444"} strokeWidth={1.5} fill={`${p.color ?? "#FF4444"}15`} />
    <path d="M8 8l8 8M16 8l-8 8" stroke={p.color ?? "#FF4444"} strokeWidth={2} strokeLinecap="round" />
  </Icon>
);

// ─── Lightning / Speed ───────────────────────────────────────

export const IconLightning = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill={p.color ?? "#FFD700"} opacity={0.8} stroke={p.color ?? "#FFD700"} strokeWidth={1} />
  </Icon>
);

// ─── Book / Open Book ────────────────────────────────────────

export const IconBook = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 4c2-1 4.5-1.5 7-1.5S13 3.5 14 4v15c-1-.5-3-1-5-1s-5 .5-7 1.5V4z" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}10`} />
    <path d="M14 4c1-.5 3.5-1.5 5.5-1.5S23 3 24 4v15c-1-1-3-1.5-5-1.5s-4 .5-5 1V4z" stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill={`${p.color ?? "#FFD700"}08`} />
  </Icon>
);

// ─── Lock / Closed ───────────────────────────────────────────

export const IconLock = (p: IconProps) => (
  <Icon {...p}>
    <rect x={5} y={11} width={14} height={10} rx={2} stroke={p.color ?? "#FF4444"} strokeWidth={1.5} fill={`${p.color ?? "#FF4444"}15`} />
    <path d="M8 11V7a4 4 0 018 0v4" stroke={p.color ?? "#FF4444"} strokeWidth={1.5} />
    <circle cx={12} cy={16} r={1.5} fill={p.color ?? "#FF4444"} />
  </Icon>
);

// ─── Unlock / Open ───────────────────────────────────────────

export const IconUnlock = (p: IconProps) => (
  <Icon {...p}>
    <rect x={5} y={11} width={14} height={10} rx={2} stroke={p.color ?? "#4ade80"} strokeWidth={1.5} fill={`${p.color ?? "#4ade80"}15`} />
    <path d="M8 11V7a4 4 0 018 0" stroke={p.color ?? "#4ade80"} strokeWidth={1.5} />
    <circle cx={12} cy={16} r={1.5} fill={p.color ?? "#4ade80"} />
  </Icon>
);

// ─── Target / Crosshair ──────────────────────────────────────

export const IconTarget = (p: IconProps) => (
  <Icon {...p}>
    <circle cx={12} cy={12} r={9} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill="none" />
    <circle cx={12} cy={12} r={5} stroke={p.color ?? "#FFD700"} strokeWidth={1.5} fill="none" />
    <circle cx={12} cy={12} r={1.5} fill={p.color ?? "#FFD700"} />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke={p.color ?? "#FFD700"} strokeWidth={1.2} />
  </Icon>
);

// ─── Compare / Split ─────────────────────────────────────────

export const IconCompare = (p: IconProps) => (
  <Icon {...p}>
    <rect x={2} y={3} width={8} height={18} rx={1.5} stroke={p.color ?? "#FF4444"} strokeWidth={1.5} fill={`${p.color ?? "#FF4444"}10`} />
    <rect x={14} y={3} width={8} height={18} rx={1.5} stroke="#4ade80" strokeWidth={1.5} fill="rgba(74,222,128,0.10)" />
    <path d="M12 6v12" stroke={p.color ?? "#FFD700"} strokeWidth={1} strokeDasharray="2 2" opacity={0.5} />
  </Icon>
);

// ─── Pie Chart / 80% ─────────────────────────────────────────

export const IconPieChart = (p: IconProps) => {
  const c = p.color ?? "#FFD700";
  return (
    <Icon {...p}>
      <circle cx={12} cy={12} r={9} stroke={c} strokeWidth={1.5} fill="none" opacity={0.3} />
      <path
        d="M12 3a9 9 0 11-6.36 2.64L12 12V3z"
        fill={c}
        opacity={0.6}
      />
      <circle cx={12} cy={12} r={3} fill={c} opacity={0.3} />
    </Icon>
  );
};

// ─── Flow Arrow Chain ────────────────────────────────────────

export const IconFlowChain = (p: IconProps) => (
  <Icon {...p} viewBox="0 0 120 24">
    {[0, 1, 2, 3, 4].map((i) => (
      <React.Fragment key={i}>
        <rect
          x={i * 24 + 2}
          y={4}
          width={16}
          height={16}
          rx={3}
          stroke={p.color ?? "#FFD700"}
          strokeWidth={1.2}
          fill={`${p.color ?? "#FFD700"}15`}
        />
        {i < 4 && (
          <path
            d={`M${i * 24 + 20} 12h4`}
            stroke={p.color ?? "#FFD700"}
            strokeWidth={1.2}
            markerEnd="url(#arrowhead)"
          />
        )}
      </React.Fragment>
    ))}
    <defs>
      <marker id="arrowhead" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
        <path d="M0 0l5 3-5 3z" fill={p.color ?? "#FFD700"} />
      </marker>
    </defs>
  </Icon>
);

// ─── Mapping table for step concepts to icons ────────────────

export const STEP_ICONS: Record<string, React.FC<IconProps>> = {
  "切": IconScissors,
  "切书": IconScissors,
  "切片": IconScissors,
  "chunking": IconScissors,
  "索引": IconVectorSpace,
  "建索引": IconVectorSpace,
  "embedding": IconVectorSpace,
  "存": IconDatabase,
  "存储": IconDatabase,
  "向量库": IconDatabase,
  "向量数据库": IconDatabase,
  "检索": IconSearch,
  "retrieval": IconSearch,
  "搜索": IconSearch,
  "生成": IconSparkles,
  "generation": IconSparkles,
  "文档": IconDocument,
  "对比": IconCompare,
};

export const getStepIcon = (stepName: string | null): React.FC<IconProps> | null => {
  if (!stepName) return null;
  for (const [key, icon] of Object.entries(STEP_ICONS)) {
    if (stepName.includes(key)) return icon;
  }
  return null;
};
