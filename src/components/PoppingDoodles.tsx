import React from 'react';
import { DoodleTheme } from '../types';

interface PoppingDoodlesProps {
  theme: DoodleTheme;
  active: boolean;
  paused?: boolean;
  /** Increment to force a fresh burst replay */
  replayKey?: number;
}

interface DoodleSpec {
  id: string;
  dx: string;
  dy: string;
  rot: string;
  delay: string;
  fx: string;
  fy: string;
  anchor: React.CSSProperties;
  size: number;
  render: () => React.ReactNode;
}

function getDoodlesForTheme(theme: DoodleTheme): DoodleSpec[] {
  switch (theme) {
    case 'love':
      return [
        {
          id: 'h1',
          dx: '-52px',
          dy: '-42px',
          rot: '-14deg',
          delay: '0ms',
          fx: '-3px',
          fy: '-6px',
          anchor: { top: '8px', left: '10px' },
          size: 46,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#b54d4c" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 39 C10 29 6 20 12 13 C17 8 22 12 24 16 C26 12 31 8 36 13 C42 20 38 29 24 39 Z" fill="#e9b8b6" fillOpacity="0.45" />
              <path d="M24 35 C14 27 11 20 15 15" strokeWidth="1.2" strokeOpacity="0.7" />
            </svg>
          ),
        },
        {
          id: 'h2',
          dx: '54px',
          dy: '-34px',
          rot: '18deg',
          delay: '90ms',
          fx: '4px',
          fy: '-5px',
          anchor: { top: '12px', right: '10px' },
          size: 38,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#b54d4c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 37 C12 28 8 20 14 14 C18 10 22 13 24 17 C26 13 30 10 34 14 C40 20 36 28 24 37 Z" fill="#b54d4c" fillOpacity="0.18" />
              <path d="M4 34 L43 12 M37 11 L43 12 L40 18" stroke="#2a2623" strokeWidth="1.6" />
            </svg>
          ),
        },
        {
          id: 'h3',
          dx: '-48px',
          dy: '42px',
          rot: '-12deg',
          delay: '160ms',
          fx: '-4px',
          fy: '5px',
          anchor: { bottom: '12px', left: '16px' },
          size: 36,
          render: () => (
            <svg viewBox="0 0 44 44" fill="none" stroke="#b54d4c" strokeWidth="1.9" strokeLinecap="round">
              <path d="M22 36 C12 29 9 23 13 18 C17 14 21 17 22 20 C23 17 27 14 31 18 C35 23 32 29 22 36 Z" />
              <path d="M8 10 Q14 4 19 10" stroke="#2a2623" strokeWidth="1.3" />
            </svg>
          ),
        },
        {
          id: 'h4',
          dx: '50px',
          dy: '38px',
          rot: '12deg',
          delay: '220ms',
          fx: '5px',
          fy: '4px',
          anchor: { bottom: '14px', right: '14px' },
          size: 40,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#b54d4c" strokeWidth="1.9" strokeLinecap="round">
              <path d="M12 26 C18 12 30 12 34 24 C38 36 16 38 14 26 C12 18 22 10 34 14" strokeDasharray="3 2" />
              <circle cx="24" cy="24" r="5" fill="#e9b8b6" fillOpacity="0.65" />
            </svg>
          ),
        },
        {
          id: 'h5',
          dx: '0px',
          dy: '-52px',
          rot: '-4deg',
          delay: '120ms',
          fx: '2px',
          fy: '-6px',
          anchor: { top: '4px', left: '46%' },
          size: 30,
          render: () => (
            <svg viewBox="0 0 36 36" fill="none" stroke="#b54d4c" strokeWidth="1.9" strokeLinecap="round">
              <path d="M18 28 C10 22 7 16 11 12 C14 9 17 12 18 14 C19 12 22 9 25 12 C29 16 26 22 18 28 Z" fill="#b54d4c" fillOpacity="0.22" />
            </svg>
          ),
        },
        {
          id: 'h6',
          dx: '58px',
          dy: '0px',
          rot: '20deg',
          delay: '260ms',
          fx: '4px',
          fy: '-3px',
          anchor: { top: '44%', right: '6px' },
          size: 28,
          render: () => (
            <svg viewBox="0 0 32 32" fill="none" stroke="#2a2623" strokeWidth="1.6" strokeLinecap="round">
              <path d="M16 4 L16 12 M16 20 L16 28 M4 16 L12 16 M20 16 L28 16" stroke="#b54d4c" />
            </svg>
          ),
        },
      ];

    case 'crazy':
      return [
        {
          id: 'c1',
          dx: '-54px',
          dy: '-40px',
          rot: '-18deg',
          delay: '0ms',
          fx: '-5px',
          fy: '-4px',
          anchor: { top: '10px', left: '10px' },
          size: 46,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#b07b28" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M26 4 L12 26 L23 26 L18 44 L36 20 L24 20 Z" fill="#ecd294" fillOpacity="0.55" />
            </svg>
          ),
        },
        {
          id: 'c2',
          dx: '52px',
          dy: '-42px',
          rot: '24deg',
          delay: '70ms',
          fx: '5px',
          fy: '-6px',
          anchor: { top: '8px', right: '10px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#2a2623" strokeWidth="2" strokeLinecap="round">
              <path d="M24 24 C24 20 28 20 28 24 C28 30 18 30 18 22 C18 14 34 14 34 25 C34 36 12 37 12 21 C12 9 39 7 40 24" />
            </svg>
          ),
        },
        {
          id: 'c3',
          dx: '-50px',
          dy: '40px',
          rot: '-10deg',
          delay: '140ms',
          fx: '-4px',
          fy: '5px',
          anchor: { bottom: '12px', left: '12px' },
          size: 48,
          render: () => (
            <svg viewBox="0 0 56 36" fill="none" stroke="#c96245" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 26 L14 8 L22 26 L32 8 L40 26 L52 10" />
            </svg>
          ),
        },
        {
          id: 'c4',
          dx: '52px',
          dy: '36px',
          rot: '15deg',
          delay: '190ms',
          fx: '6px',
          fy: '3px',
          anchor: { bottom: '12px', right: '12px' },
          size: 40,
          render: () => (
            <svg viewBox="0 0 44 44" fill="none" stroke="#2a2623" strokeWidth="2.4" strokeLinecap="round">
              <path d="M16 8 L14 27 M28 10 L26 29" />
              <circle cx="14" cy="34" r="2.2" fill="#b07b28" stroke="none" />
              <circle cx="26" cy="36" r="2.2" fill="#c96245" stroke="none" />
            </svg>
          ),
        },
        {
          id: 'c5',
          dx: '-60px',
          dy: '0px',
          rot: '-28deg',
          delay: '100ms',
          fx: '-4px',
          fy: '3px',
          anchor: { top: '42%', left: '4px' },
          size: 36,
          render: () => (
            <svg viewBox="0 0 40 40" fill="none" stroke="#2a2623" strokeWidth="2" strokeLinecap="round">
              <polygon points="20,4 26,16 38,16 28,24 32,36 20,28 8,36 12,24 2,16 14,16" fill="#e7d0a4" fillOpacity="0.5" />
            </svg>
          ),
        },
        {
          id: 'c6',
          dx: '10px',
          dy: '-50px',
          rot: '8deg',
          delay: '240ms',
          fx: '3px',
          fy: '-5px',
          anchor: { top: '2px', left: '42%' },
          size: 42,
          render: () => (
            <svg viewBox="0 0 54 32" fill="none" stroke="#2a2623" strokeWidth="1.9" strokeLinecap="round">
              <path d="M6 22 Q16 2 24 22 T42 18 T50 6" />
            </svg>
          ),
        },
      ];

    case 'excited':
      return [
        {
          id: 'e1',
          dx: '-50px',
          dy: '-44px',
          rot: '-12deg',
          delay: '0ms',
          fx: '-3px',
          fy: '-6px',
          anchor: { top: '8px', left: '8px' },
          size: 46,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#c96245" strokeWidth="2.1" strokeLinecap="round">
              <path d="M24 6 L24 14 M24 34 L24 42 M6 24 L14 24 M34 24 L42 24 M11 11 L17 17 M31 31 L37 37 M37 11 L31 17 M17 31 L11 37" />
              <circle cx="24" cy="24" r="4" fill="#ecc2b3" />
            </svg>
          ),
        },
        {
          id: 'e2',
          dx: '54px',
          dy: '-38px',
          rot: '16deg',
          delay: '80ms',
          fx: '4px',
          fy: '-5px',
          anchor: { top: '10px', right: '10px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#c0832f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 4 L28 19 L43 24 L28 29 L24 44 L20 29 L5 24 L20 19 Z" fill="#f1d79d" fillOpacity="0.6" />
            </svg>
          ),
        },
        {
          id: 'e3',
          dx: '-56px',
          dy: '34px',
          rot: '-20deg',
          delay: '150ms',
          fx: '-4px',
          fy: '4px',
          anchor: { bottom: '12px', left: '12px' },
          size: 40,
          render: () => (
            <svg viewBox="0 0 44 44" fill="none" stroke="#2a2623" strokeWidth="2.1" strokeLinecap="round">
              <path d="M8 32 L22 10 M18 36 L34 16 M28 38 L38 26" />
            </svg>
          ),
        },
        {
          id: 'e4',
          dx: '54px',
          dy: '36px',
          rot: '14deg',
          delay: '210ms',
          fx: '4px',
          fy: '5px',
          anchor: { bottom: '12px', right: '12px' },
          size: 42,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#c96245" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 6 L24 28" />
              <circle cx="24" cy="37" r="2.8" fill="#c96245" stroke="none" />
              <path d="M10 18 L4 14 M38 18 L44 14" stroke="#2a2623" strokeWidth="1.6" />
            </svg>
          ),
        },
        {
          id: 'e5',
          dx: '0px',
          dy: '-52px',
          rot: '0deg',
          delay: '110ms',
          fx: '2px',
          fy: '-6px',
          anchor: { top: '4px', left: '46%' },
          size: 36,
          render: () => (
            <svg viewBox="0 0 40 40" fill="none" stroke="#c0832f" strokeWidth="2" strokeLinecap="round">
              <path d="M20 4 L23 16 L35 20 L23 24 L20 36 L17 24 L5 20 L17 16 Z" />
            </svg>
          ),
        },
        {
          id: 'e6',
          dx: '60px',
          dy: '2px',
          rot: '8deg',
          delay: '270ms',
          fx: '5px',
          fy: '-3px',
          anchor: { top: '44%', right: '6px' },
          size: 30,
          render: () => (
            <svg viewBox="0 0 32 32" fill="none" stroke="#2a2623" strokeWidth="1.9" strokeLinecap="round">
              <path d="M6 16 L26 16 M16 6 L16 26" />
            </svg>
          ),
        },
      ];

    case 'fun':
      return [
        {
          id: 'f1',
          dx: '-52px',
          dy: '-42px',
          rot: '-12deg',
          delay: '0ms',
          fx: '-3px',
          fy: '-6px',
          anchor: { top: '8px', left: '8px' },
          size: 48,
          render: () => (
            <svg viewBox="0 0 52 44" fill="none" stroke="#43607d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 22 L46 6 L34 38 L22 26 Z" fill="#b8ccdf" fillOpacity="0.48" />
              <path d="M46 6 L22 26 L22 36 L28 30" />
            </svg>
          ),
        },
        {
          id: 'f2',
          dx: '54px',
          dy: '-38px',
          rot: '12deg',
          delay: '85ms',
          fx: '4px',
          fy: '-5px',
          anchor: { top: '10px', right: '10px' },
          size: 42,
          render: () => (
            <svg viewBox="0 0 44 48" fill="none" stroke="#43607d" strokeWidth="2" strokeLinecap="round">
              <path d="M16 34 L16 10 L36 6 L36 28" />
              <ellipse cx="11" cy="34" rx="5.5" ry="4" fill="#43607d" fillOpacity="0.3" />
              <ellipse cx="31" cy="28" rx="5.5" ry="4" fill="#43607d" fillOpacity="0.3" />
            </svg>
          ),
        },
        {
          id: 'f3',
          dx: '-48px',
          dy: '40px',
          rot: '-15deg',
          delay: '150ms',
          fx: '-3px',
          fy: '5px',
          anchor: { bottom: '10px', left: '12px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 44 52" fill="none" stroke="#2a2623" strokeWidth="1.9" strokeLinecap="round">
              <ellipse cx="22" cy="18" rx="12" ry="14" fill="#b8ccdf" fillOpacity="0.55" stroke="#43607d" />
              <path d="M22 32 Q18 39 24 46" />
              <path d="M16 12 Q18 9 21 9" stroke="#fcfaf4" strokeWidth="1.6" />
            </svg>
          ),
        },
        {
          id: 'f4',
          dx: '54px',
          dy: '34px',
          rot: '18deg',
          delay: '220ms',
          fx: '5px',
          fy: '4px',
          anchor: { bottom: '12px', right: '14px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 36" fill="none" stroke="#58785a" strokeWidth="2.1" strokeLinecap="round">
              <path d="M4 22 C10 10 18 10 22 22 C26 34 36 28 44 10" />
            </svg>
          ),
        },
        {
          id: 'f5',
          dx: '58px',
          dy: '0px',
          rot: '10deg',
          delay: '140ms',
          fx: '4px',
          fy: '-4px',
          anchor: { top: '42%', right: '8px' },
          size: 30,
          render: () => (
            <svg viewBox="0 0 32 32" fill="none" stroke="#c0832f" strokeWidth="2" strokeLinecap="round">
              <circle cx="10" cy="10" r="3" fill="#c0832f" fillOpacity="0.5" stroke="none" />
              <rect x="16" y="16" width="8" height="8" transform="rotate(20 20 20)" />
            </svg>
          ),
        },
      ];

    case 'laugh':
      return [
        {
          id: 'l1',
          dx: '-52px',
          dy: '-38px',
          rot: '-14deg',
          delay: '0ms',
          fx: '-3px',
          fy: '-6px',
          anchor: { top: '10px', left: '10px' },
          size: 52,
          render: () => (
            <svg viewBox="0 0 64 40" fill="none">
              <text x="6" y="29" fill="#58785a" fontFamily="Caveat, cursive" fontWeight="700" fontSize="28">ha!</text>
            </svg>
          ),
        },
        {
          id: 'l2',
          dx: '52px',
          dy: '-40px',
          rot: '16deg',
          delay: '90ms',
          fx: '4px',
          fy: '-5px',
          anchor: { top: '10px', right: '8px' },
          size: 54,
          render: () => (
            <svg viewBox="0 0 70 40" fill="none">
              <text x="6" y="29" fill="#2a2623" fontFamily="Caveat, cursive" fontWeight="700" fontSize="26">hehe!</text>
            </svg>
          ),
        },
        {
          id: 'l3',
          dx: '-50px',
          dy: '40px',
          rot: '-10deg',
          delay: '150ms',
          fx: '-4px',
          fy: '5px',
          anchor: { bottom: '12px', left: '12px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#58785a" strokeWidth="2.1" strokeLinecap="round">
              <circle cx="24" cy="24" r="16" fill="#bfd3c0" fillOpacity="0.4" />
              <path d="M16 19 Q19 15 21 19 M27 19 Q30 15 32 19" stroke="#2a2623" />
              <path d="M16 26 Q24 35 32 26 Z" fill="#fcfaf4" stroke="#2a2623" strokeWidth="1.6" />
            </svg>
          ),
        },
        {
          id: 'l4',
          dx: '52px',
          dy: '36px',
          rot: '14deg',
          delay: '210ms',
          fx: '5px',
          fy: '4px',
          anchor: { bottom: '12px', right: '14px' },
          size: 42,
          render: () => (
            <svg viewBox="0 0 48 44" fill="none" stroke="#43607d" strokeWidth="2" strokeLinecap="round">
              <path d="M16 20 Q24 6 32 20 A9 9 0 1 1 16 20 Z" fill="#b8ccdf" fillOpacity="0.65" />
            </svg>
          ),
        },
        {
          id: 'l5',
          dx: '0px',
          dy: '-50px',
          rot: '-4deg',
          delay: '120ms',
          fx: '2px',
          fy: '-5px',
          anchor: { top: '4px', left: '44%' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 28" fill="none" stroke="#c0832f" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 20 Q14 6 24 18 T42 12" />
            </svg>
          ),
        },
      ];

    case 'cute':
    default:
      return [
        {
          id: 'u1',
          dx: '-50px',
          dy: '-42px',
          rot: '-10deg',
          delay: '0ms',
          fx: '-3px',
          fy: '-5px',
          anchor: { top: '8px', left: '8px' },
          size: 46,
          render: () => (
            <svg viewBox="0 0 48 48" fill="none" stroke="#7d5b7f" strokeWidth="1.9" strokeLinecap="round">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="24"
                  cy="13"
                  rx="4.5"
                  ry="8"
                  fill="#fcfaf4"
                  transform={`rotate(${deg} 24 24)`}
                />
              ))}
              <circle cx="24" cy="24" r="5" fill="#e6c373" stroke="#2a2623" strokeWidth="1.4" />
            </svg>
          ),
        },
        {
          id: 'u2',
          dx: '54px',
          dy: '-38px',
          rot: '12deg',
          delay: '90ms',
          fx: '4px',
          fy: '-5px',
          anchor: { top: '10px', right: '8px' },
          size: 48,
          render: () => (
            <svg viewBox="0 0 56 38" fill="none" stroke="#2a2623" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 28 C6 28 4 21 10 18 C10 10 20 8 25 14 C30 8 42 10 42 18 C48 20 48 28 42 28 Z" fill="#fcfaf4" />
              <circle cx="22" cy="21" r="1.3" fill="#2a2623" stroke="none" />
              <circle cx="32" cy="21" r="1.3" fill="#2a2623" stroke="none" />
              <path d="M25 23 Q27 25 29 23" strokeWidth="1.2" />
            </svg>
          ),
        },
        {
          id: 'u3',
          dx: '-48px',
          dy: '40px',
          rot: '-14deg',
          delay: '150ms',
          fx: '-3px',
          fy: '5px',
          anchor: { bottom: '12px', left: '12px' },
          size: 44,
          render: () => (
            <svg viewBox="0 0 48 36" fill="none" stroke="#7d5b7f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M24 18 C14 8 6 12 8 20 C10 28 18 24 24 18 Z" fill="#d8c5d9" fillOpacity="0.6" />
              <path d="M24 18 C34 8 42 12 40 20 C38 28 30 24 24 18 Z" fill="#d8c5d9" fillOpacity="0.6" />
              <circle cx="24" cy="18" r="3.5" fill="#7d5b7f" />
              <path d="M22 21 L18 32 M26 21 L30 32" />
            </svg>
          ),
        },
        {
          id: 'u4',
          dx: '50px',
          dy: '36px',
          rot: '16deg',
          delay: '220ms',
          fx: '4px',
          fy: '4px',
          anchor: { bottom: '14px', right: '14px' },
          size: 38,
          render: () => (
            <svg viewBox="0 0 40 40" fill="none" stroke="#58785a" strokeWidth="1.9" strokeLinecap="round">
              <path d="M20 34 L20 16" />
              <path d="M20 22 C10 22 8 12 16 10 C19 10 20 16 20 22 Z" fill="#bfd3c0" fillOpacity="0.55" />
              <path d="M20 20 C30 20 32 10 24 8 C21 8 20 14 20 20 Z" fill="#bfd3c0" fillOpacity="0.55" />
            </svg>
          ),
        },
        {
          id: 'u5',
          dx: '0px',
          dy: '-50px',
          rot: '6deg',
          delay: '120ms',
          fx: '2px',
          fy: '-6px',
          anchor: { top: '4px', left: '46%' },
          size: 30,
          render: () => (
            <svg viewBox="0 0 36 36" fill="none" stroke="#c0832f" strokeWidth="1.9" strokeLinecap="round">
              <path d="M18 4 L21 15 L32 18 L21 21 L18 32 L15 21 L4 18 L15 15 Z" fill="#f1d79d" fillOpacity="0.45" />
            </svg>
          ),
        },
      ];
  }
}

export const PoppingDoodles: React.FC<PoppingDoodlesProps> = React.memo(
  ({ theme, active, paused = false, replayKey = 0 }) => {
    const pieces = React.useMemo(() => getDoodlesForTheme(theme), [theme]);

    return (
      <div
        key={`${theme}-${replayKey}`}
        className={`pointer-events-none absolute inset-0 sm:-inset-1 lg:-inset-2 z-0 ${
          active ? 'doodle-burst-active' : ''
        } ${paused ? 'doodle-paused' : ''}`}
        aria-hidden="true"
      >
        {pieces.map((p) => (
          <div
            key={p.id}
            className="doodle-piece absolute"
            style={
              {
                ...p.anchor,
                width: p.size,
                height: p.size,
                '--dx': p.dx,
                '--dy': p.dy,
                '--rot': p.rot,
                '--delay': p.delay,
                '--fx': p.fx,
                '--fy': p.fy,
              } as React.CSSProperties
            }
          >
            {p.render()}
          </div>
        ))}
      </div>
    );
  }
);

PoppingDoodles.displayName = 'PoppingDoodles';
