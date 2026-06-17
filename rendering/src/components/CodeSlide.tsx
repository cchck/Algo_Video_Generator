import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { CodeSlideProps, CodeHighlight } from "../types";

// ─── Python syntax highlighting ──────────────────────────────

const PY_KEYWORDS = new Set([
  "def", "class", "return", "if", "elif", "else", "while", "for",
  "in", "not", "and", "or", "is", "None", "True", "False",
  "import", "from", "as", "with", "try", "except", "finally",
  "raise", "pass", "break", "continue", "yield", "lambda",
  "global", "nonlocal", "assert", "del",
]);

const PY_BUILTINS = new Set([
  "print", "len", "range", "int", "str", "float", "list", "dict",
  "set", "tuple", "max", "min", "sum", "abs", "sorted", "enumerate",
  "zip", "map", "filter", "isinstance", "type", "super", "self",
]);

interface Token {
  text: string;
  type: "keyword" | "builtin" | "string" | "comment" | "number" | "operator" | "plain";
}

function tokenizePython(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    // Comment
    if (line[i] === "#") {
      tokens.push({ text: line.slice(i), type: "comment" });
      break;
    }

    // String
    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, line.length);
      tokens.push({ text: line.slice(i, j), type: "string" });
      i = j;
      continue;
    }

    // Number
    if (/\d/.test(line[i]) && (i === 0 || /[\s(,=+\-*/<>[\]:]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[\d.]/.test(line[j])) j++;
      tokens.push({ text: line.slice(i, j), type: "number" });
      i = j;
      continue;
    }

    // Word (keyword / builtin / plain)
    if (/[a-zA-Z_]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (PY_KEYWORDS.has(word)) {
        tokens.push({ text: word, type: "keyword" });
      } else if (PY_BUILTINS.has(word)) {
        tokens.push({ text: word, type: "builtin" });
      } else {
        tokens.push({ text: word, type: "plain" });
      }
      i = j;
      continue;
    }

    // Operators
    if (/[+\-*/%=<>!&|^~@]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[+\-*/%=<>!&|^~]/.test(line[j])) j++;
      tokens.push({ text: line.slice(i, j), type: "operator" });
      i = j;
      continue;
    }

    // Other (spaces, punctuation)
    tokens.push({ text: line[i], type: "plain" });
    i++;
  }

  return tokens;
}

const TOKEN_COLORS: Record<Token["type"], string> = {
  keyword: "#FFD700",
  builtin: "#60a5fa",
  string: "#4ade80",
  comment: "#555570",
  number: "#c4b5fd",
  operator: "#e0e0e0",
  plain: "#c0c0d0",
};

const TOKEN_COLORS_ACTIVE: Record<Token["type"], string> = {
  keyword: "#FFD700",
  builtin: "#93c5fd",
  string: "#6ee7b7",
  comment: "#666680",
  number: "#ddd6fe",
  operator: "#ffffff",
  plain: "#ffffff",
};

// ─── Normalize highlights ────────────────────────────────────

interface NormalizedHighlight {
  lines: number[];
  label?: string;
}

function normalizeHighlights(
  raw: (number[] | CodeHighlight)[]
): NormalizedHighlight[] {
  return raw.map((h) => {
    if (Array.isArray(h)) {
      return { lines: h };
    }
    return { lines: h.lines, label: h.label };
  });
}

// ─── Component ───────────────────────────────────────────────

export const CodeSlide = ({
  code,
  highlights,
  mood,
  durationInFrames,
  sentenceOffsets,
  narrativeStart = 0,
}: CodeSlideProps & {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
  narrativeStart?: number;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = code.split("\n");

  // Typewriter
  const CHARS_PER_FRAME = 3;
  const TYPE_START = 4;
  const totalChars = lines.reduce((sum, l) => sum + l.length, 0);
  const totalVisible = Math.min(
    Math.max(0, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)),
    totalChars
  );

  const lineCharStarts: number[] = [];
  let charAcc = 0;
  for (const line of lines) {
    lineCharStarts.push(charAcc);
    charAcc += line.length;
  }

  // Highlights — sync with voice-over when timestamps are available
  const groups = normalizeHighlights(highlights);
  const totalGroups = groups.length;
  const typeEndFrame = TYPE_START + Math.ceil(totalChars / CHARS_PER_FRAME) + 10;

  // Build per-group start frames
  // Strategy: distribute highlight groups evenly across available subtitle sentences
  // If we have N groups and M sentence offsets, map group i to sentence floor(i * M / N)
  const groupStartFrames: number[] = [];
  if (sentenceOffsets && sentenceOffsets.length > 0 && totalGroups > 0) {
    const numOffsets = sentenceOffsets.length;
    for (let g = 0; g < totalGroups; g++) {
      const sentIdx = Math.floor(g * numOffsets / totalGroups);
      // Use the sentence offset but ensure it's after typewriter finishes
      groupStartFrames.push(Math.max(sentenceOffsets[sentIdx], typeEndFrame));
    }
  } else {
    // Fallback: evenly spaced after typewriter, using full slide duration
    const totalFrames = durationInFrames ?? 300;
    const availableFrames = totalFrames - typeEndFrame - 15;
    const perGroup = totalGroups > 0 ? Math.floor(availableFrames / totalGroups) : 30;
    for (let g = 0; g < totalGroups; g++) {
      groupStartFrames.push(typeEndFrame + g * perGroup);
    }
  }

  // Determine active group: the last group whose start frame has passed
  let activeGroupIndex = -1;
  for (let g = totalGroups - 1; g >= 0; g--) {
    if (frame >= groupStartFrames[g]) {
      activeGroupIndex = g;
      break;
    }
  }

  const activeGroup = activeGroupIndex >= 0 ? groups[activeGroupIndex] : null;
  const activeLines = new Set(activeGroup?.lines ?? []);
  const activeLabel = activeGroup?.label;

  // Arrow animation — local frame relative to when this group started
  const groupLocalFrame =
    activeGroupIndex >= 0
      ? frame - groupStartFrames[activeGroupIndex]
      : 0;
  const arrowSpring = spring({
    frame: groupLocalFrame,
    fps,
    config: { damping: 14, stiffness: 160 },
  });

  // Cursor blink
  const cursorBlink = frame % 16 < 10;

  // Find the vertical position of the first active line for the arrow
  const firstActiveLine = activeGroup ? Math.min(...activeGroup.lines) : -1;
  const lineHeight = 32;
  const codeTopPadding = 32;
  const arrowY = firstActiveLine > 0
    ? codeTopPadding + (firstActiveLine - 1) * lineHeight + lineHeight / 2
    : 0;

  return (
    <SlideLayout justify="flex-start" mood={mood}>
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 24,
          marginTop: 20,
        }}
      >
        <div
          style={{
            padding: "8px 20px",
            background: "rgba(96, 165, 250, 0.1)",
            borderRadius: 24,
            border: `1px solid ${theme.text.blue}40`,
            color: theme.text.blue,
            fontSize: theme.fontSize.xs,
            alignSelf: "flex-start",
            opacity: interpolate(frame, [0, 10], [0, 1], {
              extrapolateRight: "clamp",
            }),
          }}
        >
          Python 实现
        </div>

        <div style={{ display: "flex", gap: 16, position: "relative" }}>
          {/* Code block — leave 280px for annotation labels */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              background: theme.code.bg,
              borderRadius: 16,
              padding: `${codeTopPadding}px 0`,
              border: `1px solid ${theme.bg.cardBorder}`,
              overflow: "hidden",
            }}
          >
            {lines.map((line, i) => {
              const lineNum = i + 1;
              const lineStart = lineCharStarts[i];
              const lineEnd = lineStart + line.length;
              const charsOnThisLine = Math.max(
                0,
                Math.min(totalVisible - lineStart, line.length)
              );
              const lineStarted = totalVisible > lineStart;
              const lineComplete = totalVisible >= lineEnd;
              const isActive = activeLines.has(lineNum);
              const showCursor = lineStarted && !lineComplete && cursorBlink;

              if (!lineStarted && line.length > 0) return null;

              const visibleText = line.slice(0, charsOnThisLine);
              const tokens = tokenizePython(visibleText);
              const colorMap = isActive ? TOKEN_COLORS_ACTIVE : TOKEN_COLORS;

              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "4px 40px 4px 24px",
                    height: lineHeight,
                    background: isActive ? theme.code.highlight : "transparent",
                    borderLeft: isActive
                      ? `3px solid ${theme.code.highlightBorder}`
                      : "3px solid transparent",
                    transition: "background 0.15s",
                  }}
                >
                  <span
                    style={{
                      width: 40,
                      textAlign: "right",
                      marginRight: 24,
                      fontSize: 16,
                      color: isActive ? theme.text.accent : "#404060",
                      fontFamily: theme.font.code,
                      userSelect: "none",
                    }}
                  >
                    {lineNum}
                  </span>
                  <pre
                    style={{
                      margin: 0,
                      fontSize: 20,
                      fontFamily: theme.font.code,
                      whiteSpace: "pre",
                      lineHeight: `${lineHeight}px`,
                    }}
                  >
                    {tokens.map((tok, ti) => (
                      <span key={ti} style={{ color: colorMap[tok.type] }}>
                        {tok.text}
                      </span>
                    ))}
                    {visibleText === "" && " "}
                    {showCursor && (
                      <span style={{ color: theme.text.accent }}>▌</span>
                    )}
                  </pre>
                </div>
              );
            })}
          </div>

          {/* Annotation label — right column next to code block */}
          <div
            style={{
              width: 260,
              flexShrink: 0,
              position: "relative",
            }}
          >
            {activeLabel && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: arrowY - 18,
                  opacity: arrowSpring,
                  transform: `translateX(${interpolate(arrowSpring, [0, 1], [20, 0])}px)`,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {/* Arrow pointing left */}
                <svg width={20} height={20} viewBox="0 0 20 20">
                  <path
                    d="M16 10 L6 10 L10 6 M6 10 L10 14"
                    stroke={theme.text.accent}
                    strokeWidth={2.5}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div
                  style={{
                    background: "rgba(255,215,0,0.1)",
                    border: `1px solid rgba(255,215,0,0.3)`,
                    borderRadius: 8,
                    padding: "6px 14px",
                    fontSize: 16,
                    color: theme.text.accent,
                    fontWeight: 600,
                    maxWidth: 210,
                    lineHeight: 1.4,
                  }}
                >
                  {activeLabel}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SlideLayout>
  );
};
