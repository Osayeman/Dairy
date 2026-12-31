import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react';
import { DOODLE_THEMES, MemoryItem } from '../types';
import { EmptySketchPlaceholder, SketchSceneArt } from './SketchSceneArt';
import { getOptimizedImageUrl, getVideoPosterUrl } from '../lib/imagekitUrl';

interface MediaLightboxProps {
  memory: MemoryItem | null;
  resolvedUrl: string;
  canEdit?: boolean;
  onClose: () => void;
  onNavigate: (direction: -1 | 1) => void;
  onEdit: (memoryId: number) => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  memory,
  resolvedUrl,
  canEdit = false,
  onClose,
  onNavigate,
  onEdit,
}) => {
  const [useRawFallback, setUseRawFallback] = useState(false);
  const [hiResLoaded, setHiResLoaded] = useState(false);

  useEffect(() => {
    setUseRawFallback(false);
    setHiResLoaded(false);
  }, [memory?.id, resolvedUrl]);

  useEffect(() => {
    if (!memory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onNavigate(-1);
      if (e.key === 'ArrowRight') onNavigate(1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [memory, onClose, onNavigate]);

  if (!memory) return null;

  const doodleMeta = DOODLE_THEMES.find((d) => d.id === memory.doodleTheme);
  const previewImageUrl =
    memory.mediaType === 'image' && resolvedUrl
      ? getOptimizedImageUrl(resolvedUrl, 'card')
      : '';
  const hiResImageUrl =
    memory.mediaType === 'image' && resolvedUrl
      ? useRawFallback
        ? resolvedUrl
        : getOptimizedImageUrl(resolvedUrl, 'lightbox')
      : '';
  const videoPosterUrl =
    memory.mediaType === 'video' && resolvedUrl ? getVideoPosterUrl(resolvedUrl) : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3a2429]/88 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={memory.title}
    >
      {/* Top close control */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close viewer"
        className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-[#fffafb] text-[#3a2429] border border-[#b2455a]/35 flex items-center justify-center hover:bg-[#f7e6ea] transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Prev / Next arrows */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onNavigate(-1);
        }}
        aria-label="Previous memory"
        className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#fffafb]/95 text-[#3a2429] border border-[#b2455a]/30 items-center justify-center hover:bg-[#f7e6ea] transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onNavigate(1);
        }}
        aria-label="Next memory"
        className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#fffafb]/95 text-[#3a2429] border border-[#b2455a]/30 items-center justify-center hover:bg-[#f7e6ea] transition-colors cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Viewer sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#fffafb] pencil-frame p-4 sm:p-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#b2455a]/25 bg-[#f7e6ea]">
          {memory.mediaType === 'video' && resolvedUrl ? (
            <video
              key={resolvedUrl}
              src={resolvedUrl}
              poster={videoPosterUrl}
              controls
              autoPlay
              playsInline
              preload="auto"
              className="w-full h-full object-contain bg-black"
            />
          ) : memory.mediaType === 'image' && resolvedUrl ? (
            <>
              {/* Show already-cached card image instantly while larger view finishes loading */}
              {previewImageUrl && !hiResLoaded && previewImageUrl !== hiResImageUrl && (
                <img
                  src={previewImageUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain bg-[#fcf3f4]"
                />
              )}
              <img
                src={hiResImageUrl}
                alt={memory.title}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setHiResLoaded(true)}
                onError={() => {
                  if (!useRawFallback && hiResImageUrl !== resolvedUrl) {
                    setUseRawFallback(true);
                  } else {
                    setHiResLoaded(true);
                  }
                }}
                className={`relative w-full h-full object-contain bg-[#fcf3f4] transition-opacity duration-200 ${
                  hiResLoaded || previewImageUrl === hiResImageUrl ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : memory.mediaType === 'sketch-svg' && memory.sketchScene ? (
            <SketchSceneArt scene={memory.sketchScene} title={memory.title} />
          ) : (
            <EmptySketchPlaceholder slotId={memory.id} />
          )}
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#9e3b4b] tabular-nums">
              Stop {String(memory.id).padStart(2, '0')} of 12 · {memory.date}
              {memory.location ? ` · ${memory.location}` : ''} · {doodleMeta?.label}
            </p>
            <h3 className="font-sketch text-4xl font-bold text-[#3a2429] mt-1">{memory.title}</h3>
            <p className="text-sm sm:text-[15px] text-[#54373e] leading-relaxed mt-2">{memory.caption}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(memory.id);
                }}
                className="pencil-button inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#fcf3f4] text-[#3a2429] whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Stop</span>
              </button>
            )}
            <div className="flex sm:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate(-1)}
                aria-label="Previous"
                className="p-2 border border-[#b2455a]/40 rounded-md"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(1)}
                aria-label="Next"
                className="p-2 border border-[#b2455a]/40 rounded-md"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
