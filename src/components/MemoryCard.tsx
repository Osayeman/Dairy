import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Play, RotateCcw } from 'lucide-react';
import { DOODLE_THEMES, MemoryItem } from '../types';
import { PoppingDoodles } from './PoppingDoodles';
import { EmptySketchPlaceholder, SketchSceneArt } from './SketchSceneArt';
import { getMediaBlob } from '../lib/mediaDb';
import { getOptimizedImageUrl, getVideoPosterUrl } from '../lib/imagekitUrl';

interface MemoryCardProps {
  memory: MemoryItem;
  index: number; // 0..11
  canEdit?: boolean;
  pauseVideo?: boolean;
  onInspect: (memory: MemoryItem, resolvedUrl: string) => void;
  onEdit: (memoryId: number) => void;
}

/**
 * Single memory stop along the winding map journey.
 * Alternates frame left / caption right (and vice versa) with popping 2D doodles behind the frame.
 */
export const MemoryCard: React.FC<MemoryCardProps> = React.memo(
  ({ memory, index, canEdit = false, pauseVideo = false, onInspect, onEdit }) => {
    const cardRef = useRef<HTMLElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [inView, setInView] = useState(false);
    const [isOnScreen, setIsOnScreen] = useState(index < 2);
    const [isNearScreen, setIsNearScreen] = useState(index < 2);
    const [replayKey, setReplayKey] = useState(0);
    const [resolvedUrl, setResolvedUrl] = useState<string>('');
    const [useRawFallback, setUseRawFallback] = useState(false);
    const [mediaReady, setMediaReady] = useState(false);
    const [imgError, setImgError] = useState(false);

    const isEven = index % 2 === 0;
    const doodleMeta = DOODLE_THEMES.find((d) => d.id === memory.doodleTheme) ?? DOODLE_THEMES[0];

    // Trigger popping doodle burst and track on-screen visibility for smooth play/pause
    useEffect(() => {
      const node = cardRef.current;
      if (!node) return;
      const onScreenObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            setIsOnScreen(entry.isIntersecting);
            if (entry.isIntersecting && entry.intersectionRatio >= 0.22) {
              setInView(true);
            }
          });
        },
        { threshold: [0, 0.22], rootMargin: '80px 0px 80px 0px' }
      );
      onScreenObserver.observe(node);

      const preloadObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setIsNearScreen(true);
            preloadObserver.disconnect();
          }
        },
        { rootMargin: '550px 0px 550px 0px' }
      );
      preloadObserver.observe(node);

      return () => {
        onScreenObserver.disconnect();
        preloadObserver.disconnect();
      };
    }, []);

    // Resolve media URL from IndexedDB blob or direct mediaSrc
    useEffect(() => {
      let active = true;
      let objectUrl: string | null = null;
      setImgError(false);
      setUseRawFallback(false);
      setMediaReady(false);

      if (memory.indexedDbKey) {
        getMediaBlob(memory.indexedDbKey)
          .then((blob) => {
            if (!active) return;
            if (blob) {
              objectUrl = URL.createObjectURL(blob);
              setResolvedUrl(objectUrl);
            } else {
              setResolvedUrl(memory.mediaSrc || '');
            }
          })
          .catch(() => {
            if (active) setResolvedUrl(memory.mediaSrc || '');
          });
      } else {
        setResolvedUrl(memory.mediaSrc || '');
      }

      return () => {
        active = false;
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      };
    }, [memory.indexedDbKey, memory.mediaSrc]);

    // Play video strictly when visible on screen and lightbox is closed; pause off-screen to avoid lag
    useEffect(() => {
      const vid = videoRef.current;
      if (!vid || memory.mediaType !== 'video' || !resolvedUrl) return;
      if (vid.readyState >= 2) {
        setMediaReady(true);
      }
      if (isOnScreen && !pauseVideo) {
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay blocked by browser policy — poster/frame stays cleanly visible
          });
        }
      } else {
        vid.pause();
      }
    }, [isOnScreen, pauseVideo, memory.mediaType, resolvedUrl]);

    const handleReplayPop = (e: React.MouseEvent) => {
      e.stopPropagation();
      setInView(true);
      setReplayKey((k) => k + 1);
    };

    const cardImageUrl =
      memory.mediaType === 'image' && resolvedUrl
        ? useRawFallback
          ? resolvedUrl
          : getOptimizedImageUrl(resolvedUrl, 'card')
        : '';

    const videoPosterUrl =
      memory.mediaType === 'video' && resolvedUrl ? getVideoPosterUrl(resolvedUrl) : undefined;

    const renderMediaContent = () => {
      if (memory.mediaType === 'video' && resolvedUrl) {
        return (
          <div className={`relative w-full h-full ${!mediaReady ? 'media-shimmer' : 'bg-[#2a2623]'}`}>
            <video
              ref={videoRef}
              src={isNearScreen ? resolvedUrl : undefined}
              poster={videoPosterUrl}
              muted
              loop
              playsInline
              preload={isOnScreen ? 'auto' : isNearScreen ? 'metadata' : 'none'}
              onLoadedData={() => setMediaReady(true)}
              onCanPlay={() => setMediaReady(true)}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                mediaReady || videoPosterUrl ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
            <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs text-[#fcfaf4]">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Video memory</span>
            </div>
          </div>
        );
      }

      if (memory.mediaType === 'image' && cardImageUrl && !imgError) {
        return (
          <div className={`relative w-full h-full ${!mediaReady ? 'media-shimmer' : 'bg-[#f7e6ea]'}`}>
            <img
              src={cardImageUrl}
              alt={memory.title}
              loading={index < 2 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={index === 0 ? 'high' : 'auto'}
              referrerPolicy="no-referrer"
              onLoad={() => setMediaReady(true)}
              onError={() => {
                if (!useRawFallback && cardImageUrl !== resolvedUrl) {
                  setUseRawFallback(true);
                } else {
                  setImgError(true);
                  setMediaReady(true);
                }
              }}
              className={`w-full h-full object-cover sketch-tint transition-opacity duration-300 group-hover:scale-[1.03] ${
                mediaReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        );
      }

      if (memory.mediaType === 'sketch-svg' && memory.sketchScene) {
        return <SketchSceneArt scene={memory.sketchScene} title={memory.title} />;
      }

      return <EmptySketchPlaceholder slotId={memory.id} />;
    };

    return (
      <article
        ref={cardRef}
        id={`memory-${memory.id}`}
        data-memory-stop={memory.id}
        className="relative scroll-mt-24 py-24 sm:py-32 md:py-44"
      >
        {/* Center map trail pin node (visible on desktop alternating layout) */}
        <div
          className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-[#fff7f8] border-[1.75px] border-[#9e3b4b] items-center justify-center shadow-[0_2px_10px_rgba(178,69,90,0.16)]"
          aria-hidden="true"
        >
          <span className="font-mono text-xs font-medium text-[#8e364a] tabular-nums">
            {String(memory.id).padStart(2, '0')}
          </span>
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
          {/* Photo / Video Frame + Popping Doodles */}
          <div
            className={`relative mx-auto w-full min-w-0 max-w-[470px] px-2 sm:px-0 ${
              isEven ? 'lg:order-1' : 'lg:order-2'
            }`}
            onMouseEnter={() => {
              setInView(true);
            }}
          >
            {/* Popping doodles burst from BEHIND the placeholder; pause idle loop when off-screen */}
            <PoppingDoodles
              theme={memory.doodleTheme}
              active={inView}
              paused={!isOnScreen}
              replayKey={replayKey}
            />

          {/* Polaroid-Sketchbook Frame */}
          <div
            onClick={() => onInspect(memory, resolvedUrl)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onInspect(memory, resolvedUrl);
              }
            }}
            style={{ transform: `rotate(${memory.tilt}deg)` }}
            className={`group relative z-10 bg-[#fffafb] p-3.5 pb-7 cursor-pointer transition-transform duration-300 hover:!rotate-0 hover:-translate-y-1 ${
              isEven ? 'pencil-frame' : 'pencil-frame-alt'
            }`}
          >
            {/* Rosy washi tape corners */}
            <div
              className="pointer-events-none masking-tape absolute -top-3 left-8 w-16 h-5 -rotate-6"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none masking-tape absolute -top-2.5 right-9 w-14 h-5 rotate-5"
              aria-hidden="true"
            />

            {/* Media Viewport */}
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#9e3b4b]/20 bg-[#f7e6ea]">
              {renderMediaContent()}
            </div>

            {/* Quiet bottom caption strip of the Polaroid */}
            <div className="flex items-center justify-between gap-3 pt-3 px-1">
              <span className="font-mono text-[11px] text-[#6e4f56] tabular-nums truncate">
                Stop {String(memory.id).padStart(2, '0')} · {doodleMeta.label}
              </span>
              <button
                type="button"
                onClick={handleReplayPop}
                title="Replay doodle pop animation"
                aria-label={`Replay doodle pop for ${memory.title}`}
                className="inline-flex items-center gap-1 text-[11px] text-[#9e3b4b] hover:text-[#6d2432] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Pop</span>
              </button>
            </div>
          </div>
        </div>

        {/* Caption, Date & Story Details beside the frame */}
        <div
          className={`relative z-10 w-full min-w-0 max-w-md mx-auto lg:mx-0 break-words ${
            isEven ? 'lg:order-2 lg:pl-8 text-left' : 'lg:order-1 lg:pr-8 lg:ml-auto lg:text-right'
          }`}
        >
          {/* Quiet unboxed metadata line (zero pills!) */}
          <div
            className={`flex flex-wrap items-center gap-2 text-xs text-[#9e3b4b] font-mono tabular-nums mb-2.5 ${
              isEven ? 'justify-start' : 'justify-start lg:justify-end'
            }`}
          >
            <span>{memory.date || 'Undated'}</span>
            {memory.location && (
              <>
                <span aria-hidden="true">·</span>
                <span>{memory.location}</span>
              </>
            )}
          </div>

          <h3 className="font-sketch text-4xl sm:text-[44px] font-bold text-[#3a2429] leading-[1.04] mb-4 break-words">
            {memory.title || `Memory ${String(memory.id).padStart(2, '0')}`}
          </h3>

          {/* Delicate rosy heart divider */}
          <div
            className={`flex items-center gap-2 text-[#b2455a]/70 mb-5 ${
              isEven ? 'justify-start' : 'justify-start lg:justify-end'
            }`}
            aria-hidden="true"
          >
            <span className="w-12 h-px bg-[#b2455a]/40" />
            <svg viewBox="0 0 20 20" className="w-3 h-3 fill-current">
              <path d="M10 17 C4 12.5 2.5 8.5 5.5 5.5 C7.5 3.5 9.5 5 10 6.8 C10.5 5 12.5 3.5 14.5 5.5 C17.5 8.5 16 12.5 10 17 Z" />
            </svg>
            <span className="w-6 h-px bg-[#b2455a]/30" />
          </div>

          <p className="text-[15px] sm:text-base text-[#54373e] leading-[1.8] mb-5">
            {memory.caption || 'Write a short story or caption beside this memory from Edit Diary.'}
          </p>

          <div
            className={`flex items-center gap-4 text-xs ${
              isEven ? 'justify-start' : 'justify-start lg:justify-end'
            }`}
          >
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(memory.id)}
                  className="inline-flex items-center gap-1.5 text-[#8e364a] hover:text-[#5d202d] underline decoration-dotted underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit memory</span>
                </button>
                <span className="text-[#dfc4cb]" aria-hidden="true">
                  /
                </span>
              </>
            )}
            <button
              type="button"
              onClick={() => onInspect(memory, resolvedUrl)}
              className="text-[#6e4f56] hover:text-[#3a2429] underline decoration-dotted underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View closer
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});

MemoryCard.displayName = 'MemoryCard';
