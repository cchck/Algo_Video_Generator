import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import { TextReveal } from "../animations/TextReveal";
import { ArrayViz } from "../animations/ArrayViz";
import { TreeViz } from "../animations/TreeViz";
import { GridViz } from "../animations/GridViz";
import { StackQueueViz } from "../animations/StackQueueViz";
import { HashMapViz } from "../animations/HashMapViz";
import type { WalkthroughSlideProps, AnimationStep } from "../types";

// ─── Timing helper ──────────────────────────────────────────

function getStepDelay(
  anim: AnimationStep,
  index: number,
  sentenceOffsets: number[] | undefined,
  narrativeStart: number,
  fallbackPerStep: number
): number {
  const si = anim.sentence_index as number | undefined;
  if (si !== undefined && sentenceOffsets && sentenceOffsets.length > 0) {
    const localIdx = si - narrativeStart;
    if (localIdx >= 0 && localIdx < sentenceOffsets.length) {
      return sentenceOffsets[localIdx];
    }
  }
  return 6 + index * fallbackPerStep;
}

// ─── Visibility check ───────────────────────────────────────

function isStepVisible(
  anim: AnimationStep,
  animIndex: number,
  animations: AnimationStep[],
  frame: number,
  sentenceOffsets: number[] | undefined,
  narrativeStart: number,
  fallbackPerStep: number
): boolean {
  const delay = getStepDelay(anim, animIndex, sentenceOffsets, narrativeStart, fallbackPerStep);
  if (frame < delay) return false;
  if (anim.action === "clear") return false;
  const nextClear = animations.findIndex(
    (a, j) => j > animIndex && a.action === "clear"
  );
  if (nextClear !== -1) {
    const clearDelay = getStepDelay(
      animations[nextClear], nextClear, sentenceOffsets, narrativeStart, fallbackPerStep
    );
    if (frame >= clearDelay) return false;
  }
  return true;
}

// ─── Layout grouping ────────────────────────────────────────

type GroupType = "array_zone" | "counter_row" | "data_row" | "normal";

interface VisibleItem {
  anim: AnimationStep;
  animIndex: number;
  delay: number;
}

/** Classify an animation step for grouping */
function classifyAction(action: string): GroupType {
  if (action === "show_array" || action === "show_pointer" || action === "move_pointer" || action === "update_array") {
    return "array_zone";
  }
  if (action === "show_counter" || action === "show_number" || action === "show_result") {
    return "counter_row";
  }
  if (action === "show_hashmap" || action === "show_stack") {
    return "data_row";
  }
  return "normal";
}

// ─── Deduplication ───────────────────────────────────────────

/**
 * When the AI generates multiple show_hashmap / show_array / show_counter
 * in a row (without clear), it means "update to new state".
 * We keep only the LATEST instance of each replaceable type.
 *
 * Rules:
 *  - show_hashmap: only latest visible
 *  - show_array: only latest visible
 *  - show_counter / show_number with same label: only latest per label
 *  - show_pointer with same label: only latest per label
 *  - Everything else: keep all
 */
function deduplicateVisible(items: VisibleItem[]): VisibleItem[] {
  // Walk backwards; first seen (from the end) wins
  const seen = new Set<string>();
  const result: VisibleItem[] = [];

  for (let i = items.length - 1; i >= 0; i--) {
    const action = items[i].anim.action;
    const label = (items[i].anim.label as string) ?? "";

    let key: string;
    if (action === "show_hashmap") {
      key = "hashmap";
    } else if (action === "show_array") {
      key = "array";
    } else if (action === "show_counter" || action === "show_number") {
      key = `counter:${label}`;
    } else if (action === "show_pointer" || action === "move_pointer") {
      key = `pointer:${label}`;
    } else if (action === "show_result") {
      key = `result:${label}`;
    } else {
      // Non-replaceable: always keep
      result.push(items[i]);
      continue;
    }

    if (!seen.has(key)) {
      seen.add(key);
      result.push(items[i]);
    }
  }

  result.reverse();
  return result;
}

// ─── Main component ─────────────────────────────────────────

export const WalkthroughSlide = ({
  title,
  animations,
  durationInFrames,
  sentenceOffsets,
  narrativeStart = 0,
  mood,
}: WalkthroughSlideProps & { mood?: Mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalFrames = durationInFrames ?? 300;
  const fallbackPerStep = Math.max(
    30,
    Math.floor((totalFrames - 30) / Math.max(animations.length, 1))
  );

  const titleOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: "clamp",
  });

  // Gather visible items
  const allVisible: VisibleItem[] = [];
  for (let i = 0; i < animations.length; i++) {
    if (isStepVisible(animations[i], i, animations, frame, sentenceOffsets, narrativeStart, fallbackPerStep)) {
      allVisible.push({
        anim: animations[i],
        animIndex: i,
        delay: getStepDelay(animations[i], i, sentenceOffsets, narrativeStart, fallbackPerStep),
      });
    }
  }

  // ── Deduplication: when multiple same-type elements are visible,
  //    keep only the latest one (designer intends "replace", not "stack") ──
  const visibleItems = deduplicateVisible(allVisible);

  // Group visible items by category
  const arrayItems = visibleItems.filter((v) => classifyAction(v.anim.action) === "array_zone");
  const counterItems = visibleItems.filter((v) => classifyAction(v.anim.action) === "counter_row");
  const dataItems = visibleItems.filter((v) => classifyAction(v.anim.action) === "data_row");
  const normalItems = visibleItems.filter((v) => classifyAction(v.anim.action) === "normal");

  // Auto-scale: shrink when too many visible groups
  const groupCount =
    (arrayItems.length > 0 ? 1 : 0) +
    (counterItems.length > 0 ? 1 : 0) +
    (dataItems.length > 0 ? 1 : 0) +
    normalItems.length;
  const contentScale = groupCount > 5 ? 0.75 : groupCount > 3 ? 0.85 : 1;

  // Decide layout: if both data structures (array/hashmap) and counters exist, use two-column
  const hasArrayZone = arrayItems.length > 0;
  const hasDataRow = dataItems.length > 0;
  const hasCounters = counterItems.length > 0;
  const useTwoColumn = (hasArrayZone || hasDataRow) && (hasCounters || (hasArrayZone && hasDataRow));

  return (
    <SlideLayout justify="flex-start" mood={mood}>
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 20,
          marginTop: 16,
          height: "100%",
        }}
      >
        {/* Title */}
        <div
          style={{
            fontSize: theme.fontSize.lg,
            fontWeight: 700,
            color: theme.text.primary,
            opacity: titleOpacity,
            flexShrink: 0,
          }}
        >
          {title}
        </div>

        {/* Content area */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 16,
            overflow: "hidden",
            transform: contentScale < 1 ? `scale(${contentScale})` : undefined,
            transformOrigin: "center center",
          }}
        >
          {useTwoColumn ? (
            <TwoColumnLayout
              arrayItems={arrayItems}
              counterItems={counterItems}
              dataItems={dataItems}
              normalItems={normalItems}
              frame={frame}
              fps={fps}
            />
          ) : (
            <SingleColumnLayout
              arrayItems={arrayItems}
              counterItems={counterItems}
              dataItems={dataItems}
              normalItems={normalItems}
              frame={frame}
              fps={fps}
            />
          )}
        </div>
      </div>
    </SlideLayout>
  );
};

// ─── Two-column layout ──────────────────────────────────────

const TwoColumnLayout = ({
  arrayItems,
  counterItems,
  dataItems,
  normalItems,
  frame,
  fps,
}: {
  arrayItems: VisibleItem[];
  counterItems: VisibleItem[];
  dataItems: VisibleItem[];
  normalItems: VisibleItem[];
  frame: number;
  fps: number;
}) => {
  // Left side: arrays and normal items. Right side: counters + data structures
  return (
    <div
      style={{
        display: "flex",
        gap: 40,
        width: "100%",
        alignItems: "flex-start",
        justifyContent: "center",
      }}
    >
      {/* Left column — arrays + normal */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          minWidth: 0,
        }}
      >
        <ArrayZone items={arrayItems} frame={frame} fps={fps} />
        {normalItems.map((v) => (
          <AnimationRenderer key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} compact />
        ))}
      </div>

      {/* Right column — counters + data structures */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          flexShrink: 0,
        }}
      >
        {counterItems.length > 0 && (
          <CounterRow items={counterItems} frame={frame} fps={fps} />
        )}
        {dataItems.map((v) => (
          <AnimationRenderer key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} compact />
        ))}
      </div>
    </div>
  );
};

// ─── Single-column layout ───────────────────────────────────

const SingleColumnLayout = ({
  arrayItems,
  counterItems,
  dataItems,
  normalItems,
  frame,
  fps,
}: {
  arrayItems: VisibleItem[];
  counterItems: VisibleItem[];
  dataItems: VisibleItem[];
  normalItems: VisibleItem[];
  frame: number;
  fps: number;
}) => {
  return (
    <>
      {/* Arrays grouped */}
      {arrayItems.length > 0 && (
        <ArrayZone items={arrayItems} frame={frame} fps={fps} />
      )}

      {/* Counters in horizontal row */}
      {counterItems.length > 0 && (
        <CounterRow items={counterItems} frame={frame} fps={fps} />
      )}

      {/* Data structures */}
      {dataItems.map((v) => (
        <AnimationRenderer key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} compact={dataItems.length > 1} />
      ))}

      {/* Normal items */}
      {normalItems.map((v) => (
        <AnimationRenderer key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} />
      ))}
    </>
  );
};

// ─── Array zone: array + pointers merged ────────────────────

const ArrayZone = ({
  items,
  frame,
  fps,
}: {
  items: VisibleItem[];
  frame: number;
  fps: number;
}) => {
  // Separate arrays from pointers
  const arrays = items.filter((v) => v.anim.action === "show_array" || v.anim.action === "update_array");
  const pointers = items.filter((v) => v.anim.action === "show_pointer" || v.anim.action === "move_pointer");

  // Build pointer props for ArrayViz: extract index + label from each pointer step
  const pointerProps = pointers
    .map((v) => {
      const idx = v.anim.action === "move_pointer"
        ? (v.anim.to_index as number | undefined)
        : (v.anim.index as number | undefined);
      const label = (v.anim.label as string) ?? "";
      if (idx === undefined) return null;
      return { index: idx, label };
    })
    .filter((p): p is { index: number; label: string } => p !== null);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      {arrays.map((v) => {
        const appear = spring({
          frame: frame - v.delay,
          fps,
          config: { damping: 15, stiffness: 120 },
        });
        const opacity = interpolate(appear, [0, 1], [0, 1]);
        return (
          <div key={v.animIndex} style={{ opacity }}>
            <ArrayViz
              values={v.anim.values as (string | number)[]}
              highlightIndices={v.anim.highlight_indices as number[] | undefined}
              pointers={pointerProps}
              delay={v.delay}
            />
          </div>
        );
      })}
      {/* Fallback: if no array is visible but pointers are, show them as tags */}
      {arrays.length === 0 && pointers.length > 0 && (
        <div style={{ display: "flex", gap: 24, justifyContent: "center" }}>
          {pointers.map((v) => (
            <PointerTag key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Counter row: horizontal ────────────────────────────────

const CounterRow = ({
  items,
  frame,
  fps,
}: {
  items: VisibleItem[];
  frame: number;
  fps: number;
}) => {
  return (
    <div
      style={{
        display: "flex",
        gap: 32,
        alignItems: "flex-end",
        justifyContent: "center",
        flexWrap: "wrap",
      }}
    >
      {items.map((v) => (
        <CompactCounter key={v.animIndex} step={v.anim} delay={v.delay} frame={frame} fps={fps} />
      ))}
    </div>
  );
};

// ─── Compact counter (smaller than NumberPop) ───────────────

const CompactCounter = ({
  step,
  delay,
  frame,
  fps,
}: {
  step: AnimationStep;
  delay: number;
  frame: number;
  fps: number;
}) => {
  const pop = spring({
    frame: frame - delay,
    fps,
    config: { damping: 12, stiffness: 200 },
  });
  const scale = interpolate(pop, [0, 1], [0.3, 1]);
  const opacity = interpolate(pop, [0, 0.5], [0, 1], { extrapolateRight: "clamp" });

  const isResult = step.action === "show_result";
  const color = isResult ? theme.text.green : theme.text.accent;
  const label = step.label as string | undefined;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        opacity,
        transform: `scale(${scale})`,
      }}
    >
      {label && (
        <div style={{ fontSize: 18, color: theme.text.secondary, fontFamily: theme.font.body }}>
          {label}
        </div>
      )}
      <div
        style={{
          fontSize: 48,
          fontWeight: 800,
          color,
          fontFamily: theme.font.code,
          lineHeight: 1,
        }}
      >
        {String(step.value)}
      </div>
    </div>
  );
};

// ─── Pointer tag (compact, inline) ──────────────────────────

const PointerTag = ({
  step,
  delay,
  frame,
  fps,
}: {
  step: AnimationStep;
  delay: number;
  frame: number;
  fps: number;
}) => {
  const appear = spring({
    frame: frame - delay,
    fps,
    config: { damping: 15, stiffness: 120 },
  });
  const opacity = interpolate(appear, [0, 1], [0, 1]);

  // Show pointer position: use to_index for move_pointer, index for show_pointer
  const position = step.action === "move_pointer"
    ? (step.to_index as number | undefined)
    : (step.index as number | undefined);

  return (
    <div
      style={{
        opacity,
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 14px",
        background: "rgba(255,215,0,0.1)",
        border: `1px solid rgba(255,215,0,0.3)`,
        borderRadius: 16,
        fontSize: 18,
        fontFamily: theme.font.code,
        color: theme.text.accent,
        fontWeight: 600,
      }}
    >
      <span style={{ fontSize: 14 }}>▲</span>
      <span>{step.label as string}</span>
      {position !== undefined && (
        <span style={{ color: theme.text.secondary, fontSize: 14 }}>
          = {String(position)}
        </span>
      )}
    </div>
  );
};

// ─── Generic animation renderer ─────────────────────────────

const AnimationRenderer = ({
  step,
  delay,
  frame,
  fps,
  compact = false,
}: {
  step: AnimationStep;
  delay: number;
  frame: number;
  fps: number;
  compact?: boolean;
}) => {
  const appear = spring({
    frame: frame - delay,
    fps,
    config: { damping: 15, stiffness: 120 },
  });
  const opacity = interpolate(appear, [0, 1], [0, 1]);

  switch (step.action) {
    case "show_text":
      return (
        <TextReveal
          text={step.text as string}
          delay={delay}
          style={(step.style as "large" | "normal" | "small" | "highlight") ?? "normal"}
        />
      );

    case "show_number":
    case "show_result":
    case "show_counter":
      // These are handled by CounterRow/CompactCounter when grouped,
      // but fall through here if rendered standalone
      return (
        <CompactCounter step={step} delay={delay} frame={frame} fps={fps} />
      );

    case "show_equation":
      return (
        <div style={{ opacity, display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              fontFamily: theme.font.code,
              fontSize: compact ? theme.fontSize.lg : theme.fontSize.xl,
              fontWeight: 700,
              color: step.highlight_result ? theme.text.accent : theme.text.primary,
            }}
          >
            {step.equation as string}
          </div>
        </div>
      );

    case "show_array":
      return (
        <div style={{ opacity }}>
          <ArrayViz
            values={step.values as (string | number)[]}
            highlightIndices={step.highlight_indices as number[] | undefined}
            delay={delay}
          />
        </div>
      );

    case "show_pointer":
    case "move_pointer":
      return <PointerTag step={step} delay={delay} frame={frame} fps={fps} />;

    case "show_comparison":
      return (
        <div
          style={{
            opacity,
            display: "flex",
            alignItems: "center",
            gap: 24,
            fontFamily: theme.font.code,
            fontSize: theme.fontSize.lg,
          }}
        >
          <span style={{ color: theme.text.blue }}>{step.left as string}</span>
          <span style={{ color: theme.text.secondary }}>{step.operator as string}</span>
          <span style={{ color: theme.text.accent }}>{step.right as string}</span>
        </div>
      );

    case "highlight": {
      const hlColor = (step.color as string) === "green" ? theme.text.green
        : (step.color as string) === "red" ? theme.text.highlight
        : theme.text.accent;
      const hlTarget = (step.target as string) || "";
      if (!hlTarget) return null;
      return (
        <div
          style={{
            opacity,
            padding: "10px 20px",
            background: `${hlColor}20`,
            borderRadius: 12,
            border: `2px solid ${hlColor}`,
            fontSize: compact ? theme.fontSize.sm : theme.fontSize.md,
            color: theme.text.primary,
            maxWidth: "100%",
          }}
        >
          {hlTarget}
        </div>
      );
    }

    case "show_tree":
      return (
        <div style={{ opacity }}>
          <TreeViz
            nodes={step.nodes as (string | number | null)[]}
            highlightIndices={step.highlight_indices as number[] | undefined}
            edgeHighlights={step.edge_highlights as [number, number][] | undefined}
            labels={step.labels as Record<number, string> | undefined}
            delay={delay}
          />
        </div>
      );

    case "show_grid":
      return (
        <div style={{ opacity }}>
          <GridViz
            grid={step.grid as (string | number)[][]}
            highlightCells={step.highlight_cells as [number, number][] | undefined}
            delay={delay}
          />
        </div>
      );

    case "show_stack":
      return (
        <div style={{ opacity, transform: compact ? "scale(0.85)" : undefined }}>
          <StackQueueViz
            values={step.values as (string | number)[]}
            mode={(step.mode as "stack" | "queue") ?? "stack"}
            highlightIndex={step.highlight_index as number | undefined}
            label={step.label as string | undefined}
            delay={delay}
          />
        </div>
      );

    case "show_hashmap":
      return (
        <div style={{ opacity, transform: compact ? "scale(0.85)" : undefined }}>
          <HashMapViz
            entries={step.entries as { key: string | number; value: string | number }[]}
            highlightKey={step.highlight_key as string | number | undefined}
            delay={delay}
          />
        </div>
      );

    case "clear":
      return null;

    default:
      return (
        <div style={{ opacity, color: theme.text.secondary }}>
          {JSON.stringify(step)}
        </div>
      );
  }
};
