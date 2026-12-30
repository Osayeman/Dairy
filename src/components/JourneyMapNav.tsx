import React from 'react';
import { ArrowUp } from 'lucide-react';
import { MemoryItem } from '../types';

interface JourneyMapNavProps {
  memories: MemoryItem[];
  activeStop: number; // 1..12 or 13 for closing remark
  progress: number; // 0..1
}

/**
 * Quiet pencil-drawn vertical journey compass rail on the right margin (desktop).
 * Highlights the active memory stop along the map path and lets visitors jump anywhere.
 */
export const JourneyMapNav: React.FC<JourneyMapNavProps> = ({
  memories,
  activeStop,
  progress,
}) => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <aside
      aria-label="Map journey stops"
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Back to top of map"
        aria-label="Scroll to top of map"
        className="w-7 h-7 rounded-full border border-[#b2455a]/35 bg-[#fffafb]/90 flex items-center justify-center text-[#8e364a] hover:text-[#3a2429] hover:border-[#9e3b4b] transition-colors mb-1 cursor-pointer"
      >
        <ArrowUp className="w-3.5 h-3.5" />
      </button>

      <div className="relative flex flex-col items-center gap-2 py-2">
        {/* Dotted map rail spine */}
        <div className="pointer-events-none absolute top-3 bottom-3 left-1/2 -translate-x-1/2 w-px border-l border-dashed border-[#b2455a]/40" />
        {/* Progress rose-wine overlay */}
        <div
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-[1.75px] bg-[#9e3b4b] origin-top"
          style={{
            height: `calc((100% - 24px) * ${Math.max(0, Math.min(1, progress))})`,
          }}
        />

        {memories.map((m) => {
          const isActive = activeStop === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => scrollTo(`memory-${m.id}`)}
              title={`Stop ${String(m.id).padStart(2, '0')}: ${m.title}`}
              aria-label={`Jump to memory ${m.id}: ${m.title}`}
              className="group relative z-10 flex items-center cursor-pointer p-0.5"
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'w-3 h-3 bg-[#b2455a] border border-[#6d2432] scale-110'
                    : 'w-2 h-2 bg-[#fffafb] border border-[#b2455a]/70 group-hover:bg-[#9e3b4b]'
                }`}
              />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-6 bg-[#fffafb] border border-[#b2455a]/30 px-2 py-0.5 text-[11px] font-mono text-[#3a2429] whitespace-nowrap shadow-sm rounded-sm">
                {String(m.id).padStart(2, '0')} · {m.title}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => scrollTo('closing-remark')}
          title="Closing Remark"
          aria-label="Jump to closing remark"
          className="group relative z-10 flex items-center cursor-pointer p-0.5 mt-0.5"
        >
          <span
            className={`block rotate-45 transition-all duration-200 ${
              activeStop === 13
                ? 'w-2.5 h-2.5 bg-[#9e3b4b] border border-[#6d2432]'
                : 'w-2 h-2 bg-[#fffafb] border border-[#b2455a]/70 group-hover:bg-[#9e3b4b]'
            }`}
          />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-6 bg-[#fffafb] border border-[#b2455a]/30 px-2 py-0.5 text-[11px] font-mono text-[#3a2429] whitespace-nowrap shadow-sm rounded-sm">
            Closing note
          </span>
        </button>
      </div>
    </aside>
  );
};
