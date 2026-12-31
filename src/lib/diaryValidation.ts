import { ClosingRemark, DiarySettings, DoodleTheme, MediaType, MemoryItem, SketchSceneId } from '../types';

export const ALLOWED_DOODLE_THEMES: readonly DoodleTheme[] = [
  'love',
  'crazy',
  'excited',
  'fun',
  'laugh',
  'cute',
] as const;

export const ALLOWED_MEDIA_TYPES: readonly MediaType[] = [
  'image',
  'video',
  'sketch-svg',
  'empty',
] as const;

export const ALLOWED_SKETCH_SCENES: readonly string[] = [
  '',
  'sunset-pier',
  'lantern-rooftop',
  'morning-bakery',
  'autumn-bicycle',
  'vinyl-evening',
  'seaside-shells',
  'winter-cocoa',
] as const;

/** Synchronized verbatim with firebase-blueprint.json */
export const MEDIA_SRC_REGEX = /^(|https:\/\/.*|\/src\/assets\/images\/.*)$/;

export const LIMITS = {
  title: 140,
  subtitle: 420,
  coverOwner: 80,
  coverYear: 30,
  coverTagline: 280,
  coverButtonLabel: 48,
  coverHint: 80,
  dedication: 360,
  closingHeading: 120,
  closingMessage: 1800,
  closingSignature: 100,
  closingDate: 50,
  date: 60,
  location: 90,
  caption: 700,
  mediaSrc: 500,
} as const;

export function sanitizeText(value: string, maxLen: number): string {
  return (value ?? '').slice(0, maxLen);
}

export function sanitizeMediaSrc(raw: string): string {
  const trimmed = (raw ?? '').trim().slice(0, LIMITS.mediaSrc);
  if (!MEDIA_SRC_REGEX.test(trimmed)) return '';
  return trimmed;
}

export function toFirestoreDiaryPayload(
  settings: DiarySettings,
  closing: ClosingRemark,
  uid: string
) {
  return {
    title: sanitizeText(settings.title.trim() || 'Our Sketchbook of Days', LIMITS.title),
    subtitle: sanitizeText(settings.subtitle, LIMITS.subtitle),
    coverOwner: sanitizeText(settings.coverOwner, LIMITS.coverOwner),
    coverYear: sanitizeText(settings.coverYear, LIMITS.coverYear),
    coverTagline: sanitizeText(settings.coverTagline, LIMITS.coverTagline),
    coverButtonLabel: sanitizeText(settings.coverButtonLabel, LIMITS.coverButtonLabel),
    coverHint: sanitizeText(settings.coverHint, LIMITS.coverHint),
    dedication: sanitizeText(settings.dedication, LIMITS.dedication),
    closingHeading: sanitizeText(closing.heading.trim() || 'Until the Next Blank Page', LIMITS.closingHeading),
    closingMessage: sanitizeText(closing.message, LIMITS.closingMessage),
    closingSignature: sanitizeText(closing.signature, LIMITS.closingSignature),
    closingDate: sanitizeText(closing.date, LIMITS.closingDate),
    isPublished: true,
    updatedBy: uid,
  };
}

export function toFirestoreMemoryPayload(memory: MemoryItem, uid: string) {
  const slotNumber = Math.min(12, Math.max(1, Math.round(memory.id)));
  const doodleTheme: DoodleTheme = ALLOWED_DOODLE_THEMES.includes(memory.doodleTheme)
    ? memory.doodleTheme
    : 'cute';
  const safeSrc = sanitizeMediaSrc(memory.mediaSrc);
  let mediaType: MediaType = ALLOWED_MEDIA_TYPES.includes(memory.mediaType)
    ? memory.mediaType
    : 'empty';
  // If memory points to a local IndexedDB blob only, store sketch fallback/empty safely in Firestore
  if ((mediaType === 'image' || mediaType === 'video') && !safeSrc) {
    mediaType = memory.sketchScene ? 'sketch-svg' : 'empty';
  }
  const sketchScene: SketchSceneId | '' =
    memory.sketchScene && ALLOWED_SKETCH_SCENES.includes(memory.sketchScene)
      ? memory.sketchScene
      : '';
  const tilt = Number.isFinite(memory.tilt) ? Math.max(-5, Math.min(5, memory.tilt)) : 0;

  return {
    slotNumber,
    title: sanitizeText(memory.title.trim() || `Memory ${String(slotNumber).padStart(2, '0')}`, LIMITS.title),
    date: sanitizeText(memory.date, LIMITS.date),
    location: sanitizeText(memory.location, LIMITS.location),
    caption: sanitizeText(memory.caption, LIMITS.caption),
    doodleTheme,
    mediaType,
    mediaSrc: safeSrc,
    sketchScene,
    tilt,
    isPublished: true,
    updatedBy: uid,
  };
}
