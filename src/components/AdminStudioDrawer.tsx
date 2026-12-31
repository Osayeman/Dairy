import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Trash2,
  Unlock,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  ClosingRemark,
  DOODLE_THEMES,
  DiarySettings,
  DiaryState,
  DoodleTheme,
  MemoryItem,
} from '../types';
import { BUILTIN_SKETCH_IMAGES } from '../data/defaultDiary';
import { PoppingDoodles } from './PoppingDoodles';
import { EmptySketchPlaceholder, SketchSceneArt } from './SketchSceneArt';
import { deleteMediaBlob, getMediaBlob, saveMediaBlob } from '../lib/mediaDb';
import { LIMITS } from '../lib/diaryValidation';
import {
  STATIC_SESSION_TOKEN,
  fetchImageKitStatus,
  uploadFileToImageKit,
  validateUploadFile,
  verifyAdminPasswordOnServer,
} from '../lib/imagekitUpload';

interface AdminStudioDrawerProps {
  open: boolean;
  initialMemoryId: number;
  initialTab?: 'memories' | 'closing' | 'settings';
  state: DiaryState;
  adminToken: string;
  syncStatus: 'idle' | 'saving' | 'synced' | 'error';
  syncError: string;
  hasCloudDiary: boolean | null;
  onAdminTokenChange: (token: string, passcode?: string) => void;
  onSyncAllToCloud: () => void;
  onClose: () => void;
  onUpdateMemory: (memory: MemoryItem, immediate?: boolean) => void;
  onUpdateClosing: (closing: ClosingRemark) => void;
  onUpdateSettings: (settings: DiarySettings) => void;
  onResetDiary: () => void;
  onImportState: (imported: DiaryState) => void;
}

export const AdminStudioDrawer: React.FC<AdminStudioDrawerProps> = ({
  open,
  initialMemoryId,
  initialTab = 'memories',
  state,
  adminToken,
  syncStatus,
  syncError,
  hasCloudDiary,
  onAdminTokenChange,
  onSyncAllToCloud,
  onClose,
  onUpdateMemory,
  onUpdateClosing,
  onUpdateSettings,
  onResetDiary,
  onImportState,
}) => {
  const [activeTab, setActiveTab] = useState<'memories' | 'closing' | 'settings'>(initialTab);
  const [selectedId, setSelectedId] = useState<number>(initialMemoryId);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [errorNote, setErrorNote] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [urlType, setUrlType] = useState<'image' | 'video'>('image');

  // Password-only admin unlock verified by server (Bearer token held only in React memory)
  const unlocked = Boolean(adminToken);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // ImageKit upload state (up to 20 MB)
  const [imageKitReady, setImageKitReady] = useState<boolean | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const activeMemory = state.memories.find((m) => m.id === selectedId) ?? state.memories[0];

  useEffect(() => {
    setSelectedId(initialMemoryId);
  }, [initialMemoryId, open]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setStatusNote('');
      setErrorNote('');
      setPasswordError('');
      setPasswordInput('');
      setShowPassword(false);
      fetchImageKitStatus().then((st) => setImageKitReady(st.configured));
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [initialTab, open]);

  // Keep preview URL synced with currently edited memory
  useEffect(() => {
    if (!open || !unlocked || !activeMemory) return;
    let mounted = true;
    let objectUrl: string | null = null;

    setUrlInput(activeMemory.indexedDbKey ? '' : activeMemory.mediaSrc || '');
    setUrlType(activeMemory.mediaType === 'video' ? 'video' : 'image');

    if (activeMemory.indexedDbKey) {
      getMediaBlob(activeMemory.indexedDbKey)
        .then((blob) => {
          if (!mounted) return;
          if (blob) {
            objectUrl = URL.createObjectURL(blob);
            setPreviewUrl(objectUrl);
          } else {
            setPreviewUrl(activeMemory.mediaSrc || '');
          }
        })
        .catch(() => {
          if (mounted) setPreviewUrl(activeMemory.mediaSrc || '');
        });
    } else {
      setPreviewUrl(activeMemory.mediaSrc || '');
    }

    return () => {
      mounted = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, unlocked, activeMemory?.id, activeMemory?.indexedDbKey, activeMemory?.mediaSrc, activeMemory?.mediaType]);

  const flashNote = (msg: string) => {
    setErrorNote('');
    setStatusNote(msg);
    window.setTimeout(() => {
      setStatusNote((current) => (current === msg ? '' : current));
    }, 2800);
  };

  if (!open) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifying) return;
    setVerifying(true);
    setPasswordError('');
    try {
      const cleaned = passwordInput.trim();
      const token = await verifyAdminPasswordOnServer(cleaned);
      onAdminTokenChange(token, cleaned);
      setPasswordInput('');
      const st = await fetchImageKitStatus();
      setImageKitReady(st.configured);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Incorrect password. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeMemory) return;

    const check = validateUploadFile(file);
    if (!check.ok) {
      setErrorNote(check.error);
      e.target.value = '';
      return;
    }

    setErrorNote('');
    setUploading(true);
    setUploadProgress(0);

    try {
      let ikReady = imageKitReady;
      if (ikReady === null) {
        const st = await fetchImageKitStatus();
        ikReady = st.configured;
        setImageKitReady(st.configured);
      }

      if (ikReady) {
        if (!adminToken || adminToken === STATIC_SESSION_TOKEN) {
          setErrorNote('Please unlock Admin Studio again to authorize your ImageKit upload.');
          return;
        }
        const uploaded = await uploadFileToImageKit(
          file,
          adminToken,
          activeMemory.id,
          (pct) => setUploadProgress(pct)
        );
        if (activeMemory.indexedDbKey) {
          await deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
        }
        setUrlInput(uploaded.url);
        setUrlType(uploaded.mediaType);
        onUpdateMemory(
          {
            ...activeMemory,
            mediaType: uploaded.mediaType,
            mediaSrc: uploaded.url,
            indexedDbKey: undefined,
            mediaName: uploaded.name,
          },
          true
        );
        setPreviewKey((k) => k + 1);
        flashNote(
          `${uploaded.mediaType === 'video' ? 'Video' : 'Photo'} uploaded to ImageKit & synced`
        );
      } else {
        // Fallback: persist up to 20 MB locally in IndexedDB until ImageKit env vars are set
        const dbKey = `memory-${activeMemory.id}-${Date.now()}`;
        if (activeMemory.indexedDbKey) {
          await deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
        }
        await saveMediaBlob(dbKey, file);
        setUploadProgress(100);
        onUpdateMemory(
          {
            ...activeMemory,
            mediaType: check.mediaType,
            mediaSrc: '',
            indexedDbKey: dbKey,
            mediaName: file.name,
          },
          false
        );
        setPreviewKey((k) => k + 1);
        flashNote(
          'Saved on this device only — configure ImageKit keys on this host to sync media'
        );
      }
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const handlePromoteLocalToImageKit = async () => {
    if (!activeMemory?.indexedDbKey) return;
    setErrorNote('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const st = await fetchImageKitStatus();
      setImageKitReady(st.configured);
      if (!st.configured) {
        setErrorNote(
          'ImageKit is not connected on this host yet. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in EdgeOne Environment Variables and redeploy.'
        );
        return;
      }
      if (!adminToken || adminToken === STATIC_SESSION_TOKEN) {
        setErrorNote('Please unlock Admin Studio again to authorize your ImageKit upload.');
        return;
      }
      const blob = await getMediaBlob(activeMemory.indexedDbKey).catch(() => null);
      if (!blob) {
        setErrorNote('Local file not found on this device. Please re-select the photo or video.');
        return;
      }
      const ext = blob.type.startsWith('video/') ? 'mp4' : 'jpg';
      const file = new File(
        [blob],
        activeMemory.mediaName || `memory-${String(activeMemory.id).padStart(2, '0')}.${ext}`,
        { type: blob.type || (activeMemory.mediaType === 'video' ? 'video/mp4' : 'image/jpeg') }
      );
      const uploaded = await uploadFileToImageKit(
        file,
        adminToken,
        activeMemory.id,
        (pct) => setUploadProgress(pct)
      );
      await deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
      setUrlInput(uploaded.url);
      setUrlType(uploaded.mediaType);
      onUpdateMemory(
        {
          ...activeMemory,
          mediaType: uploaded.mediaType,
          mediaSrc: uploaded.url,
          indexedDbKey: undefined,
          mediaName: uploaded.name,
        },
        true
      );
      setPreviewKey((k) => k + 1);
      flashNote('Uploaded to ImageKit & synced for all visitors');
    } catch (err) {
      setErrorNote(err instanceof Error ? err.message : 'ImageKit upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed || !activeMemory) return;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('/src/assets/images/')) {
      setErrorNote('Please enter a valid https:// URL.');
      return;
    }
    if (activeMemory.indexedDbKey) {
      deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
    }
    onUpdateMemory({
      ...activeMemory,
      mediaType: urlType,
      mediaSrc: trimmed,
      indexedDbKey: undefined,
      mediaName: undefined,
    }, true);
    setPreviewKey((k) => k + 1);
    flashNote(`Link saved & synced to Stop ${String(activeMemory.id).padStart(2, '0')}`);
  };

  const handlePickBuiltin = (url: string, label: string) => {
    if (!activeMemory) return;
    if (activeMemory.indexedDbKey) {
      deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
    }
    onUpdateMemory({
      ...activeMemory,
      mediaType: 'image',
      mediaSrc: url,
      indexedDbKey: undefined,
      mediaName: label,
    }, true);
    setPreviewKey((k) => k + 1);
    flashNote(`Sketch "${label}" synced`);
  };

  const handleClearMedia = () => {
    if (!activeMemory) return;
    if (activeMemory.indexedDbKey) {
      deleteMediaBlob(activeMemory.indexedDbKey).catch(() => {});
    }
    onUpdateMemory({
      ...activeMemory,
      mediaType: 'empty',
      mediaSrc: '',
      indexedDbKey: undefined,
      mediaName: undefined,
    }, true);
    flashNote(`Stop ${String(activeMemory.id).padStart(2, '0')} cleared`);
  };

  const handleSwitchDoodle = (theme: DoodleTheme) => {
    onUpdateMemory({
      ...activeMemory,
      doodleTheme: theme,
    }, true);
    setPreviewKey((k) => k + 1);
    flashNote('Doodle animation synced');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doodle-memories-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNote('Backup JSON downloaded');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DiaryState;
      if (!parsed.memories || !Array.isArray(parsed.memories) || parsed.memories.length !== 12) {
        setErrorNote('Invalid backup file (needs 12 memories).');
        return;
      }
      onImportState(parsed);
      flashNote('Diary backup restored');
    } catch {
      setErrorNote('Could not read JSON backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3a2429]/45 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Admin Diary Editor"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#fcf3f4] border-l-[1.75px] border-[#9e3b4b]/60 flex flex-col shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#b2455a]/18 flex items-center justify-between gap-4 bg-[#fffafb]">
          <div className="min-w-0">
            <h2 className="font-sketch text-3xl font-bold text-[#3a2429] leading-none">
              Diary Admin Studio
            </h2>
            <p className="text-xs text-[#6e4f56] mt-1 truncate">
              {unlocked
                ? 'Edits sync live for everyone who visits'
                : 'Enter the admin password to edit your love sketchpad'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unlocked && (
              <button
                type="button"
                onClick={() => onAdminTokenChange('', '')}
                title="Lock Admin Studio"
                aria-label="Lock Admin Studio"
                className="w-9 h-9 rounded-full border border-[#b2455a]/25 flex items-center justify-center text-[#8e364a] hover:bg-[#f7e6ea] transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="w-10 h-10 rounded-full border border-[#b2455a]/25 flex items-center justify-center text-[#3a2429] hover:bg-[#f7e6ea] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Simple Password-Only Gate */}
        {!unlocked ? (
          <form onSubmit={handlePasswordSubmit} className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-[#fffafb] border-[1.75px] border-[#9e3b4b] flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-[#9e3b4b]" />
            </div>
            <h3 className="font-sketch text-4xl font-bold text-[#3a2429]">Admin Password</h3>
            <p className="text-sm text-[#6e4f56] max-w-xs mt-2 mb-6 leading-relaxed">
              No sign-in needed. Enter the password to edit your front cover, memories, doodles, and closing letter.
            </p>
            <div className="relative w-full max-w-xs mb-3">
              <input
                type={showPassword ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Enter password"
                className="w-full px-10 py-2.5 bg-[#fffafb] border border-[#b2455a]/45 rounded-md text-sm text-center tracking-widest"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8e364a]/70 hover:text-[#8e364a] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {passwordError && <p className="text-xs text-[#b2455a] max-w-xs mb-3 leading-relaxed">{passwordError}</p>}
            <button
              type="submit"
              disabled={verifying}
              className="pencil-button bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-6 py-2.5 text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Unlock className="w-4 h-4" />
              <span>{verifying ? 'Checking…' : 'Unlock Editor'}</span>
            </button>
          </form>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-6 pt-3 pb-0 border-b border-[#b2455a]/18 flex items-center justify-between gap-4 bg-[#fffafb]">
              <div className="flex items-center gap-6">
                {[
                  { id: 'memories', label: '12 Memories' },
                  { id: 'settings', label: 'Cover & Texts' },
                  { id: 'closing', label: 'Closing Remark' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-[#9e3b4b] text-[#3a2429]'
                        : 'border-transparent text-[#937078] hover:text-[#3a2429]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {statusNote && syncStatus !== 'saving' && syncStatus !== 'error' && (
                <span className="pb-3 inline-flex items-center gap-1 text-xs text-[#5d7a5b] font-medium truncate">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{statusNote}</span>
                </span>
              )}
              {!statusNote && syncStatus === 'saving' && (
                <span className="pb-3 text-xs text-[#9e3b4b] truncate">Syncing…</span>
              )}
              {!statusNote && syncStatus === 'synced' && (
                <span className="pb-3 inline-flex items-center gap-1 text-xs text-[#5d7a5b] font-medium truncate">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Synced for all visitors</span>
                </span>
              )}
              {(errorNote || syncStatus === 'error') && (
                <span className="pb-3 text-xs text-[#b2455a] whitespace-nowrap shrink-0">
                  Needs attention
                </span>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {(errorNote || (syncStatus === 'error' && syncError)) && (
                <div className="bg-[#fff4f2] border border-[#b2455a]/45 rounded-md p-3.5 text-xs text-[#8e364a] leading-relaxed">
                  {errorNote || syncError}
                </div>
              )}
              {hasCloudDiary === false && (
                <div className="bg-[#f7e6ea]/85 border border-[#9e3b4b]/35 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#3a2429] leading-relaxed max-w-sm">
                    Publish your current edits to the cloud so every visitor sees the same diary.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onSyncAllToCloud();
                      flashNote('Publishing diary to all visitors…');
                    }}
                    disabled={syncStatus === 'saving'}
                    className="pencil-button bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-4 py-2 text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    Sync All to Visitors
                  </button>
                </div>
              )}
              {activeTab === 'memories' && activeMemory && (
                <>
                  {/* 12 Memory Slot Selector */}
                  <div>
                    <p className="text-xs font-mono text-[#6e4f56] mb-2">Select memory stop (01–12)</p>
                    <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                      {state.memories.map((m) => {
                        const isDeviceOnly = Boolean(m.indexedDbKey && !m.mediaSrc);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedId(m.id);
                              setPreviewKey((k) => k + 1);
                            }}
                            title={isDeviceOnly ? `Stop ${String(m.id).padStart(2, '0')} (device only — not synced yet)` : undefined}
                            className={`relative py-2 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                              m.id === selectedId
                                ? 'bg-[#9e3b4b] text-[#fffafb] border-[#6d2432]'
                                : 'bg-[#fffafb] text-[#3a2429] border-[#b2455a]/25 hover:border-[#9e3b4b]'
                            }`}
                          >
                            {String(m.id).padStart(2, '0')}
                            {isDeviceOnly && (
                              <span
                                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#c96245] border border-[#fffafb]"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Card + Doodle Preview */}
                  <div className="bg-[#f7e6ea]/65 border border-[#b2455a]/18 rounded-lg p-6 flex flex-col items-center">
                    <div className="relative w-full max-w-[260px]">
                      <PoppingDoodles theme={activeMemory.doodleTheme} active={true} replayKey={previewKey} />
                      <div className="relative z-10 bg-[#fffafb] p-2 pb-4 pencil-frame">
                        <div className="aspect-[4/3] w-full overflow-hidden border border-[#b2455a]/20 bg-[#f7e6ea]">
                          {activeMemory.mediaType === 'video' && previewUrl ? (
                            <video src={previewUrl} muted loop autoPlay playsInline className="w-full h-full object-cover" />
                          ) : activeMemory.mediaType === 'image' && previewUrl ? (
                            <img src={previewUrl} alt={activeMemory.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : activeMemory.mediaType === 'sketch-svg' && activeMemory.sketchScene ? (
                            <SketchSceneArt scene={activeMemory.sketchScene} title={activeMemory.title} />
                          ) : (
                            <EmptySketchPlaceholder slotId={activeMemory.id} />
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-2 px-0.5">
                          <span className="font-mono text-[10px] text-[#6e4f56]">
                            Stop {String(activeMemory.id).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewKey((k) => k + 1)}
                            className="inline-flex items-center gap-1 text-[10px] text-[#9e3b4b] hover:text-[#6d2432] cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Replay pop</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Doodle Animation Theme Switcher */}
                  <div>
                    <label className="block text-xs font-mono text-[#6e4f56] mb-2">
                      Popping Doodle Style Behind This Memory
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {DOODLE_THEMES.map((theme) => {
                        const isSelected = activeMemory.doodleTheme === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => handleSwitchDoodle(theme.id)}
                            className={`text-left p-3 rounded-md border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#fffafb] border-[#9e3b4b] shadow-[2px_2px_0_rgba(158,59,75,0.22)]'
                                : 'bg-[#fffafb]/75 border-[#b2455a]/20 hover:border-[#9e3b4b]/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#3a2429]">{theme.label}</span>
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-[#3a2429]/20"
                                style={{ backgroundColor: theme.accent }}
                                aria-hidden="true"
                              />
                            </div>
                            <p className="text-[11px] text-[#6e4f56] mt-1 leading-snug">{theme.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Upload / Replace Media */}
                  <div className="space-y-3 border-t border-[#b2455a]/18 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-mono text-[#6e4f56]">
                        Photo or Video Media · Up to 20 MB
                      </p>
                      {activeMemory.mediaName && (
                        <span className="text-[11px] text-[#6e4f56] truncate max-w-[220px]">
                          Current: {activeMemory.mediaName}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[#937078] leading-relaxed">
                      {imageKitReady
                        ? 'ImageKit is connected — uploaded photos and videos (up to 20 MB) are stored on ImageKit and their https:// link is saved automatically for every visitor.'
                        : 'ImageKit is not connected on this host yet. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in your host environment variables (EdgeOne Pages) or upload from your AI Studio app so photos and videos show for all visitors.'}
                    </p>
                    {activeMemory.indexedDbKey && !activeMemory.mediaSrc && (
                      <div className="bg-[#f7e6ea]/90 border border-[#c96245]/45 rounded-md p-3 flex flex-wrap items-center justify-between gap-2.5">
                        <p className="text-[11px] text-[#3a2429] leading-snug max-w-sm">
                          This file is stored on this device only — other visitors cannot see it yet.
                        </p>
                        {imageKitReady && (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={handlePromoteLocalToImageKit}
                            className="pencil-button bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-3 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            Upload to ImageKit &amp; Sync
                          </button>
                        )}
                      </div>
                    )}
                    {activeMemory.mediaSrc && activeMemory.mediaSrc.startsWith('https://') && (
                      <p className="text-[11px] font-mono text-[#5d7a5b] truncate">
                        Cloud media link saved: {activeMemory.mediaSrc}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="pencil-button inline-flex items-center gap-2 bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploading
                            ? `Uploading… ${uploadProgress}%`
                            : imageKitReady
                            ? 'Upload to ImageKit (max 20 MB)'
                            : 'Upload Photo or Video (max 20 MB)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={uploading}
                        onClick={handleClearMedia}
                        className="pencil-button inline-flex items-center gap-1.5 bg-[#fffafb] text-[#6e4f56] hover:text-[#b2455a] px-3.5 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Slot</span>
                      </button>
                    </div>

                    {uploading && (
                      <div className="w-full h-2 bg-[#f7e6ea] border border-[#b2455a]/30 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#9e3b4b] transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <div className="flex rounded-md border border-[#b2455a]/30 overflow-hidden bg-[#fffafb] shrink-0">
                        <button
                          type="button"
                          onClick={() => setUrlType('image')}
                          className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs cursor-pointer ${
                            urlType === 'image' ? 'bg-[#9e3b4b] text-[#fffafb]' : 'text-[#6e4f56]'
                          }`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUrlType('video')}
                          className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs cursor-pointer ${
                            urlType === 'video' ? 'bg-[#9e3b4b] text-[#fffafb]' : 'text-[#6e4f56]'
                          }`}
                        >
                          <Video className="w-3 h-3" />
                          <span>Video</span>
                        </button>
                      </div>
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://... photo or MP4 video URL"
                        maxLength={LIMITS.mediaSrc}
                        className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#fffafb] border border-[#b2455a]/30 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={handleApplyUrl}
                        className="px-3.5 py-2 text-xs font-medium border border-[#b2455a]/45 bg-[#fffafb] hover:bg-[#f7e6ea] rounded-md whitespace-nowrap cursor-pointer"
                      >
                        Use Link
                      </button>
                    </div>

                    <div className="pt-1">
                      <p className="text-[11px] text-[#937078] mb-1.5">Or pick a built-in pencil sketch:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {BUILTIN_SKETCH_IMAGES.map((img) => (
                          <button
                            key={img.url}
                            type="button"
                            onClick={() => handlePickBuiltin(img.url, img.label)}
                            className="px-2.5 py-1 text-[11px] border border-[#b2455a]/25 bg-[#fffafb] hover:bg-[#f7e6ea] rounded-sm cursor-pointer"
                          >
                            {img.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Story Text Fields */}
                  <div className="space-y-4 border-t border-[#b2455a]/18 pt-5">
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Memory Title</label>
                      <input
                        type="text"
                        value={activeMemory.title}
                        onChange={(e) => onUpdateMemory({ ...activeMemory, title: e.target.value })}
                        maxLength={LIMITS.title}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Date</label>
                        <input
                          type="text"
                          value={activeMemory.date}
                          onChange={(e) => onUpdateMemory({ ...activeMemory, date: e.target.value })}
                          placeholder="e.g. June 15, 2026"
                          maxLength={LIMITS.date}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Place / Note</label>
                        <input
                          type="text"
                          value={activeMemory.location}
                          onChange={(e) => onUpdateMemory({ ...activeMemory, location: e.target.value })}
                          placeholder="e.g. Harbor Point"
                          maxLength={LIMITS.location}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Caption / Story</label>
                      <textarea
                        rows={4}
                        value={activeMemory.caption}
                        onChange={(e) => onUpdateMemory({ ...activeMemory, caption: e.target.value })}
                        maxLength={LIMITS.caption}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm leading-relaxed resize-y"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="font-sketch text-3xl text-[#3a2429]">Front Cover &amp; Diary Title</h3>
                    <p className="text-xs text-[#6e4f56]">
                      Every line shown on the front and inside cover of your diary can be edited here.
                    </p>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Diary Title</label>
                      <input
                        type="text"
                        value={state.settings.title}
                        onChange={(e) => onUpdateSettings({ ...state.settings, title: e.target.value })}
                        maxLength={LIMITS.title}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Cover Edition / Names</label>
                        <input
                          type="text"
                          value={state.settings.coverOwner}
                          onChange={(e) => onUpdateSettings({ ...state.settings, coverOwner: e.target.value })}
                          maxLength={LIMITS.coverOwner}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Year</label>
                        <input
                          type="text"
                          value={state.settings.coverYear}
                          onChange={(e) => onUpdateSettings({ ...state.settings, coverYear: e.target.value })}
                          maxLength={LIMITS.coverYear}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Front Cover Message / Tagline</label>
                      <textarea
                        rows={3}
                        value={state.settings.coverTagline}
                        onChange={(e) => onUpdateSettings({ ...state.settings, coverTagline: e.target.value })}
                        maxLength={LIMITS.coverTagline}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm leading-relaxed"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Cover Button Text</label>
                        <input
                          type="text"
                          value={state.settings.coverButtonLabel}
                          onChange={(e) => onUpdateSettings({ ...state.settings, coverButtonLabel: e.target.value })}
                          maxLength={LIMITS.coverButtonLabel}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono text-[#6e4f56] mb-1">Bottom Cover Hint</label>
                        <input
                          type="text"
                          value={state.settings.coverHint}
                          onChange={(e) => onUpdateSettings({ ...state.settings, coverHint: e.target.value })}
                          maxLength={LIMITS.coverHint}
                          className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Inside Cover Dedication</label>
                      <textarea
                        rows={2}
                        value={state.settings.dedication}
                        onChange={(e) => onUpdateSettings({ ...state.settings, dedication: e.target.value })}
                        maxLength={LIMITS.dedication}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Page Intro Subtitle</label>
                      <textarea
                        rows={2}
                        value={state.settings.subtitle}
                        onChange={(e) => onUpdateSettings({ ...state.settings, subtitle: e.target.value })}
                        maxLength={LIMITS.subtitle}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                  </div>

                  {/* Backup / Reset */}
                  <div className="border-t border-[#b2455a]/18 pt-5 space-y-3">
                    <h3 className="font-sketch text-3xl text-[#3a2429]">Sync, Backup &amp; Restore</h3>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSyncAllToCloud();
                          flashNote('Syncing full diary to all visitors…');
                        }}
                        disabled={syncStatus === 'saving'}
                        className="pencil-button inline-flex items-center gap-1.5 bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{syncStatus === 'saving' ? 'Syncing…' : 'Sync All to Visitors'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="pencil-button inline-flex items-center gap-1.5 bg-[#fffafb] px-4 py-2 text-xs font-medium cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export JSON</span>
                      </button>

                      <input
                        ref={importInputRef}
                        type="file"
                        accept="application/json"
                        onChange={handleImportJson}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="pencil-button inline-flex items-center gap-1.5 bg-[#fffafb] px-4 py-2 text-xs font-medium cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import JSON</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onResetDiary();
                          flashNote('Reset to default starter sketchpad');
                        }}
                        className="pencil-button inline-flex items-center gap-1.5 bg-[#fffafb] text-[#b2455a] border-[#b2455a]/60 px-4 py-2 text-xs font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Defaults</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'closing' && (
                <div className="space-y-4">
                  <p className="text-sm text-[#6e4f56] leading-relaxed">
                    Craft the closing love letter at the end of your 12-memory map journey.
                  </p>
                  <div>
                    <label className="block text-xs font-mono text-[#6e4f56] mb-1">Closing Heading</label>
                    <input
                      type="text"
                      value={state.closingRemark.heading}
                      onChange={(e) => onUpdateClosing({ ...state.closingRemark, heading: e.target.value })}
                      maxLength={LIMITS.closingHeading}
                      className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-[#6e4f56] mb-1">Closing Message</label>
                    <textarea
                      rows={7}
                      value={state.closingRemark.message}
                      onChange={(e) => onUpdateClosing({ ...state.closingRemark, message: e.target.value })}
                      maxLength={LIMITS.closingMessage}
                      className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm leading-relaxed"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Signature</label>
                      <input
                        type="text"
                        value={state.closingRemark.signature}
                        onChange={(e) => onUpdateClosing({ ...state.closingRemark, signature: e.target.value })}
                        maxLength={LIMITS.closingSignature}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#6e4f56] mb-1">Date</label>
                      <input
                        type="text"
                        value={state.closingRemark.date}
                        onChange={(e) => onUpdateClosing({ ...state.closingRemark, date: e.target.value })}
                        maxLength={LIMITS.closingDate}
                        className="w-full px-3.5 py-2 bg-[#fffafb] border border-[#b2455a]/30 rounded-md text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
