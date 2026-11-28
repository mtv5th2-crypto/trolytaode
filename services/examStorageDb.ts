import type { PublishedExam, Test } from '../types';

const DB_NAME = 'TinHocExamStorageDB_v1';
const DB_VERSION = 1;
const EXAMS_STORE = 'exams';
const DRAFTS_STORE = 'drafts';
const ACTIVE_DRAFT_KEY = 'active_teacher_draft';

export interface ActiveExamDraft {
  test: Test;
  savedExamId: string | null;
  userId?: string;
  updatedAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openExamDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(EXAMS_STORE)) {
          db.createObjectStore(EXAMS_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
          db.createObjectStore(DRAFTS_STORE);
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.warn('[ExamStorageDB] IndexedDB open failed, using localStorage fallback:', request.error);
        resolve(null);
      };
    } catch (err) {
      console.warn('[ExamStorageDB] IndexedDB unavailable:', err);
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbGetAllExams(): Promise<PublishedExam[]> {
  const db = await openExamDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXAMS_STORE, 'readonly');
      const store = tx.objectStore(EXAMS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const res = Array.isArray(req.result) ? req.result : [];
        resolve(res);
      };
      req.onerror = () => resolve([]);
    } catch (_) {
      resolve([]);
    }
  });
}

export async function idbPutExam(exam: PublishedExam): Promise<void> {
  if (!exam || !exam.id) return;
  const db = await openExamDb();
  if (!db) return;
  const normalized: PublishedExam = {
    ...exam,
    id: exam.id.trim().toUpperCase(),
  };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXAMS_STORE, 'readwrite');
      const store = tx.objectStore(EXAMS_STORE);
      store.put(normalized);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export async function idbPutExamsBulk(exams: PublishedExam[]): Promise<void> {
  if (!Array.isArray(exams) || exams.length === 0) return;
  const db = await openExamDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXAMS_STORE, 'readwrite');
      const store = tx.objectStore(EXAMS_STORE);
      for (const exam of exams) {
        if (exam && exam.id) {
          store.put({
            ...exam,
            id: exam.id.trim().toUpperCase(),
          });
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export async function idbDeleteExam(examId: string): Promise<void> {
  const cleanId = (examId || '').trim().toUpperCase();
  if (!cleanId) return;
  const db = await openExamDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(EXAMS_STORE, 'readwrite');
      const store = tx.objectStore(EXAMS_STORE);
      store.delete(cleanId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export async function idbSaveActiveDraft(draft: ActiveExamDraft | null): Promise<void> {
  const db = await openExamDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFTS_STORE, 'readwrite');
      const store = tx.objectStore(DRAFTS_STORE);
      if (draft === null) {
        store.delete(ACTIVE_DRAFT_KEY);
      } else {
        store.put(draft, ACTIVE_DRAFT_KEY);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export async function idbLoadActiveDraft(): Promise<ActiveExamDraft | null> {
  const db = await openExamDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFTS_STORE, 'readonly');
      const store = tx.objectStore(DRAFTS_STORE);
      const req = store.get(ACTIVE_DRAFT_KEY);
      req.onsuccess = () => {
        resolve((req.result as ActiveExamDraft) || null);
      };
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}
