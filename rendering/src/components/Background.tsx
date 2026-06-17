import { useCurrentFrame } from "remotion";
import { type Mood, MOOD_CONFIGS } from "../theme";

interface BackgroundProps {
  mood?: Mood;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

export const Background = ({ mood = "neutral" }: BackgroundProps) => {
  const frame = useCurrentFrame();
  const cfg = MOOD_CONFIGS[mood];

  const orb1X = 20 + Math.sin(frame * 0.003) * 15;
  const orb1Y = 25 + Math.cos(frame * 0.004) * 10;
  const orb2X = 75 + Math.sin(frame * 0.002 + 2) * 12;
  const orb2Y = 65 + Math.cos(frame * 0.003 + 1) * 10;

  const orbSize1 = 400 * cfg.orbScale;
  const orbSize2 = 300 * cfg.orbScale;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {/* Grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(${cfg.gridColor} 1px, transparent 1px),
            linear-gradient(90deg, ${cfg.gridColor} 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          opacity: cfg.gridOpacity,
        }}
      />

      {/* Orb 1 */}
      <div
        style={{
          position: "absolute",
          left: `${orb1X}%`,
          top: `${orb1Y}%`,
          width: orbSize1,
          height: orbSize1,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${cfg.orb1Color} 0%, transparent 70%)`,
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Orb 2 */}
      <div
        style={{
          position: "absolute",
          left: `${orb2X}%`,
          top: `${orb2Y}%`,
          width: orbSize2,
          height: orbSize2,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${cfg.orb2Color} 0%, transparent 70%)`,
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Floating particles */}
      {cfg.particleCount > 0 &&
        Array.from({ length: cfg.particleCount }).map((_, i) => {
          const baseX = seededRandom(i * 7 + 1) * 1920;
          const baseY = seededRandom(i * 7 + 2) * 1080;
          const size = 2 + seededRandom(i * 7 + 3) * 3;
          const speed = (0.5 + seededRandom(i * 7 + 4) * 0.8) * cfg.particleSpeed;
          const phase = seededRandom(i * 7 + 5) * Math.PI * 2;
          const driftX = Math.sin(frame * 0.008 * speed + phase) * 30;
          const driftY = -((frame * speed * 0.3 + seededRandom(i * 7 + 6) * 600) % 1200) + 600;
          const opacity = 0.3 + Math.sin(frame * 0.02 * speed + phase) * 0.3;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: baseX + driftX,
                top: baseY + driftY,
                width: size,
                height: size,
                borderRadius: "50%",
                background: cfg.particleColor,
                opacity: Math.max(0, opacity),
              }}
            />
          );
        })}

      {/* Ambient color overlay */}
      {cfg.ambientColor !== "transparent" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: cfg.ambientColor,
          }}
        />
      )}

      {/* Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, transparent 65%, ${cfg.vignetteColor} 100%)`,
          opacity: cfg.vignetteStrength,
        }}
      />
    </div>
  );
};
