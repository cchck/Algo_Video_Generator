import { useCurrentFrame, interpolate } from "remotion";
import { SlideLayout } from "./SlideLayout";
import { theme, type Mood } from "../theme";
import type { IconGridSlideProps } from "../types";

interface Props extends IconGridSlideProps {
  mood?: Mood;
  durationInFrames?: number;
  sentenceOffsets?: number[];
}

const PRODUCT_LABELS: Record<string, string> = {
  cursor: "Cursor",
  openai: "OpenAI",
  notion_ai: "Notion AI",
  anthropic: "Anthropic",
  perplexity: "Perplexity",
  github_copilot: "GitHub Copilot",
  bytedance: "字节豆包",
  alibaba: "通义千问",
  tencent: "腾讯",
  pinduoduo: "拼多多",
  pinecone: "Pinecone",
  weaviate: "Weaviate",
  redis_inc: "Redis",
};

export const IconGridSlide = ({
  products,
  beats,
  mood,
  durationInFrames,
  sentenceOffsets,
}: Props) => {
  const frame = useCurrentFrame();
  const total = durationInFrames ?? 300;

  const offsets =
    sentenceOffsets && sentenceOffsets.length === beats.length
      ? sentenceOffsets
      : beats.map((_, i) => Math.floor((total * i) / beats.length));

  let activeIdx = 0;
  for (let i = offsets.length - 1; i >= 0; i--) {
    if (frame >= offsets[i]) {
      activeIdx = i;
      break;
    }
  }
  const activeBeat = beats[activeIdx];
  const highlightSet = new Set(activeBeat?.highlight ?? []);

  // Each product gets a reveal offset based on which beat first highlights it,
  // OR sequentially if nothing highlights it.
  const productReveal: Record<string, number> = {};
  products.forEach((p, i) => {
    productReveal[p] = Math.floor((total * i) / Math.max(products.length, 1)) - 30;
    for (let bi = 0; bi < beats.length; bi++) {
      if ((beats[bi].highlight ?? []).includes(p)) {
        productReveal[p] = offsets[bi];
        break;
      }
    }
  });

  return (
    <SlideLayout mood={mood}>
      <div
        style={{
          width: "100%",
          maxWidth: 1500,
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              border: `1px solid ${theme.text.green}40`,
              background: `${theme.text.green}15`,
              color: theme.text.green,
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: 2,
            }}
          >
            谁在用
          </span>
        </div>

        {/* Product grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 24,
            marginTop: 24,
          }}
        >
          {products.map((p) => {
            const isHighlighted = highlightSet.has(p);
            const revealStart = productReveal[p] ?? 0;
            const fade = interpolate(
              frame,
              [revealStart, revealStart + 20],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            const label = PRODUCT_LABELS[p] ?? p;
            return (
              <div
                key={p}
                style={{
                  background: isHighlighted
                    ? "rgba(255,215,0,0.12)"
                    : theme.bg.card,
                  border: `2px solid ${
                    isHighlighted ? theme.text.accent : theme.bg.cardBorder
                  }`,
                  borderRadius: 16,
                  padding: "32px 24px",
                  textAlign: "center",
                  opacity: fade,
                  transform: `scale(${isHighlighted ? 1.05 : 1})`,
                  transition: "all 0.3s",
                  boxShadow: isHighlighted
                    ? `0 0 30px ${theme.text.accent}40`
                    : "none",
                }}
              >
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 700,
                    color: isHighlighted ? theme.text.accent : theme.text.primary,
                  }}
                >
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SlideLayout>
  );
};
