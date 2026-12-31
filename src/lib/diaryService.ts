import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentData,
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
const GATE_COLLECTION = 'diary_auth';
const GATE_DOC_ID = 'gate';
const PASSCODE_WRITER_ID = 'passcode-admin';

function memoryDocId(slotNumber: number): string {
  return `memory-${String(slotNumber).padStart(2, '0')}`;
}

function parseDiaryDoc(d: DocumentData): { settings: DiarySettings; closingRemark: ClosingRemark } {
  return {
    settings: {
      title: typeof d.title === 'string' ? d.title : DEFAULT_DIARY_STATE.settings.title,
      subtitle: typeof d.subtitle === 'string' ? d.subtitle : DEFAULT_DIARY_STATE.settings.subtitle,
      coverOwner: typeof d.coverOwner === 'string' ? d.coverOwner : DEFAULT_DIARY_STATE.settings.coverOwner,
      coverYear: typeof d.coverYear === 'string' ? d.coverYear : DEFAULT_DIARY_STATE.settings.coverYear,
      coverTagline:
        typeof d.coverTagline === 'string' ? d.coverTagline : DEFAULT_DIARY_STATE.settings.coverTagline,
      coverButtonLabel:
        typeof d.coverButtonLabel === 'string'
          ? d.coverButtonLabel
          : DEFAULT_DIARY_STATE.settings.coverButtonLabel,
      coverHint: typeof d.coverHint === 'string' ? d.coverHint : DEFAULT_DIARY_STATE.settings.coverHint,
      dedication: typeof d.dedication === 'string' ? d.dedication : DEFAULT_DIARY_STATE.settings.dedication,
      adminPasscodeHash: '',
    },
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
}

function parseMemoryDocs(docs: DocumentData[]): MemoryItem[] {
  const bySlot = new Map<number, MemoryItem>();
  for (const m of docs) {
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
  }
  return DEFAULT_DIARY_STATE.memories.map((fallback) => bySlot.get(fallback.id) ?? fallback);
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
 * Fetches published diary metadata and up to 12 memory stops once from Firestore.
 */
export async function fetchDiaryFromFirestore(): Promise<DiaryState | null> {
  try {
    const diaryRef = doc(db, 'diaries', DIARY_DOC_ID);
    const diarySnap = await getDoc(diaryRef);
    if (!diarySnap.exists()) {
      return null;
    }

    const memoriesQuery = query(
      collection(db, MEMORIES_PATH),
      where('isPublished', '==', true),
      limit(12)
    );
    const memoriesSnap = await getDocs(memoriesQuery);
    const rawMemories: DocumentData[] = [];
    memoriesSnap.forEach((docSnap) => rawMemories.push(docSnap.data()));

    const { settings, closingRemark } = parseDiaryDoc(diarySnap.data());
    return {
      settings,
      memories: parseMemoryDocs(rawMemories),
      closingRemark,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, DIARY_PATH);
  }
}

/**
 * Subscribes all visitors to real-time updates of the published diary and its 12 memories.
 * Uses 2 compact listeners (1 doc + 1 bounded query of max 12 docs) with clean teardown.
 */
export function subscribeToDiaryFromFirestore(
  onUpdate: (payload: { exists: boolean; diary: DiaryState | null }) => void,
  onError?: (err: unknown) => void
): () => void {
  let latestDiaryData: DocumentData | null = null;
  let diaryExists = false;
  let diaryLoaded = false;
  let memoriesLoaded = false;
  let latestMemories: DocumentData[] = [];

  const emit = () => {
    if (!diaryLoaded) return;
    if (!diaryExists || !latestDiaryData) {
      onUpdate({ exists: false, diary: null });
      return;
    }
    if (!memoriesLoaded) return;
    const { settings, closingRemark } = parseDiaryDoc(latestDiaryData);
    onUpdate({
      exists: true,
      diary: {
        settings,
        memories: parseMemoryDocs(latestMemories),
        closingRemark,
      },
    });
  };

  const unsubDiary = onSnapshot(
    doc(db, 'diaries', DIARY_DOC_ID),
    (snap) => {
      diaryLoaded = true;
      diaryExists = snap.exists();
      latestDiaryData = snap.exists() ? snap.data() : null;
      emit();
    },
    (error) => {
      console.error('Firestore diary subscription error:', error);
      onError?.(error);
    }
  );

  const memoriesQuery = query(
    collection(db, MEMORIES_PATH),
    where('isPublished', '==', true),
    limit(12)
  );
  const unsubMemories = onSnapshot(
    memoriesQuery,
    (snap) => {
      memoriesLoaded = true;
      const items: DocumentData[] = [];
      snap.forEach((docSnap) => items.push(docSnap.data()));
      latestMemories = items;
      emit();
    },
    (error) => {
      console.error('Firestore memories subscription error:', error);
      onError?.(error);
    }
  );

  return () => {
    unsubDiary();
    unsubMemories();
  };
}

/**
 * Resolves the writer ID and attaches the atomic write-only passcode gate when saving
 * without Google sign-in (works identically on EdgeOne Pages and AI Studio).
 */
function attachWriterGate(
  batch: ReturnType<typeof writeBatch>,
  passcode: string
): string {
  const user = auth.currentUser;
  if (user && user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return user.uid;
  }
  const cleanPasscode = passcode.trim();
  if (!cleanPasscode) {
    throw new Error('Unlock Admin Studio with your password to sync changes.');
  }
  batch.set(doc(db, GATE_COLLECTION, GATE_DOC_ID), {
    proof: cleanPasscode,
    updatedAt: serverTimestamp(),
  });
  return PASSCODE_WRITER_ID;
}

export async function saveDiarySettingsToCloud(
  settings: DiarySettings,
  closing: ClosingRemark,
  passcode: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const writerId = attachWriterGate(batch, passcode);
    batch.set(doc(db, 'diaries', DIARY_DOC_ID), {
      ...toFirestoreDiaryPayload(settings, closing, writerId),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DIARY_PATH);
  }
}

export async function saveMemoryToCloud(memory: MemoryItem, passcode: string): Promise<void> {
  const id = memoryDocId(memory.id);
  const path = `${MEMORIES_PATH}/${id}`;
  try {
    const batch = writeBatch(db);
    const writerId = attachWriterGate(batch, passcode);
    batch.set(doc(db, MEMORIES_PATH, id), {
      ...toFirestoreMemoryPayload(memory, writerId),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Atomically saves the entire diary + all 12 memories in one batch (used on first publish,
 * manual "Sync All to Visitors", JSON import, and Reset Defaults).
 */
export async function syncFullDiaryToCloud(state: DiaryState, passcode: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const writerId = attachWriterGate(batch, passcode);

    batch.set(doc(db, 'diaries', DIARY_DOC_ID), {
      ...toFirestoreDiaryPayload(state.settings, state.closingRemark, writerId),
      updatedAt: serverTimestamp(),
    });

    for (const memory of state.memories) {
      batch.set(doc(db, MEMORIES_PATH, memoryDocId(memory.id)), {
        ...toFirestoreMemoryPayload(memory, writerId),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DIARY_PATH);
  }
}
