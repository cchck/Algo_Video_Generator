import { AbsoluteFill } from "remotion";
import "./fonts";
import { theme } from "./theme";

export interface ThumbnailProps {
  title: string;
  difficulty: string;
  keyword: string;
  episode: string;
  complexity?: { time: string; space: string };
  code_preview?: string;
  track?: "algo" | "concept";
  seriesName?: string;
}

const DIFF_COLORS: Record<string, string> = {
  Easy: theme.tag.easy,
  Medium: theme.tag.medium,
  Hard: theme.tag.hard,
  Concept: "#60a5fa",
};

export const ThumbnailComp = (props: Record<string, unknown>) => {
  const {
    title,
    difficulty,
    keyword,
    episode,
    complexity,
    code_preview,
    track = "algo",
    seriesName,
  } = props as unknown as ThumbnailProps;
  const diffColor = DIFF_COLORS[difficulty] ?? theme.text.accent;
  const codeLines = (code_preview ?? "").split("\n").filter((l) => l.trim());
  const isConcept = track === "concept";
  const brandName = seriesName ?? (isConcept ? "拉小米带你学AI" : "拉小米带你学算法");
  const accentColor = isConcept ? "#60a5fa" : theme.text.accent;

  return (
    <AbsoluteFill
      style={{
        background: "#000000",
        fontFamily: theme.font.body,
        overflow: "hidden",
      }}
    >
      {/* Background code strips — subtle (algo only) */}
      {!isConcept && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.06,
            filter: "blur(1px)",
          }}
        >
          {codeLines.slice(0, 10).map((line, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 40 + (i % 3) * 100,
                top: 50 + i * 65,
                fontSize: 16,
                fontFamily: theme.font.code,
                color: i % 2 === 0 ? accentColor : theme.text.primary,
                whiteSpace: "nowrap",
              }}
            >
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Background nodes — concept only */}
      {isConcept && (
        <div style={{ position: "absolute", inset: 0, opacity: 0.07 }}>
          {[
            { x: 120, y: 80, r: 40 },
            { x: 350, y: 200, r: 30 },
            { x: 600, y: 120, r: 35 },
            { x: 850, y: 280, r: 45 },
            { x: 1100, y: 150, r: 32 },
            { x: 1400, y: 250, r: 38 },
            { x: 250, y: 450, r: 28 },
            { x: 700, y: 500, r: 42 },
            { x: 1200, y: 480, r: 35 },
          ].map((n, i) => (
            <div key={i}>
              <div
                style={{
                  position: "absolute",
                  left: n.x - n.r,
                  top: n.y - n.r,
                  width: n.r * 2,
                  height: n.r * 2,
                  borderRadius: "50%",
                  border: `2px solid ${accentColor}`,
                }}
              />
              {i < 6 && (
                <div
                  style={{
                    position: "absolute",
                    left: n.x + n.r,
                    top: n.y,
                    width: 80,
                    height: 1,
                    background: accentColor,
                    transform: `rotate(${(i * 25 - 30)}deg)`,
                    transformOrigin: "left center",
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(${accentColor}0a 1px, transparent 1px),
            linear-gradient(90deg, ${accentColor}0a 1px, transparent 1px)
          `,
          backgroundSize: "36px 36px",
        }}
      />

      {/* Radial glow */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "45%",
          width: 700,
          height: 500,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${diffColor}18 0%, transparent 70%)`,
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)",
        }}
      />

      {/* Main content */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 80px",
          gap: isConcept ? 24 : 16,
        }}
      >
        {isConcept ? (
          <>
            {/* Series name — hero */}
            <div
              style={{
                fontSize: 88,
                fontWeight: 900,
                color: accentColor,
                textAlign: "center",
                letterSpacing: 6,
                fontFamily: theme.font.title,
                textShadow: `0 0 80px ${accentColor}50, 0 4px 20px rgba(0,0,0,0.8)`,
              }}
            >
              {brandName}
            </div>

            {/* Divider */}
            <div
              style={{
                width: 120,
                height: 3,
                background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                opacity: 0.6,
              }}
            />

            {/* Episode — large */}
            <div
              style={{
                fontSize: 72,
                fontWeight: 800,
                color: theme.text.primary,
                textAlign: "center",
                letterSpacing: 4,
                textShadow: "0 4px 20px rgba(0,0,0,0.8)",
              }}
            >
              {episode}
            </div>

            {/* Subtitle */}
            <div
              style={{
                fontSize: 28,
                color: theme.text.secondary,
                textAlign: "center",
                maxWidth: 900,
                lineHeight: 1.4,
                marginTop: 4,
              }}
            >
              {title}
            </div>
          </>
        ) : (
          <>
            {/* Algo mode — original layout */}
            <div
              style={{
                padding: "4px 20px",
                borderRadius: 20,
                border: `2px solid ${diffColor}`,
                background: `${diffColor}18`,
                fontSize: 16,
                fontWeight: 700,
                color: diffColor,
                letterSpacing: 2,
              }}
            >
              {difficulty}
            </div>

            <div
              style={{
                fontSize: 80,
                fontWeight: 900,
                color: theme.text.primary,
                textAlign: "center",
                lineHeight: 1.2,
                maxWidth: 1000,
                textShadow: `0 0 60px ${diffColor}40, 0 4px 20px rgba(0,0,0,0.8)`,
              }}
            >
              {keyword}
            </div>

            <div
              style={{
                fontSize: 24,
                color: theme.text.secondary,
                textAlign: "center",
                maxWidth: 900,
                lineHeight: 1.4,
              }}
            >
              {title}
            </div>

            {complexity && (
              <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
                <ComplexityPill label="Time" value={complexity.time} />
                <ComplexityPill label="Space" value={complexity.space} />
              </div>
            )}
          </>
        )}
      </div>

      {/* Top edge accent */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          opacity: 0.7,
        }}
      />

      {/* Bottom brand bar (algo only) */}
      {!isConcept && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 48,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 32px",
            borderTop: `1px solid ${accentColor}26`,
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: accentColor,
              letterSpacing: 2,
            }}
          >
            {brandName}
          </div>
          <div
            style={{
              fontSize: 16,
              color: theme.text.secondary,
              fontFamily: theme.font.code,
            }}
          >
            {episode}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const ComplexityPill = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div
    style={{
      background: "rgba(255,255,255,0.06)",
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: 10,
      padding: "8px 20px",
      display: "flex",
      alignItems: "center",
      gap: 10,
    }}
  >
    <span style={{ fontSize: 14, color: theme.text.secondary }}>{label}</span>
    <span
      style={{
        fontSize: 20,
        fontWeight: 700,
        color: theme.text.accent,
        fontFamily: theme.font.code,
      }}
    >
      {value}
    </span>
  </div>
);
