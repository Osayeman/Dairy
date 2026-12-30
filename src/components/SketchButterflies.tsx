import React, { useEffect, useState } from 'react';

interface SketchButterfliesProps {
  /** Hide when the closed diary cover overlay is covering the screen */
  visible: boolean;
}

interface ButterflyConfig {
  id: number;
  baseX: number; // viewport %
  baseY: number; // viewport %
  scrollSpeedX: number;
  scrollSpeedY: number;
  driftPeriod: number;
  size: number;
  tint: string;
  flapDuration: string;
}

const BUTTERFLIES: ButterflyConfig[] = [
  {
    id: 1,
    baseX: 10,
    baseY: 28,
    scrollSpeedX: 0.055,
    scrollSpeedY: 0.14,
    driftPeriod: 11,
    size: 48,
    tint: '#eaa9b8',
    flapDuration: '0.32s',
  },
  {
    id: 2,
    baseX: 86,
    baseY: 52,
    scrollSpeedX: -0.06,
    scrollSpeedY: -0.11,
    driftPeriod: 14,
    size: 40,
    tint: '#f3cad4',
    flapDuration: '0.38s',
  },
  {
    id: 3,
    baseX: 74,
    baseY: 20,
    scrollSpeedX: -0.035,
    scrollSpeedY: 0.18,
    driftPeriod: 17,
    size: 34,
    tint: '#d998ac',
    flapDuration: '0.29s',
  },
];

/**
 * Ambient 2D pencil-drawn butterflies that hover and glide across the viewport
 * gently responding to scroll position and periodic time waves.
 */
export const SketchButterflies: React.FC<SketchButterfliesProps> = ({ visible }) => {
  const [scrollY, setScrollY] = useState(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY || 0);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const interval = window.setInterval(() => {
      setPhase((prev) => prev + 0.08);
    }, 80);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearInterval(interval);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {BUTTERFLIES.map((b, idx) => {
        const waveX = Math.sin(phase * (12 / b.driftPeriod) + idx * 2.1) * 34;
        const waveY = Math.cos(phase * (9 / b.driftPeriod) + idx * 1.4) * 26;
        const scrollShiftX = Math.sin(scrollY * 0.0028 + idx * 2) * (90 + idx * 35);
        const scrollShiftY = ((scrollY * b.scrollSpeedY) % 240) - 120;
        const headingAngle =
          Math.cos(phase * (12 / b.driftPeriod) + idx * 2.1) * 16 +
          Math.sin(scrollY * 0.003 + idx) * 12;

        // Periodically gently fade one butterfly when "resting" off to the edge
        const hoverOpacity = 0.62 + 0.34 * Math.sin(phase * 0.4 + idx * 2.5);

        return (
          <div
            key={b.id}
            style={{
              position: 'absolute',
              left: `${b.baseX}%`,
              top: `${b.baseY}%`,
              width: b.size,
              height: b.size,
              opacity: hoverOpacity,
              transform: `translate3d(${waveX + scrollShiftX}px, ${waveY + scrollShiftY}px, 0) rotate(${headingAngle}deg)`,
              transition: 'transform 140ms linear, opacity 400ms ease',
            }}
          >
            <svg viewBox="0 0 64 56" fill="none" className="w-full h-full">
              {/* Faint pencil flight trail */}
              <g
                className="butterfly-wings"
                style={{ animationDuration: b.flapDuration }}
                stroke="#2a2623"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Left upper wing */}
                <path
                  d="M32 27 C24 8 6 6 8 22 C9 30 22 31 32 29"
                  fill={b.tint}
                  fillOpacity="0.46"
                  strokeWidth="1.9"
                />
                {/* Left lower wing */}
                <path
                  d="M32 30 C22 32 10 42 18 48 C25 53 31 42 32 33"
                  fill={b.tint}
                  fillOpacity="0.34"
                  strokeWidth="1.7"
                />
                {/* Left delicate vein strokes */}
                <path d="M30 25 Q20 18 14 21 M29 27 Q20 35 20 42" strokeWidth="0.9" strokeOpacity="0.65" />

                {/* Right upper wing */}
                <path
                  d="M32 27 C40 8 58 6 56 22 C55 30 42 31 32 29"
                  fill={b.tint}
                  fillOpacity="0.46"
                  strokeWidth="1.9"
                />
                {/* Right lower wing */}
                <path
                  d="M32 30 C42 32 54 42 46 48 C39 53 33 42 32 33"
                  fill={b.tint}
                  fillOpacity="0.34"
                  strokeWidth="1.7"
                />
                {/* Right delicate vein strokes */}
                <path d="M34 25 Q44 18 50 21 M35 27 Q44 35 44 42" strokeWidth="0.9" strokeOpacity="0.65" />
                {/* Decorative sketched wing dots */}
                <circle cx="16" cy="19" r="2" fill="#fcfaf4" stroke="#2a2623" strokeWidth="1" />
                <circle cx="48" cy="19" r="2" fill="#fcfaf4" stroke="#2a2623" strokeWidth="1" />
              </g>
              {/* Body & antennae */}
              <path d="M32 17 L32 42" stroke="#2a2623" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M31 17 Q26 8 22 7 M33 17 Q38 8 42 7" stroke="#2a2623" strokeWidth="1.3" strokeLinecap="round" />
              <circle cx="22" cy="7" r="1.4" fill="#2a2623" />
              <circle cx="42" cy="7" r="1.4" fill="#2a2623" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};
