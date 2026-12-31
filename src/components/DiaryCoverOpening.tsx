import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { DiarySettings } from '../types';
import { COVER_ILLUSTRATION_URL } from '../data/defaultDiary';

interface DiaryCoverOpeningProps {
  settings: DiarySettings;
  onOpened: () => void;
}

/**
 * Larger interactive 3D hardcover diary opening screen with rosy love-letter styling.
 * All front cover texts (volume, year, title, tagline, button label, hint) are editable from Admin Studio.
 */
export const DiaryCoverOpening: React.FC<DiaryCoverOpeningProps> = ({ settings, onOpened }) => {
  const [isFlipping, setIsFlipping] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleOpen = () => {
    if (isFlipping) return;
    setIsFlipping(true);
    window.setTimeout(() => {
      onOpened();
    }, 1050);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 sketch-paper-bg overflow-y-auto overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Open memory diary"
    >
      <div className="paper-grain-overlay absolute inset-0" />

      {/* Subtle sketched romantic desk doodles around the larger book */}
      <svg
        className="pointer-events-none absolute top-8 left-8 w-28 h-28 text-[#b2455a]/32 hidden lg:block"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <path d="M12 72 Q42 18 86 24" strokeDasharray="4 4" />
        <path d="M52 50 C42 42 40 33 46 28 C50 25 54 28 56 32 C58 28 62 25 66 28 C72 33 70 42 56 52 Z" fill="#f1cdd5" fillOpacity="0.45" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-10 right-10 w-32 h-32 text-[#b2455a]/28 hidden lg:block"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <circle cx="50" cy="50" r="32" strokeDasharray="3 4" />
        <path d="M50 12 L50 88 M12 50 L88 50" strokeOpacity="0.6" />
        <path d="M50 26 L56 50 L50 74 L44 50 Z" fill="#b2455a" fillOpacity="0.16" />
      </svg>

      {/* Bigger Book Stage to comfortably fit longer titles & cover texts, kept centered with room for stacked page edges */}
      <div className="diary-stage relative my-auto w-[calc(100%-14px)] max-w-[540px] sm:max-w-[600px] lg:max-w-[650px] min-h-[500px] sm:min-h-[650px] lg:min-h-[730px] aspect-[4/5]">
        {/* Inside First Page (revealed as cover turns open) */}
        <div
          className="absolute inset-0 bg-[#fffafb] pencil-frame flex flex-col items-center justify-center p-10 sm:p-16 text-center shadow-xl"
          style={{ transform: 'translateZ(0)' }}
        >
          {/* Binding shadow along spine */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#8f3f52]/16 to-transparent" />
          {/* Rosy ribbon bookmark */}
          <div
            className="pointer-events-none absolute top-0 right-14 w-6 h-24 bg-[#b2455a]/85 shadow-sm"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)' }}
          />

          <p className="font-mono text-xs tracking-widest text-[#937078] mb-5">
            {settings.coverOwner} · {settings.coverYear}
          </p>
          <h2
            className="font-sketch text-5xl sm:text-6xl font-bold text-[#3a2429] leading-[1.03] max-w-md"
            style={{ textWrap: 'balance' }}
          >
            {settings.title}
          </h2>
          <div className="flex items-center gap-3 my-6 text-[#b2455a]/75">
            <span className="w-12 h-px bg-[#b2455a]/45" />
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <path d="M12 20 C5 15 3 10 6.5 6.5 C9 4 11.5 6 12 8 C12.5 6 15 4 17.5 6.5 C21 10 19 15 12 20 Z" />
            </svg>
            <span className="w-12 h-px bg-[#b2455a]/45" />
          </div>
          <p className="italic text-[#6e4f56] text-base sm:text-lg leading-relaxed max-w-md">
            “{settings.dedication}”
          </p>
          <p className="font-mono text-[11px] text-[#937078] mt-9">
            Turning softly to stop 01 of 12…
          </p>
        </div>

        {/* Stacked paper edges along right side */}
        <div
          className="pointer-events-none absolute top-2 bottom-2 -right-3.5 w-3.5 rounded-r-sm border-y border-r border-[#b2455a]/40 diary-page-edges shadow-md"
          style={{
            opacity: isFlipping ? 0.35 : 1,
            transition: 'opacity 600ms ease',
          }}
        />

        {/* Flipping Front Hardcover Leaf */}
        <div className={`diary-cover-leaf absolute inset-0 ${isFlipping ? 'is-open' : ''}`}>
          <div
            onClick={handleOpen}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpen();
              }
            }}
            className="diary-cover-front relative w-full h-full bg-[#fdf0f3] pencil-frame overflow-hidden cursor-pointer shadow-[12px_20px_42px_rgba(92,38,52,0.22)] select-none"
          >
            {/* Generated botanical pencil illustration softly tinted rose */}
            {!imgFailed ? (
              <img
                src={COVER_ILLUSTRATION_URL}
                alt="Hand-drawn botanical diary cover"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover opacity-90 mix-blend-multiply"
              />
            ) : (
              <div className="w-full h-full bg-[#fdf0f3] flex items-center justify-center">
                <div className="w-[78%] h-[78%] border-2 border-dashed border-[#b2455a]/40 rounded-sm" />
              </div>
            )}

            {/* Soft rosy blush parchment vignette */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255, 248, 250, 0.92) 34%, rgba(250, 224, 231, 0.45) 75%, rgba(235, 192, 204, 0.38) 100%)',
              }}
            />

            {/* Stitched rose-wine spine strip on left */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#8e364a]/24 via-[#b2455a]/10 to-transparent border-r border-dashed border-[#8e364a]/32" />

            {/* Spacious Editable Front Cover Content Area */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[10%] sm:px-[16%] py-[12%] sm:py-[15%] text-center">
              <svg
                viewBox="0 0 32 32"
                className="w-7 h-7 text-[#b2455a] mb-3 shrink-0"
                fill="#f2cbd4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 26 C7 20 5 13 9 8.5 C12 5.5 15 8.5 16 11.5 C17 8.5 20 5.5 23 8.5 C27 13 25 20 16 26 Z" />
              </svg>

              <p className="font-mono text-xs text-[#6e4f56] tracking-wide mb-3">
                {settings.coverOwner}
                {settings.coverYear ? ` · ${settings.coverYear}` : ''}
              </p>

              <h1
                className="font-sketch text-5xl sm:text-6xl font-bold text-[#3a2429] leading-[1.01] mb-4 break-words max-w-full"
                style={{ textWrap: 'balance' }}
              >
                {settings.title}
              </h1>

              <p className="text-sm sm:text-base text-[#6e4f56] leading-relaxed mb-7 max-w-sm break-words">
                {settings.coverTagline}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpen();
                }}
                className="pencil-button pointer-events-auto inline-flex items-center gap-2 bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-7 py-3 text-sm sm:text-base font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{settings.coverButtonLabel || 'Open Our Diary'}</span>
              </button>
            </div>

            {/* Editable bottom cover hint */}
            <div className="pointer-events-none absolute bottom-4 inset-x-0 text-center px-6">
              <span className="font-mono text-[11px] text-[#6e4f56]/90">
                {settings.coverHint || 'Click cover to turn the page'}
              </span>
            </div>
          </div>

          {/* Back of Cover */}
          <div className="diary-cover-back absolute inset-0 bg-[#f6e2e7] pencil-frame flex flex-col items-center justify-center p-12 text-center">
            <div className="w-full h-full border border-dashed border-[#b2455a]/45 rounded-sm flex flex-col items-center justify-center p-8">
              <p className="font-sketch text-4xl text-[#8e364a] mb-2">Ex Libris</p>
              <div className="w-16 h-px bg-[#b2455a]/45 my-2" />
              <p className="font-serif italic text-sm text-[#6e4f56]">
                DoodleMemories · Love &amp; Keepsake Sketchpad
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
