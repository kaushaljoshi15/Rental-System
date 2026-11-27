'use client'

import React from "react"

/**
 * 1. FLYING SANTA CLAUS & REINDEER CHARIOT SCENE
 * Soars gracefully along an aerial night-sky arc with crescent moon,
 * twinkling stars, gift sack, golden reins, and galloping reindeer team.
 */
export function SantaSleighScene() {
  const stars = [
    { left: "12%", top: "14%", size: 8, delay: "0s" },
    { left: "29%", top: "24%", size: 5, delay: "0.9s" },
    { left: "54%", top: "12%", size: 9, delay: "1.6s" },
    { left: "73%", top: "20%", size: 6, delay: "0.4s" },
    { left: "88%", top: "15%", size: 7, delay: "1.2s" }
  ]

  return (
    <div
      className="absolute inset-x-0 top-0 h-24 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Subtle Crescent Moon in upper right sky */}
      <svg
        viewBox="0 0 48 48"
        className="absolute right-12 sm:right-16 top-2.5 w-7 h-7 opacity-45"
        fill="none"
      >
        <path
          d="M31.5 34.5C23.5 34.5 17 28 17 20C17 15.6 19 11.6 22.1 9C15.1 10.2 9.8 16.3 9.8 23.6C9.8 31.8 16.4 38.5 24.6 38.5C30.4 38.5 35.4 35.1 37.8 30.2C35.9 32.9 33.8 34.5 31.5 34.5Z"
          fill="#FFF3CC"
        />
      </svg>

      {/* Twinkling North Stars */}
      {stars.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute animate-fairy-twinkle opacity-60"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            "--twinkle-dur": "2.8s",
            "--twinkle-delay": s.delay
          } as React.CSSProperties}
        >
          <path
            d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
            fill="#F3E5AB"
          />
        </svg>
      ))}

      {/* Flying Carrier: crosses smoothly left-to-right with plenty of clearance for runners */}
      <div className="absolute top-0.5 -left-[220px] w-[calc(100%+220px)] h-20 animate-santa-flight">
        <div className="w-[175px] sm:w-[205px] animate-santa-bob">
          <svg
            viewBox="0 0 360 96"
            className="w-full h-auto drop-shadow-[0_4px_14px_rgba(243,229,171,0.28)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="sleighCrimson" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
              <linearGradient id="sleighGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#C5A880" />
                <stop offset="50%" stopColor="#FFF3CC" />
                <stop offset="100%" stopColor="#D4AF37" />
              </linearGradient>
              <linearGradient id="reindeerCoat" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E6C38E" />
                <stop offset="100%" stopColor="#A67B46" />
              </linearGradient>
            </defs>

            {/* Trailing golden stardust wake behind sleigh */}
            <path
              d="M 2 76 Q 22 72, 42 75"
              stroke="url(#sleighGold)"
              strokeWidth="1.2"
              strokeDasharray="3 4"
              strokeOpacity="0.65"
            />
            <circle cx="14" cy="69" r="1.4" fill="#FFF3CC" opacity="0.8" />
            <circle cx="26" cy="80" r="1.1" fill="#F3E5AB" opacity="0.65" />
            <circle cx="8" cy="79" r="0.9" fill="#BAE6FD" opacity="0.7" />

            {/* Overflowing Gift Sack in back of Sleigh */}
            <path
              d="M44 50 C40 36, 56 32, 66 42 L68 58 L44 58 Z"
              fill="#991B1B"
              stroke="#F3E5AB"
              strokeWidth="1"
            />
            <rect x="49" y="34" width="9" height="9" rx="1.5" fill="#059669" transform="rotate(-12 49 34)" />
            <rect x="57" y="37" width="8" height="8" rx="1.5" fill="#F3E5AB" transform="rotate(14 57 37)" />

            {/* Santa Claus seated holding reins */}
            <path d="M62 43 C65 37, 79 37, 83 45 L85 60 L60 60 Z" fill="#DC2626" />
            <rect x="61" y="51" width="23" height="3.2" rx="1" fill="#0F172A" />
            <rect x="73" y="50.5" width="4.5" height="4.2" rx="0.8" stroke="#FBBF24" strokeWidth="1" fill="none" />
            <circle cx="75" cy="34" r="5.5" fill="#FED7AA" />
            <path d="M70 35 C71 42, 79 42, 81 35 C78 37, 73 37, 70 35 Z" fill="#FFFFFF" />
            <path d="M69 31 C70 22, 80 20, 84 25 C81 26, 78 29, 80 31 Z" fill="#DC2626" />
            <rect x="68" y="29.5" width="13" height="3.2" rx="1.6" fill="#FFFFFF" />
            <circle cx="66.5" cy="25" r="2.2" fill="#FFFFFF" />
            <path d="M77 44 L91 44" stroke="#DC2626" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="92" cy="44" r="2.1" fill="#FFFFFF" />

            {/* Ornate Scrolled Sleigh / Chariot Body */}
            <path
              d="M36 53 C38 68, 52 72, 66 72 L106 72 C117 72, 126 65, 130 52 C123 58, 114 59, 104 59 L90 59 C82 59, 78 51, 70 51 L48 51 C42 51, 39 50, 36 53 Z"
              fill="url(#sleighCrimson)"
              stroke="url(#sleighGold)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M52 63 Q76 68, 108 62" stroke="#F3E5AB" strokeWidth="1.1" strokeOpacity="0.85" strokeLinecap="round" />

            {/* Sleigh Struts & Curved Runners */}
            <path d="M55 72 L53 79 M98 72 L100 79" stroke="url(#sleighGold)" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M32 79 Q42 84, 58 81 L114 81 Q129 81, 136 69"
              stroke="url(#sleighGold)"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />

            {/* Golden Reins connecting Santa to both Reindeer */}
            <path d="M92 44 Q138 56, 198 44" stroke="#F3E5AB" strokeWidth="1" strokeOpacity="0.85" />
            <path d="M92 44 Q170 58, 278 40" stroke="#F3E5AB" strokeWidth="1" strokeOpacity="0.9" />

            {/* Back Reindeer */}
            <g opacity="0.82" transform="translate(172, 22) scale(0.92)">
              <path d="M16 28 Q30 22, 46 27 Q52 29, 54 24 L58 14 Q60 10, 64 11 L70 13 Q72 15, 69 17 L62 18 L57 31 Q44 37, 22 36 Z" fill="url(#reindeerCoat)" />
              <path d="M22 35 L10 47 M26 36 L19 49 M48 33 L58 45 M52 32 L64 39" stroke="url(#reindeerCoat)" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M60 11 C57 4, 53 2, 50 3 M57 7 L60 1 M62 11 C64 4, 68 2, 70 4" stroke="#F3E5AB" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M53 22 L59 27" stroke="#F3E5AB" strokeWidth="1.8" strokeLinecap="round" />
            </g>

            {/* Lead Reindeer */}
            <g transform="translate(248, 17)">
              <path d="M16 28 Q31 22, 47 27 Q53 29, 55 24 L59 14 Q61 10, 65 11 L72 13 Q74 15, 71 17 L63 18 L58 31 Q44 37, 22 36 Z" fill="url(#reindeerCoat)" />
              <path d="M16 28 L10 25" stroke="#E6C38E" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M22 35 L8 48 M27 36 L19 50 M49 33 L60 45 M53 32 L67 39" stroke="url(#reindeerCoat)" strokeWidth="3.3" strokeLinecap="round" />
              <path d="M61 11 C58 3, 53 1, 50 2 M57 6 L61 0 M63 11 C65 3, 70 1, 72 3 M67 6 L66 1" stroke="#FFF3CC" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M54 22 L60 27" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="60.5" cy="28.5" r="2" fill="#FFF3CC" />
              <circle cx="72" cy="14.5" r="3.4" fill="#EF4444" opacity="0.35" />
              <circle cx="72" cy="14.5" r="1.7" fill="#EF4444" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}

/**
 * 2. EVERGREEN PINE & FAIRY STRING LIGHTS (Christmas Brand Deals)
 * Vector-safe thin filament wire + crisp perfectly circular CSS bulbs (never stretches on ultrawide monitors!).
 */
export function EvergreenFairyLights() {
  const bulbs = [
    { left: "6%", top: "10px", color: "#FFE7A3", delay: "0s" },
    { left: "15%", top: "14px", color: "#E0F2FE", delay: "0.7s" },
    { left: "25%", top: "9px", color: "#FCA5A5", delay: "1.4s" },
    { left: "36%", top: "7px", color: "#6EE7B7", delay: "0.4s" },
    { left: "47%", top: "12px", color: "#FFE7A3", delay: "1.1s" },
    { left: "58%", top: "14px", color: "#E0F2FE", delay: "1.8s" },
    { left: "68%", top: "9px", color: "#FCA5A5", delay: "0.9s" },
    { left: "78%", top: "11px", color: "#FFE7A3", delay: "0.2s" },
    { left: "88%", top: "14px", color: "#6EE7B7", delay: "1.5s" },
    { left: "95%", top: "9px", color: "#FFE7A3", delay: "0.6s" }
  ]

  return (
    <div
      className="absolute top-0 inset-x-0 h-7 overflow-hidden pointer-events-none select-none z-0 opacity-85"
      aria-hidden="true"
    >
      {/* Non-scaling-stroke ensures hairline filament stays crisp without oval stretching */}
      <svg viewBox="0 0 1000 24" preserveAspectRatio="none" className="w-full h-6">
        <path
          d="M0,4 Q150,20 300,7 T600,11 T900,8 L1000,11"
          fill="none"
          stroke="rgba(197, 168, 128, 0.28)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Truly circular CSS glowing fairy bulbs */}
      {bulbs.map((b, i) => (
        <span
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full animate-fairy-twinkle"
          style={{
            left: b.left,
            top: b.top,
            backgroundColor: b.color,
            boxShadow: `0 0 8px 2px ${b.color}`,
            "--twinkle-dur": "2.6s",
            "--twinkle-delay": b.delay
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}

/**
 * 3. EDITORIAL HOLIDAY GIFT RIBBON & HOLLY FILIGREE (Holiday & Christmas Picks)
 */
export function HolidayGiftRibbon() {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 180 120"
        className="absolute -right-2 -top-2 w-44 h-28 opacity-[0.2]"
        fill="none"
      >
        <path d="M 110 0 L 180 70 L 180 96 L 84 0 Z" fill="#E11D48" />
        <path d="M 102 0 L 180 78" stroke="#C5A880" strokeWidth="1.5" />
        <path d="M 92 0 L 180 88" stroke="#C5A880" strokeWidth="1" />
        <path d="M 136 28 C 128 20, 122 24, 120 30 C 126 32, 130 34, 136 28 Z" fill="#059669" />
        <path d="M 136 28 C 144 20, 150 24, 152 30 C 146 32, 142 34, 136 28 Z" fill="#047857" />
        <circle cx="136" cy="29" r="2.6" fill="#E11D48" />
        <circle cx="133" cy="32" r="2.2" fill="#BE123C" />
        <circle cx="139" cy="32" r="2.2" fill="#BE123C" />
      </svg>
    </div>
  )
}

/**
 * 4. NORTHERN LIGHTS AURORA NIGHT SKY (Similar Products / Product Page Showcase)
 */
export function AuroraNightSky() {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      <div
        className="absolute -top-16 left-1/4 w-96 h-44 rounded-full blur-3xl animate-aurora-drift"
        style={{
          background:
            "linear-gradient(120deg, rgba(52, 211, 153, 0.16) 0%, rgba(56, 189, 248, 0.2) 50%, rgba(129, 140, 248, 0.14) 100%)"
        }}
      />
      <div
        className="absolute -top-10 right-10 w-64 h-36 rounded-full blur-3xl animate-aurora-drift"
        style={{
          animationDelay: "-5s",
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.18) 0%, rgba(197, 168, 128, 0.1) 55%, transparent 100%)"
        }}
      />
    </div>
  )
}

/**
 * 5. ALPINE FROST & HEARTH EMBER SCENE (Winter Camp & Bonfire)
 * Light Arctic snow-drift contour + fixed-aspect snow-capped alpine corner peaks & frosted pines
 * + warm bonfire hearth glow + subtle drifting ice crystals.
 */
export function AlpineWinterCampScene() {
  const snowFlakes = [
    { left: "10%", top: "18%", size: 12, delay: "0s" },
    { left: "28%", top: "10%", size: 9, delay: "0.9s" },
    { left: "48%", top: "16%", size: 11, delay: "1.5s" },
    { left: "66%", top: "11%", size: 10, delay: "0.4s" },
    { left: "82%", top: "20%", size: 13, delay: "1.2s" }
  ]

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Top Arctic Frost Glow & Bottom-Right Warm Bonfire Hearth Amber Glow */}
      <div
        className="absolute -top-20 -left-16 w-80 h-56 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(125, 211, 252, 0.28) 0%, rgba(186, 230, 253, 0.12) 55%, transparent 100%)"
        }}
      />
      <div
        className="absolute -bottom-24 right-8 w-80 h-52 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(251, 146, 60, 0.16) 0%, rgba(245, 158, 11, 0.08) 55%, transparent 100%)"
        }}
      />

      {/* Crisp Snow-Drift Top Rim (hairline non-scaling stroke so zero oval stretch on ultrawide) */}
      <svg viewBox="0 0 1200 32" preserveAspectRatio="none" className="w-full h-8 opacity-90">
        <path
          d="M0,0 L1200,0 L1200,14 C1020,28 840,6 640,18 C430,30 220,8 0,18 Z"
          fill="rgba(255, 255, 255, 0.72)"
        />
        <path
          d="M0,18 C220,8 430,30 640,18 C840,6 1020,28 1200,14"
          fill="none"
          stroke="rgba(125, 211, 252, 0.45)"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Fixed-Aspect Alpine Snow Peaks & Frosted Evergreen Silhouette in upper-right corner */}
      <svg
        viewBox="0 0 220 110"
        className="absolute right-3 top-2 w-48 sm:w-56 h-24 sm:h-28 opacity-[0.22]"
        fill="none"
      >
        <path d="M55 106 L112 28 L168 106 Z" fill="#93C5FD" />
        <path d="M112 28 L128 52 L119 49 L112 58 L104 49 L96 52 Z" fill="#FFFFFF" />
        <path d="M126 106 L172 42 L218 106 Z" fill="#BAE6FD" />
        <path d="M172 42 L185 60 L177 57 L172 64 L166 57 L159 60 Z" fill="#FFFFFF" />
        {/* Frosted Pine Trees */}
        <path d="M36 106 L46 72 L56 106 Z" fill="#0F172A" />
        <path d="M40 90 L46 72 L52 90 L48 88 L46 92 L43 88 Z" fill="#E0F2FE" />
        <path d="M188 106 L197 76 L206 106 Z" fill="#0F172A" />
        <path d="M191 92 L197 76 L203 92 Z" fill="#E0F2FE" />
      </svg>

      {/* Twinkling Geometric Ice Crystals across upper sky */}
      {snowFlakes.map((f, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute animate-fairy-twinkle opacity-40"
          style={{
            left: f.left,
            top: f.top,
            width: `${f.size}px`,
            height: `${f.size}px`,
            "--twinkle-dur": "3.2s",
            "--twinkle-delay": f.delay
          } as React.CSSProperties}
          fill="none"
          stroke="#0284C7"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
        </svg>
      ))}
    </div>
  )
}

/**
 * 6. HOLIDAY PARTY FROST & GOLDEN STARBURST SCENE (Holiday Party & Hosting)
 * Subtle gold-frost geometric snowflakes & luminous halo behind dark burgundy gala palette.
 */
export function HolidayPartyFrostScene() {
  const glints = [
    { left: "14%", top: "14%", size: 10, delay: "0.2s" },
    { left: "38%", top: "22%", size: 8, delay: "1.1s" },
    { left: "62%", top: "12%", size: 11, delay: "0.6s" },
    { left: "84%", top: "18%", size: 9, delay: "1.7s" }
  ]

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      <div
        className="absolute -top-16 right-1/4 w-72 h-40 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(243, 229, 171, 0.16) 0%, rgba(197, 168, 128, 0.06) 55%, transparent 100%)"
        }}
      />
      <div
        className="absolute -bottom-16 -left-10 w-64 h-44 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(244, 63, 94, 0.15) 0%, transparent 70%)"
        }}
      />

      {glints.map((g, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute animate-fairy-twinkle opacity-45"
          style={{
            left: g.left,
            top: g.top,
            width: `${g.size}px`,
            height: `${g.size}px`,
            "--twinkle-dur": "2.8s",
            "--twinkle-delay": g.delay
          } as React.CSSProperties}
          fill="none"
          stroke="#F3E5AB"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
        </svg>
      ))}
    </div>
  )
}
