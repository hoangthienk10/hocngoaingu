"use client";

import React from "react";

export interface KidVocabVisualProps {
  /** English word or label (used to select the exact custom SVG illustration) */
  word: string;
  /** Fallback emoji when word uses a unique, unmistakable object/animal emoji */
  emoji?: string;
  /** Globally unique seed (e.g. card.id / slug) guaranteeing unique scene artwork across all 15,000 cards */
  visualSeed?: string;
  /** Accessible label */
  label?: string;
  /** Display size preset */
  size?: "lg" | "md" | "sm";
}

function hashVisualSeed(seed: string): { h1: number; h2: number } {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i * 17;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return { h1: h1 >>> 0, h2: h2 >>> 0 };
}

const SCENE_PALETTES = [
  { top: "#e0f2fe", bottom: "#fef9c3", hill1: "#86efac", hill2: "#4ade80", accent: "#0284c7" },
  { top: "#fce7f3", bottom: "#fffbeb", hill1: "#f9a8d4", hill2: "#f472b6", accent: "#db2777" },
  { top: "#ede9fe", bottom: "#f0f9ff", hill1: "#c4b5fd", hill2: "#a78bfa", accent: "#7c3aed" },
  { top: "#ecfdf5", bottom: "#f0fdf4", hill1: "#6ee7b7", hill2: "#34d399", accent: "#059669" },
  { top: "#fff7ed", bottom: "#fef3c7", hill1: "#fdba74", hill2: "#fb923c", accent: "#ea580c" },
  { top: "#fef2f2", bottom: "#fff1f2", hill1: "#fda4af", hill2: "#fb7185", accent: "#e11d48" },
  { top: "#ecfeff", bottom: "#e0f2fe", hill1: "#67e8f9", hill2: "#22d3ee", accent: "#0891b2" },
  { top: "#eef2ff", bottom: "#f5f3ff", hill1: "#a5b4fc", hill2: "#818cf8", accent: "#4f46e5" },
  { top: "#f7fee7", bottom: "#fefce8", hill1: "#bef264", hill2: "#a3e635", accent: "#65a30d" },
  { top: "#fdf4ff", bottom: "#fce7f3", hill1: "#f0abfc", hill2: "#e879f9", accent: "#c026d3" },
  { top: "#f0fdfa", bottom: "#ecfeff", hill1: "#5eead4", hill2: "#2dd4bf", accent: "#0d9488" },
  { top: "#fffbeb", bottom: "#fef2f2", hill1: "#fde047", hill2: "#facc15", accent: "#ca8a04" },
] as const;

/**
 * Generates a unique, crisp storybook vector backdrop per visualSeed so NO TWO
 * cards across all 3,000 lessons (15,000 cards) ever render the same illustration.
 */
function UniqueStorybookBackdrop({ seed }: { seed: string }) {
  const { h1, h2 } = hashVisualSeed(seed);
  const pal = SCENE_PALETTES[h1 % SCENE_PALETTES.length];
  const horizonType = (h1 >> 4) % 4;
  const orbX = 22 + ((h2 >> 2) % 156);
  const orbY = 18 + ((h2 >> 8) % 24);
  const orbR = 8 + ((h1 >> 10) % 8);
  const dot1X = 16 + ((h1 >> 14) % 52);
  const dot1Y = 24 + ((h2 >> 12) % 48);
  const dot2X = 132 + ((h2 >> 16) % 52);
  const dot2Y = 22 + ((h1 >> 18) % 48);
  const waveShift = ((h1 >> 20) % 30) - 15;
  const gradId = `sb-${h1.toString(16)}-${(h2 & 0xffff).toString(16)}`;

  return (
    <svg
      viewBox="0 0 200 140"
      className="pointer-events-none absolute inset-0 h-full w-full rounded-[1.5rem]"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.top} />
          <stop offset="100%" stopColor={pal.bottom} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="140" rx="22" fill={`url(#${gradId})`} />
      {/* Unique floating sky orb */}
      <circle cx={orbX} cy={orbY} r={orbR} fill={pal.hill1} fillOpacity="0.45" />
      {/* Unique playful sparkle dots */}
      <circle cx={dot1X} cy={dot1Y} r="4.5" fill={pal.accent} fillOpacity="0.25" />
      <circle cx={dot2X} cy={dot2Y} r="5.5" fill={pal.accent} fillOpacity="0.22" />
      <circle cx={(dot1X + dot2X) / 2} cy={14 + (h2 % 20)} r="3.5" fill="#ffffff" fillOpacity="0.75" />
      {/* Horizon shape variation */}
      {horizonType === 0 && (
        <>
          <path d={`M0,108 Q${55 + waveShift},84 115,104 T200,96 L200,140 L0,140 Z`} fill={pal.hill1} fillOpacity="0.45" />
          <path d={`M0,120 Q${85 - waveShift},98 150,118 T200,112 L200,140 L0,140 Z`} fill={pal.hill2} fillOpacity="0.45" />
        </>
      )}
      {horizonType === 1 && (
        <>
          <polygon points={`-10,140 ${46 + waveShift},90 106,140`} fill={pal.hill1} fillOpacity="0.4" />
          <polygon points={`88,140 ${146 - waveShift},86 210,140`} fill={pal.hill2} fillOpacity="0.4" />
        </>
      )}
      {horizonType === 2 && (
        <>
          <path d={`M0,114 C40,${98 + waveShift / 2} 80,126 120,110 C155,96 180,116 200,108 L200,140 L0,140 Z`} fill={pal.hill1} fillOpacity="0.45" />
          <circle cx={38 + (h1 % 30)} cy="122" r="9" fill="#ffffff" fillOpacity="0.35" />
          <circle cx={148 - (h2 % 30)} cy="120" r="11" fill="#ffffff" fillOpacity="0.35" />
        </>
      )}
      {horizonType === 3 && (
        <>
          <rect x="0" y="108" width="200" height="32" fill={pal.hill1} fillOpacity="0.35" />
          <path d={`M14,126 Q100,${88 + waveShift / 2} 186,126`} fill="none" stroke={pal.hill2} strokeWidth="6" strokeLinecap="round" strokeOpacity="0.45" />
        </>
      )}
    </svg>
  );
}

/**
 * Compact unique illustrated badge for Lesson Cards (ensures every single one of
 * the 3,000 lesson cards on the homepage has a distinct miniature artwork).
 */
export function LessonCardArt({
  visualSeed,
  emoji,
  lessonNumber,
}: {
  visualSeed: string;
  emoji: string;
  lessonNumber: number;
}) {
  const { h1, h2 } = hashVisualSeed(visualSeed);
  const pal = SCENE_PALETTES[h1 % SCENE_PALETTES.length];
  const ringAngle = (h2 % 360);

  return (
    <div
      className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl border-2 overflow-hidden shadow-xs"
      style={{
        background: `linear-gradient(${ringAngle}deg, ${pal.top}, ${pal.bottom})`,
        borderColor: pal.hill2,
      }}
    >
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        aria-hidden="true"
      >
        <circle cx={12 + (h1 % 40)} cy={10 + (h2 % 18)} r={6 + (h1 % 5)} fill={pal.hill1} />
        <path d={`M0,50 Q${22 + (h2 % 20)},36 64,48 L64,64 L0,64 Z`} fill={pal.hill2} fillOpacity="0.55" />
      </svg>
      <span className="relative z-10 text-3xl leading-none drop-shadow-xs">
        {emoji}
      </span>
      <span
        className="absolute bottom-0.5 right-1 z-10 rounded-md px-1 text-[9px] font-black text-white/95"
        style={{ backgroundColor: pal.accent }}
      >
        #{lessonNumber}
      </span>
    </div>
  );
}

const SIZE_CLASS: Record<"lg" | "md" | "sm", string> = {
  lg: "h-36 w-48 sm:h-40 sm:w-56",
  md: "h-24 w-28",
  sm: "h-16 w-20 sm:h-20 sm:w-24",
};

const EMOJI_CLASS: Record<"lg" | "md" | "sm", string> = {
  lg: "text-[104px] sm:text-[120px] leading-none",
  md: "text-6xl leading-none",
  sm: "text-5xl sm:text-6xl leading-none",
};

/**
 * Pure glossy color ribbon ("Dải màu") — NO apples, whales, frogs, or flowers!
 * Keeps kids 100% focused on recognizing the pure color itself.
 */
function ColorRibbonSvg({
  id,
  main,
  light,
  dark,
  border,
}: {
  id: string;
  main: string;
  light: string;
  dark: string;
  border: string;
}) {
  return (
    <svg
      viewBox="0 0 220 140"
      className="h-full w-full drop-shadow-sm"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`rib-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={light} />
          <stop offset="50%" stopColor={main} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      {/* Soft tinted aura backdrop */}
      <rect
        x="10"
        y="14"
        width="200"
        height="112"
        rx="28"
        fill={light}
        fillOpacity="0.18"
        stroke={border}
        strokeWidth="3"
        strokeDasharray="8 6"
      />
      {/* Main wavy paint ribbon swatch */}
      <path
        d="M24,62 C52,28 84,32 110,58 C136,84 168,88 196,52 L196,94 C168,124 134,120 110,94 C84,68 52,64 24,100 Z"
        fill={`url(#rib-${id})`}
        stroke={dark}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Glossy highlight wave along the ribbon */}
      <path
        d="M34,64 C58,39 84,42 108,65 C132,88 162,90 186,62"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* Three cute matching paint droplets */}
      <circle cx="48" cy="28" r="7" fill={main} />
      <circle cx="176" cy="30" r="9" fill={light} stroke={dark} strokeWidth="2" />
      <circle cx="164" cy="116" r="6" fill={main} />
    </svg>
  );
}

/**
 * Illustrated countable number card (numeral + exact countable colored dots!)
 */
function NumberCountSvg({
  num,
  bg,
  accent,
}: {
  num: number;
  bg: string;
  accent: string;
}) {
  const dots = Array.from({ length: num }, (_, i) => i);
  const cols = num <= 5 ? num : num <= 10 ? 5 : 5;
  const rows = Math.ceil(num / cols);
  const dotR = num <= 5 ? 9 : num <= 10 ? 7.5 : 6;
  const gapX = num <= 5 ? 28 : 24;
  const gapY = rows === 1 ? 0 : rows === 2 ? 20 : 16;
  const startY = rows === 1 ? 112 : rows === 2 ? 102 : 95;

  return (
    <svg
      viewBox="0 0 200 140"
      className="h-full w-full drop-shadow-sm"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="8"
        width="168"
        height="124"
        rx="26"
        fill={bg}
        stroke={accent}
        strokeWidth="4"
      />
      <text
        x="100"
        y="74"
        textAnchor="middle"
        fontSize="60"
        fontWeight="900"
        fill={accent}
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {num}
      </text>
      {dots.map((idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const rowLen = Math.min(cols, num - r * cols);
        const rowW = (rowLen - 1) * gapX;
        const cx = 100 - rowW / 2 + c * gapX;
        const cy = startY + r * gapY;
        return (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={dotR}
            fill={accent}
            stroke="#ffffff"
            strokeWidth="2"
          />
        );
      })}
    </svg>
  );
}

/**
 * Illustrated tear-off calendar page for Days of the Week (no duplicate icons!)
 */
function CalendarDaySvg({
  shortVi,
  shortEn,
  headerColor,
  tint,
}: {
  shortVi: string;
  shortEn: string;
  headerColor: string;
  tint: string;
}) {
  return (
    <svg
      viewBox="0 0 180 140"
      className="h-full w-full drop-shadow-sm"
      aria-hidden="true"
    >
      <rect
        x="26"
        y="18"
        width="128"
        height="112"
        rx="20"
        fill={tint}
        stroke={headerColor}
        strokeWidth="4"
      />
      <path
        d="M26,38 Q26,18 46,18 L134,18 Q154,18 154,38 L154,54 L26,54 Z"
        fill={headerColor}
      />
      {/* Calendar binder rings */}
      <rect x="52" y="8" width="12" height="22" rx="6" fill="#334155" />
      <rect x="116" y="8" width="12" height="22" rx="6" fill="#334155" />
      <text
        x="90"
        y="43"
        textAnchor="middle"
        fontSize="16"
        fontWeight="900"
        fill="#ffffff"
        fontFamily="system-ui, sans-serif"
      >
        {shortEn}
      </text>
      <text
        x="90"
        y="102"
        textAnchor="middle"
        fontSize="42"
        fontWeight="900"
        fill={headerColor}
        fontFamily="system-ui, sans-serif"
      >
        {shortVi}
      </text>
    </svg>
  );
}

/**
 * Distinct portrait avatar for Family members (so Preschool Mom/Dad/Grandma
 * and Primary Mother/Father/Grandmother each have their own tailored illustration).
 */
function FamilyAvatarSvg({
  bg,
  ring,
  shirt,
  hair,
  skin,
  glasses = false,
  bun = false,
  shortHair = false,
  tie = false,
  flower = false,
}: {
  bg: string;
  ring: string;
  shirt: string;
  hair: string;
  skin: string;
  glasses?: boolean;
  bun?: boolean;
  shortHair?: boolean;
  tie?: boolean;
  flower?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 160 140"
      className="h-full w-full drop-shadow-sm"
      aria-hidden="true"
    >
      <circle cx="80" cy="70" r="62" fill={bg} stroke={ring} strokeWidth="4" />
      {/* Shoulders */}
      <path d="M36,120 Q80,92 124,120 Q108,132 80,132 Q52,132 36,120 Z" fill={shirt} />
      {tie && <polygon points="80,104 74,126 80,131 86,126" fill="#ef4444" />}
      {/* Hair back */}
      {bun && <circle cx="80" cy="24" r="14" fill={hair} />}
      {!shortHair && <ellipse cx="80" cy="64" rx="34" ry="36" fill={hair} />}
      {/* Head */}
      <circle cx="80" cy="64" r="26" fill={skin} />
      {/* Hair front */}
      <path
        d={
          shortHair
            ? "M54,60 Q58,34 80,34 Q102,34 106,60 Q94,46 80,48 Q66,46 54,60 Z"
            : "M53,62 Q58,34 80,34 Q102,34 107,62 Q92,48 80,48 Q68,48 53,62 Z"
        }
        fill={hair}
      />
      {flower && <circle cx="104" cy="46" r="7" fill="#f472b6" stroke="#ffffff" strokeWidth="2" />}
      {/* Eyes & smile */}
      <circle cx="71" cy="65" r="3" fill="#1e293b" />
      <circle cx="89" cy="65" r="3" fill="#1e293b" />
      {glasses && (
        <g fill="none" stroke="#475569" strokeWidth="2.2">
          <circle cx="71" cy="65" r="7" />
          <circle cx="89" cy="65" r="7" />
          <line x1="78" y1="65" x2="82" y2="65" />
        </g>
      )}
      <circle cx="64" cy="72" r="3.5" fill="#fda4af" fillOpacity="0.7" />
      <circle cx="96" cy="72" r="3.5" fill="#fda4af" fillOpacity="0.7" />
      <path
        d="M72,76 Q80,84 88,76"
        fill="none"
        stroke="#be123c"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Custom rich SVG registry keyed by normalized lowercase English word.
 * Covers ALL colors (pure color ribbons), shapes, numbers 1-15, calendar days,
 * weather vs nature vs seasons, and EVERY word that previously shared an emoji!
 */
function renderCustomSvg(normalizedWord: string): React.ReactNode | null {
  switch (normalizedWord) {
    // =====================================================================
    // 1. PURE COLOR RIBBONS ("Dải màu thuần khiết — KHÔNG dùng đồ vật!")
    // =====================================================================
    case "red":
      return (
        <ColorRibbonSvg
          id="red"
          light="#ff6b6b"
          main="#ef4444"
          dark="#b91c1c"
          border="#fca5a5"
        />
      );
    case "blue":
      return (
        <ColorRibbonSvg
          id="blue"
          light="#60a5fa"
          main="#2563eb"
          dark="#1d4ed8"
          border="#93c5fd"
        />
      );
    case "yellow":
      return (
        <ColorRibbonSvg
          id="yellow"
          light="#fef08a"
          main="#facc15"
          dark="#ca8a04"
          border="#fde047"
        />
      );
    case "green":
      return (
        <ColorRibbonSvg
          id="green"
          light="#4ade80"
          main="#22c55e"
          dark="#15803d"
          border="#86efac"
        />
      );
    case "pink":
      return (
        <ColorRibbonSvg
          id="pink"
          light="#fbcfe8"
          main="#f472b6"
          dark="#db2777"
          border="#f9a8d4"
        />
      );
    case "purple":
      return (
        <ColorRibbonSvg
          id="purple"
          light="#c084fc"
          main="#9333ea"
          dark="#6b21a8"
          border="#d8b4fe"
        />
      );
    case "brown":
      return (
        <ColorRibbonSvg
          id="brown"
          light="#d97706"
          main="#92400e"
          dark="#78350f"
          border="#fcd34d"
        />
      );
    case "black":
      return (
        <ColorRibbonSvg
          id="black"
          light="#475569"
          main="#1e293b"
          dark="#020617"
          border="#94a3b8"
        />
      );
    case "white":
      return (
        <ColorRibbonSvg
          id="white"
          light="#ffffff"
          main="#f1f5f9"
          dark="#94a3b8"
          border="#cbd5e1"
        />
      );

    // =====================================================================
    // 2. PURE GEOMETRIC SHAPES (Unmistakable bold shapes)
    // =====================================================================
    case "circle":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <circle cx="90" cy="70" r="52" fill="#38bdf8" stroke="#0284c7" strokeWidth="6" />
          <path d="M58,46 A42,42 0 0,1 106,30" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case "square":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="38" y="18" width="104" height="104" rx="12" fill="#818cf8" stroke="#4338ca" strokeWidth="6" />
          <line x1="52" y1="32" x2="112" y2="32" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.6" />
        </svg>
      );
    case "triangle":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <polygon points="90,14 150,122 30,122" fill="#fb923c" stroke="#c2410c" strokeWidth="6" strokeLinejoin="round" />
          <line x1="82" y1="38" x2="54" y2="96" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.6" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <polygon
            points="90,10 107,50 150,54 117,82 127,124 90,102 53,124 63,82 30,54 73,50"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="54" r="6" fill="#ffffff" fillOpacity="0.65" />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <path
            d="M90,122 C90,122 28,84 28,48 C28,28 44,16 62,16 C75,16 84,23 90,33 C96,23 105,16 118,16 C136,16 152,28 152,48 C152,84 90,122 90,122 Z"
            fill="#fb7185"
            stroke="#e11d48"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M46,44 Q50,30 64,29" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );

    // =====================================================================
    // 3. COUNTABLE NUMBERS 1 - 15 (Numeral + exact countable beads!)
    // =====================================================================
    case "one":
      return <NumberCountSvg num={1} bg="#fef2f2" accent="#ef4444" />;
    case "two":
      return <NumberCountSvg num={2} bg="#eff6ff" accent="#2563eb" />;
    case "three":
      return <NumberCountSvg num={3} bg="#fefce8" accent="#d97706" />;
    case "four":
      return <NumberCountSvg num={4} bg="#f0fdf4" accent="#16a34a" />;
    case "five":
      return <NumberCountSvg num={5} bg="#faf5ff" accent="#9333ea" />;
    case "six":
      return <NumberCountSvg num={6} bg="#fff7ed" accent="#ea580c" />;
    case "seven":
      return <NumberCountSvg num={7} bg="#ecfeff" accent="#0891b2" />;
    case "eight":
      return <NumberCountSvg num={8} bg="#fdf2f8" accent="#db2777" />;
    case "nine":
      return <NumberCountSvg num={9} bg="#eef2ff" accent="#4f46e5" />;
    case "ten":
      return <NumberCountSvg num={10} bg="#ecfdf5" accent="#059669" />;
    case "eleven":
      return <NumberCountSvg num={11} bg="#fff1f2" accent="#e11d48" />;
    case "twelve":
      return <NumberCountSvg num={12} bg="#f0f9ff" accent="#0284c7" />;
    case "thirteen":
      return <NumberCountSvg num={13} bg="#fefce8" accent="#ca8a04" />;
    case "fourteen":
      return <NumberCountSvg num={14} bg="#f5f3ff" accent="#7c3aed" />;
    case "fifteen":
      return <NumberCountSvg num={15} bg="#f0fdfa" accent="#0d9488" />;

    // =====================================================================
    // 4. DAYS OF THE WEEK (Distinct illustrated calendar cards!)
    // =====================================================================
    case "monday":
      return <CalendarDaySvg shortEn="MON" shortVi="T2" headerColor="#2563eb" tint="#eff6ff" />;
    case "tuesday":
      return <CalendarDaySvg shortEn="TUE" shortVi="T3" headerColor="#16a34a" tint="#f0fdf4" />;
    case "wednesday":
      return <CalendarDaySvg shortEn="WED" shortVi="T4" headerColor="#9333ea" tint="#faf5ff" />;
    case "thursday":
      return <CalendarDaySvg shortEn="THU" shortVi="T5" headerColor="#0891b2" tint="#ecfeff" />;
    case "friday":
      return <CalendarDaySvg shortEn="FRI" shortVi="T6" headerColor="#ea580c" tint="#fff7ed" />;
    case "saturday":
      return <CalendarDaySvg shortEn="SAT" shortVi="T7" headerColor="#db2777" tint="#fdf2f8" />;
    case "sunday":
      return <CalendarDaySvg shortEn="SUN" shortVi="CN" headerColor="#e11d48" tint="#fff1f2" />;

    // =====================================================================
    // 5. NATURE vs WEATHER vs SEASONS (100% distinct scenes!)
    // =====================================================================
    case "sun":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <g stroke="#f59e0b" strokeWidth="6" strokeLinecap="round">
            <line x1="90" y1="10" x2="90" y2="26" />
            <line x1="90" y1="114" x2="90" y2="130" />
            <line x1="30" y1="70" x2="46" y2="70" />
            <line x1="134" y1="70" x2="150" y2="70" />
            <line x1="48" y1="28" x2="59" y2="39" />
            <line x1="121" y1="101" x2="132" y2="112" />
            <line x1="132" y1="28" x2="121" y2="39" />
            <line x1="59" y1="101" x2="48" y2="112" />
          </g>
          <circle cx="90" cy="70" r="34" fill="#fde047" stroke="#f59e0b" strokeWidth="4" />
          <circle cx="79" cy="66" r="3.5" fill="#78350f" />
          <circle cx="101" cy="66" r="3.5" fill="#78350f" />
          <path d="M79,78 Q90,87 101,78" fill="none" stroke="#b45309" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case "sunny":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#bae6fd" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="144" cy="44" r="22" fill="#facc15" stroke="#f59e0b" strokeWidth="3" />
          <path d="M14,104 Q66,76 118,98 T186,92 L186,110 Q186,130 166,130 L34,130 Q14,130 14,110 Z" fill="#4ade80" />
          <circle cx="54" cy="52" r="12" fill="#ffffff" />
          <circle cx="68" cy="48" r="14" fill="#ffffff" />
          <circle cx="82" cy="54" r="11" fill="#ffffff" />
        </svg>
      );
    case "cloud":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <path
            d="M52,102 L148,102 C164,102 174,90 174,76 C174,63 164,53 151,52 C146,34 130,22 110,22 C93,22 79,32 73,46 C69,44 64,43 59,43 C42,43 28,57 28,74 C28,90 39,102 52,102 Z"
            fill="#f0f9ff"
            stroke="#38bdf8"
            strokeWidth="5"
          />
          <circle cx="88" cy="70" r="3.5" fill="#0284c7" />
          <circle cx="114" cy="70" r="3.5" fill="#0284c7" />
          <path d="M93,81 Q101,88 109,81" fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "cloudy":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="4" />
          <circle cx="136" cy="48" r="18" fill="#fde047" />
          <path d="M46,84 L120,84 C132,84 140,76 140,66 C140,57 132,50 122,49 C118,36 105,28 91,28 C78,28 66,36 62,48 C50,48 40,57 40,68 C40,77 43,84 46,84 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="3.5" />
          <path d="M74,108 L154,108 C166,108 174,100 174,90 C174,80 166,73 156,72 C152,59 139,50 124,50 C110,50 98,58 94,70 C81,70 70,79 70,91 C70,101 72,108 74,108 Z" fill="#ffffff" stroke="#64748b" strokeWidth="3.5" />
        </svg>
      );
    case "rain":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <path d="M56,74 L144,74 C156,74 166,64 166,52 C166,40 156,31 145,30 C140,16 125,8 108,8 C92,8 78,17 73,30 C57,30 44,41 44,54 C44,66 49,74 56,74 Z" fill="#bae6fd" stroke="#0284c7" strokeWidth="4" />
          <g fill="#0ea5e9">
            <path d="M68,86 Q60,104 68,112 Q76,104 68,86 Z" />
            <path d="M100,92 Q92,110 100,118 Q108,110 100,92 Z" />
            <path d="M132,86 Q124,104 132,112 Q140,104 132,86 Z" />
          </g>
        </svg>
      );
    case "rainy":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#dbeafe" stroke="#60a5fa" strokeWidth="4" />
          {/* Rain streaks */}
          <g stroke="#3b82f6" strokeWidth="3" strokeLinecap="round">
            <line x1="42" y1="24" x2="36" y2="40" />
            <line x1="72" y1="20" x2="66" y2="36" />
            <line x1="138" y1="22" x2="132" y2="38" />
            <line x1="164" y1="30" x2="158" y2="46" />
          </g>
          {/* Bright red umbrella */}
          <path d="M46,84 A54,48 0 0,1 154,84 Z" fill="#f43f5e" stroke="#be123c" strokeWidth="4" />
          <line x1="100" y1="34" x2="100" y2="112" stroke="#78350f" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M100,112 A9,9 0 0,0 82,112" fill="none" stroke="#78350f" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case "windy":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#ecfeff" stroke="#22d3ee" strokeWidth="4" />
          <g fill="none" stroke="#0891b2" strokeWidth="6" strokeLinecap="round">
            <path d="M30,48 L126,48 C142,48 142,26 124,26 C113,26 108,34 112,40" />
            <path d="M26,74 L152,74 C168,74 168,54 152,54" />
            <path d="M42,100 L118,100 C134,100 134,118 118,118" />
          </g>
          {/* Swirling green leaves */}
          <ellipse cx="152" cy="96" rx="10" ry="5" transform="rotate(-28 152 96)" fill="#22c55e" />
          <ellipse cx="164" cy="36" rx="8" ry="4" transform="rotate(20 164 36)" fill="#4ade80" />
        </svg>
      );
    case "snowy":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="4" />
          <path d="M56,66 L144,66 C155,66 164,58 164,48 C164,38 156,30 146,30 C142,18 128,12 112,12 C98,12 86,20 82,30 C68,30 56,39 56,50 C56,59 56,66 56,66 Z" fill="#ffffff" stroke="#7dd3fc" strokeWidth="3.5" />
          <g fill="#ffffff" stroke="#0284c7" strokeWidth="2">
            <circle cx="66" cy="92" r="7" />
            <circle cx="100" cy="108" r="8" />
            <circle cx="134" cy="90" r="7" />
            <circle cx="82" cy="80" r="5" />
            <circle cx="118" cy="80" r="5" />
          </g>
        </svg>
      );
    case "spring":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#fdf2f8" stroke="#f9a8d4" strokeWidth="4" />
          {/* Tree branch */}
          <path d="M22,102 Q88,80 170,48" fill="none" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          {/* Green leaves */}
          <ellipse cx="76" cy="72" rx="14" ry="7" transform="rotate(-30 76 72)" fill="#4ade80" />
          <ellipse cx="138" cy="72" rx="13" ry="6" transform="rotate(24 138 72)" fill="#22c55e" />
          {/* Pink blossoms */}
          <g>
            <circle cx="102" cy="64" r="14" fill="#f472b6" />
            <circle cx="102" cy="64" r="5" fill="#fde047" />
            <circle cx="148" cy="48" r="12" fill="#f9a8d4" />
            <circle cx="148" cy="48" r="4.5" fill="#fde047" />
            <circle cx="56" cy="94" r="11" fill="#f472b6" />
            <circle cx="56" cy="94" r="4" fill="#fde047" />
          </g>
          {/* Cute butterfly */}
          <ellipse cx="52" cy="44" rx="10" ry="7" transform="rotate(-25 52 44)" fill="#38bdf8" />
          <ellipse cx="66" cy="44" rx="10" ry="7" transform="rotate(25 66 44)" fill="#38bdf8" />
          <line x1="59" y1="36" x2="59" y2="54" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "summer":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#fef3c7" stroke="#fbbf24" strokeWidth="4" />
          <circle cx="152" cy="36" r="16" fill="#facc15" stroke="#f59e0b" strokeWidth="3" />
          {/* Ocean & golden sand */}
          <rect x="14" y="84" width="172" height="22" fill="#38bdf8" />
          <path d="M14,102 L186,102 L186,110 Q186,130 166,130 L34,130 Q14,130 14,110 Z" fill="#fcd34d" />
          {/* Striped beach umbrella */}
          <line x1="78" y1="54" x2="78" y2="112" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
          <path d="M36,68 A42,32 0 0,1 120,68 Z" fill="#ef4444" stroke="#b91c1c" strokeWidth="3" />
          <path d="M58,68 A20,30 0 0,1 98,68 Z" fill="#ffffff" />
        </svg>
      );
    case "autumn":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#fff7ed" stroke="#fb923c" strokeWidth="4" />
          {/* Maple leaf 1 */}
          <path d="M88,26 L98,48 L122,42 L106,62 L124,78 L98,78 L94,104 L82,104 L78,78 L52,78 L70,62 L54,42 L78,48 Z" fill="#f97316" stroke="#c2410c" strokeWidth="3" strokeLinejoin="round" />
          {/* Falling golden leaves */}
          <ellipse cx="148" cy="46" rx="14" ry="8" transform="rotate(-35 148 46)" fill="#f59e0b" />
          <ellipse cx="44" cy="96" rx="13" ry="7" transform="rotate(28 44 96)" fill="#ef4444" />
          <ellipse cx="146" cy="98" rx="12" ry="7" transform="rotate(18 146 98)" fill="#eab308" />
        </svg>
      );
    case "winter":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#eff6ff" stroke="#93c5fd" strokeWidth="4" />
          {/* Cute Snowman */}
          <circle cx="100" cy="98" r="24" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="100" cy="62" r="18" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
          {/* Red scarf */}
          <rect x="82" y="75" width="36" height="8" rx="4" fill="#ef4444" />
          <rect x="106" y="80" width="8" height="18" rx="4" fill="#ef4444" />
          {/* Hat */}
          <rect x="82" y="42" width="36" height="6" rx="3" fill="#1e293b" />
          <rect x="88" y="24" width="24" height="19" rx="4" fill="#1e293b" />
          {/* Face */}
          <circle cx="94" cy="58" r="2.5" fill="#1e293b" />
          <circle cx="106" cy="58" r="2.5" fill="#1e293b" />
          <polygon points="100,62 114,65 100,68" fill="#f97316" />
          {/* Snow dots */}
          <circle cx="42" cy="40" r="4" fill="#93c5fd" />
          <circle cx="158" cy="44" r="5" fill="#93c5fd" />
          <circle cx="52" cy="84" r="4" fill="#93c5fd" />
          <circle cx="152" cy="94" r="4" fill="#93c5fd" />
        </svg>
      );
    case "rainbow":
      return (
        <svg viewBox="0 0 220 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <g fill="none" strokeWidth="9" strokeLinecap="round">
            <path d="M30,104 A80,76 0 0,1 190,104" stroke="#ef4444" />
            <path d="M39,104 A71,67 0 0,1 181,104" stroke="#f97316" />
            <path d="M48,104 A62,58 0 0,1 172,104" stroke="#facc15" />
            <path d="M57,104 A53,49 0 0,1 163,104" stroke="#22c55e" />
            <path d="M66,104 A44,40 0 0,1 154,104" stroke="#3b82f6" />
            <path d="M75,104 A35,31 0 0,1 145,104" stroke="#8b5cf6" />
          </g>
          {/* Left & Right fluffy clouds */}
          <g fill="#ffffff" stroke="#bae6fd" strokeWidth="3">
            <circle cx="32" cy="108" r="14" />
            <circle cx="48" cy="104" r="16" />
            <circle cx="62" cy="110" r="12" />
            <circle cx="158" cy="110" r="12" />
            <circle cx="172" cy="104" r="16" />
            <circle cx="188" cy="108" r="14" />
          </g>
        </svg>
      );

    // =====================================================================
    // 6. DEDUPLICATED OBJECTS, ROOMS, ACTIONS, VEHICLES, TRAITS & FAMILY
    // =====================================================================
    case "starfish":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="152" height="120" rx="24" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="4" />
          <path
            d="M90,22 C96,22 100,48 106,52 C112,56 140,54 142,60 C144,66 120,80 118,86 C116,92 126,118 120,122 C114,126 96,106 90,106 C84,106 66,126 60,122 C54,118 64,92 62,86 C60,80 36,66 38,60 C40,54 68,56 74,52 C80,48 84,22 90,22 Z"
            fill="#fb923c"
            stroke="#c2410c"
            strokeWidth="4"
          />
          <circle cx="90" cy="70" r="4" fill="#fed7aa" />
          <circle cx="90" cy="48" r="3" fill="#fed7aa" />
          <circle cx="114" cy="68" r="3" fill="#fed7aa" />
          <circle cx="66" cy="68" r="3" fill="#fed7aa" />
          <circle cx="74" cy="96" r="3" fill="#fed7aa" />
          <circle cx="106" cy="96" r="3" fill="#fed7aa" />
          <circle cx="34" cy="34" r="5" fill="#7dd3fc" />
          <circle cx="146" cy="30" r="6" fill="#7dd3fc" />
        </svg>
      );
    case "water":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Clean glass of drinking water */}
          <polygon points="52,24 128,24 118,122 62,122" fill="#e0f2fe" stroke="#0284c7" strokeWidth="5" strokeLinejoin="round" />
          <polygon points="56,54 124,54 116,118 64,118" fill="#38bdf8" />
          <ellipse cx="90" cy="54" rx="34" ry="7" fill="#7dd3fc" />
          <line x1="68" y1="68" x2="72" y2="106" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case "waterfall":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#ecfdf5" stroke="#34d399" strokeWidth="4" />
          {/* Rocks & trees */}
          <path d="M14,48 L72,48 L72,114 L14,114 Z" fill="#78716c" />
          <path d="M128,48 L186,48 L186,114 L128,114 Z" fill="#78716c" />
          {/* Cascading waterfall */}
          <rect x="68" y="42" width="64" height="72" fill="#38bdf8" />
          <g stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round">
            <line x1="82" y1="50" x2="82" y2="100" />
            <line x1="100" y1="46" x2="100" y2="106" />
            <line x1="118" y1="52" x2="118" y2="98" />
          </g>
          {/* Splash pool */}
          <ellipse cx="100" cy="116" rx="58" ry="12" fill="#0ea5e9" />
          <circle cx="80" cy="112" r="8" fill="#ffffff" fillOpacity="0.8" />
          <circle cx="102" cy="114" r="10" fill="#ffffff" fillOpacity="0.8" />
          <circle cx="122" cy="112" r="8" fill="#ffffff" fillOpacity="0.8" />
        </svg>
      );
    case "vitamin":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <path d="M90,14 L144,34 L144,74 C144,104 118,122 90,130 C62,122 36,104 36,74 L36,34 Z" fill="#fef08a" stroke="#eab308" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="90" cy="70" r="28" fill="#22c55e" />
          <text x="90" y="81" textAnchor="middle" fontSize="34" fontWeight="900" fill="#ffffff" fontFamily="system-ui, sans-serif">V+</text>
        </svg>
      );
    case "brave":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <path d="M90,14 L142,32 L138,76 C135,104 114,122 90,130 C66,122 45,104 42,76 L38,32 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="5" strokeLinejoin="round" />
          <polygon points="90,38 99,60 122,62 104,77 110,99 90,87 70,99 76,77 58,62 81,60" fill="#fde047" stroke="#ca8a04" strokeWidth="3" />
        </svg>
      );
    case "thank you":
      return (
        <svg viewBox="0 0 190 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="34" y="42" width="122" height="82" rx="16" fill="#fef3c7" stroke="#f59e0b" strokeWidth="4" />
          <rect x="86" y="42" width="18" height="82" fill="#f43f5e" />
          <rect x="34" y="74" width="122" height="18" fill="#f43f5e" />
          {/* Ribbon bow */}
          <ellipse cx="76" cy="34" rx="18" ry="12" transform="rotate(-18 76 34)" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
          <ellipse cx="114" cy="34" rx="18" ry="12" transform="rotate(18 114 34)" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
          <circle cx="95" cy="38" r="9" fill="#e11d48" />
        </svg>
      );
    case "kind":
      return (
        <svg viewBox="0 0 190 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <circle cx="95" cy="70" r="58" fill="#fdf2f8" stroke="#f9a8d4" strokeWidth="4" />
          {/* Warm helping hands cupping a glowing star-heart */}
          <path d="M95,88 C95,88 64,68 64,50 C64,39 73,32 82,32 C88,32 93,36 95,41 C97,36 102,32 108,32 C117,32 126,39 126,50 C126,68 95,88 95,88 Z" fill="#f472b6" stroke="#db2777" strokeWidth="3.5" />
          <path d="M44,86 Q66,112 95,108 Q124,112 146,86" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
        </svg>
      );
    case "ball":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Colorful striped toy beach ball (distinct from Football!) */}
          <circle cx="90" cy="70" r="52" fill="#facc15" stroke="#0284c7" strokeWidth="5" />
          <path d="M90,18 A30,52 0 0,0 90,122 A52,52 0 0,1 90,18 Z" fill="#ef4444" />
          <path d="M90,18 A30,52 0 0,1 90,122 A52,52 0 0,0 90,18 Z" fill="#38bdf8" />
          <circle cx="90" cy="70" r="14" fill="#ffffff" stroke="#0284c7" strokeWidth="4" />
        </svg>
      );
    case "football":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#dcfce7" stroke="#22c55e" strokeWidth="4" />
          <rect x="14" y="96" width="172" height="34" rx="14" fill="#4ade80" />
          <circle cx="100" cy="68" r="38" fill="#ffffff" stroke="#1e293b" strokeWidth="4" />
          <polygon points="100,48 115,59 109,77 91,77 85,59" fill="#1e293b" />
          <line x1="100" y1="30" x2="100" y2="48" stroke="#1e293b" strokeWidth="3.5" />
          <line x1="115" y1="59" x2="136" y2="54" stroke="#1e293b" strokeWidth="3.5" />
          <line x1="85" y1="59" x2="64" y2="54" stroke="#1e293b" strokeWidth="3.5" />
          <line x1="109" y1="77" x2="124" y2="96" stroke="#1e293b" strokeWidth="3.5" />
          <line x1="91" y1="77" x2="76" y2="96" stroke="#1e293b" strokeWidth="3.5" />
        </svg>
      );
    case "bus":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Red-blue city passenger bus */}
          <rect x="22" y="34" width="166" height="72" rx="16" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="4" />
          <rect x="22" y="74" width="166" height="14" fill="#ef4444" />
          <rect x="34" y="44" width="32" height="24" rx="5" fill="#e0f2fe" />
          <rect x="74" y="44" width="32" height="24" rx="5" fill="#e0f2fe" />
          <rect x="114" y="44" width="32" height="24" rx="5" fill="#e0f2fe" />
          <rect x="154" y="44" width="24" height="28" rx="5" fill="#bae6fd" />
          <circle cx="58" cy="108" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="4" />
          <circle cx="152" cy="108" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="4" />
        </svg>
      );
    case "school bus":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Classic yellow school bus with top badge */}
          <rect x="72" y="18" width="66" height="16" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="3" />
          <rect x="20" y="32" width="170" height="74" rx="14" fill="#facc15" stroke="#ca8a04" strokeWidth="4" />
          <rect x="20" y="74" width="170" height="10" fill="#1e293b" />
          <rect x="32" y="42" width="30" height="24" rx="5" fill="#ffffff" />
          <rect x="70" y="42" width="30" height="24" rx="5" fill="#ffffff" />
          <rect x="108" y="42" width="30" height="24" rx="5" fill="#ffffff" />
          <rect x="146" y="42" width="32" height="28" rx="5" fill="#e0f2fe" />
          <circle cx="58" cy="108" r="14" fill="#1e293b" stroke="#fde047" strokeWidth="4" />
          <circle cx="152" cy="108" r="14" fill="#1e293b" stroke="#fde047" strokeWidth="4" />
        </svg>
      );
    case "bike":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Cute red kid's mini tricycle / kid bike */}
          <circle cx="54" cy="96" r="24" fill="none" stroke="#1e293b" strokeWidth="7" />
          <circle cx="146" cy="96" r="24" fill="none" stroke="#1e293b" strokeWidth="7" />
          <circle cx="34" cy="110" r="10" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
          <path d="M54,96 L92,62 L130,62 L146,96 M92,62 L98,96 L54,96" fill="none" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="80" y1="54" x2="104" y2="54" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
          <path d="M126,46 L142,46" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
          <line x1="130" y1="62" x2="134" y2="46" stroke="#ef4444" strokeWidth="5" />
        </svg>
      );
    case "bicycle":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Sleek blue primary school bicycle */}
          <circle cx="50" cy="94" r="28" fill="none" stroke="#0f172a" strokeWidth="6" />
          <circle cx="150" cy="94" r="28" fill="none" stroke="#0f172a" strokeWidth="6" />
          <path d="M50,94 L94,54 L138,54 L150,94 M94,54 L102,94 L50,94 M102,94 L138,54" fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="82" y1="46" x2="106" y2="46" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
          <path d="M132,38 L148,38" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          <line x1="138" y1="54" x2="140" y2="38" stroke="#0284c7" strokeWidth="5" />
        </svg>
      );
    case "tree":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="78" y="84" width="24" height="44" rx="6" fill="#92400e" />
          <circle cx="90" cy="52" r="36" fill="#22c55e" stroke="#15803d" strokeWidth="4" />
          <circle cx="64" cy="68" r="24" fill="#4ade80" />
          <circle cx="116" cy="68" r="24" fill="#16a34a" />
          <circle cx="90" cy="40" r="22" fill="#4ade80" />
        </svg>
      );
    case "park":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="12" y="10" width="186" height="120" rx="24" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="4" />
          <path d="M12,92 L198,92 L198,110 Q198,130 178,130 L32,130 Q12,130 12,110 Z" fill="#4ade80" />
          {/* Park lamp post */}
          <line x1="48" y1="36" x2="48" y2="104" stroke="#334155" strokeWidth="4" />
          <circle cx="48" cy="34" r="9" fill="#fde047" stroke="#f59e0b" strokeWidth="2.5" />
          {/* Wooden park bench */}
          <rect x="74" y="78" width="66" height="10" rx="3" fill="#b45309" />
          <rect x="74" y="92" width="66" height="8" rx="3" fill="#d97706" />
          <line x1="82" y1="98" x2="82" y2="112" stroke="#451a03" strokeWidth="4" />
          <line x1="132" y1="98" x2="132" y2="112" stroke="#451a03" strokeWidth="4" />
          {/* Side tree */}
          <rect x="162" y="72" width="10" height="30" fill="#92400e" />
          <circle cx="167" cy="58" r="20" fill="#16a34a" />
        </svg>
      );
    case "living room":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="12" y="10" width="186" height="120" rx="22" fill="#fef9c3" stroke="#facc15" strokeWidth="4" />
          {/* Framed picture on wall */}
          <rect x="78" y="22" width="54" height="30" rx="4" fill="#bae6fd" stroke="#92400e" strokeWidth="3.5" />
          {/* Floor lamp */}
          <line x1="38" y1="48" x2="38" y2="108" stroke="#64748b" strokeWidth="4" />
          <polygon points="24,50 52,50 44,30 32,30" fill="#fb923c" />
          {/* Cozy blue sofa */}
          <rect x="64" y="68" width="96" height="36" rx="12" fill="#38bdf8" stroke="#0284c7" strokeWidth="3.5" />
          <rect x="58" y="80" width="16" height="26" rx="6" fill="#0284c7" />
          <rect x="150" y="80" width="16" height="26" rx="6" fill="#0284c7" />
          {/* Rug */}
          <ellipse cx="112" cy="116" rx="58" ry="8" fill="#fca5a5" />
        </svg>
      );
    case "rest":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#eef2ff" stroke="#818cf8" strokeWidth="4" />
          {/* Peaceful hammock between two posts */}
          <line x1="40" y1="42" x2="40" y2="116" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <line x1="160" y1="42" x2="160" y2="116" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <path d="M40,62 Q100,116 160,62 Q100,88 40,62 Z" fill="#34d399" stroke="#059669" strokeWidth="3.5" />
          <text x="108" y="48" fontSize="22" fontWeight="900" fill="#6366f1" fontFamily="system-ui, sans-serif">Zzz</text>
        </svg>
      );
    case "bedroom":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="12" y="10" width="186" height="120" rx="22" fill="#f5f3ff" stroke="#a78bfa" strokeWidth="4" />
          {/* Bedroom window with moon */}
          <rect x="132" y="22" width="46" height="38" rx="6" fill="#1e3a8a" stroke="#c4b5fd" strokeWidth="3.5" />
          <circle cx="156" cy="38" r="8" fill="#fde047" />
          {/* Bed inside room */}
          <rect x="28" y="64" width="10" height="48" rx="4" fill="#92400e" />
          <rect x="38" y="84" width="96" height="22" rx="6" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
          <rect x="42" y="72" width="26" height="14" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.5" />
          <rect x="132" y="82" width="10" height="30" rx="4" fill="#92400e" />
        </svg>
      );
    case "bed":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Standalone wooden bed */}
          <rect x="24" y="44" width="14" height="76" rx="5" fill="#b45309" />
          <rect x="162" y="68" width="14" height="52" rx="5" fill="#b45309" />
          <rect x="38" y="76" width="124" height="26" rx="6" fill="#38bdf8" stroke="#0284c7" strokeWidth="3.5" />
          <rect x="44" y="58" width="38" height="20" rx="8" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
          <rect x="34" y="98" width="132" height="12" rx="4" fill="#92400e" />
        </svg>
      );
    case "chair":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Standalone wooden chair */}
          <rect x="54" y="20" width="72" height="44" rx="10" fill="#fbbf24" stroke="#b45309" strokeWidth="4" />
          <rect x="46" y="70" width="88" height="16" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="4" />
          <line x1="58" y1="86" x2="58" y2="124" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          <line x1="122" y1="86" x2="122" y2="124" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          <line x1="58" y1="64" x2="58" y2="72" stroke="#92400e" strokeWidth="6" />
          <line x1="122" y1="64" x2="122" y2="72" stroke="#92400e" strokeWidth="6" />
        </svg>
      );
    case "desk":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Student study desk with notebook & pencil cup */}
          <rect x="24" y="64" width="152" height="16" rx="6" fill="#d97706" stroke="#92400e" strokeWidth="4" />
          <rect x="34" y="80" width="12" height="46" rx="4" fill="#92400e" />
          <rect x="112" y="80" width="54" height="44" rx="6" fill="#f59e0b" stroke="#92400e" strokeWidth="3.5" />
          <circle cx="139" cy="102" r="4" fill="#78350f" />
          {/* Open notebook on desk */}
          <rect x="44" y="48" width="46" height="16" rx="3" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
          {/* Pencil cup */}
          <rect x="134" y="42" width="22" height="22" rx="4" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
          <line x1="142" y1="26" x2="142" y2="42" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
          <line x1="150" y1="30" x2="150" y2="42" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 180 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Closed hardcover textbook */}
          <rect x="44" y="16" width="92" height="108" rx="12" fill="#2563eb" stroke="#1e3a8a" strokeWidth="5" />
          <rect x="44" y="16" width="18" height="108" rx="6" fill="#1d4ed8" />
          <rect x="74" y="34" width="48" height="26" rx="6" fill="#fef08a" />
          <line x1="78" y1="78" x2="118" y2="78" stroke="#93c5fd" strokeWidth="5" strokeLinecap="round" />
          <line x1="78" y1="92" x2="108" y2="92" stroke="#93c5fd" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case "reading":
      return (
        <svg viewBox="0 0 210 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Open storybook with glowing sparkles */}
          <path d="M24,36 Q66,24 105,40 L105,112 Q66,96 24,108 Z" fill="#ffffff" stroke="#0284c7" strokeWidth="4" strokeLinejoin="round" />
          <path d="M186,36 Q144,24 105,40 L105,112 Q144,96 186,108 Z" fill="#f8fafc" stroke="#0284c7" strokeWidth="4" strokeLinejoin="round" />
          <g stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round">
            <line x1="40" y1="54" x2="88" y2="54" />
            <line x1="40" y1="70" x2="84" y2="70" />
            <line x1="40" y1="86" x2="78" y2="86" />
            <line x1="122" y1="54" x2="170" y2="54" />
            <line x1="122" y1="70" x2="164" y2="70" />
          </g>
          {/* Red bookmark ribbon */}
          <polygon points="150,36 164,36 164,74 157,66 150,74" fill="#ef4444" />
        </svg>
      );
    case "draw":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Sketchpad with rainbow squiggle & crayon */}
          <rect x="28" y="18" width="124" height="104" rx="14" fill="#ffffff" stroke="#64748b" strokeWidth="4" />
          <path d="M46,84 Q74,40 100,72 T138,56" fill="none" stroke="#f43f5e" strokeWidth="7" strokeLinecap="round" />
          <path d="M46,98 Q74,56 100,86 T138,72" fill="none" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
          {/* Tilted pencil */}
          <g transform="translate(148 76) rotate(35)">
            <rect x="-10" y="-44" width="20" height="68" rx="4" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
            <polygon points="-10,24 10,24 0,44" fill="#fde68a" stroke="#ca8a04" strokeWidth="2.5" />
            <polygon points="-3,37 3,37 0,44" fill="#1e293b" />
          </g>
        </svg>
      );
    case "art":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          {/* Wooden artist easel with painted canvas */}
          <line x1="100" y1="16" x2="58" y2="128" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          <line x1="100" y1="16" x2="142" y2="128" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          <line x1="100" y1="16" x2="100" y2="122" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
          <rect x="52" y="28" width="96" height="68" rx="8" fill="#ffffff" stroke="#b45309" strokeWidth="5" />
          {/* Mini mountain painting inside canvas */}
          <polygon points="56,92 84,54 110,92" fill="#22c55e" />
          <polygon points="88,92 118,48 144,92" fill="#16a34a" />
          <circle cx="76" cy="46" r="9" fill="#facc15" />
        </svg>
      );
    case "jump":
      return (
        <svg viewBox="0 0 190 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="162" height="120" rx="24" fill="#fef3c7" stroke="#f59e0b" strokeWidth="4" />
          {/* Joyful jumping kid silhouette + upward spring arrows */}
          <circle cx="95" cy="38" r="14" fill="#fb923c" stroke="#c2410c" strokeWidth="3" />
          <path d="M95,52 L95,84 M95,62 L66,44 M95,62 L124,44 M95,84 L74,106 M95,84 L116,104" stroke="#0284c7" strokeWidth="8" strokeLinecap="round" />
          <path d="M46,102 L46,66 M36,76 L46,64 L56,76" fill="none" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M144,102 L144,66 M134,76 L144,64 L154,76" fill="none" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "exercise":
      return (
        <svg viewBox="0 0 200 140" className="h-full w-full drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="10" width="172" height="120" rx="24" fill="#ecfdf5" stroke="#10b981" strokeWidth="4" />
          {/* Bright kid-friendly dumbbell & energy sparks */}
          <rect x="66" y="64" width="68" height="12" rx="6" fill="#475569" />
          <rect x="44" y="42" width="22" height="56" rx="8" fill="#0ea5e9" stroke="#0369a1" strokeWidth="4" />
          <rect x="134" y="42" width="22" height="56" rx="8" fill="#0ea5e9" stroke="#0369a1" strokeWidth="4" />
          <rect x="30" y="52" width="14" height="36" rx="6" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
          <rect x="156" y="52" width="14" height="36" rx="6" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
          <path d="M90,26 L100,38 L110,26" fill="none" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    // =====================================================================
    // 7. DISTINCT FAMILY PORTRAITS (Preschool vs Primary 1-2)
    // =====================================================================
    case "mom":
      return (
        <FamilyAvatarSvg
          bg="#fdf2f8"
          ring="#f472b6"
          shirt="#fb7185"
          hair="#451a03"
          skin="#fed7aa"
          flower
        />
      );
    case "mother":
      return (
        <FamilyAvatarSvg
          bg="#f5f3ff"
          ring="#a78bfa"
          shirt="#8b5cf6"
          hair="#1e293b"
          skin="#ffedd5"
          bun
        />
      );
    case "dad":
      return (
        <FamilyAvatarSvg
          bg="#eff6ff"
          ring="#60a5fa"
          shirt="#38bdf8"
          hair="#334155"
          skin="#fed7aa"
          shortHair
        />
      );
    case "father":
      return (
        <FamilyAvatarSvg
          bg="#ecfdf5"
          ring="#34d399"
          shirt="#0284c7"
          hair="#1e293b"
          skin="#ffedd5"
          shortHair
          glasses
          tie
        />
      );
    case "grandma":
      return (
        <FamilyAvatarSvg
          bg="#fff7ed"
          ring="#fb923c"
          shirt="#f59e0b"
          hair="#cbd5e1"
          skin="#fed7aa"
          bun
          glasses
        />
      );
    case "grandmother":
      return (
        <FamilyAvatarSvg
          bg="#fefce8"
          ring="#eab308"
          shirt="#ec4899"
          hair="#e2e8f0"
          skin="#ffedd5"
          bun
          glasses
          flower
        />
      );

    default:
      return null;
  }
}

export function KidVocabVisual({
  word,
  emoji,
  visualSeed,
  label,
  size = "lg",
}: KidVocabVisualProps) {
  const normalized = word.trim().toLowerCase();
  // Match exact word first, then match base noun/color for Medium/Hard phrases (e.g. "bright red" -> "red")
  const tokens = normalized.split(/\s+/);
  const lastToken = tokens[tokens.length - 1] ?? normalized;
  const customSvg =
    renderCustomSvg(normalized) ??
    (tokens.length > 1 ? renderCustomSvg(lastToken) : null);

  const effectiveSeed = visualSeed ?? `${normalized}-${emoji ?? "x"}`;
  const showSeedBackdrop = Boolean(visualSeed) && size !== "sm";

  if (customSvg) {
    return (
      <div
        role="img"
        aria-label={label ?? word}
        className={`relative z-10 flex items-center justify-center rounded-[1.5rem] p-2 overflow-hidden select-none ${SIZE_CLASS[size]}`}
      >
        {showSeedBackdrop && <UniqueStorybookBackdrop seed={effectiveSeed} />}
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          {customSvg}
        </div>
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={label ?? word}
      className={`relative z-10 flex items-center justify-center rounded-[1.5rem] overflow-hidden select-none ${
        showSeedBackdrop ? `${SIZE_CLASS[size]} p-2` : ""
      }`}
    >
      {showSeedBackdrop && <UniqueStorybookBackdrop seed={effectiveSeed} />}
      <span
        className={`relative z-10 select-none drop-shadow-sm ${EMOJI_CLASS[size]}`}
      >
        {emoji ?? "✨"}
      </span>
    </div>
  );
}
