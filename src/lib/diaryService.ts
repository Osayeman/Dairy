import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ClosingRemark,
  DiarySettings,
  DiaryState,
  DoodleTheme,
  MediaType,
  MemoryItem,
  SketchSceneId,
} from '../types';
import { DEFAULT_DIARY_STATE } from '../data/defaultDiary';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { toFirestoreDiaryPayload, toFirestoreMemoryPayload } from './diaryValidation';

const DIARY_DOC_ID = 'main';
const DIARY_PATH = `diaries/${DIARY_DOC_ID}`;
const MEMORIES_PATH = `diaries/${DIARY_DOC_ID}/memories`;

function memoryDocId(slotNumber: number): string {
  return `memory-${String(slotNumber).padStart(2, '0')}`;
}

export async function checkIsAdminUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Fetches published diary metadata and up to 12 memory stops from Firestore.
 * Returns null if the diary has not been seeded to Firestore yet.
 */
export async function fetchDiaryFromFirestore(): Promise<DiaryState | null> {
  try {
    const diaryRef = doc(db, 'diaries', DIARY_DOC_ID);
    const diarySnap = await getDoc(diaryRef);
    if (!diarySnap.exists()) {
      return null;
    }

    const d = diarySnap.data();
    const memoriesQuery = query(
      collection(db, MEMORIES_PATH),
      where('isPublished', '==', true),
      limit(12)
    );
    const memoriesSnap = await getDocs(memoriesQuery);

    const bySlot = new Map<number, MemoryItem>();
    memoriesSnap.forEach((docSnap) => {
      const m = docSnap.data();
      const slot = Number(m.slotNumber);
      if (slot >= 1 && slot <= 12) {
        bySlot.set(slot, {
          id: slot,
          title: typeof m.title === 'string' ? m.title : `Memory ${slot}`,
          date: typeof m.date === 'string' ? m.date : '',
          location: typeof m.location === 'string' ? m.location : '',
          caption: typeof m.caption === 'string' ? m.caption : '',
          doodleTheme: (m.doodleTheme as DoodleTheme) || 'cute',
          mediaType: (m.mediaType as MediaType) || 'empty',
          mediaSrc: typeof m.mediaSrc === 'string' ? m.mediaSrc : '',
          sketchScene: m.sketchScene ? (m.sketchScene as SketchSceneId) : undefined,
          tilt: typeof m.tilt === 'number' ? m.tilt : 0,
        });
      }
    });

    const memories: MemoryItem[] = DEFAULT_DIARY_STATE.memories.map((fallback) => {
      return bySlot.get(fallback.id) ?? fallback;
    });

    return {
      settings: {
        title: typeof d.title === 'string' ? d.title : DEFAULT_DIARY_STATE.settings.title,
        subtitle: typeof d.subtitle === 'string' ? d.subtitle : DEFAULT_DIARY_STATE.settings.subtitle,
        coverOwner: typeof d.coverOwner === 'string' ? d.coverOwner : DEFAULT_DIARY_STATE.settings.coverOwner,
        coverYear: typeof d.coverYear === 'string' ? d.coverYear : DEFAULT_DIARY_STATE.settings.coverYear,
        coverTagline: DEFAULT_DIARY_STATE.settings.coverTagline,
        coverButtonLabel: DEFAULT_DIARY_STATE.settings.coverButtonLabel,
        coverHint: DEFAULT_DIARY_STATE.settings.coverHint,
        dedication: typeof d.dedication === 'string' ? d.dedication : DEFAULT_DIARY_STATE.settings.dedication,
        adminPasscodeHash: '',
      },
      memories,
      closingRemark: {
        heading:
          typeof d.closingHeading === 'string'
            ? d.closingHeading
            : DEFAULT_DIARY_STATE.closingRemark.heading,
        message:
          typeof d.closingMessage === 'string'
            ? d.closingMessage
            : DEFAULT_DIARY_STATE.closingRemark.message,
        signature:
          typeof d.closingSignature === 'string'
            ? d.closingSignature
            : DEFAULT_DIARY_STATE.closingRemark.signature,
        date:
          typeof d.closingDate === 'string'
            ? d.closingDate
            : DEFAULT_DIARY_STATE.closingRemark.date,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, DIARY_PATH);
  }
}

/**
 * Saves the main diary document (cover settings + closing remark) and optionally
 * seeds all 12 memory stops in a single batch when first initializing cloud storage.
 */
export async function saveDiaryToFirestore(
  settings: DiarySettings,
  closing: ClosingRemark
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const payload = {
      ...toFirestoreDiaryPayload(settings, closing, user.uid),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'diaries', DIARY_DOC_ID), payload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DIARY_PATH);
  }
}

export async function saveMemoryToFirestore(memory: MemoryItem): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = memoryDocId(memory.id);
  const path = `${MEMORIES_PATH}/${id}`;
  try {
    const payload = {
      ...toFirestoreMemoryPayload(memory, user.uid),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, MEMORIES_PATH, id), payload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Explicitly saves the entire diary + all 12 memories atomically (e.g., initial cloud publish or reset).
 */
export async function syncFullDiaryToFirestore(state: DiaryState): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const batch = writeBatch(db);
    const diaryRef = doc(db, 'diaries', DIARY_DOC_ID);
    batch.set(diaryRef, {
      ...toFirestoreDiaryPayload(state.settings, state.closingRemark, user.uid),
      updatedAt: serverTimestamp(),
    });

    for (const memory of state.memories) {
      const memRef = doc(db, MEMORIES_PATH, memoryDocId(memory.id));
      batch.set(memRef, {
        ...toFirestoreMemoryPayload(memory, user.uid),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DIARY_PATH);
  }
}
