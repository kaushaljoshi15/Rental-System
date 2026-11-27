'use client'

import React from "react"

interface Flake {
  id: number
  left: string
  size: number
  duration: string
  delay: string
  drift: string
  opacity: number
  type: "crystal" | "dot"
}

// Deterministic SSR-safe snowflake positions so zero hydration mismatch occurs
const HEADER_FLAKES: Flake[] = [
  { id: 1, left: "4%", size: 10, duration: "7.5s", delay: "-1.2s", drift: "14px", opacity: 0.72, type: "crystal" },
  { id: 2, left: "11%", size: 4, duration: "5.8s", delay: "-3.1s", drift: "-10px", opacity: 0.5, type: "dot" },
  { id: 3, left: "18%", size: 12, duration: "8.4s", delay: "-0.5s", drift: "18px", opacity: 0.65, type: "crystal" },
  { id: 4, left: "26%", size: 5, duration: "6.2s", delay: "-4.4s", drift: "-14px", opacity: 0.55, type: "dot" },
  { id: 5, left: "34%", size: 9, duration: "7.1s", delay: "-2.3s", drift: "12px", opacity: 0.68, type: "crystal" },
  { id: 6, left: "43%", size: 4, duration: "5.4s", delay: "-1.9s", drift: "-8px", opacity: 0.45, type: "dot" },
  { id: 7, left: "51%", size: 11, duration: "8.0s", delay: "-5.0s", drift: "16px", opacity: 0.7, type: "crystal" },
  { id: 8, left: "59%", size: 5, duration: "6.6s", delay: "-0.8s", drift: "-12px", opacity: 0.52, type: "dot" },
  { id: 9, left: "67%", size: 10, duration: "7.8s", delay: "-3.7s", drift: "15px", opacity: 0.65, type: "crystal" },
  { id: 10, left: "75%", size: 4, duration: "5.9s", delay: "-2.8s", drift: "-9px", opacity: 0.48, type: "dot" },
  { id: 11, left: "83%", size: 12, duration: "8.8s", delay: "-1.5s", drift: "14px", opacity: 0.68, type: "crystal" },
  { id: 12, left: "92%", size: 5, duration: "6.3s", delay: "-4.1s", drift: "-13px", opacity: 0.55, type: "dot" },
  { id: 13, left: "97%", size: 9, duration: "7.2s", delay: "-2.0s", drift: "10px", opacity: 0.6, type: "crystal" }
]

const SECTION_FLAKES: Flake[] = [
  { id: 1, left: "7%", size: 11, duration: "11s", delay: "-2s", drift: "18px", opacity: 0.45, type: "crystal" },
  { id: 2, left: "19%", size: 5, duration: "9s", delay: "-5s", drift: "-14px", opacity: 0.35, type: "dot" },
  { id: 3, left: "31%", size: 10, duration: "13s", delay: "-1s", drift: "20px", opacity: 0.4, type: "crystal" },
  { id: 4, left: "46%", size: 4, duration: "8.5s", delay: "-4s", drift: "-12px", opacity: 0.32, type: "dot" },
  { id: 5, left: "58%", size: 12, duration: "12s", delay: "-7s", drift: "16px", opacity: 0.42, type: "crystal" },
  { id: 6, left: "71%", size: 5, duration: "9.5s", delay: "-3s", drift: "-15px", opacity: 0.35, type: "dot" },
  { id: 7, left: "84%", size: 10, duration: "11.5s", delay: "-6s", drift: "14px", opacity: 0.45, type: "crystal" },
  { id: 8, left: "94%", size: 4, duration: "10s", delay: "-2.5s", drift: "-10px", opacity: 0.35, type: "dot" }
]

function IceCrystalSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block"
    >
      <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
      <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5" />
    </svg>
  )
}

interface WinterSnowfallProps {
  variant?: "header" | "section" | "light"
}

export function WinterSnowfall({ variant = "header" }: WinterSnowfallProps) {
  const flakes = variant === "header" ? HEADER_FLAKES : SECTION_FLAKES
  const crystalColor = variant === "light" ? "#7DD3FC" : "#E0F2FE"
  const dotBg =
    variant === "light"
      ? "radial-gradient(circle, rgba(56,189,248,0.55) 0%, rgba(186,230,253,0) 75%)"
      : "radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(186,230,253,0.45) 55%, rgba(224,242,254,0) 100%)"

  const fallDist = variant === "header" ? "185px" : "430px"

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="absolute -top-4 animate-winter-snow"
          style={{
            left: flake.left,
            opacity: flake.opacity,
            "--snow-duration": flake.duration,
            "--snow-delay": flake.delay,
            "--snow-drift": flake.drift,
            "--snow-fall-dist": fallDist,
            filter:
              variant === "light"
                ? "none"
                : "drop-shadow(0 0 4px rgba(186, 230, 253, 0.55))"
          } as React.CSSProperties}
        >
          {flake.type === "crystal" ? (
            <IceCrystalSvg size={flake.size} color={crystalColor} />
          ) : (
            <span
              className="block rounded-full"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                background: dotBg
              }}
            />
          )}
        </span>
      ))}
    </div>
  )
}
