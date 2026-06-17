import { useCurrentFrame } from "remotion";

export type MascotPose =
  | "idle"
  | "thinking"
  | "pointing"
  | "lightbulb"
  | "ok"
  | "surprised"
  | "waving";

export type MascotExpression =
  | "normal"
  | "happy"
  | "curious"
  | "excited"
  | "surprised"
  | "wink";

interface MascotProps {
  pose?: MascotPose;
  expression?: MascotExpression;
  size?: number;
  flipX?: boolean;
}

const C = {
  hood: "#FFD54F",
  hoodDark: "#E0B020",
  hoodLight: "#FFE48A",
  face: "#FFF6DD",
  faceShadow: "#F0E4C0",
  body: "#FFF1D0",
  bodyShadow: "#E8D8A8",
  outline: "#2A2418",
  eye: "#1A1612",
  mouth: "#2A1810",
  blush: "#FFB07A",
  bulb: "#FFEB3B",
  bulbGlow: "#FFF59D",
  filament: "#FFA000",
};

const POSE_EXPRESSIONS: Record<MascotPose, MascotExpression> = {
  idle: "normal",
  thinking: "curious",
  pointing: "happy",
  lightbulb: "excited",
  ok: "happy",
  surprised: "surprised",
  waving: "happy",
};

export const Mascot = ({
  pose = "idle",
  expression,
  size = 200,
  flipX = false,
}: MascotProps) => {
  const frame = useCurrentFrame();
  const expr = expression ?? POSE_EXPRESSIONS[pose];

  const breath = 1 + Math.sin(frame * 0.05) * 0.012;
  const blinkPhase = frame % 90;
  const blinking = expr !== "happy" && expr !== "wink" && blinkPhase > 85;

  const waveAngle = pose === "waving" ? Math.sin(frame * 0.28) * 22 : 0;
  const bulbBob = pose === "lightbulb" ? Math.sin(frame * 0.12) * 3 : 0;
  const bulbGlowScale =
    pose === "lightbulb" ? 1 + Math.sin(frame * 0.16) * 0.18 : 1;

  return (
    <svg
      width={size}
      height={size * 1.25}
      viewBox="-20 -30 240 280"
      style={{ transform: flipX ? "scaleX(-1)" : "none", overflow: "visible" }}
    >
      <g
        style={{
          transform: `scale(${breath})`,
          transformOrigin: "100px 220px",
          transformBox: "fill-box",
        }}
      >
        <BulbGlow pose={pose} scale={bulbGlowScale} bob={bulbBob} />

        <Body />

        <LeftArm pose={pose} />
        <RightArm pose={pose} waveAngle={waveAngle} />

        <Hood />
        <Face expr={expr} blinking={blinking} pose={pose} />

        <FrontHand pose={pose} />

        <Lightbulb pose={pose} bob={bulbBob} />
      </g>
    </svg>
  );
};

// ─── HOOD + HEAD ──────────────────────────────────────────────

const Hood = () => (
  <>
    {/* Hood outer (gold) */}
    <path
      d="M 18 105
         C 18 45, 55 12, 100 12
         C 145 12, 182 45, 182 105
         C 182 135, 172 152, 158 158
         L 158 162
         L 42 162
         L 42 158
         C 28 152, 18 135, 18 105 Z"
      fill={C.hood}
      stroke={C.outline}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    {/* Hood inner shading */}
    <path
      d="M 35 100 C 35 55, 65 30, 100 30 C 135 30, 165 55, 165 100"
      fill="none"
      stroke={C.hoodDark}
      strokeWidth={2}
      opacity={0.35}
    />
    {/* Highlight on top */}
    <path
      d="M 60 35 Q 80 22, 100 22"
      fill="none"
      stroke={C.hoodLight}
      strokeWidth={4}
      strokeLinecap="round"
    />
    {/* Tiny millet/wheat tuft on top (双关小米) */}
    <g transform="translate(100, 6)">
      <ellipse cx={0} cy={0} rx={4} ry={9} fill={C.filament} stroke={C.outline} strokeWidth={1.5} />
      <ellipse cx={-3} cy={2} rx={2.5} ry={5} fill={C.bulb} stroke={C.outline} strokeWidth={1} />
      <ellipse cx={3} cy={2} rx={2.5} ry={5} fill={C.bulb} stroke={C.outline} strokeWidth={1} />
    </g>

    {/* Face circle (cream, on top of hood) */}
    <ellipse
      cx={100}
      cy={102}
      rx={50}
      ry={52}
      fill={C.face}
      stroke={C.outline}
      strokeWidth={2.5}
    />
    {/* Subtle face shadow near hood edge */}
    <path
      d="M 55 105 Q 60 140, 100 148 Q 140 140, 145 105"
      fill="none"
      stroke={C.faceShadow}
      strokeWidth={6}
      strokeLinecap="round"
      opacity={0.5}
    />
  </>
);

// ─── BODY ──────────────────────────────────────────────────────

const Body = () => (
  <>
    <path
      d="M 50 160
         L 50 215
         Q 50 235 70 235
         L 130 235
         Q 150 235 150 215
         L 150 160 Z"
      fill={C.body}
      stroke={C.outline}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    {/* Body side shadow */}
    <path
      d="M 50 160 L 50 215 Q 50 235 70 235 L 72 235 L 65 160 Z"
      fill={C.bodyShadow}
      opacity={0.5}
    />
    {/* Center seam (very subtle) */}
    <line
      x1={100}
      y1={170}
      x2={100}
      y2={230}
      stroke={C.outline}
      strokeWidth={1}
      opacity={0.12}
    />
    {/* Cute pocket detail */}
    <rect
      x={82}
      y={195}
      width={36}
      height={22}
      rx={4}
      fill="none"
      stroke={C.outline}
      strokeWidth={1.5}
      opacity={0.4}
    />
  </>
);

// ─── ARMS (behind face) ────────────────────────────────────────

const LeftArm = ({ pose }: { pose: MascotPose }) => {
  if (pose === "surprised") {
    return (
      <g>
        <path
          d="M 55 165 Q 30 130, 28 95"
          fill="none"
          stroke={C.outline}
          strokeWidth={3}
        />
        <path
          d="M 58 168 Q 32 132, 30 95"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <circle cx={28} cy={90} r={11} fill={C.body} stroke={C.outline} strokeWidth={3} />
      </g>
    );
  }
  if (pose === "lightbulb") {
    return (
      <g>
        <path
          d="M 55 165 Q 38 145, 40 120"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 55 165 Q 38 145, 40 120"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        <circle cx={40} cy={115} r={11} fill={C.body} stroke={C.outline} strokeWidth={3} />
      </g>
    );
  }
  // idle / thinking / pointing / ok / waving — left arm tucked
  return (
    <g>
      <path
        d="M 55 165 Q 45 195, 55 225"
        stroke={C.body}
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 55 165 Q 45 195, 55 225"
        stroke={C.outline}
        strokeWidth={3}
        fill="none"
      />
      <circle cx={56} cy={228} r={10} fill={C.body} stroke={C.outline} strokeWidth={2.5} />
    </g>
  );
};

const RightArm = ({ pose, waveAngle }: { pose: MascotPose; waveAngle: number }) => {
  if (pose === "surprised") {
    return (
      <g>
        <path
          d="M 145 165 Q 170 130, 172 95"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 165 Q 170 130, 172 95"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        <circle cx={172} cy={90} r={11} fill={C.body} stroke={C.outline} strokeWidth={3} />
      </g>
    );
  }
  if (pose === "lightbulb") {
    return (
      <g>
        <path
          d="M 145 165 Q 162 145, 160 120"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 165 Q 162 145, 160 120"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        <circle cx={160} cy={115} r={11} fill={C.body} stroke={C.outline} strokeWidth={3} />
      </g>
    );
  }
  if (pose === "pointing") {
    return (
      <g>
        <path
          d="M 145 170 Q 175 165, 200 158"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 170 Q 175 165, 200 158"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        {/* Hand pointing — finger out */}
        <g transform="translate(200, 158)">
          <circle cx={0} cy={0} r={10} fill={C.body} stroke={C.outline} strokeWidth={3} />
          {/* Finger */}
          <rect
            x={6}
            y={-3}
            width={14}
            height={6}
            rx={3}
            fill={C.body}
            stroke={C.outline}
            strokeWidth={2.5}
          />
        </g>
      </g>
    );
  }
  if (pose === "waving") {
    return (
      <g
        style={{
          transformOrigin: "145px 165px",
          transform: `rotate(${waveAngle}deg)`,
          transformBox: "fill-box",
        }}
      >
        <path
          d="M 145 165 Q 165 110, 175 70"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 165 Q 165 110, 175 70"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        {/* Open hand */}
        <g transform="translate(175, 65)">
          <circle cx={0} cy={0} r={13} fill={C.body} stroke={C.outline} strokeWidth={3} />
          {/* Fingers hint */}
          <path
            d="M -6 -8 L -6 -14 M 0 -10 L 0 -16 M 6 -8 L 6 -14"
            stroke={C.outline}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </g>
      </g>
    );
  }
  if (pose === "ok") {
    return (
      <g>
        <path
          d="M 145 165 Q 165 140, 175 115"
          stroke={C.body}
          strokeWidth={14}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 165 Q 165 140, 175 115"
          stroke={C.outline}
          strokeWidth={3}
          fill="none"
        />
        {/* Thumbs up hand */}
        <g transform="translate(175, 112)">
          <circle cx={0} cy={0} r={11} fill={C.body} stroke={C.outline} strokeWidth={3} />
          {/* Thumb up */}
          <rect
            x={-4}
            y={-18}
            width={8}
            height={12}
            rx={3.5}
            fill={C.body}
            stroke={C.outline}
            strokeWidth={2.5}
          />
        </g>
      </g>
    );
  }
  // idle / thinking — right arm tucked
  return (
    <g>
      <path
        d="M 145 165 Q 155 195, 145 225"
        stroke={C.body}
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 145 165 Q 155 195, 145 225"
        stroke={C.outline}
        strokeWidth={3}
        fill="none"
      />
      <circle cx={144} cy={228} r={10} fill={C.body} stroke={C.outline} strokeWidth={2.5} />
    </g>
  );
};

// FrontHand renders on top of face (for thinking pose)
const FrontHand = ({ pose }: { pose: MascotPose }) => {
  if (pose === "thinking") {
    return (
      <g>
        {/* Arm bent up to chin */}
        <path
          d="M 145 170 Q 140 150, 130 140"
          stroke={C.body}
          strokeWidth={13}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 145 170 Q 140 150, 130 140"
          stroke={C.outline}
          strokeWidth={2.5}
          fill="none"
        />
        {/* Hand at chin */}
        <circle cx={128} cy={140} r={11} fill={C.body} stroke={C.outline} strokeWidth={2.5} />
      </g>
    );
  }
  return null;
};

// ─── FACE (eyes + mouth + cheeks) ──────────────────────────────

const Face = ({
  expr,
  blinking,
  pose,
}: {
  expr: MascotExpression;
  blinking: boolean;
  pose: MascotPose;
}) => {
  const effExpr = blinking ? "happy" : expr;

  return (
    <g>
      <Eyes expr={effExpr} />
      <Mouth expr={effExpr} />
      {/* Blush cheeks */}
      <ellipse cx={72} cy={118} rx={6} ry={3.5} fill={C.blush} opacity={0.55} />
      <ellipse cx={128} cy={118} rx={6} ry={3.5} fill={C.blush} opacity={0.55} />
      {/* Glasses hint (subtle, makes him look nerdy) */}
      {pose !== "surprised" && (
        <path
          d="M 76 100 L 124 100"
          stroke={C.outline}
          strokeWidth={1}
          opacity={0.25}
        />
      )}
    </g>
  );
};

const Eyes = ({ expr }: { expr: MascotExpression }) => {
  const leftX = 80;
  const rightX = 120;
  const y = 105;

  if (expr === "happy") {
    // Closed-eye smile arcs ^ ^
    return (
      <>
        <path d={`M ${leftX - 7} ${y + 2} Q ${leftX} ${y - 6}, ${leftX + 7} ${y + 2}`} stroke={C.eye} strokeWidth={3} fill="none" strokeLinecap="round" />
        <path d={`M ${rightX - 7} ${y + 2} Q ${rightX} ${y - 6}, ${rightX + 7} ${y + 2}`} stroke={C.eye} strokeWidth={3} fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (expr === "wink") {
    return (
      <>
        <path d={`M ${leftX - 7} ${y + 2} Q ${leftX} ${y - 6}, ${leftX + 7} ${y + 2}`} stroke={C.eye} strokeWidth={3} fill="none" strokeLinecap="round" />
        <ellipse cx={rightX} cy={y} rx={4} ry={5.5} fill={C.eye} />
        <ellipse cx={rightX + 1.5} cy={y - 1.5} rx={1.2} ry={1.5} fill="#fff" />
      </>
    );
  }
  if (expr === "surprised") {
    return (
      <>
        <ellipse cx={leftX} cy={y} rx={6.5} ry={7.5} fill="#fff" stroke={C.eye} strokeWidth={2} />
        <ellipse cx={leftX} cy={y + 0.5} rx={3} ry={4} fill={C.eye} />
        <ellipse cx={rightX} cy={y} rx={6.5} ry={7.5} fill="#fff" stroke={C.eye} strokeWidth={2} />
        <ellipse cx={rightX} cy={y + 0.5} rx={3} ry={4} fill={C.eye} />
      </>
    );
  }
  if (expr === "excited") {
    // Sparkle eyes — star/diamond shape
    return (
      <>
        <ellipse cx={leftX} cy={y} rx={5} ry={6.5} fill={C.eye} />
        <ellipse cx={leftX + 1.5} cy={y - 2} rx={1.8} ry={2.2} fill="#fff" />
        <ellipse cx={leftX - 1.5} cy={y + 3} rx={0.8} ry={1} fill="#fff" />
        <ellipse cx={rightX} cy={y} rx={5} ry={6.5} fill={C.eye} />
        <ellipse cx={rightX + 1.5} cy={y - 2} rx={1.8} ry={2.2} fill="#fff" />
        <ellipse cx={rightX - 1.5} cy={y + 3} rx={0.8} ry={1} fill="#fff" />
      </>
    );
  }
  if (expr === "curious") {
    // Slightly larger eyes, looking up
    return (
      <>
        <ellipse cx={leftX} cy={y} rx={5} ry={6} fill={C.eye} />
        <ellipse cx={leftX + 1} cy={y - 2} rx={1.5} ry={1.8} fill="#fff" />
        <ellipse cx={rightX} cy={y} rx={5} ry={6} fill={C.eye} />
        <ellipse cx={rightX + 1} cy={y - 2} rx={1.5} ry={1.8} fill="#fff" />
      </>
    );
  }
  // normal
  return (
    <>
      <ellipse cx={leftX} cy={y} rx={4} ry={5.5} fill={C.eye} />
      <ellipse cx={leftX + 1} cy={y - 1.5} rx={1.2} ry={1.5} fill="#fff" />
      <ellipse cx={rightX} cy={y} rx={4} ry={5.5} fill={C.eye} />
      <ellipse cx={rightX + 1} cy={y - 1.5} rx={1.2} ry={1.5} fill="#fff" />
    </>
  );
};

const Mouth = ({ expr }: { expr: MascotExpression }) => {
  const y = 130;
  if (expr === "happy") {
    return (
      <path
        d={`M 90 ${y} Q 100 ${y + 9}, 110 ${y}`}
        stroke={C.mouth}
        strokeWidth={2.8}
        fill="none"
        strokeLinecap="round"
      />
    );
  }
  if (expr === "excited") {
    return (
      <path
        d={`M 88 ${y - 1} Q 100 ${y + 12}, 112 ${y - 1} L 110 ${y + 1} Q 100 ${y + 7}, 90 ${y + 1} Z`}
        fill={C.mouth}
        stroke={C.mouth}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    );
  }
  if (expr === "surprised") {
    return <ellipse cx={100} cy={y + 3} rx={4.5} ry={6} fill={C.mouth} />;
  }
  if (expr === "curious") {
    return (
      <path
        d={`M 94 ${y + 2} Q 100 ${y + 5}, 106 ${y + 2}`}
        stroke={C.mouth}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
    );
  }
  if (expr === "wink") {
    return (
      <path
        d={`M 90 ${y} Q 102 ${y + 8}, 112 ${y - 1}`}
        stroke={C.mouth}
        strokeWidth={2.8}
        fill="none"
        strokeLinecap="round"
      />
    );
  }
  // normal
  return (
    <path
      d={`M 94 ${y + 2} Q 100 ${y + 4}, 106 ${y + 2}`}
      stroke={C.mouth}
      strokeWidth={2.3}
      fill="none"
      strokeLinecap="round"
    />
  );
};

// ─── LIGHTBULB ACCESSORY ───────────────────────────────────────

const BulbGlow = ({
  pose,
  scale,
  bob,
}: {
  pose: MascotPose;
  scale: number;
  bob: number;
}) => {
  if (pose !== "lightbulb") return null;
  return (
    <g transform={`translate(100, ${-15 + bob})`}>
      <ellipse cx={0} cy={0} rx={70 * scale} ry={50 * scale} fill={C.bulbGlow} opacity={0.25} />
      <ellipse cx={0} cy={0} rx={45 * scale} ry={35 * scale} fill={C.bulb} opacity={0.2} />
    </g>
  );
};

const Lightbulb = ({ pose, bob }: { pose: MascotPose; bob: number }) => {
  if (pose !== "lightbulb") return null;
  return (
    <g transform={`translate(100, ${-15 + bob})`}>
      {/* Bulb body */}
      <path
        d="M -14 -8
           C -14 -22, 14 -22, 14 -8
           C 14 0, 10 8, 8 12
           L -8 12
           C -10 8, -14 0, -14 -8 Z"
        fill={C.bulb}
        stroke={C.outline}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* Filament */}
      <path
        d="M -5 0 Q -3 -4, 0 -4 Q 3 -4, 5 0"
        stroke={C.filament}
        strokeWidth={1.5}
        fill="none"
        strokeLinecap="round"
      />
      {/* Base (screw threads) */}
      <rect x={-7} y={12} width={14} height={3.5} fill="#aaa" stroke={C.outline} strokeWidth={1.5} />
      <rect x={-6} y={15.5} width={12} height={3} fill="#888" stroke={C.outline} strokeWidth={1.5} />
      <rect x={-4} y={18.5} width={8} height={3} fill="#666" stroke={C.outline} strokeWidth={1.5} />
      {/* Highlight on bulb */}
      <ellipse cx={-5} cy={-10} rx={2.5} ry={4} fill="#fff" opacity={0.7} />
    </g>
  );
};
