import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Pause, Pencil } from 'lucide-react';
import { ClosingRemark, DiarySettings, DiaryState, MemoryItem } from './types';
import { DEFAULT_DIARY_STATE, STORAGE_KEY } from './data/defaultDiary';
import { DiaryCoverOpening } from './components/DiaryCoverOpening';
import { SketchButterflies } from './components/SketchButterflies';
import { MemoryCard } from './components/MemoryCard';
import { MediaLightbox } from './components/MediaLightbox';
import { AdminStudioDrawer } from './components/AdminStudioDrawer';
import { JourneyMapNav } from './components/JourneyMapNav';
import { ClosingRemarkSection } from './components/ClosingRemarkSection';
import { clearAllMediaBlobs, deleteMediaBlob, getMediaBlob } from './lib/mediaDb';
import {
  STATIC_SESSION_TOKEN,
  fetchImageKitStatus,
  uploadFileToImageKit,
} from './lib/imagekitUpload';
import { getOptimizedImageUrl } from './lib/imagekitUrl';
import { testConnection } from './lib/firebase';
import {
  saveDiarySettingsToCloud,
  saveMemoryToCloud,
  subscribeToDiaryFromFirestore,
  syncFullDiaryToCloud,
} from './lib/diaryService';

function loadInitialState(): DiaryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DIARY_STATE;
    const parsed = JSON.parse(raw) as DiaryState;
    if (!parsed?.memories || !Array.isArray(parsed.memories) || parsed.memories.length !== 12) {
      return DEFAULT_DIARY_STATE;
    }
    return {
      settings: { ...DEFAULT_DIARY_STATE.settings, ...parsed.settings },
      memories: parsed.memories,
      closingRemark: { ...DEFAULT_DIARY_STATE.closingRemark, ...parsed.closingRemark },
    };
  } catch {
    return DEFAULT_DIARY_STATE;
  }
}

export default function App() {
  const [diary, setDiary] = useState<DiaryState>(loadInitialState);
  const [coverOpen, setCoverOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminMemoryId, setAdminMemoryId] = useState(1);
  const [adminTab, setAdminTab] = useState<'memories' | 'closing' | 'settings'>('memories');
  const [adminToken, setAdminToken] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const isAdminUnlocked = Boolean(adminToken);

  const [hasCloudDiary, setHasCloudDiary] = useState<boolean | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState('');

  const [lightboxState, setLightboxState] = useState<{
    memory: MemoryItem;
    resolvedUrl: string;
    isOwnedBlob?: boolean;
  } | null>(null);

  const [activeStop, setActiveStop] = useState(1);
  const [mapProgress, setMapProgress] = useState(0);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const journeyRef = useRef<HTMLDivElement | null>(null);
  const trailPathRef = useRef<SVGPathElement | null>(null);
  const activeStopRef = useRef<number>(1);
  const mapProgressBucketRef = useRef<number>(0);
  const autoScrollFrameRef = useRef<number | null>(null);
  const autoScrollPosRef = useRef<number>(0);
  const autoScrollLastTimeRef = useRef<number>(0);
  const autoScrollingRef = useRef<boolean>(false);
  autoScrollingRef.current = autoScrolling;
  const resumeAutoScrollRef = useRef<boolean>(false);
  const diaryRef = useRef<DiaryState>(diary);
  diaryRef.current = diary;

  const hasCloudDiaryRef = useRef<boolean | null>(null);
  hasCloudDiaryRef.current = hasCloudDiary;

  const pendingMetaTimerRef = useRef<number | null>(null);
  const pendingMemoryTimersRef = useRef<Map<number, number>>(new Map());
  const inFlightWritesRef = useRef(0);

  const hasPendingLocalEdits = () =>
    pendingMetaTimerRef.current !== null ||
    pendingMemoryTimersRef.current.size > 0 ||
    inFlightWritesRef.current > 0;

  // Startup Firestore connection check + live real-time sync for ALL visitors
  useEffect(() => {
    testConnection().catch(() => {});
    const unsubscribe = subscribeToDiaryFromFirestore(
      ({ exists, diary: cloudDiary }) => {
        setHasCloudDiary(exists);
        if (!exists || !cloudDiary) return;
        // Avoid overwriting while the admin is actively typing or a save is in flight
        if (hasPendingLocalEdits()) return;
        setDiary((prev) => {
          const mergedMemories = cloudDiary.memories.map((cloudMem) => {
            const localMem = prev.memories.find((m) => m.id === cloudMem.id);
            // Preserve local device-only IndexedDB uploads when cloud holds no HTTPS media URL
            if (
              localMem?.indexedDbKey &&
              !cloudMem.mediaSrc &&
              (cloudMem.mediaType === 'empty' || cloudMem.mediaType === 'sketch-svg')
            ) {
              return {
                ...cloudMem,
                mediaType: localMem.mediaType,
                indexedDbKey: localMem.indexedDbKey,
                mediaName: localMem.mediaName,
              };
            }
            return cloudMem;
          });
          return {
            settings: cloudDiary.settings,
            memories: mergedMemories,
            closingRemark: cloudDiary.closingRemark,
          };
        });
      },
      (err) => {
        console.error('Could not sync diary updates:', err);
      }
    );
    return () => {
      unsubscribe();
      if (pendingMetaTimerRef.current !== null) {
        window.clearTimeout(pendingMetaTimerRef.current);
      }
      pendingMemoryTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      pendingMemoryTimersRef.current.clear();
    };
  }, []);

  // Keep a fast local cache in localStorage for instant initial render and offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(diary));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [diary]);

  // Track scroll progress along the winding rosy map trail SVG with minimal React re-renders
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const container = journeyRef.current;
        if (container) {
          const rect = container.getBoundingClientRect();
          const viewportMid = window.innerHeight * 0.45;
          const total = Math.max(1, rect.height - 200);
          const traveled = viewportMid - rect.top;
          const nextProgress = Math.max(0, Math.min(1, traveled / total));

          // Update SVG trail stroke directly on DOM node — zero React re-render per frame
          if (trailPathRef.current) {
            trailPathRef.current.setAttribute('stroke-dashoffset', String(1 - nextProgress));
          }

          // Only notify the side compass rail when progress moves by >= 1.5%
          const bucket = Math.round(nextProgress * 66);
          if (bucket !== mapProgressBucketRef.current) {
            mapProgressBucketRef.current = bucket;
            setMapProgress(nextProgress);
          }
        }

        const stops = document.querySelectorAll<HTMLElement>('[data-memory-stop]');
        let closest = 1;
        let minDist = Infinity;
        stops.forEach((el) => {
          const r = el.getBoundingClientRect();
          const centerDist = Math.abs(r.top + r.height / 2 - window.innerHeight * 0.45);
          if (centerDist < minDist) {
            minDist = centerDist;
            closest = Number(el.dataset.memoryStop || 1);
          }
        });

        const closingEl = document.getElementById('closing-remark');
        if (closingEl) {
          const cr = closingEl.getBoundingClientRect();
          if (cr.top < window.innerHeight * 0.58) {
            closest = 13;
          }
        }
        if (closest !== activeStopRef.current) {
          activeStopRef.current = closest;
          setActiveStop(closest);
        }
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [coverOpen]);

  // Smooth winding SVG path down the center of the 12 memory stops
  const mapPathD = useMemo(() => {
    const segments = 12;
    const totalH = 1200;
    const step = totalH / segments;
    let d = `M 50 0`;
    for (let i = 0; i < segments; i++) {
      const y1 = i * step + step * 0.35;
      const y2 = i * step + step * 0.65;
      const yEnd = (i + 1) * step;
      const sway = i % 2 === 0 ? 80 : 20;
      d += ` C ${sway} ${y1}, ${sway} ${y2}, 50 ${yEnd}`;
    }
    return d;
  }, []);

  const runCloudWrite = async (task: () => Promise<void>) => {
    inFlightWritesRef.current += 1;
    setSyncStatus('saving');
    setSyncError('');
    try {
      await task();
      setHasCloudDiary(true);
      setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sync changes to the cloud.';
      let friendly = msg;
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed?.error) friendly = parsed.error;
      } catch {
        // Keep plain message
      }
      setSyncStatus('error');
      setSyncError(friendly);
    } finally {
      inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
    }
  };

  const handleSyncAllToCloud = () => {
    if (!adminPasscode) return;
    runCloudWrite(async () => {
      const current = diaryRef.current;
      const localOnly = current.memories.filter((m) => m.indexedDbKey && !m.mediaSrc);

      let nextMemories = current.memories;
      const unmigratedSlots: number[] = [];

      if (localOnly.length > 0) {
        const ikStatus = await fetchImageKitStatus();
        const canUploadIk =
          ikStatus.configured && Boolean(adminToken) && adminToken !== STATIC_SESSION_TOKEN;

        if (canUploadIk) {
          const updatedList = [...current.memories];
          for (const mem of localOnly) {
            if (!mem.indexedDbKey) continue;
            const blob = await getMediaBlob(mem.indexedDbKey).catch(() => null);
            if (!blob) {
              unmigratedSlots.push(mem.id);
              continue;
            }
            const ext = blob.type.startsWith('video/') ? 'mp4' : 'jpg';
            const filename = mem.mediaName || `memory-${String(mem.id).padStart(2, '0')}.${ext}`;
            const file = new File([blob], filename, {
              type: blob.type || (mem.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
            });
            const uploaded = await uploadFileToImageKit(file, adminToken, mem.id);
            await deleteMediaBlob(mem.indexedDbKey).catch(() => {});
            const idx = updatedList.findIndex((x) => x.id === mem.id);
            if (idx >= 0) {
              updatedList[idx] = {
                ...updatedList[idx],
                mediaType: uploaded.mediaType,
                mediaSrc: uploaded.url,
                indexedDbKey: undefined,
                mediaName: uploaded.name,
              };
            }
          }
          nextMemories = updatedList;
          const nextState: DiaryState = { ...current, memories: nextMemories };
          diaryRef.current = nextState;
          setDiary(nextState);
        } else {
          unmigratedSlots.push(...localOnly.map((m) => m.id));
        }
      }

      const finalState: DiaryState = { ...diaryRef.current, memories: nextMemories };
      await syncFullDiaryToCloud(finalState, adminPasscode);

      if (unmigratedSlots.length > 0) {
        const list = unmigratedSlots.map((n) => `Stop ${String(n).padStart(2, '0')}`).join(', ');
        throw new Error(
          `Texts synced, but ${list} ${
            unmigratedSlots.length === 1 ? 'is' : 'are'
          } stored on this device only. Add ImageKit env vars on this host (or upload from AI Studio) to sync media.`
        );
      }
    });
  };

  const scheduleMetaSave = (nextSettings: DiarySettings, nextClosing: ClosingRemark) => {
    if (!adminPasscode) return;
    if (pendingMetaTimerRef.current !== null) {
      window.clearTimeout(pendingMetaTimerRef.current);
    }
    pendingMetaTimerRef.current = window.setTimeout(() => {
      pendingMetaTimerRef.current = null;
      if (hasCloudDiaryRef.current === false) {
        const snapshot: DiaryState = {
          ...diaryRef.current,
          settings: nextSettings,
          closingRemark: nextClosing,
        };
        runCloudWrite(() => syncFullDiaryToCloud(snapshot, adminPasscode));
      } else {
        runCloudWrite(() => saveDiarySettingsToCloud(nextSettings, nextClosing, adminPasscode));
      }
    }, 1200);
  };

  const handleUpdateMemory = (updated: MemoryItem, immediate = false) => {
    setDiary((prev) => {
      const nextMemories = prev.memories.map((m) => (m.id === updated.id ? updated : m));
      const nextState = { ...prev, memories: nextMemories };
      diaryRef.current = nextState;
      return nextState;
    });

    if (!adminPasscode) return;

    const existingTimer = pendingMemoryTimersRef.current.get(updated.id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      pendingMemoryTimersRef.current.delete(updated.id);
    }

    const commit = () => {
      pendingMemoryTimersRef.current.delete(updated.id);
      if (hasCloudDiaryRef.current === false) {
        runCloudWrite(() => syncFullDiaryToCloud(diaryRef.current, adminPasscode));
      } else {
        runCloudWrite(() => saveMemoryToCloud(updated, adminPasscode));
      }
    };

    if (immediate) {
      commit();
    } else {
      const timerId = window.setTimeout(commit, 1200);
      pendingMemoryTimersRef.current.set(updated.id, timerId);
    }
  };

  const handleUpdateClosing = (closingRemark: ClosingRemark) => {
    const next = { ...diaryRef.current, closingRemark };
    diaryRef.current = next;
    setDiary(next);
    scheduleMetaSave(next.settings, next.closingRemark);
  };

  const handleUpdateSettings = (settings: DiarySettings) => {
    const next = { ...diaryRef.current, settings };
    diaryRef.current = next;
    setDiary(next);
    scheduleMetaSave(next.settings, next.closingRemark);
  };

  const handleResetDiary = () => {
    clearAllMediaBlobs().catch(() => {});
    setDiary(DEFAULT_DIARY_STATE);
    diaryRef.current = DEFAULT_DIARY_STATE;
    if (adminPasscode) {
      runCloudWrite(() => syncFullDiaryToCloud(DEFAULT_DIARY_STATE, adminPasscode));
    }
  };

  const handleImportState = (imported: DiaryState) => {
    setDiary(imported);
    diaryRef.current = imported;
    if (adminPasscode) {
      runCloudWrite(() => syncFullDiaryToCloud(imported, adminPasscode));
    }
  };

  const handleAdminTokenChange = (token: string, passcode?: string) => {
    setAdminToken(token);
    if (!token) {
      setAdminPasscode('');
      setSyncStatus('idle');
      setSyncError('');
      return;
    }
    if (typeof passcode === 'string') {
      setAdminPasscode(passcode);
    }
  };

  const handleOpenEdit = useCallback((memoryId: number) => {
    resumeAutoScrollRef.current = false;
    setAdminMemoryId(memoryId);
    setAdminTab('memories');
    setAdminOpen(true);
  }, []);

  const handleCloseLightbox = () => {
    if (lightboxState?.isOwnedBlob && lightboxState.resolvedUrl) {
      URL.revokeObjectURL(lightboxState.resolvedUrl);
    }
    setLightboxState(null);
    if (resumeAutoScrollRef.current && !coverOpen && !adminOpen) {
      resumeAutoScrollRef.current = false;
      window.requestAnimationFrame(() => {
        setAutoScrolling(true);
      });
    }
  };

  const handleInspect = useCallback((memory: MemoryItem, resolvedUrl: string) => {
    if (autoScrollingRef.current) {
      resumeAutoScrollRef.current = true;
      setAutoScrolling(false);
    } else {
      resumeAutoScrollRef.current = false;
    }
    setLightboxState({ memory, resolvedUrl, isOwnedBlob: false });

    // Preload adjacent image memories in the background so next/prev feels instant
    const memories = diaryRef.current.memories;
    const idx = memories.findIndex((m) => m.id === memory.id);
    if (idx >= 0) {
      [-1, 1].forEach((dir) => {
        const neighbor = memories[(idx + dir + memories.length) % memories.length];
        if (neighbor?.mediaType === 'image' && neighbor.mediaSrc) {
          const img = new Image();
          img.referrerPolicy = 'no-referrer';
          img.src = getOptimizedImageUrl(neighbor.mediaSrc, 'lightbox');
        }
      });
    }
  }, []);

  const handleLightboxNavigate = async (direction: -1 | 1) => {
    if (!lightboxState) return;
    if (lightboxState.isOwnedBlob && lightboxState.resolvedUrl) {
      URL.revokeObjectURL(lightboxState.resolvedUrl);
    }
    const idx = diary.memories.findIndex((m) => m.id === lightboxState.memory.id);
    const nextIdx = (idx + direction + diary.memories.length) % diary.memories.length;
    const nextMem = diary.memories[nextIdx];
    let url = nextMem.mediaSrc || '';
    let isOwnedBlob = false;
    if (nextMem.indexedDbKey) {
      const blob = await getMediaBlob(nextMem.indexedDbKey).catch(() => null);
      if (blob) {
        url = URL.createObjectURL(blob);
        isOwnedBlob = true;
      }
    }
    setLightboxState({ memory: nextMem, resolvedUrl: url, isOwnedBlob });
  };

  const stopAutoScroll = () => {
    setAutoScrolling(false);
  };

  // Smooth rAF auto-scroll loop at a comfortable normal reading pace
  useEffect(() => {
    if (!autoScrolling) {
      if (autoScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(autoScrollFrameRef.current);
        autoScrollFrameRef.current = null;
      }
      return;
    }

    const AUTO_SCROLL_PX_PER_SEC = 90;
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    const scroller = document.scrollingElement || document.documentElement;
    autoScrollPosRef.current = scroller.scrollTop;
    autoScrollLastTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - autoScrollLastTimeRef.current));
      autoScrollLastTimeRef.current = now;

      const maxScroll = Math.max(0, scroller.scrollHeight - window.innerHeight);
      if (autoScrollPosRef.current >= maxScroll - 1) {
        scroller.scrollTop = maxScroll;
        setAutoScrolling(false);
        return;
      }

      autoScrollPosRef.current = Math.min(
        maxScroll,
        autoScrollPosRef.current + (AUTO_SCROLL_PX_PER_SEC * dt) / 1000
      );
      scroller.scrollTop = autoScrollPosRef.current;
      autoScrollFrameRef.current = window.requestAnimationFrame(step);
    };

    autoScrollFrameRef.current = window.requestAnimationFrame(step);

    const cancelOnUserAction = () => setAutoScrolling(false);
    const cancelOnKey = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageDown' ||
        e.key === 'PageUp' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === ' ' ||
        e.key === 'Escape'
      ) {
        setAutoScrolling(false);
      }
    };

    window.addEventListener('wheel', cancelOnUserAction, { passive: true });
    window.addEventListener('touchmove', cancelOnUserAction, { passive: true });
    window.addEventListener('keydown', cancelOnKey);

    return () => {
      if (autoScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(autoScrollFrameRef.current);
        autoScrollFrameRef.current = null;
      }
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
      window.removeEventListener('wheel', cancelOnUserAction);
      window.removeEventListener('touchmove', cancelOnUserAction);
      window.removeEventListener('keydown', cancelOnKey);
    };
  }, [autoScrolling]);

  // Pause auto-scroll whenever an overlay opens
  useEffect(() => {
    if (coverOpen || adminOpen) {
      resumeAutoScrollRef.current = false;
      setAutoScrolling(false);
    } else if (lightboxState) {
      setAutoScrolling(false);
    }
  }, [coverOpen, adminOpen, lightboxState]);

  const handleBeginJourney = () => {
    if (autoScrolling) {
      setAutoScrolling(false);
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const el = document.getElementById('memory-1');
      if (el) el.scrollIntoView({ behavior: 'auto' });
      return;
    }
    setAutoScrolling(true);
  };

  const scrollToSection = (id: string) => {
    stopAutoScroll();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip sketch-paper-bg text-[#3a2429]">
      {/* Faint rosy cotton paper grain */}
      <div className="paper-grain-overlay fixed inset-0 z-0" aria-hidden="true" />

      {/* Larger Interactive 3D Hardcover Diary Opening */}
      {coverOpen && (
        <DiaryCoverOpening
          settings={diary.settings}
          onOpened={() => {
            setCoverOpen(false);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      )}

      {/* Hovering Rosy 2D Pencil-Drawn Butterflies reacting to scroll */}
      <SketchButterflies visible={!coverOpen} />

      {/* Right-Margin Rosy Map Journey Compass Rail */}
      {!coverOpen && (
        <JourneyMapNav
          memories={diary.memories}
          activeStop={activeStop}
          progress={mapProgress}
        />
      )}

      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 w-full bg-[#fcf3f4]/92 backdrop-blur-md border-b border-[#b2455a]/18">
        <div className="w-full max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-sketch text-2xl sm:text-3xl font-bold tracking-tight text-[#8e364a] whitespace-nowrap shrink-0 cursor-pointer"
          >
            DoodleMemories
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#6e4f56]">
            <button
              type="button"
              onClick={() => scrollToSection('journey-start')}
              className="hover:text-[#9e3b4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Map Journey
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('memory-1')}
              className="hover:text-[#9e3b4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Memories
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('closing-remark')}
              className="hover:text-[#9e3b4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Closing Note
            </button>
            <button
              type="button"
              onClick={() => setCoverOpen(true)}
              className="hover:text-[#9e3b4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Cover
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleOpenEdit(activeStop <= 12 ? activeStop : 1)}
              className="pencil-button inline-flex items-center gap-1.5 sm:gap-2 bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Diary</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 w-full overflow-x-clip">
        {/* Hero / Inside Front Page Intro */}
        <section
          id="journey-start"
          className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-16 text-center break-words"
        >
          {/* Rosy hand-drawn compass rose emblem */}
          <svg
            viewBox="0 0 88 88"
            className="w-16 h-16 mx-auto mb-5 text-[#9e3b4b]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <circle cx="44" cy="44" r="34" strokeDasharray="3 3" strokeOpacity="0.65" />
            <circle cx="44" cy="44" r="24" strokeOpacity="0.4" />
            <path d="M44 6 L44 82 M6 44 L82 44" strokeOpacity="0.55" />
            <path d="M44 14 L50 44 L44 74 L38 44 Z" fill="#f1cdd5" fillOpacity="0.65" stroke="#8e364a" />
            <path d="M14 44 L44 38 L74 44 L44 50 Z" fill="#fffafb" stroke="#8e364a" />
            <circle cx="44" cy="44" r="3" fill="#9e3b4b" />
          </svg>

          <p className="font-mono text-xs text-[#9e3b4b] tracking-wide mb-3 tabular-nums">
            {diary.settings.coverOwner} · {diary.settings.coverYear} · 12 stops mapped
          </p>

          <h1
            className="font-sketch text-5xl sm:text-6xl md:text-7xl font-bold text-[#3a2429] leading-[0.98] max-w-3xl mx-auto"
            style={{ textWrap: 'balance' }}
          >
            {diary.settings.title}
          </h1>

          <p className="text-base sm:text-lg text-[#6e4f56] leading-relaxed max-w-2xl mx-auto mt-5">
            {diary.settings.subtitle}
          </p>

          <p className="italic text-sm text-[#937078] mt-4">
            “{diary.settings.dedication}”
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={handleBeginJourney}
              className="pencil-button inline-flex items-center gap-2 bg-[#fffafb] text-[#3a2429] px-6 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <span>{autoScrolling ? 'Pause Journey' : 'Begin Map Journey'}</span>
              {autoScrolling ? (
                <Pause className="w-4 h-4 text-[#9e3b4b]" />
              ) : (
                <ArrowDown className="w-4 h-4 text-[#9e3b4b]" />
              )}
            </button>
            {isAdminUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setAdminTab('settings');
                  setAdminOpen(true);
                }}
                className="text-sm text-[#8e364a] hover:text-[#5d202d] underline decoration-dotted underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                Edit cover &amp; title
              </button>
            )}
            <button
              type="button"
              onClick={() => setCoverOpen(true)}
              className="text-sm text-[#6e4f56] hover:text-[#3a2429] underline decoration-dotted underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
            >
              Replay book opening
            </button>
          </div>
        </section>

        {/* Scrollable 12-Memory Rosy Map Journey with generous spacing */}
        <section
          ref={journeyRef}
          aria-label="12 memory storyboard map journey"
          className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16"
        >
          {/* Continuous Winding Hand-Drawn Rosy Map Trail SVG */}
          <svg
            viewBox="0 0 100 1200"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-64 h-full z-0"
            aria-hidden="true"
          >
            <path
              d={mapPathD}
              fill="none"
              stroke="#c993a0"
              strokeOpacity="0.52"
              strokeWidth="0.95"
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              ref={trailPathRef}
              d={mapPathD}
              fill="none"
              stroke="#9e3b4b"
              strokeOpacity="0.88"
              strokeWidth="1.75"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1}
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div
            className="lg:hidden pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed border-[#b2455a]/35 z-0"
            aria-hidden="true"
          />

          <div className="relative z-10 divide-y divide-[#b2455a]/10 lg:divide-y-0">
            {diary.memories.map((memory, index) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                index={index}
                canEdit={isAdminUnlocked}
                pauseVideo={Boolean(lightboxState) || coverOpen}
                onInspect={handleInspect}
                onEdit={handleOpenEdit}
              />
            ))}
          </div>
        </section>

        {/* Closing Remark Page */}
        <ClosingRemarkSection
          closingRemark={diary.closingRemark}
          canEdit={isAdminUnlocked}
          onEditClosing={() => {
            setAdminTab('closing');
            setAdminOpen(true);
          }}
          onReopenCover={() => {
            setCoverOpen(true);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-[#b2455a]/15 px-6 py-8 text-center">
        <p className="text-xs text-[#937078] font-mono">
          DoodleMemories · 12 stops · Synced live for all visitors
        </p>
      </footer>

      {/* Floating Pause button shown only while auto-scrolling */}
      {autoScrolling && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            onClick={stopAutoScroll}
            aria-label="Pause auto scroll"
            className="pencil-button inline-flex items-center gap-2 bg-[#fffafb]/95 backdrop-blur-sm text-[#8e364a] border-[#9e3b4b]/55 px-4 py-2 text-xs font-medium shadow-md whitespace-nowrap cursor-pointer hover:bg-[#f7e6ea]"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause scroll</span>
          </button>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      <MediaLightbox
        memory={lightboxState?.memory ?? null}
        resolvedUrl={lightboxState?.resolvedUrl ?? ''}
        canEdit={isAdminUnlocked}
        onClose={handleCloseLightbox}
        onNavigate={handleLightboxNavigate}
        onEdit={handleOpenEdit}
      />

      {/* Password-Only Admin Studio Drawer */}
      <AdminStudioDrawer
        open={adminOpen}
        initialMemoryId={adminMemoryId}
        initialTab={adminTab}
        state={diary}
        adminToken={adminToken}
        syncStatus={syncStatus}
        syncError={syncError}
        hasCloudDiary={hasCloudDiary}
        onAdminTokenChange={handleAdminTokenChange}
        onSyncAllToCloud={handleSyncAllToCloud}
        onClose={() => setAdminOpen(false)}
        onUpdateMemory={handleUpdateMemory}
        onUpdateClosing={handleUpdateClosing}
        onUpdateSettings={handleUpdateSettings}
        onResetDiary={handleResetDiary}
        onImportState={handleImportState}
      />
    </div>
  );
}
