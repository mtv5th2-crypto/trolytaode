import { PublishedExam, ExamSubmission, StudentAnswers, Test, ViolationLog, User } from '../types';
import { authService } from './authService';
import { gradeStudentShuffledSubmission } from '../utils/examShuffle';
import { idbGetAllExams, idbPutExam, idbPutExamsBulk, idbDeleteExam } from './examStorageDb';

export function getAuthHeaders(userOverride?: User | null): Record<string, string> {
  const user = userOverride !== undefined ? userOverride : authService.getCurrentUser();
  const token = authService.getAuthToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (user) {
    headers['x-user-id'] = user.id;
    headers['x-user-role'] = user.role;
    headers['x-user-name'] = encodeURIComponent(user.fullName);
    headers['x-user-username'] = user.username;
  }
  return headers;
}

// Global circuit breaker & short-TTL cache to prevent HTTP 429 "Rate exceeded." storms
let rateLimitedUntil = 0;

function isRateLimited(): boolean {
  return Date.now() < rateLimitedUntil;
}

function markRateLimited(retryAfterHeader?: string | null, minMs = 15000): void {
  let cooldownMs = minMs;
  if (retryAfterHeader) {
    const secs = Number(retryAfterHeader);
    if (!Number.isNaN(secs) && secs > 0) {
      cooldownMs = Math.min(60000, Math.max(minMs, secs * 1000));
    }
  }
  rateLimitedUntil = Math.max(rateLimitedUntil, Date.now() + cooldownMs);
}

interface FetchRetryOptions {
  background?: boolean;
}

/**
 * Resilient fetch wrapper with automatic retry for temporary errors,
 * plus strict circuit-breaking on HTTP 429 ("Rate exceeded.") to avoid proxy amplification.
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries = 1,
  meta: FetchRetryOptions = {}
): Promise<Response> {
  if (meta.background && isRateLimited()) {
    const err: any = new Error('Hệ thống đang tạm giãn tần suất đồng bộ để tránh quá tải.');
    err.status = 429;
    err.isRateLimit = true;
    throw err;
  }

  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const res = await fetch(url, options);

      // Handle HTTP 429 (Rate Exceeded / Too Many Requests) or 503
      if (res.status === 429 || res.status === 503) {
        const retryAfter = res.headers.get('retry-after');
        markRateLimited(retryAfter, res.status === 429 ? 15000 : 8000);

        if (!meta.background && attempt < maxRetries) {
          const parsedRetry = retryAfter ? Number(retryAfter) * 1000 : 0;
          const backoff = Math.min(
            6000,
            Math.max(parsedRetry || 0, 2200 * (attempt + 1) + Math.random() * 600)
          );
          console.warn(
            `[Network] Hit ${res.status} Rate Limit on ${url}. Waiting ${Math.round(backoff)}ms (attempt ${attempt + 1}/${maxRetries})...`
          );
          await new Promise(r => setTimeout(r, backoff));
          attempt++;
          continue;
        }

        const customErr: any = new Error(
          'Hệ thống đang quá tải tạm thời (Rate exceeded - nhiều lượt truy cập cùng lúc). Vui lòng đợi 5-10 giây và thử lại.'
        );
        customErr.status = 429;
        customErr.isRateLimit = true;
        throw customErr;
      }

      return res;
    } catch (err: any) {
      if (err?.isRateLimit) {
        throw err;
      }
      if (!meta.background && attempt < maxRetries) {
        const backoff = Math.min(3000, Math.pow(2, attempt) * 600 + Math.random() * 400);
        await new Promise(r => setTimeout(r, backoff));
        attempt++;
      } else {
        throw err;
      }
    }
  }
  throw new Error('Không thể kết nối đến máy chủ.');
}

// In-flight promise cache & short-TTL response cache to deduplicate polling/mount calls
const inFlightRequests = new Map<string, Promise<any>>();
const responseCache = new Map<string, { expiresAt: number; data: any }>();
const syncedMissingExamIds = new Set<string>();
const syncedMissingSubmissionIds = new Set<string>();

function invalidateExamCaches(prefixes = ['exams:', 'submissions:', 'exam_submissions:']) {
  for (const key of Array.from(responseCache.keys())) {
    if (prefixes.some(p => key.startsWith(p))) {
      responseCache.delete(key);
    }
  }
}

export const isMockSubmission = (s: ExamSubmission) => {
  if (!s || !s.studentName) return false;
  const name = s.studentName.toLowerCase().trim();
  const mockKeywords = ['123a', 'realtime_demo_mock'];
  return mockKeywords.some(k => name.includes(k));
};

const PERSISTED_EXAMS_KEY = 'tin_hoc_persisted_exams_v2';
const PERSISTED_SUBMISSIONS_KEY = 'tin_hoc_persisted_submissions_v2';
const LEGACY_SUBMISSIONS_KEY = 'app_saved_submissions';
const DELETED_SUBMISSION_IDS_KEY = 'tin_hoc_deleted_submission_ids_v1';
const DELETED_EXAM_IDS_KEY = 'tin_hoc_deleted_exam_ids_v1';

function broadcastExamEvent(type: string, data: any): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('exam_live_channel');
      bc.postMessage({ type, data });
      bc.close();
    }
  } catch (_) {}
}

function getDeletedExamIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_EXAM_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return new Set(arr.map((id: any) => String(id || '').trim().toUpperCase()).filter(Boolean));
      }
    }
  } catch (_) {}
  return new Set();
}

function markExamDeletedLocally(examId: string): void {
  try {
    const cleanId = (examId || '').trim().toUpperCase();
    if (!cleanId) return;
    const set = getDeletedExamIds();
    set.add(cleanId);
    localStorage.setItem(DELETED_EXAM_IDS_KEY, JSON.stringify(Array.from(set).slice(-300)));
  } catch (_) {}
}

function unmarkExamDeletedLocally(examId: string): void {
  try {
    const cleanId = (examId || '').trim().toUpperCase();
    if (!cleanId) return;
    const set = getDeletedExamIds();
    if (set.delete(cleanId)) {
      localStorage.setItem(DELETED_EXAM_IDS_KEY, JSON.stringify(Array.from(set).slice(-300)));
    }
  } catch (_) {}
}

function doesExamBelongToUser(exam: PublishedExam, user?: User | null): boolean {
  if (!user) return true;
  const ownerId = (exam.createdBy || '').trim();
  const ownerUsername = (exam.createdByUsername || '').trim().toLowerCase();
  const userId = (user.id || '').trim();
  const username = (user.username || '').trim().toLowerCase();
  if (userId && ownerId && ownerId === userId) return true;
  if (username && ownerUsername && ownerUsername === username) return true;
  return false;
}

function generateClientExamId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function stripHeavyImagesFromExam(exam: PublishedExam): PublishedExam {
  if (!exam || !exam.test) return exam;
  const t = exam.test;
  return {
    ...exam,
    test: {
      ...t,
      multipleChoiceQuestions: Array.isArray(t.multipleChoiceQuestions)
        ? t.multipleChoiceQuestions.map((q: any) => {
            const { imageUrl, optionImages, ...rest } = q || {};
            return rest;
          })
        : [],
      trueFalseQuestions: Array.isArray(t.trueFalseQuestions)
        ? t.trueFalseQuestions.map((q: any) => {
            const { imageUrl, ...rest } = q || {};
            return rest;
          })
        : [],
      essayQuestions: Array.isArray(t.essayQuestions)
        ? t.essayQuestions.map((q: any) => {
            const { imageUrl, ...rest } = q || {};
            return rest;
          })
        : [],
    },
  };
}

function examHasImages(exam?: PublishedExam): boolean {
  if (!exam?.test) return false;
  const mc = Array.isArray(exam.test.multipleChoiceQuestions) ? exam.test.multipleChoiceQuestions : [];
  if (mc.some((q: any) => Boolean(q?.imageUrl || (q?.optionImages && Object.keys(q.optionImages).length > 0)))) {
    return true;
  }
  const tf = Array.isArray(exam.test.trueFalseQuestions) ? exam.test.trueFalseQuestions : [];
  if (tf.some((q: any) => Boolean(q?.imageUrl))) return true;
  const es = Array.isArray(exam.test.essayQuestions) ? exam.test.essayQuestions : [];
  return es.some((q: any) => Boolean(q?.imageUrl));
}

function mergeTwoExamVersions(a: PublishedExam | undefined, b: PublishedExam): PublishedExam {
  if (!a) return b;
  const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
  const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
  const newer = timeB >= timeA ? b : a;
  const older = timeB >= timeA ? a : b;
  // Preserve full test images if newer is a stripped localStorage mirror while older (IndexedDB/server) has images
  const testToKeep =
    examHasImages(newer) || !examHasImages(older)
      ? newer.test || older.test
      : older.test;
  return {
    ...older,
    ...newer,
    test: testToKeep,
    submissionsCount: Math.max(a.submissionsCount || 0, b.submissionsCount || 0),
  };
}

function getDeletedSubmissionIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_SUBMISSION_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch (_) {}
  return new Set();
}

function markSubmissionDeletedLocally(subId: string): void {
  try {
    const set = getDeletedSubmissionIds();
    set.add(subId);
    localStorage.setItem(DELETED_SUBMISSION_IDS_KEY, JSON.stringify(Array.from(set).slice(-500)));
  } catch (_) {}
}

export function getLocalExams(): PublishedExam[] {
  const deletedIds = getDeletedExamIds();
  try {
    const raw = localStorage.getItem(PERSISTED_EXAMS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list.filter(e => e && e.id && !deletedIds.has((e.id || '').trim().toUpperCase()));
      }
    }
  } catch (_) {}
  return [];
}

export async function getLocalExamsAsync(): Promise<PublishedExam[]> {
  const deletedIds = getDeletedExamIds();
  const map = new Map<string, PublishedExam>();

  // 1. Read localStorage mirror first
  for (const e of getLocalExams()) {
    if (e && e.id) {
      const cleanId = e.id.trim().toUpperCase();
      if (!deletedIds.has(cleanId)) {
        map.set(cleanId, { ...e, id: cleanId });
      }
    }
  }

  // 2. Read full IndexedDB store (no 5MB quota limit, preserves all images)
  try {
    const idbList = await idbGetAllExams();
    for (const e of idbList) {
      if (e && e.id) {
        const cleanId = e.id.trim().toUpperCase();
        if (!deletedIds.has(cleanId)) {
          map.set(cleanId, mergeTwoExamVersions(map.get(cleanId), { ...e, id: cleanId }));
        }
      }
    }
  } catch (_) {}

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function saveLocalExams(exams: PublishedExam[]): void {
  const deletedIds = getDeletedExamIds();
  const dedup = new Map<string, PublishedExam>();
  for (const e of exams) {
    if (e && e.id) {
      const cleanId = e.id.trim().toUpperCase();
      if (!deletedIds.has(cleanId)) {
        dedup.set(cleanId, mergeTwoExamVersions(dedup.get(cleanId), { ...e, id: cleanId }));
      }
    }
  }
  const sorted = Array.from(dedup.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // 1. Persist full exams (with all images) to IndexedDB (unlimited quota)
  idbPutExamsBulk(sorted).catch(() => {});

  // 2. Persist fast-access mirror to localStorage with quota-safe fallback
  try {
    localStorage.setItem(PERSISTED_EXAMS_KEY, JSON.stringify(sorted));
    return;
  } catch (_) {
    // QuotaExceededError: keep images on newest 2 exams, strip heavy images from older ones in localStorage mirror
    // (IndexedDB retains full images for all exams!)
    try {
      const hybrid = sorted.map((ex, idx) => (idx < 2 ? ex : stripHeavyImagesFromExam(ex)));
      localStorage.setItem(PERSISTED_EXAMS_KEY, JSON.stringify(hybrid));
      return;
    } catch (_) {}

    try {
      const strippedAll = sorted.map(ex => stripHeavyImagesFromExam(ex));
      localStorage.setItem(PERSISTED_EXAMS_KEY, JSON.stringify(strippedAll));
      return;
    } catch (_) {}

    try {
      // Ultimate fallback: keep latest 50 text-only exam entries so list never fails to save
      const compact = sorted.slice(0, 50).map(ex => stripHeavyImagesFromExam(ex));
      localStorage.setItem(PERSISTED_EXAMS_KEY, JSON.stringify(compact));
    } catch (_) {}
  }
}

/**
 * Đọc toàn bộ bài nộp học sinh đã lưu cục bộ từ mọi nguồn lưu trữ trên trình duyệt
 * (tin_hoc_persisted_submissions_v2, app_saved_submissions, completed_exam_*, completed_exam_attempts_*)
 */
export function getLocalSubmissions(): ExamSubmission[] {
  const map = new Map<string, ExamSubmission>();
  const deletedIds = getDeletedSubmissionIds();

  const addIfValid = (item: any) => {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id &&
      !deletedIds.has(item.id) &&
      item.studentName &&
      item.result &&
      typeof item.result.totalScore === 'number'
    ) {
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item as ExamSubmission);
      } else {
        // Keep the one with higher essayScore or newer state if graded
        if ((item.result?.essayScore || 0) >= (existing.result?.essayScore || 0)) {
          map.set(item.id, { ...existing, ...item });
        }
      }
    }
  };

  try {
    const rawV2 = localStorage.getItem(PERSISTED_SUBMISSIONS_KEY);
    if (rawV2) {
      const list = JSON.parse(rawV2);
      if (Array.isArray(list)) list.forEach(addIfValid);
    }
  } catch (_) {}

  try {
    const rawLegacy = localStorage.getItem(LEGACY_SUBMISSIONS_KEY);
    if (rawLegacy) {
      const list = JSON.parse(rawLegacy);
      if (Array.isArray(list)) list.forEach(addIfValid);
    }
  } catch (_) {}

  // Also scan per-exam completed attempt keys so no student submission on this browser is ever lost
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith('completed_exam_attempts_')) {
        const raw = localStorage.getItem(key);
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) list.forEach(addIfValid);
        }
      } else if (key.startsWith('completed_exam_')) {
        const raw = localStorage.getItem(key);
        if (raw) {
          const item = JSON.parse(raw);
          addIfValid(item);
        }
      }
    }
  } catch (_) {}

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export function saveLocalSubmissions(subs: ExamSubmission[]): void {
  try {
    const deletedIds = getDeletedSubmissionIds();
    const map = new Map<string, ExamSubmission>();
    for (const s of subs) {
      if (s && s.id && !deletedIds.has(s.id)) {
        map.set(s.id, s);
      }
    }
    const sorted = Array.from(map.values())
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 500);
    const serialized = JSON.stringify(sorted);
    localStorage.setItem(PERSISTED_SUBMISSIONS_KEY, serialized);
    localStorage.setItem(LEGACY_SUBMISSIONS_KEY, serialized);
  } catch (err) {
    console.warn('saveLocalSubmissions error:', err);
  }
}

export const examApi = {
  async getServerInfo(): Promise<{ host: string; publicHost: string; publicBaseUrl: string }> {
    const cacheKey = 'server_info';
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey)!;
    }
    const p = (async () => {
      try {
        const res = await fetchWithRetry('/api/server-info', {}, 0, { background: true });
        if (res.ok) {
          const data = await res.json();
          responseCache.set(cacheKey, { expiresAt: Date.now() + 300000, data });
          return data;
        }
      } catch (e) {
        console.warn('Failed to fetch server info', e);
      } finally {
        inFlightRequests.delete(cacheKey);
      }
      return { host: '', publicHost: '', publicBaseUrl: '' };
    })();
    inFlightRequests.set(cacheKey, p);
    return p;
  },

  async publishExam(
    test: Test, 
    allowReview = true, 
    shuffleQuestions = true, 
    shuffleOptions = true,
    preventScreenExit = true,
    maxScreenExitsAllowed = 3,
    userOverride?: User | null
  ): Promise<PublishedExam> {
    const user = userOverride !== undefined ? userOverride : authService.getCurrentUser();
    const normalizedTitle = (test?.title || '').trim() || 'ĐỀ KIỂM TRA MỚI';
    const normalizedTest: Test = {
      ...test,
      title: normalizedTitle,
      duration: Number(test?.duration) > 0 ? Number(test.duration) : 45,
      multipleChoiceQuestions: Array.isArray(test?.multipleChoiceQuestions) ? test.multipleChoiceQuestions : [],
      trueFalseQuestions: Array.isArray(test?.trueFalseQuestions) ? test.trueFalseQuestions : [],
      essayQuestions: Array.isArray(test?.essayQuestions) ? test.essayQuestions : [],
    };

    const nowIso = new Date().toISOString();
    const payload = {
      test: normalizedTest,
      allowReview,
      isArchived: true,
      archivedAt: nowIso,
      shuffleQuestions: shuffleQuestions !== false,
      shuffleOptions: shuffleOptions !== false,
      preventScreenExit: preventScreenExit !== false,
      maxScreenExitsAllowed: typeof maxScreenExitsAllowed === 'number' ? maxScreenExitsAllowed : 3,
      createdBy: user?.id || 'USR-ADMIN-01',
      createdByName: user?.fullName || 'Thầy Mai Thanh Vũ',
      createdByUsername: user?.username || 'admin',
      createdBySubject: user?.subject || normalizedTest?.subject || undefined,
    };

    let published: PublishedExam | null = null;
    try {
      const res = await fetchWithRetry('/api/exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(user),
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        published = await res.json();
      } else {
        const err = await res.json().catch(() => ({}));
        console.warn('[publishExam] Server returned error, using resilient local save + background sync:', res.status, err);
      }
    } catch (networkErr) {
      console.warn('[publishExam] Network error, using resilient local save + background sync:', networkErr);
    }

    // Resilient fallback if server temporarily failed/restarted: save immediately locally & sync in background
    let needsBackgroundSync = false;
    if (!published) {
      published = {
        id: generateClientExamId(),
        title: normalizedTest.title,
        duration: normalizedTest.duration,
        createdAt: nowIso,
        updatedAt: nowIso,
        test: normalizedTest,
        status: 'active',
        isArchived: true,
        archivedAt: nowIso,
        allowReview: payload.allowReview,
        submissionsCount: 0,
        shuffleQuestions: payload.shuffleQuestions,
        shuffleOptions: payload.shuffleOptions,
        preventScreenExit: payload.preventScreenExit,
        maxScreenExitsAllowed: payload.maxScreenExitsAllowed,
        createdBy: payload.createdBy,
        createdByName: payload.createdByName,
        createdByUsername: payload.createdByUsername,
        createdBySubject: payload.createdBySubject,
      };
      needsBackgroundSync = true;
    }

    const cleanId = (published.id || '').trim().toUpperCase();
    published = {
      ...published,
      id: cleanId,
      isArchived: published.isArchived !== undefined ? published.isArchived : true,
      archivedAt: published.archivedAt || nowIso,
    };
    unmarkExamDeletedLocally(cleanId);

    // Guarantee long-term persistent storage in both IndexedDB (unlimited) and localStorage mirror
    try {
      await idbPutExam(published);
      const local = (await getLocalExamsAsync()).filter(e => (e.id || '').trim().toUpperCase() !== cleanId);
      local.unshift(published);
      saveLocalExams(local);
    } catch (_) {}

    invalidateExamCaches(['exams:']);
    broadcastExamEvent('exam:created', published);

    if (needsBackgroundSync && !isRateLimited()) {
      fetch('/api/exams/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(user),
        },
        body: JSON.stringify([published]),
      }).catch(() => {});
    }

    return published;
  },

  async updateExam(
    examId: string,
    test: Test,
    userOverride?: User | null
  ): Promise<PublishedExam> {
    const cleanId = (examId || '').trim().toUpperCase();
    const user = userOverride !== undefined ? userOverride : authService.getCurrentUser();
    const normalizedTitle = (test?.title || '').trim() || 'ĐỀ KIỂM TRA MỚI';
    const normalizedTest: Test = {
      ...test,
      title: normalizedTitle,
      duration: Number(test?.duration) > 0 ? Number(test.duration) : 45,
      multipleChoiceQuestions: Array.isArray(test?.multipleChoiceQuestions) ? test.multipleChoiceQuestions : [],
      trueFalseQuestions: Array.isArray(test?.trueFalseQuestions) ? test.trueFalseQuestions : [],
      essayQuestions: Array.isArray(test?.essayQuestions) ? test.essayQuestions : [],
    };

    let updated: PublishedExam | null = null;
    let needsBackgroundSync = false;

    try {
      const res = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(user),
        },
        body: JSON.stringify({
          test: normalizedTest,
          title: normalizedTest.title,
          duration: normalizedTest.duration,
          createdBy: user?.id,
          createdByName: user?.fullName,
          createdByUsername: user?.username,
          createdBySubject: user?.subject || normalizedTest?.subject || undefined,
        }),
      }, 2);
      if (res.ok) {
        updated = await res.json();
      } else {
        needsBackgroundSync = true;
      }
    } catch (err) {
      console.warn('[updateExam] Server update failed, updating local store & syncing:', err);
      needsBackgroundSync = true;
    }

    const existingList = await getLocalExamsAsync();
    const existingLocal = existingList.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    const nowIso = new Date().toISOString();

    if (!updated) {
      updated = {
        ...(existingLocal || {
          id: cleanId,
          createdAt: nowIso,
          status: 'active' as const,
          isArchived: true,
          archivedAt: nowIso,
          allowReview: true,
          submissionsCount: 0,
          shuffleQuestions: true,
          shuffleOptions: true,
          preventScreenExit: true,
          maxScreenExitsAllowed: 3,
          createdBy: user?.id || 'USR-ADMIN-01',
          createdByName: user?.fullName || 'Thầy Mai Thanh Vũ',
          createdByUsername: user?.username || 'admin',
          createdBySubject: user?.subject || normalizedTest?.subject || undefined,
        }),
        id: cleanId,
        title: normalizedTest.title,
        duration: normalizedTest.duration,
        test: normalizedTest,
        isArchived: existingLocal?.isArchived !== undefined ? existingLocal.isArchived : true,
        archivedAt: existingLocal?.archivedAt || nowIso,
        updatedAt: nowIso,
      };
    }

    unmarkExamDeletedLocally(cleanId);

    try {
      await idbPutExam(updated);
      const nextList = existingList.filter(e => (e.id || '').trim().toUpperCase() !== cleanId);
      nextList.unshift(updated);
      saveLocalExams(nextList);
    } catch (_) {}

    invalidateExamCaches(['exams:']);
    broadcastExamEvent('exam:updated', updated);

    if (needsBackgroundSync && !isRateLimited()) {
      fetch('/api/exams/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(user),
        },
        body: JSON.stringify([updated]),
      }).catch(() => {});
    }

    return updated;
  },

  async getPublishedExams(viewAll = false, userOverride?: User | null): Promise<PublishedExam[]> {
    const user = userOverride !== undefined ? userOverride : authService.getCurrentUser();
    const cacheKey = `exams:${user?.id || 'anon'}:${viewAll ? 'all' : 'mine'}`;
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey)!;
    }

    const p = (async () => {
      try {
        const deletedIds = getDeletedExamIds();
        const localList = await getLocalExamsAsync();

        let serverList: PublishedExam[] = [];
        let fetchSucceeded = false;

        try {
          const params = new URLSearchParams();
          if (viewAll && user?.role === 'admin') {
            params.set('viewAll', 'true');
          } else if (user) {
            params.set('userId', user.id);
            if (user.role === 'admin') {
              params.set('onlyMine', 'true');
            }
          }
          const query = params.toString() ? `?${params.toString()}` : '';
          const res = await fetchWithRetry(
            `/api/exams${query}`,
            {
              headers: {
                'Cache-Control': 'no-cache',
                ...getAuthHeaders(user),
              },
            },
            0,
            { background: true }
          );
          if (res.ok) {
            serverList = await res.json();
            fetchSucceeded = true;
          }
        } catch (err) {
          console.warn('Could not fetch exams from server, falling back to local persistent store:', err);
        }

        const examMap = new Map<string, PublishedExam>();
        for (const e of localList) {
          if (e && e.id) {
            const cleanId = e.id.trim().toUpperCase();
            if (!deletedIds.has(cleanId)) {
              examMap.set(cleanId, { ...e, id: cleanId });
            }
          }
        }

        let missingOnServer: PublishedExam[] = [];
        if (fetchSucceeded && Array.isArray(serverList)) {
          for (const e of serverList) {
            if (e && e.id) {
              const cleanId = (e.id || '').trim().toUpperCase();
              if (!deletedIds.has(cleanId)) {
                const existing = examMap.get(cleanId);
                examMap.set(cleanId, mergeTwoExamVersions(existing, { ...e, id: cleanId }));
              }
            }
          }

          const serverIdSet = new Set(serverList.map(e => (e.id || '').trim().toUpperCase()));
          missingOnServer = localList.filter(e => {
            if (!e || !e.id) return false;
            const cleanId = e.id.trim().toUpperCase();
            if (deletedIds.has(cleanId) || serverIdSet.has(cleanId)) return false;
            if (syncedMissingExamIds.has(cleanId)) return false;
            if (user && !viewAll && !doesExamBelongToUser(e, user)) return false;
            return true;
          });
        }

        const allLocalSubs = getLocalSubmissions();
        for (const [examId, examObj] of examMap.entries()) {
          const localSubCount = allLocalSubs.filter(s => (s.examId || '').trim().toUpperCase() === examId).length;
          if (localSubCount > (examObj.submissionsCount || 0)) {
            examMap.set(examId, { ...examObj, submissionsCount: localSubCount });
          }
        }

        const mergedExams = Array.from(examMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        await idbPutExamsBulk(mergedExams).catch(() => {});
        saveLocalExams(mergedExams);

        // Sync missing exams at most ONCE per session per exam ID, and never during a 429 cooldown
        if (missingOnServer.length > 0 && !isRateLimited()) {
          for (const item of missingOnServer) {
            syncedMissingExamIds.add((item.id || '').trim().toUpperCase());
          }
          (async () => {
            for (const examItem of missingOnServer) {
              if (isRateLimited()) break;
              try {
                const syncRes = await fetch('/api/exams/sync', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders(user),
                  },
                  body: JSON.stringify([examItem]),
                });
                if (syncRes.status === 429) {
                  markRateLimited(syncRes.headers.get('retry-after'));
                  break;
                }
              } catch (err) {
                console.warn(`Background auto-sync failed for exam ${examItem.id}:`, err);
              }
            }
          })();
        }

        const filtered =
          user && !(user.role === 'admin' && viewAll)
            ? mergedExams.filter(e => doesExamBelongToUser(e, user))
            : mergedExams;

        responseCache.set(cacheKey, { expiresAt: Date.now() + 8000, data: filtered });
        return filtered;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();

    inFlightRequests.set(cacheKey, p);
    return p;
  },

  async getExamDetails(examId: string): Promise<PublishedExam> {
    const cleanId = (examId || '').trim().toUpperCase();
    try {
      const res = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}`);
      if (res.ok) {
        const data: PublishedExam = await res.json();
        await idbPutExam(data).catch(() => {});
        return data;
      }
    } catch (_) {}

    // Check IndexedDB + localStorage fallback
    const localAll = await getLocalExamsAsync();
    const local = localAll.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    if (local) {
      // Attempt to rehydrate server with this exam
      fetch('/api/exams/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify([local]),
      }).catch(() => {});
      return local;
    }
    throw new Error('Không tìm thấy đề thi.');
  },

  async getStudentExam(examId?: string, variant?: string): Promise<PublishedExam> {
    const cleanId = (examId || '').trim().toUpperCase() || 'LATEST';
    const query = variant ? `?variant=${encodeURIComponent(variant)}` : '';
    const cacheKey = `student_exam_${cleanId}_${variant || ''}`;
    const sessionCacheKey = `student_exam_fetch_cache_${cleanId}_${variant || 'auto'}`;

    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey)!;
    }

    const p = (async () => {
      try {
        const localAll = await getLocalExamsAsync();
        const localMatch = localAll.find(e => (e.id || '').trim().toUpperCase() === cleanId);
        const res = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}/student${query}`, {}, 1);
        if (res.ok) {
          const data = await res.json();
          try {
            sessionStorage.setItem(sessionCacheKey, JSON.stringify(data));
          } catch (_) {}
          return data;
        }
        // If 404 and we have localMatch, sync it to server and retry once!
        if (res.status === 404 && localMatch && !isRateLimited()) {
          try {
            await fetch('/api/exams/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify([localMatch]),
            });
            const retryRes = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}/student${query}`, {}, 0);
            if (retryRes.ok) {
              const data = await retryRes.json();
              try {
                sessionStorage.setItem(sessionCacheKey, JSON.stringify(data));
              } catch (_) {}
              return data;
            }
          } catch (_) {}
        }
        // If 404 and wasn't already LATEST, try LATEST (never on 429!)
        if (cleanId !== 'LATEST' && res.status === 404 && !isRateLimited()) {
          const fallbackRes = await fetchWithRetry(`/api/exams/latest/student${query}`, {}, 0);
          if (fallbackRes.ok) {
            return await fallbackRes.json();
          }
        }
        const err = await res.json().catch(() => ({}));
        const customErr: any = new Error(err.error || 'Không thể tải đề thi cho học sinh.');
        customErr.isClosed = Boolean(err.isClosed || res.status === 403);
        customErr.examId = err.examId;
        customErr.examTitle = err.examTitle;
        customErr.status = res.status;
        throw customErr;
      } catch (e: any) {
        if (e?.isRateLimit) {
          try {
            const cachedRaw = sessionStorage.getItem(sessionCacheKey);
            if (cachedRaw) {
              return JSON.parse(cachedRaw);
            }
          } catch (_) {}
          throw e;
        }
        if (e?.isClosed || e?.status === 429 || e?.status === 403) {
          throw e;
        }
        // Last-ditch: try latest only if not rate-limited and not 403
        if (cleanId !== 'LATEST' && !isRateLimited()) {
          try {
            const fallbackRes = await fetchWithRetry(`/api/exams/latest/student${query}`, {}, 0);
            if (fallbackRes.ok) {
              return await fallbackRes.json();
            }
          } catch (_) {}
        }
        throw e;
      } finally {
        setTimeout(() => inFlightRequests.delete(cacheKey), 800);
      }
    })();

    inFlightRequests.set(cacheKey, p);
    return p;
  },

  async submitExam(
    examId: string,
    payload: {
      studentName: string;
      studentClass: string;
      studentIdCode?: string;
      answers: StudentAnswers;
      timeSpentSeconds: number;
      variantCode?: string;
      shuffledTest?: any;
      examTitle?: string;
      examDuration?: number;
      screenExitCount?: number;
      violationLogs?: ViolationLog[];
      isTimeoutSubmission?: boolean;
    }
  ): Promise<ExamSubmission> {
    const cleanId = (examId || '').trim().toUpperCase() || 'LATEST';
    const bodyData = {
      ...payload,
      examId: cleanId,
    };

    let submission: ExamSubmission | null = null;
    try {
      const res = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      }, 3);

      if (res.ok) {
        submission = await res.json();
      } else {
        const err = await res.json().catch(() => ({}));
        const customErr: any = new Error(err.error || 'Không thể nộp bài thi.');
        customErr.alreadySubmitted = err.alreadySubmitted;
        customErr.submission = err.submission;
        customErr.isClosed = err.isClosed;
        customErr.isHttpError = true;
        throw customErr;
      }
    } catch (networkErr: any) {
      if (networkErr?.isClosed || networkErr?.alreadySubmitted) {
        throw networkErr;
      }
      // Try fallback route /api/exams/submit
      try {
        const fallbackRes = await fetchWithRetry('/api/exams/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyData),
        }, 2);
        if (fallbackRes.ok) {
          submission = await fallbackRes.json();
        }
      } catch (_) {}

      // Offline / emergency local grading fallback so student submission is NEVER lost
      if (!submission && payload.shuffledTest) {
        const localSubs = getLocalSubmissions();
        const prevAttempts = localSubs.filter(
          s =>
            (s.examId || '').trim().toUpperCase() === cleanId &&
            s.studentName.trim().toLowerCase() === payload.studentName.trim().toLowerCase() &&
            s.studentClass.trim().toLowerCase() === payload.studentClass.trim().toLowerCase()
        );
        const masterExam = getLocalExams().find(e => (e.id || '').trim().toUpperCase() === cleanId);
        const masterTest = masterExam?.test || payload.shuffledTest;
        const gradedResult = gradeStudentShuffledSubmission(
          masterTest,
          payload.shuffledTest,
          payload.answers || { mc: {}, tf: {}, essay: {} }
        );
        submission = {
          id: 'sub_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
          examId: cleanId,
          examTitle: payload.examTitle || masterExam?.title || payload.shuffledTest?.title || 'Đề kiểm tra',
          variantCode: payload.variantCode || payload.shuffledTest?.variantCode || '101',
          attempt: prevAttempts.length + 1,
          studentName: payload.studentName.trim(),
          studentClass: payload.studentClass.trim(),
          studentIdCode: payload.studentIdCode?.trim() || undefined,
          startedAt: new Date(Date.now() - (payload.timeSpentSeconds || 0) * 1000).toISOString(),
          submittedAt: new Date().toISOString(),
          timeSpentSeconds: payload.timeSpentSeconds || 0,
          answers: payload.answers || { mc: {}, tf: {}, essay: {} },
          result: gradedResult,
          screenExitCount: payload.screenExitCount || 0,
          violationLogs: payload.violationLogs || [],
          isTimeoutSubmission: Boolean(payload.isTimeoutSubmission),
        };
      } else if (!submission) {
        throw networkErr;
      }
    }

    // Save to persistent local storage & sync to server if needed
    if (submission) {
      invalidateExamCaches(['submissions:', 'exam_submissions:']);
      const currentLocal = getLocalSubmissions();
      const updatedLocal = [submission, ...currentLocal.filter(s => s.id !== submission!.id)];
      saveLocalSubmissions(updatedLocal);

      // Ensure server also has this submission synced (skip if currently cooling down from 429)
      if (!isRateLimited()) {
        fetch('/api/submissions/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([submission]),
        }).catch(() => {});
      }
    }

    return submission!;
  },

  async checkStudentSubmitted(
    examId: string,
    studentName: string,
    studentClass: string,
    studentIdCode?: string
  ): Promise<{
    submitted: boolean;
    attemptCount?: number;
    latestSubmission?: ExamSubmission;
    submission?: ExamSubmission;
    allSubmissions?: ExamSubmission[];
  }> {
    const cleanId = (examId || '').trim().toUpperCase();
    const query = new URLSearchParams({
      name: studentName.trim(),
      class: studentClass.trim(),
      code: (studentIdCode || '').trim(),
    });

    try {
      const res = await fetchWithRetry(`/api/exams/${encodeURIComponent(cleanId)}/check-student?${query.toString()}`, {}, 0);
      if (res.ok) {
        const data = await res.json();
        if (data.submitted) return data;
      }
    } catch (e) {
      console.warn('Check student submitted error:', e);
    }

    // Fallback check against local persistent submissions
    const nameLower = studentName.trim().toLowerCase();
    const classLower = studentClass.trim().toLowerCase();
    const codeLower = (studentIdCode || '').trim().toLowerCase();
    const localMatching = getLocalSubmissions().filter(s => {
      if ((s.examId || '').trim().toUpperCase() !== cleanId) return false;
      if (codeLower && s.studentIdCode && s.studentIdCode.trim()) {
        return s.studentIdCode.trim().toLowerCase() === codeLower;
      }
      return s.studentName.trim().toLowerCase() === nameLower && s.studentClass.trim().toLowerCase() === classLower;
    });

    if (localMatching.length > 0) {
      return {
        submitted: true,
        attemptCount: localMatching.length,
        latestSubmission: localMatching[0],
        submission: localMatching[0],
        allSubmissions: localMatching,
      };
    }

    return { submitted: false };
  },

  async getAllSubmissions(viewAll = false, userOverride?: User | null): Promise<ExamSubmission[]> {
    const user = userOverride !== undefined ? userOverride : authService.getCurrentUser();
    const cacheKey = `submissions:${user?.id || 'anon'}:${viewAll ? 'all' : 'mine'}`;
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey)!;
    }

    const p = (async () => {
      try {
        const localSubs = getLocalSubmissions();
        const localExams = await getLocalExamsAsync();
        const deletedIds = getDeletedSubmissionIds();

        const myLocalExamIds = localExams
          .filter(e => {
            if (!user || (user.role === 'admin' && viewAll)) return true;
            return doesExamBelongToUser(e, user);
          })
          .map(e => (e.id || '').trim().toUpperCase())
          .filter(Boolean);

        let serverSubs: ExamSubmission[] = [];
        let fetchSucceeded = false;

        const params = new URLSearchParams();
        if (viewAll) params.set('viewAll', 'true');
        else if (user) params.set('userId', user.id);
        if (myLocalExamIds.length > 0) {
          params.set('examIds', myLocalExamIds.join(','));
        }
        const queryStr = params.toString() ? `?${params.toString()}` : '';

        try {
          const res = await fetchWithRetry(
            `/api/submissions${queryStr}`,
            {
              headers: {
                'Cache-Control': 'no-cache',
                ...getAuthHeaders(user),
              },
            },
            0,
            { background: true }
          );
          if (res.ok) {
            serverSubs = await res.json();
            fetchSucceeded = true;
          }
        } catch (e) {
          console.warn('Could not fetch server submissions, using local persistent submissions:', e);
        }

        const subMap = new Map<string, ExamSubmission>();
        for (const s of localSubs) {
          if (s && s.id && !deletedIds.has(s.id)) {
            subMap.set(s.id, s);
          }
        }

        let missingOnServer: ExamSubmission[] = [];
        if (fetchSucceeded && Array.isArray(serverSubs)) {
          for (const s of serverSubs) {
            if (s && s.id && !deletedIds.has(s.id)) {
              const existing = subMap.get(s.id);
              subMap.set(s.id, existing ? { ...existing, ...s } : s);
            }
          }

          const serverIdSet = new Set(serverSubs.map(s => s?.id).filter(Boolean));
          missingOnServer = localSubs.filter(
            s => s && s.id && !deletedIds.has(s.id) && !serverIdSet.has(s.id) && !syncedMissingSubmissionIds.has(s.id)
          );
        }

        const mergedAll = Array.from(subMap.values()).sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
        saveLocalSubmissions(mergedAll);

        if (missingOnServer.length > 0 && !isRateLimited()) {
          for (const sub of missingOnServer) {
            syncedMissingSubmissionIds.add(sub.id);
          }
          try {
            const syncRes = await fetch('/api/submissions/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(missingOnServer),
            });
            if (syncRes.status === 429) {
              markRateLimited(syncRes.headers.get('retry-after'));
            }
          } catch (err) {
            console.warn('Background auto-sync of student submissions failed:', err);
          }
        }

        let result = mergedAll;
        if (user && user.role !== 'admin' && !viewAll) {
          const allowedExamIds = new Set(myLocalExamIds);
          for (const s of serverSubs) {
            if (s?.examId) allowedExamIds.add(s.examId.trim().toUpperCase());
          }
          if (allowedExamIds.size > 0) {
            result = mergedAll.filter(s => allowedExamIds.has((s.examId || '').trim().toUpperCase()));
          }
        }

        responseCache.set(cacheKey, { expiresAt: Date.now() + 8000, data: result });
        return result;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();

    inFlightRequests.set(cacheKey, p);
    return p;
  },

  async clearMockData(): Promise<number> {
    try {
      const current = getLocalSubmissions();
      const cleaned = current.filter(s => !isMockSubmission(s));
      saveLocalSubmissions(cleaned);
      invalidateExamCaches(['submissions:', 'exam_submissions:']);
      
      const res = await fetch('/api/admin/clean-mock-data', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        return data.removedCount || 0;
      }
    } catch (e) {
      console.warn('Clear mock data error:', e);
    }
    return 0;
  },

  async getExamSubmissions(examId: string): Promise<ExamSubmission[]> {
    const cleanId = (examId || '').trim().toUpperCase();
    if (!cleanId) return [];

    const cacheKey = `exam_submissions:${cleanId}`;
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    if (inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey)!;
    }

    const p = (async () => {
      try {
        const deletedIds = getDeletedSubmissionIds();
        const localAll = getLocalSubmissions();
        const localForExam = localAll.filter(
          s => s && s.id && !deletedIds.has(s.id) && (s.examId || '').trim().toUpperCase() === cleanId
        );

        let serverSubs: ExamSubmission[] = [];
        let fetchSucceeded = false;
        try {
          const res = await fetchWithRetry(
            `/api/exams/${encodeURIComponent(cleanId)}/submissions`,
            {
              headers: {
                'Cache-Control': 'no-cache',
              },
            },
            0,
            { background: true }
          );
          if (res.ok) {
            serverSubs = await res.json();
            fetchSucceeded = true;
          }
        } catch (e) {
          console.warn('Could not fetch exam submissions from server:', e);
        }

        const map = new Map<string, ExamSubmission>();
        for (const s of localForExam) {
          map.set(s.id, s);
        }

        let missingOnServer: ExamSubmission[] = [];
        if (fetchSucceeded && Array.isArray(serverSubs)) {
          for (const s of serverSubs) {
            if (s && s.id && !deletedIds.has(s.id)) {
              const existing = map.get(s.id);
              map.set(s.id, existing ? { ...existing, ...s } : s);
            }
          }
          const serverIdSet = new Set(serverSubs.map(s => s?.id).filter(Boolean));
          missingOnServer = localForExam.filter(
            s => !serverIdSet.has(s.id) && !syncedMissingSubmissionIds.has(s.id)
          );
        }

        const mergedForExam = Array.from(map.values()).sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );

        const globalMap = new Map<string, ExamSubmission>();
        for (const s of localAll) if (s?.id && !deletedIds.has(s.id)) globalMap.set(s.id, s);
        for (const s of mergedForExam) if (s?.id && !deletedIds.has(s.id)) globalMap.set(s.id, s);
        saveLocalSubmissions(Array.from(globalMap.values()));

        if (missingOnServer.length > 0 && !isRateLimited()) {
          for (const sub of missingOnServer) {
            syncedMissingSubmissionIds.add(sub.id);
          }
          fetch('/api/submissions/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(missingOnServer),
          }).catch(() => {});
        }

        responseCache.set(cacheKey, { expiresAt: Date.now() + 8000, data: mergedForExam });
        return mergedForExam;
      } finally {
        inFlightRequests.delete(cacheKey);
      }
    })();

    inFlightRequests.set(cacheKey, p);
    return p;
  },

  async deleteSubmission(subId: string): Promise<boolean> {
    markSubmissionDeletedLocally(subId);
    invalidateExamCaches(['submissions:', 'exam_submissions:']);
    try {
      const current = getLocalSubmissions().filter(s => s.id !== subId);
      saveLocalSubmissions(current);
    } catch (_) {}

    try {
      const res = await fetch(`/api/submissions/${encodeURIComponent(subId)}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (e) {
      console.error('Delete submission error:', e);
      return true;
    }
  },

  async toggleExamStatus(examId: string, status?: 'active' | 'closed'): Promise<PublishedExam> {
    const cleanId = (examId || '').trim().toUpperCase();
    const res = await fetch(`/api/exams/${encodeURIComponent(cleanId)}/status`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify(status ? { status } : {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Không thể thay đổi trạng thái đề thi.');
    }
    const updated: PublishedExam = await res.json();
    try {
      const localList = await getLocalExamsAsync();
      const nextList = localList.map(e => (e.id || '').trim().toUpperCase() === cleanId ? { ...e, status: updated.status } : e);
      const matched = nextList.find(e => (e.id || '').trim().toUpperCase() === cleanId);
      if (matched) await idbPutExam(matched);
      saveLocalExams(nextList);
    } catch (_) {}
    invalidateExamCaches(['exams:']);
    broadcastExamEvent('exam:status_changed', updated);
    return updated;
  },

  async toggleArchiveExam(examId: string, isArchived?: boolean): Promise<PublishedExam> {
    const cleanId = (examId || '').trim().toUpperCase();
    const res = await fetch(`/api/exams/${encodeURIComponent(cleanId)}/archive`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ isArchived }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Không thể cập nhật trạng thái lưu trữ minh chứng.');
    }
    const updated: PublishedExam = await res.json();
    try {
      const localList = await getLocalExamsAsync();
      const nextList = localList.map(e =>
        (e.id || '').trim().toUpperCase() === cleanId
          ? { ...e, isArchived: updated.isArchived, archivedAt: updated.archivedAt, status: updated.status }
          : e
      );
      const matched = nextList.find(e => (e.id || '').trim().toUpperCase() === cleanId);
      if (matched) await idbPutExam(matched);
      saveLocalExams(nextList);
    } catch (_) {}
    invalidateExamCaches(['exams:']);
    broadcastExamEvent('exam:status_changed', updated);
    return updated;
  },

  async deleteExam(examId: string): Promise<boolean> {
    const cleanId = (examId || '').trim().toUpperCase();
    markExamDeletedLocally(cleanId);

    // Remove from local persistent storage (IndexedDB + localStorage) immediately
    try {
      await idbDeleteExam(cleanId);
      const local = (await getLocalExamsAsync()).filter(e => (e.id || '').trim().toUpperCase() !== cleanId);
      saveLocalExams(local);
      const localSubs = getLocalSubmissions().filter(s => (s.examId || '').trim().toUpperCase() !== cleanId);
      saveLocalSubmissions(localSubs);
    } catch (_) {}

    invalidateExamCaches();
    broadcastExamEvent('exam:deleted', { id: cleanId });

    try {
      const res = await fetch(`/api/exams/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok && res.status !== 404) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Không thể xóa đề thi.');
      }
      if (res.status === 404) return true;
      const data = await res.json();
      return data.success;
    } catch (e: any) {
      if (e?.message && e.message.includes('quyền')) {
        unmarkExamDeletedLocally(cleanId);
        throw e;
      }
      return true;
    }
  },

  async gradeEssay(subId: string, questionIndex: number, score: number, feedback?: string): Promise<ExamSubmission> {
    const res = await fetch(`/api/submissions/${encodeURIComponent(subId)}/grade-essay`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionIndex, score, feedback }),
    });
    if (!res.ok) {
      throw new Error('Không thể cập nhật điểm tự luận.');
    }
    invalidateExamCaches(['submissions:', 'exam_submissions:']);
    const updated: ExamSubmission = await res.json();
    try {
      const local = getLocalSubmissions().map(s => (s.id === subId ? updated : s));
      saveLocalSubmissions(local);
    } catch (_) {}
    return updated;
  },
};

