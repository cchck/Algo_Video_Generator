import { AbsoluteFill } from "remotion";
import "./fonts";
import { Mascot, type MascotPose } from "./components/Mascot/Mascot";
import { theme } from "./theme";

const POSES: MascotPose[] = [
  "idle",
  "thinking",
  "pointing",
  "lightbulb",
  "ok",
  "surprised",
  "waving",
];

const LABELS: Record<MascotPose, string> = {
  idle: "Idle 待机",
  thinking: "Thinking 思考",
  pointing: "Pointing 指点",
  lightbulb: "Lightbulb 啊哈",
  ok: "OK 自信",
  surprised: "Surprised 惊讶",
  waving: "Waving 挥手",
};

export const MascotShowcase = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#0e0e0e",
        fontFamily: theme.font.body,
        padding: 60,
      }}
    >
      {/* Grid background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255,215,0,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,215,0,0.05) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
        }}
      />

      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          gap: 32,
          width: "100%",
          height: "100%",
        }}
      >
        {/* Title */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 24,
            color: theme.text.accent,
          }}
        >
          <span style={{ fontSize: 48, fontWeight: 900 }}>拉小米 Mascot</span>
          <span style={{ fontSize: 22, color: theme.text.secondary }}>
            Character Sheet — 7 Poses
          </span>
        </div>

        {/* Grid of mascots */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 24,
            flex: 1,
          }}
        >
          {POSES.map((pose) => (
            <div
              key={pose}
              style={{
                background: "rgba(255,255,255,0.025)",
                borderRadius: 16,
                border: "1px solid rgba(255,215,0,0.15)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "20px 16px",
              }}
            >
              <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
                <Mascot pose={pose} size={260} />
              </div>
              <div
                style={{
                  marginTop: 12,
                  fontSize: 22,
                  fontWeight: 700,
                  color: theme.text.accent,
                  fontFamily: theme.font.body,
                }}
              >
                {LABELS[pose]}
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: theme.text.secondary,
                  fontFamily: theme.font.code,
                  marginTop: 4,
                }}
              >
                pose="{pose}"
              </div>
            </div>
          ))}

          {/* Hero version — large, idle */}
          <div
            style={{
              background: "rgba(255,215,0,0.06)",
              borderRadius: 16,
              border: "1px solid rgba(255,215,0,0.35)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
            }}
          >
            <Mascot pose="lightbulb" size={300} />
            <div
              style={{
                marginTop: 12,
                fontSize: 16,
                color: theme.text.secondary,
                textAlign: "center",
                lineHeight: 1.4,
              }}
            >
              Hero size
              <br />
              (size=300)
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
