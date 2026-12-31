import React from 'react';
import { BookMarked, Pencil } from 'lucide-react';
import { ClosingRemark } from '../types';

interface ClosingRemarkSectionProps {
  closingRemark: ClosingRemark;
  canEdit?: boolean;
  onEditClosing: () => void;
  onReopenCover: () => void;
}

export const ClosingRemarkSection: React.FC<ClosingRemarkSectionProps> = ({
  closingRemark,
  canEdit = false,
  onEditClosing,
  onReopenCover,
}) => {
  return (
    <section
      id="closing-remark"
      className="relative scroll-mt-24 py-24 sm:py-32 px-4 sm:px-6"
    >
      {/* Arrival emblem on top of the letter */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 rounded-full bg-[#fffafb] border-[1.75px] border-[#9e3b4b] flex items-center justify-center shadow-[0_3px_12px_rgba(178,69,90,0.18)]">
          <svg
            viewBox="0 0 32 32"
            className="w-7 h-7 text-[#b2455a]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 26 C8 20 5 14 9 9 C12 6 15 9 16 12 C17 9 20 6 23 9 C27 14 24 20 16 26 Z" fill="#f2cbd4" fillOpacity="0.65" />
          </svg>
        </div>
        <p className="font-mono text-xs text-[#9e3b4b] mt-3">End of the trail · Closing remark</p>
      </div>

      {/* Hand-drawn rosy love letter sheet */}
      <div className="relative w-full max-w-2xl mx-auto bg-[#fffafb] pencil-frame p-6 sm:p-14 text-center break-words">
        {/* Corner botanical pencil flourishes */}
        <svg
          className="pointer-events-none absolute top-3 left-3 w-11 h-11 text-[#b2455a]/45"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <path d="M4 28 Q6 6 28 4" />
          <path d="M12 16 Q16 10 22 14" />
        </svg>
        <svg
          className="pointer-events-none absolute bottom-3 right-3 w-11 h-11 text-[#b2455a]/45 rotate-180"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <path d="M4 28 Q6 6 28 4" />
          <path d="M12 16 Q16 10 22 14" />
        </svg>

        <h2
          className="font-sketch text-4xl sm:text-5xl font-bold text-[#3a2429] leading-[1.06] mb-6 break-words"
          style={{ textWrap: 'balance' }}
        >
          {closingRemark.heading}
        </h2>

        <p className="text-base sm:text-[17px] text-[#54373e] leading-[1.88] max-w-xl mx-auto whitespace-pre-line break-words">
          {closingRemark.message}
        </p>

        <div className="flex items-center justify-center gap-3 my-8 text-[#b2455a]/65">
          <span className="w-12 h-px bg-[#b2455a]/35" />
          <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 fill-current">
            <path d="M10 17 C4 12.5 2.5 8.5 5.5 5.5 C7.5 3.5 9.5 5 10 6.8 C10.5 5 12.5 3.5 14.5 5.5 C17.5 8.5 16 12.5 10 17 Z" />
          </svg>
          <span className="w-12 h-px bg-[#b2455a]/35" />
        </div>

        <p className="font-sketch text-3xl text-[#8e364a] break-words">{closingRemark.signature}</p>
        {closingRemark.date && (
          <p className="font-mono text-xs text-[#937078] mt-1">{closingRemark.date}</p>
        )}

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          {canEdit && (
            <button
              type="button"
              onClick={onEditClosing}
              className="pencil-button inline-flex items-center gap-2 bg-[#fcf3f4] text-[#3a2429] px-4 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Closing Remark</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReopenCover}
            className="pencil-button inline-flex items-center gap-2 bg-[#fffafb] text-[#6e4f56] hover:text-[#3a2429] px-4 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>Close Diary Cover</span>
          </button>
        </div>
      </div>
    </section>
  );
};
