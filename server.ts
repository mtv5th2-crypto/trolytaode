import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { 
  Test, 
  TestGenerationOptions, 
  PublishedExam, 
  ExamSubmission, 
  StudentAnswers, 
  GradedResult,
  GradedMCDetail,
  GradedTFDetail,
  GradedEssayDetail,
  User,
  UserRole,
  LessonPlan5512,
  LessonPlanGenerationOptions,
  StemLessonPlan,
  StemGenerationOptions,
  StemProductIllustration,
  BilingualGlossarySheet,
  BilingualGlossaryTerm,
  BilingualGenerationOptions,
  BilingualTermCategory
} from './types.ts';
import { 
  getLessonTextbookReference, 
  randomizeTestAnswers,
  findTextbookReferenceForQuestion 
} from './data/textbookData.ts';
import { CURRICULUM_DATA } from './constants.ts';
import { 
  createStudentShuffledTest, 
  gradeStudentShuffledSubmission, 
  type StudentShuffledTest,
  cleanOptionText,
  detectCorrectOptionLetter
} from './utils/examShuffle.ts';
import { extractDocxTextWithAnnotations } from './utils/docxParser.ts';
import {
  findAppendix6CyberSecurityForLesson,
  ATM_GROUP_DESCRIPTIONS,
} from './utils/cyberSecurityAppendix6.ts';
import { buildLocalBilingualGlossary } from './utils/bilingualGlossaryFallback.ts';

// Extract CLI arguments (e.g. tsx server.ts --port 3000 --host 0.0.0.0)
const cliArgs = process.argv.slice(2);
const portFlagIndex = cliArgs.indexOf('--port');
let cliPort: number | null = null;
if (portFlagIndex !== -1 && cliArgs[portFlagIndex + 1]) {
  const p = Number(cliArgs[portFlagIndex + 1]);
  if (!isNaN(p) && p > 0) cliPort = p;
}

// Environment constraints: Dev server must run on port 3000
const PORT = cliPort || (process.env.NODE_ENV === 'production' && process.env.PORT ? Number(process.env.PORT) : 3000);
const DATA_DIR = path.join(process.cwd(), 'data');
const EXAMS_FILE = path.join(DATA_DIR, 'exams.json');
const EXAMS_BACKUP_FILE = path.join(DATA_DIR, 'exams.backup.json');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
const SUBMISSIONS_BACKUP_FILE = path.join(DATA_DIR, 'submissions.backup.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const USERS_BACKUP_FILE = path.join(DATA_DIR, 'users.backup.json');
const SEED_USERS_FILE = path.join(DATA_DIR, 'seedUsers.json');
const LESSON_PLANS_FILE = path.join(DATA_DIR, 'lesson_plans.json');
const LESSON_PLANS_BACKUP_FILE = path.join(DATA_DIR, 'lesson_plans.backup.json');
const STEM_LESSONS_FILE = path.join(DATA_DIR, 'stem_lessons.json');
const STEM_LESSONS_BACKUP_FILE = path.join(DATA_DIR, 'stem_lessons.backup.json');
const BILINGUAL_GLOSSARIES_FILE = path.join(DATA_DIR, 'bilingual_glossaries.json');
const BILINGUAL_GLOSSARIES_BACKUP_FILE = path.join(DATA_DIR, 'bilingual_glossaries.backup.json');
const DEFAULT_SHARED_APP_URL = 'https://ais-pre-xa4x2tyqdc6gyzgrlf5yht-632314829270.asia-southeast1.run.app';

// ==========================================
// FIREBASE CONFIG & CRYPTOGRAPHIC ID TOKEN VERIFICATION (NO IAM REQUIRED)
// ==========================================
interface FirebaseAppletConfig {
  projectId: string;
  appId?: string;
  apiKey?: string;
}

const FIREBASE_APPLET_CONFIG: FirebaseAppletConfig | null = (() => {
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      if (parsed && typeof parsed.projectId === 'string' && parsed.projectId !== 'remixed-project-id') {
        return parsed as FirebaseAppletConfig;
      }
    }
  } catch (err) {
    console.warn('Could not read firebase-applet-config.json:', err);
  }
  return null;
})();

const BOOTSTRAP_ADMIN_EMAIL = 'mtv5th2@gmail.com';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedFirebaseCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedFirebaseCerts && cachedFirebaseCerts.expiresAt > Date.now()) {
    return cachedFirebaseCerts.certs;
  }
  const resp = await fetch(FIREBASE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Failed to fetch Google public certificates (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 300), 21600) : 3600;
  cachedFirebaseCerts = { certs, expiresAt: Date.now() + maxAgeSec * 1000 };
  return certs;
}

interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseIdentity | null> {
  if (!FIREBASE_APPLET_CONFIG?.projectId || !idToken || typeof idToken !== 'string') return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (header?.alg !== 'RS256' || !header?.kid) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);
    const projectId = FIREBASE_APPLET_CONFIG.projectId;
    if (
      payload?.aud !== projectId ||
      payload?.iss !== `https://securetoken.google.com/${projectId}` ||
      typeof payload?.sub !== 'string' ||
      !payload.sub ||
      typeof payload?.exp !== 'number' ||
      payload.exp <= nowSec
    ) {
      return null;
    }

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const isValid = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
    if (!isValid) return null;

    return {
      uid: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      emailVerified: Boolean(payload.email_verified),
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
    };
  } catch {
    return null;
  }
}

// ==========================================
// PASSWORD HASHING (SCRYPT + PBKDF2) & SIGNED SESSION TOKENS
// ==========================================
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (FIREBASE_APPLET_CONFIG?.appId
    ? crypto
        .createHash('sha256')
        .update(`session:${FIREBASE_APPLET_CONFIG.projectId}:${FIREBASE_APPLET_CONFIG.appId}`)
        .digest('hex')
    : crypto.randomBytes(32).toString('hex'));
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function isScryptHash(value?: string): boolean {
  return typeof value === 'string' && value.startsWith('scrypt$') && value.split('$').length === 3;
}

function isPbkdf2Hash(value?: string): boolean {
  return typeof value === 'string' && value.startsWith('pbkdf2$') && value.split('$').length === 3;
}

function isSupportedPasswordHash(value?: string): boolean {
  return isScryptHash(value) || isPbkdf2Hash(value);
}

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plain: string, stored?: string): boolean {
  if (!stored || typeof plain !== 'string') return false;
  if (isScryptHash(stored)) {
    const parts = stored.split('$');
    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) return false;
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derivedBuf = crypto.scryptSync(plain, salt, expectedBuf.length);
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  }
  if (isPbkdf2Hash(stored)) {
    const parts = stored.split('$');
    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) return false;
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derivedBuf = crypto.pbkdf2Sync(plain, salt, 100000, expectedBuf.length, 'sha256');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  }
  // Legacy plaintext compatibility (migrated to scrypt on load)
  const a = Buffer.from(plain, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SessionTokenPayload {
  uid: string;
  role: UserRole;
  pwdVer: string;
  exp: number;
}

function createSessionToken(user: User): string {
  const payload: SessionTokenPayload = {
    uid: user.id,
    role: user.role,
    pwdVer: user.passwordLastChanged || '',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifySessionToken(token?: string): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionTokenPayload;
    if (!payload || !payload.uid || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(u: User): User {
  const copy: User = { ...u };
  delete copy.password;
  return copy;
}

let usersMemoryCache: User[] | null = null;
let adminRuntimePasswordOverride = false;

function getConfiguredAdminEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD || '').trim();
}

function cloneUsers(list: User[]): User[] {
  return list.map(u => ({ ...u }));
}

function buildInitialDefaultUsers(): User[] {
  const initialAdminPass = getConfiguredAdminEnvPassword() || '123';
  const initialStudentPass = (process.env.STUDENT_INITIAL_PASSWORD || '').trim() || '123';
  const defaultPassHash = hashPassword('123');
  const baseUsers: User[] = [
    {
      id: 'USR-ADMIN-01',
      username: 'admin',
      password: hashPassword(initialAdminPass),
      fullName: 'Thầy Mai Thanh Vũ',
      email: 'MTV5TH2@gmail.com',
      role: 'admin',
      subject: 'Tin học THPT (GDPT 2018)',
      phone: '0912345678',
      createdAt: '2026-09-01T08:00:00.000Z',
      lastLogin: '2026-10-29T08:00:00.000Z',
      isActive: true,
      isRoot: true,
    },
    {
      id: 'USR-TCH-160897',
      username: 'gv_nguyenvana',
      password: defaultPassHash,
      fullName: 'Thầy Nguyễn Văn A',
      email: 'nguyenvana@gmail.com',
      role: 'teacher',
      subject: 'Tin học 11',
      phone: '0987654321',
      createdAt: '2026-10-31T12:19:20.897Z',
      isActive: true,
      isRoot: false,
    },
    {
      id: 'USR-TCH-111757',
      username: 'gv_lethib',
      password: defaultPassHash,
      fullName: 'Cô Lê Thị B',
      email: 'lethib@thpt.edu.vn',
      role: 'teacher',
      subject: 'Tin học 10 (GDPT 2018)',
      phone: '0909123456',
      createdAt: '2026-10-31T12:35:11.757Z',
      isActive: true,
      isRoot: false,
    },
    {
      id: 'USR-TCH-427109',
      username: 'gv_lethimai',
      password: defaultPassHash,
      fullName: 'Cô Lê Thị Mai',
      email: 'mai.le@school.edu.vn',
      role: 'teacher',
      subject: 'Tin học THPT',
      phone: '',
      createdAt: '2026-11-01T07:50:27.109Z',
      isActive: true,
      isRoot: false,
    },
    {
      id: 'USR-TCH-457376',
      username: 'gv_nguyenhoa',
      password: defaultPassHash,
      fullName: 'Cô Nguyễn Thị Hoa',
      email: 'hoa.nguyen@thpt.edu.vn',
      role: 'teacher',
      subject: 'Tin học 11 GDPT 2018',
      phone: '',
      createdAt: '2026-11-01T07:50:57.376Z',
      isActive: true,
      isRoot: false,
    },
    {
      id: 'USR-TCH-862303',
      username: 'maithanhvu',
      password: defaultPassHash,
      fullName: 'Mai Thanh Vũ',
      email: '',
      role: 'teacher',
      subject: 'Tin học THPT (GDPT 2018)',
      phone: '',
      createdAt: '2026-11-28T01:37:42.303Z',
      isActive: true,
      isRoot: false,
    },
    {
      id: 'USR-STD-01',
      username: 'hocsinh',
      password: hashPassword(initialStudentPass),
      fullName: 'Học sinh Ôn luyện',
      email: 'hocsinh@thpt.edu.vn',
      role: 'student',
      subject: 'Tin học THPT (GDPT 2018)',
      phone: '',
      createdAt: '2026-09-01T08:00:00.000Z',
      lastLogin: '2026-10-29T08:00:00.000Z',
      isActive: true,
      isRoot: false,
    },
  ];

  const seedList = loadJsonFile<User[]>(SEED_USERS_FILE, []);
  if (Array.isArray(seedList) && seedList.length > 0) {
    for (const su of seedList) {
      if (su && su.id && su.username && !baseUsers.some(b => b.id === su.id || b.username.toLowerCase() === su.username.toLowerCase())) {
        baseUsers.push(su);
      }
    }
  }

  return baseUsers;
}

function persistUsersToDisk(list: User[]): void {
  usersMemoryCache = cloneUsers(list);
  saveJsonFile(USERS_FILE, usersMemoryCache);
  saveJsonFile(USERS_BACKUP_FILE, usersMemoryCache);
  saveJsonFile(SEED_USERS_FILE, usersMemoryCache);
}

function getSyncedUsers(): User[] {
  if (usersMemoryCache && usersMemoryCache.length > 0) {
    return cloneUsers(usersMemoryCache);
  }

  const map = new Map<string, User>();

  // 1. Load from seedUsers.json (permanent permanent seed records)
  const seedList = loadJsonFile<User[]>(SEED_USERS_FILE, []);
  if (Array.isArray(seedList)) {
    for (const u of seedList) {
      if (u && (u.id || u.username)) {
        map.set((u.id || u.username).trim().toLowerCase(), u);
      }
    }
  }

  // 2. Load from users.backup.json
  const backupList = loadJsonFile<User[]>(USERS_BACKUP_FILE, []);
  if (Array.isArray(backupList)) {
    for (const u of backupList) {
      if (u && (u.id || u.username)) {
        const key = (u.id || u.username).trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, u);
        }
      }
    }
  }

  // 3. Load from users.json
  const fileList = loadJsonFile<User[]>(USERS_FILE, []);
  if (Array.isArray(fileList)) {
    for (const u of fileList) {
      if (u && (u.id || u.username)) {
        const key = (u.id || u.username).trim().toLowerCase();
        map.set(key, u);
      }
    }
  }

  // 4. Ensure defaults & sample teachers are always present
  const defaults = buildInitialDefaultUsers();
  for (const d of defaults) {
    const key = (d.id || d.username).trim().toLowerCase();
    if (!map.has(key)) {
      map.set(key, d);
    }
  }

  let list = Array.from(map.values());

  // Automatically migrate any legacy plaintext passwords on disk to scrypt hashes
  for (const u of list) {
    if (u && u.password && !isSupportedPasswordHash(u.password)) {
      u.password = hashPassword(String(u.password).trim());
    }
  }

  // If ADMIN_PASSWORD or ADMIN_INITIAL_PASSWORD is configured in environment secrets, apply it
  const envAdminPass = getConfiguredAdminEnvPassword();
  if (envAdminPass && !adminRuntimePasswordOverride) {
    const adminUser = list.find(u => u && (u.id === 'USR-ADMIN-01' || u.username?.toLowerCase() === 'admin'));
    if (adminUser && !verifyPassword(envAdminPass, adminUser.password)) {
      adminUser.password = hashPassword(envAdminPass);
      adminUser.passwordLastChanged = new Date().toISOString();
    }
  }

  usersMemoryCache = cloneUsers(list);
  persistUsersToDisk(list); // Always ensure all storage files are fully synchronized

  return cloneUsers(usersMemoryCache);
}

function resolveAuthenticatedUser(req: express.Request): {
  user: User | null;
  errorCode?: 'NO_TOKEN' | 'INVALID_TOKEN' | 'USER_NOT_FOUND' | 'INACTIVE' | 'PASSWORD_CHANGED';
} {
  const authHeader = String(req.headers.authorization || '').trim();
  if (!authHeader.startsWith('Bearer ')) {
    return { user: null, errorCode: 'NO_TOKEN' };
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    return { user: null, errorCode: 'INVALID_TOKEN' };
  }
  const allUsers = getSyncedUsers();
  const user = allUsers.find(u => u.id === payload.uid);
  if (!user) {
    return { user: null, errorCode: 'USER_NOT_FOUND' };
  }
  if (!user.isActive) {
    return { user: null, errorCode: 'INACTIVE' };
  }
  const currentPwdVer = user.passwordLastChanged || '';
  if (payload.pwdVer !== currentPwdVer) {
    return { user: null, errorCode: 'PASSWORD_CHANGED' };
  }
  return { user };
}

// Ensure data directory and files exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadJsonFile<T>(filePath: string, defaultValue: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return defaultValue;
}

function saveJsonFile<T>(filePath: string, data: T): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(data, null, 2);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf-8');
    fs.renameSync(tmpPath, filePath);
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (fallbackErr) {
      console.error(`Fallback write failed for ${filePath}:`, fallbackErr);
      return false;
    }
  }
}

// In-memory state synchronized with filesystem
let exams: PublishedExam[] = loadJsonFile<PublishedExam[]>(EXAMS_FILE, []);
let submissions: ExamSubmission[] = loadJsonFile<ExamSubmission[]>(SUBMISSIONS_FILE, []);
let lessonPlans: LessonPlan5512[] = loadJsonFile<LessonPlan5512[]>(LESSON_PLANS_FILE, []);
const deletedExamIds = new Set<string>();
const deletedLessonPlanIds = new Set<string>();

function persistLessonPlansToDisk(list: LessonPlan5512[]): void {
  lessonPlans = list.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  saveJsonFile(LESSON_PLANS_FILE, lessonPlans);
  saveJsonFile(LESSON_PLANS_BACKUP_FILE, lessonPlans);
}

function getSyncedLessonPlans(): LessonPlan5512[] {
  let disk = loadJsonFile<LessonPlan5512[]>(LESSON_PLANS_FILE, []);
  if (!Array.isArray(disk) || disk.length === 0) {
    const backupList = loadJsonFile<LessonPlan5512[]>(LESSON_PLANS_BACKUP_FILE, []);
    if (Array.isArray(backupList) && backupList.length > 0) {
      disk = backupList;
      saveJsonFile(LESSON_PLANS_FILE, disk);
    }
  }
  const mergedMap = new Map<string, LessonPlan5512>();
  if (Array.isArray(disk)) {
    for (const lp of disk) {
      if (!lp || !lp.id) continue;
      const cleanId = lp.id.trim();
      if (deletedLessonPlanIds.has(cleanId)) continue;
      mergedMap.set(cleanId, lp);
    }
  }
  let memoryHadExtra = false;
  if (Array.isArray(lessonPlans)) {
    for (const memLp of lessonPlans) {
      if (!memLp || !memLp.id) continue;
      const cleanId = memLp.id.trim();
      if (deletedLessonPlanIds.has(cleanId)) continue;
      if (!mergedMap.has(cleanId)) {
        mergedMap.set(cleanId, memLp);
        memoryHadExtra = true;
      }
    }
  }
  lessonPlans = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  if (memoryHadExtra) {
    saveJsonFile(LESSON_PLANS_FILE, lessonPlans);
    saveJsonFile(LESSON_PLANS_BACKUP_FILE, lessonPlans);
  }
  return lessonPlans;
}

let stemLessons: StemLessonPlan[] = [];
const deletedStemLessonIds = new Set<string>();

function persistStemLessonsToDisk(list: StemLessonPlan[]): void {
  stemLessons = [...list].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  saveJsonFile(STEM_LESSONS_FILE, stemLessons);
  saveJsonFile(STEM_LESSONS_BACKUP_FILE, stemLessons);
}

function getSyncedStemLessons(): StemLessonPlan[] {
  let disk = loadJsonFile<StemLessonPlan[]>(STEM_LESSONS_FILE, []);
  if (!Array.isArray(disk) || disk.length === 0) {
    const backupList = loadJsonFile<StemLessonPlan[]>(STEM_LESSONS_BACKUP_FILE, []);
    if (Array.isArray(backupList) && backupList.length > 0) {
      disk = backupList;
      saveJsonFile(STEM_LESSONS_FILE, disk);
    }
  }
  const mergedMap = new Map<string, StemLessonPlan>();
  if (Array.isArray(disk)) {
    for (const item of disk) {
      if (!item || !item.id) continue;
      const cleanId = String(item.id).trim();
      if (deletedStemLessonIds.has(cleanId)) continue;
      mergedMap.set(cleanId, item);
    }
  }
  let memoryHadExtra = false;
  if (Array.isArray(stemLessons)) {
    for (const memItem of stemLessons) {
      if (!memItem || !memItem.id) continue;
      const cleanId = String(memItem.id).trim();
      if (deletedStemLessonIds.has(cleanId)) continue;
      if (!mergedMap.has(cleanId)) {
        mergedMap.set(cleanId, memItem);
        memoryHadExtra = true;
      }
    }
  }
  stemLessons = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  if (memoryHadExtra) {
    saveJsonFile(STEM_LESSONS_FILE, stemLessons);
    saveJsonFile(STEM_LESSONS_BACKUP_FILE, stemLessons);
  }
  return stemLessons;
}

let bilingualGlossaries: BilingualGlossarySheet[] = [];
const deletedBilingualGlossaryIds = new Set<string>();

function persistBilingualGlossariesToDisk(list: BilingualGlossarySheet[]): void {
  bilingualGlossaries = [...list].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  saveJsonFile(BILINGUAL_GLOSSARIES_FILE, bilingualGlossaries);
  saveJsonFile(BILINGUAL_GLOSSARIES_BACKUP_FILE, bilingualGlossaries);
}

function getSyncedBilingualGlossaries(): BilingualGlossarySheet[] {
  let disk = loadJsonFile<BilingualGlossarySheet[]>(BILINGUAL_GLOSSARIES_FILE, []);
  if (!Array.isArray(disk) || disk.length === 0) {
    const backupList = loadJsonFile<BilingualGlossarySheet[]>(BILINGUAL_GLOSSARIES_BACKUP_FILE, []);
    if (Array.isArray(backupList) && backupList.length > 0) {
      disk = backupList;
      saveJsonFile(BILINGUAL_GLOSSARIES_FILE, disk);
    }
  }
  const mergedMap = new Map<string, BilingualGlossarySheet>();
  if (Array.isArray(disk)) {
    for (const item of disk) {
      if (!item || !item.id) continue;
      const cleanId = String(item.id).trim();
      if (deletedBilingualGlossaryIds.has(cleanId)) continue;
      mergedMap.set(cleanId, item);
    }
  }
  let memoryHadExtra = false;
  if (Array.isArray(bilingualGlossaries)) {
    for (const memItem of bilingualGlossaries) {
      if (!memItem || !memItem.id) continue;
      const cleanId = String(memItem.id).trim();
      if (deletedBilingualGlossaryIds.has(cleanId)) continue;
      if (!mergedMap.has(cleanId)) {
        mergedMap.set(cleanId, memItem);
        memoryHadExtra = true;
      }
    }
  }
  bilingualGlossaries = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  if (memoryHadExtra) {
    saveJsonFile(BILINGUAL_GLOSSARIES_FILE, bilingualGlossaries);
    saveJsonFile(BILINGUAL_GLOSSARIES_BACKUP_FILE, bilingualGlossaries);
  }
  return bilingualGlossaries;
}

function sanitizeSvgToDataUrl(rawText: string): string | null {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText
    .replace(/```svg\s*/gi, '')
    .replace(/```xml\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const match = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];

  // Strip dangerous elements, scripts, foreignObject, and external references
  svg = svg
    .replace(/<\s*(script|foreignObject|iframe|object|embed|applet|link|meta|audio|video)\b[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|foreignObject|iframe|object|embed|applet|link|meta)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(?:"(?:javascript:|vbscript:|data:text\/html|https?:|\/\/)[^"]*"|'(?:javascript:|vbscript:|data:text\/html|https?:|\/\/)[^']*')/gi, '')
    .replace(/src\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/url\(\s*['"]?\s*(?:https?:|\/\/|javascript:|data:text\/html)[^)]*\)/gi, 'none');

  if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(svg)) {
    svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg\b/i, '<svg viewBox="0 0 960 640"');
  }

  const base64 = Buffer.from(svg, 'utf-8').toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

async function generateStemTechnicalSvg(params: {
  productName: string;
  lessonTitle: string;
  stemTheme: string;
  materials: string[];
  viewType: 'product_showcase' | 'technical_blueprint' | 'workflow_diagram';
  customPrompt?: string;
}): Promise<{ imageUrl: string; caption: string; title: string }> {
  const viewInstructions =
    params.viewType === 'product_showcase'
      ? 'Vẽ phối cảnh 3D trực quan sinh động của sản phẩm STEM hoàn thiện đặt trên mặt bàn sáng, có đổ bóng mềm, màu sắc hài hòa hiện đại, kèm 5-6 đường chỉ dẫn (callout lines) ghi chú tiếng Việt các bộ phận chính và kích thước.'
      : params.viewType === 'workflow_diagram'
      ? 'Vẽ sơ đồ khối nguyên lí hoạt động của sản phẩm STEM theo dòng chảy rõ ràng (Đầu vào -> Bộ xử lí / Cơ cấu chính -> Đầu ra / Ứng dụng thực tế) với biểu tượng minh họa trực quan và chú thích tiếng Việt dễ hiểu.'
      : 'Vẽ bản vẽ thiết kế kỹ thuật (Technical Blueprint) mặt cắt / mặt đứng sản phẩm STEM trên nền giấy kẻ ô kỹ thuật sáng màu (màu xanh lam nhạt/trắng), ghi rõ kích thước (cm/mm), vật liệu cấu tạo và 5-7 mũi tên chú thích chi tiết từng bộ phận bằng tiếng Việt.';

  const prompt = `Bạn là kỹ sư thiết kế đồ họa kỹ thuật giáo dục STEM. Hãy tạo MỘT mã SVG duy nhất, sắc nét, đẹp mắt, kích thước viewBox="0 0 960 640" minh họa trực quan cho sản phẩm STEM sau:
- Tên sản phẩm STEM: ${params.productName}
- Tên bài dạy STEM: ${params.lessonTitle}
- Chủ đề / Môn học: ${params.stemTheme}
- Vật liệu chính: ${params.materials.slice(0, 10).join(', ') || 'Vật liệu phổ thông dễ kiếm'}
- Kiểu bản vẽ yêu cầu: ${viewInstructions}
${params.customPrompt ? `- Yêu cầu bổ sung của giáo viên: ${params.customPrompt}` : ''}

QUY TẮC KỸ THUẬT BẮT BUỘC CHO SVG:
1. Chỉ trả về DUY NHẤT thẻ <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640">...</svg>, KHÔNG giải thích, KHÔNG markdown.
2. Sử dụng font-family="'Segoe UI', 'Roboto', Arial, sans-serif", chữ tiếng Việt có dấu rõ ràng, KHÔNG chồng đè chữ lên nhau, KHÔNG tràn ra ngoài khung 960x640.
3. Dùng các hình khối vector sắc nét (<rect>, <circle>, <ellipse>, <polygon>, <path>, <line>, <defs><linearGradient>), đổ bóng nhẹ, khung tiêu đề trên cùng và hộp chú thích vật liệu/nguyên lí ở góc dưới.
4. Tuyệt đối KHÔNG dùng thẻ <script>, <foreignObject>, <img>, hay đường dẫn bên ngoài.`;

  const { response } = await generateWithFallback(
    prompt,
    {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
    DEFAULT_CANDIDATE_MODELS,
    'STEM Technical SVG'
  );

  const rawText = String(response?.text || '').trim();
  const dataUrl = sanitizeSvgToDataUrl(rawText);
  if (!dataUrl) {
    throw new Error('Không thể tạo bản vẽ minh họa sản phẩm hợp lệ. Vui lòng thử lại.');
  }

  const title =
    params.viewType === 'product_showcase'
      ? `Minh họa phối cảnh sản phẩm: ${params.productName}`
      : params.viewType === 'workflow_diagram'
      ? `Sơ đồ nguyên lí hoạt động: ${params.productName}`
      : `Bản vẽ cấu tạo kỹ thuật: ${params.productName}`;

  const caption =
    params.viewType === 'product_showcase'
      ? `Hình minh họa phối cảnh và các bộ phận chính của sản phẩm "${params.productName}"`
      : params.viewType === 'workflow_diagram'
      ? `Sơ đồ nguyên lí hoạt động và quy trình vận hành sản phẩm "${params.productName}"`
      : `Bản vẽ phác họa kỹ thuật, kích thước và chú thích vật liệu của sản phẩm "${params.productName}"`;

  return { imageUrl: dataUrl, caption, title };
}

function isExamOwnerMatch(
  exam: PublishedExam,
  callerUserId: string,
  callerUsername: string,
  callerRole: string
): boolean {
  if (callerRole === 'admin') return true;
  const ownerId = (exam.createdBy || 'USR-ADMIN-01').trim();
  const ownerUsername = (exam.createdByUsername || '').trim().toLowerCase();
  const cleanCallerId = (callerUserId || '').trim();
  const cleanCallerUsername = (callerUsername || '').trim().toLowerCase();
  if (cleanCallerId && ownerId === cleanCallerId) return true;
  if (cleanCallerUsername && ownerUsername && ownerUsername === cleanCallerUsername) return true;
  return false;
}

function persistExamsToDisk(list: PublishedExam[]): void {
  exams = list.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  saveJsonFile(EXAMS_FILE, exams);
  saveJsonFile(EXAMS_BACKUP_FILE, exams);
}

function getSyncedExams(): PublishedExam[] {
  let disk = loadJsonFile<PublishedExam[]>(EXAMS_FILE, []);
  if (!Array.isArray(disk) || disk.length === 0) {
    const backupList = loadJsonFile<PublishedExam[]>(EXAMS_BACKUP_FILE, []);
    if (Array.isArray(backupList) && backupList.length > 0) {
      disk = backupList;
      saveJsonFile(EXAMS_FILE, disk);
    }
  }

  // Safe merge: never lose in-memory newly created exams if disk read lags or fails
  const mergedMap = new Map<string, PublishedExam>();
  if (Array.isArray(disk)) {
    for (const e of disk) {
      if (!e || !e.id) continue;
      const cleanId = e.id.trim().toUpperCase();
      if (deletedExamIds.has(cleanId)) continue;
      mergedMap.set(cleanId, {
        ...e,
        id: cleanId,
        isArchived: e.isArchived !== undefined ? e.isArchived : true,
        archivedAt: e.archivedAt || e.createdAt || new Date().toISOString(),
        createdBy: e.createdBy || 'USR-ADMIN-01',
        createdByName: e.createdByName || 'Thầy Mai Thanh Vũ',
        createdByUsername: e.createdByUsername || 'admin',
      });
    }
  }

  let memoryHadExtra = false;
  if (Array.isArray(exams)) {
    for (const memExam of exams) {
      if (!memExam || !memExam.id) continue;
      const cleanId = memExam.id.trim().toUpperCase();
      if (deletedExamIds.has(cleanId)) continue;
      const diskExam = mergedMap.get(cleanId);
      if (!diskExam) {
        mergedMap.set(cleanId, { ...memExam, id: cleanId });
        memoryHadExtra = true;
      } else {
        const memUpdated = new Date((memExam as any).updatedAt || memExam.createdAt || 0).getTime();
        const diskUpdated = new Date((diskExam as any).updatedAt || diskExam.createdAt || 0).getTime();
        if (memUpdated > diskUpdated) {
          mergedMap.set(cleanId, { ...diskExam, ...memExam, id: cleanId });
          memoryHadExtra = true;
        }
      }
    }
  }

  exams = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  if (memoryHadExtra) {
    saveJsonFile(EXAMS_FILE, exams);
    saveJsonFile(EXAMS_BACKUP_FILE, exams);
  }

  return exams;
}

function getSyncedSubmissions(): ExamSubmission[] {
  let disk = loadJsonFile<ExamSubmission[]>(SUBMISSIONS_FILE, []);
  if (!Array.isArray(disk) || disk.length === 0) {
    const backupList = loadJsonFile<ExamSubmission[]>(SUBMISSIONS_BACKUP_FILE, []);
    if (Array.isArray(backupList) && backupList.length > 0) {
      disk = backupList;
      saveJsonFile(SUBMISSIONS_FILE, disk);
    }
  }
  submissions = (Array.isArray(disk) ? disk : []).sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
  return submissions;
}

function saveSyncedSubmissions(list: ExamSubmission[]): void {
  submissions = list.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
  saveJsonFile(SUBMISSIONS_FILE, submissions);
  saveJsonFile(SUBMISSIONS_BACKUP_FILE, submissions);

  // Also keep submissionsCount in exams synchronized on disk
  try {
    const allExams = getSyncedExams();
    let changed = false;
    for (const e of allExams) {
      const eId = (e.id || '').trim().toUpperCase();
      const count = submissions.filter(s => (s.examId || '').trim().toUpperCase() === eId).length;
      if (e.submissionsCount !== count) {
        e.submissionsCount = count;
        changed = true;
      }
    }
    if (changed) {
      exams = allExams;
      saveJsonFile(EXAMS_FILE, exams);
      saveJsonFile(EXAMS_BACKUP_FILE, exams);
    }
  } catch (_) {}
}

function normalizeChoice(val: any, options?: { A?: string; B?: string; C?: string; D?: string }): string {
  if (val === undefined || val === null) return '';
  return detectCorrectOptionLetter(val, options);
}

function normalizeBool(val: any): boolean | null {
  if (val === true || val === 1 || val === '1' || val === 'true' || val === 'True' || val === 'TRUE' || val === 'Đúng' || val === 'đúng' || val === 'T') {
    return true;
  }
  if (val === false || val === 0 || val === '0' || val === 'false' || val === 'False' || val === 'FALSE' || val === 'Sai' || val === 'sai' || val === 'F') {
    return false;
  }
  return null;
}

// Helper to calculate standard grading
function gradeExam(test: Test, answers: StudentAnswers): GradedResult {
  const mcList = test.multipleChoiceQuestions || [];
  const tfList = test.trueFalseQuestions || [];
  const essayList = test.essayQuestions || [];

  const mcTotal = mcList.length;
  const tfTotal = tfList.length;
  const tfStatementsTotal = tfList.reduce((acc, q) => acc + (q.statements?.length || 0), 0);
  const essayTotal = essayList.length;

  // Grade Multiple Choice
  let mcCorrectCount = 0;
  const mcDetails: GradedMCDetail[] = mcList.map((q, idx) => {
    let rawStudent = answers.mc?.[idx] ?? (answers.mc as any)?.[String(idx)];
    if (rawStudent === undefined) {
      if (answers.mc?.[idx + 1] !== undefined || (answers.mc as any)?.[String(idx + 1)] !== undefined) {
        if (answers.mc?.[0] === undefined && (answers.mc as any)?.['0'] === undefined) {
          rawStudent = answers.mc?.[idx + 1] ?? (answers.mc as any)?.[String(idx + 1)];
        }
      }
    }

    const cleanOptions = {
      A: cleanOptionText(q.options?.A || ''),
      B: cleanOptionText(q.options?.B || ''),
      C: cleanOptionText(q.options?.C || ''),
      D: cleanOptionText(q.options?.D || ''),
    };

    const hasChoice = rawStudent !== undefined && rawStudent !== null && String(rawStudent).trim() !== '';
    const studentChoice = hasChoice ? normalizeChoice(rawStudent, cleanOptions) : undefined;
    const correctChoice = detectCorrectOptionLetter(q.answer, cleanOptions, q.correctAnswerText);
    const masterCorrectText = (q.correctAnswerText || cleanOptions[correctChoice] || '').trim().toLowerCase();

    let isCorrect = !!studentChoice && studentChoice === correctChoice;
    if (!isCorrect && studentChoice && masterCorrectText) {
      const studentText = (cleanOptions[studentChoice as 'A'|'B'|'C'|'D'] || '').trim().toLowerCase();
      if (studentText && studentText === masterCorrectText) {
        isCorrect = true;
      }
    }
    if (isCorrect) mcCorrectCount++;

    return {
      questionIndex: idx,
      questionText: q.question,
      options: q.options,
      studentChoice,
      correctChoice,
      isCorrect,
      score: isCorrect ? 1 : 0,
      explanation: q.explanation || (q as any).explanation || undefined,
      imageUrl: q.imageUrl,
      imagePosition: q.imagePosition,
      optionImages: q.optionImages,
    };
  });

  // Grade True/False (GDPT 2018 standard with 0.1, 0.25, 0.5, 1.0 or proportional)
  let tfCorrectStatementsCount = 0;
  let tfRawScore = 0;
  const tfDetails: GradedTFDetail[] = tfList.map((q, qIdx) => {
    let correctInQuestion = 0;
    const statements = (q.statements || []).map((s, sIdx) => {
      const studentVal = normalizeBool(answers.tf?.[qIdx]?.[sIdx]);
      const correctVal = normalizeBool(s.answer);
      const isCorrect = studentVal !== null && correctVal !== null && studentVal === correctVal;
      if (isCorrect) {
        correctInQuestion++;
        tfCorrectStatementsCount++;
      }
      return {
        statementIndex: sIdx,
        statementText: s.statement,
        studentChoice: studentVal,
        correctChoice: correctVal,
        isCorrect,
        explanation: s.explanation || (s as any).explanation || undefined,
      };
    });

    // GDPT 2018 rubric per question:
    // 1 statement correct: 0.1 pts
    // 2 statements correct: 0.25 pts
    // 3 statements correct: 0.5 pts
    // 4 statements correct: 1.0 pts
    let qScore = 0;
    if (correctInQuestion === 1) qScore = 0.1;
    else if (correctInQuestion === 2) qScore = 0.25;
    else if (correctInQuestion === 3) qScore = 0.5;
    else if (correctInQuestion >= 4) qScore = 1.0;
    tfRawScore += qScore;

    return {
      questionIndex: qIdx,
      scenario: q.scenario,
      statements,
      correctStatementsCount: correctInQuestion,
      totalStatements: statements.length,
      score: qScore,
      explanation: q.explanation || (q as any).explanation || undefined,
    };
  });

  // Grade Essay (record student answers; default 0 until teacher grades)
  const essayDetails: GradedEssayDetail[] = essayList.map((q, idx) => {
    const studentAns = answers.essay?.[idx] || '';
    return {
      questionIndex: idx,
      questionText: q.question,
      studentAnswer: studentAns,
      suggestedAnswer: q.suggestedAnswer,
      score: 0,
    };
  });

  // Compute 10-point scale
  // Weights based on composition:
  // If only MC: MC is 10 pts
  // If MC + TF: MC is 6 pts, TF is 4 pts (or proportional if counts differ)
  // If MC + TF + Essay: MC is 4 pts, TF is 3 pts, Essay is 3 pts
  let mcMaxScore = 0;
  let tfMaxScore = 0;
  let essayMaxScore = 0;

  if (mcTotal > 0 && tfTotal === 0 && essayTotal === 0) {
    mcMaxScore = 10;
  } else if (mcTotal === 0 && tfTotal > 0 && essayTotal === 0) {
    tfMaxScore = 10;
  } else if (mcTotal > 0 && tfTotal > 0 && essayTotal === 0) {
    mcMaxScore = 6;
    tfMaxScore = 4;
  } else if (mcTotal > 0 && tfTotal === 0 && essayTotal > 0) {
    mcMaxScore = 7;
    essayMaxScore = 3;
  } else if (mcTotal === 0 && tfTotal > 0 && essayTotal > 0) {
    tfMaxScore = 6;
    essayMaxScore = 4;
  } else if (mcTotal > 0 && tfTotal > 0 && essayTotal > 0) {
    mcMaxScore = 4.5;
    tfMaxScore = 3.5;
    essayMaxScore = 2.0;
  } else {
    mcMaxScore = 10;
  }

  const mcScore = mcTotal > 0 ? (mcCorrectCount / mcTotal) * mcMaxScore : 0;
  
  // Calculate TF score: if standard 4 questions, raw score is 0..4.0
  let tfScore = 0;
  if (tfTotal > 0) {
    if (tfTotal === 4 && tfMaxScore === 4) {
      tfScore = tfRawScore;
    } else {
      tfScore = (tfRawScore / tfTotal) * tfMaxScore;
    }
  }

  const essayScore = 0; // pending teacher grading

  // Update detail scores proportionally
  const mcUnitScore = mcTotal > 0 ? mcMaxScore / mcTotal : 0;
  mcDetails.forEach(d => {
    d.score = d.isCorrect ? Number(mcUnitScore.toFixed(2)) : 0;
  });

  const totalScore = Number(Math.min(10, mcScore + tfScore + essayScore).toFixed(1));

  return {
    totalScore,
    maxScore: 10,
    mcScore: Number(mcScore.toFixed(1)),
    mcMaxScore,
    mcCorrectCount,
    mcTotalCount: mcTotal,
    tfScore: Number(tfScore.toFixed(2)),
    tfMaxScore,
    tfCorrectCount: tfCorrectStatementsCount,
    tfTotalCount: tfStatementsTotal,
    essayScore: 0,
    essayMaxScore,
    essayCount: essayTotal,
    mcDetails,
    tfDetails,
    essayDetails,
  };
}

// Generate unique clean Exam ID
function generateExamId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Gemini AI Setup for Server-Side Generation
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const DEFAULT_CANDIDATE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const modelQuotaCooldownUntil = new Map<string, number>();

function getQuotaCooldownMs(err: any): number | null {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  const isQuotaError = status === 429 || /RESOURCE_EXHAUSTED|QuotaFailure|quota/i.test(msg);
  if (!isQuotaError) return null;

  const isHardOrDaily = /PerDay|GenerateRequestsPerDay|limit:\s*0\b|free_tier_requests/i.test(msg);
  const retryDelayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  const retryTextMatch = msg.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
  let retrySeconds = 0;
  if (retryDelayMatch) {
    retrySeconds = Number(retryDelayMatch[1] || 0);
  } else if (retryTextMatch) {
    const hours = Number(retryTextMatch[1] || 0);
    const mins = Number(retryTextMatch[2] || 0);
    const secs = Number(retryTextMatch[3] || 0);
    retrySeconds = hours * 3600 + mins * 60 + secs;
  }

  if (isHardOrDaily || retrySeconds > 60) {
    // Cooldown between 10 and 30 minutes so we immediately use fallback models without spamming 429s
    const cooldownSec = Math.min(Math.max(retrySeconds || 1800, 600), 1800);
    return cooldownSec * 1000;
  }

  return null;
}

function isTransientGeminiError(err: any): boolean {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || err || '');
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) return true;
  return /RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|429|503|overloaded|rate.?limit/i.test(msg);
}

function formatGeminiErrorForUser(err: any, fallbackPrefix: string): { statusCode: number; message: string } {
  const rawMsg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit|429/i.test(rawMsg)) {
    return {
      statusCode: 429,
      message: `${fallbackPrefix}: Các mô hình AI miễn phí đã chạm giới hạn lượt gọi trong ngày (429). Vui lòng đợi hạn mức đặt lại hoặc nâng cấp khóa Gemini API có bật thanh toán trong Settings > Secrets.`,
    };
  }
  if (status === 503 || /UNAVAILABLE|high demand|overloaded|503/i.test(rawMsg)) {
    return {
      statusCode: 503,
      message: `${fallbackPrefix}: Máy chủ AI đang có lượng truy cập cao tạm thời (503). Hệ thống đã tự thử chuyển mô hình dự phòng, vui lòng nhấn thử lại sau vài giây.`,
    };
  }
  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID|API key not valid/i.test(rawMsg)) {
    return {
      statusCode: 403,
      message: `${fallbackPrefix}: Khóa Gemini API không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra khóa API trong Settings > Secrets.`,
    };
  }
  if (status === 404 || /NOT_FOUND|is not found/i.test(rawMsg)) {
    return {
      statusCode: 502,
      message: `${fallbackPrefix}: Mô hình AI tạm thời không khả dụng. Vui lòng thử lại sau ít giây.`,
    };
  }
  const cleanMsg = rawMsg.length > 260 ? rawMsg.slice(0, 260) + '…' : rawMsg;
  return {
    statusCode: 500,
    message: `${fallbackPrefix}${cleanMsg ? `: ${cleanMsg}` : '.'}`,
  };
}

async function generateWithFallback(
  contents: any,
  config: Record<string, any> = {},
  candidateModels: readonly string[] = DEFAULT_CANDIDATE_MODELS,
  logContext = 'Gemini'
): Promise<{ response: any; modelName: string }> {
  const now = Date.now();
  const activeModels = candidateModels.filter((m) => (modelQuotaCooldownUntil.get(m) || 0) <= now);
  const orderedModels =
    activeModels.length > 0
      ? activeModels
      : [...candidateModels].sort(
          (a, b) => (modelQuotaCooldownUntil.get(a) || 0) - (modelQuotaCooldownUntil.get(b) || 0)
        );

  let lastError: any = null;
  for (let mIdx = 0; mIdx < orderedModels.length; mIdx++) {
    const modelName = orderedModels[mIdx];
    const hasMoreFallbacks = mIdx < orderedModels.length - 1;
    const isGemini4 = modelName.startsWith('gemini-4-');
    const cleanConfig: Record<string, any> = { ...config };
    if (isGemini4) {
      delete cleanConfig.temperature;
      delete cleanConfig.topP;
      delete cleanConfig.topK;
      delete cleanConfig.candidateCount;
      if (!cleanConfig.thinkingConfig) {
        cleanConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
    } else {
      // Non-Gemini-4 lite fallback models may reject Gemini-4 ThinkingLevel configs
      delete cleanConfig.thinkingConfig;
    }

    const maxAttempts = hasMoreFallbacks ? 2 : 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: Object.keys(cleanConfig).length > 0 ? cleanConfig : undefined,
        });
        return { response, modelName };
      } catch (modelErr: any) {
        lastError = modelErr;
        const rawErrMsg = String(modelErr?.message || modelErr || '');
        const errStatus = Number(modelErr?.status || modelErr?.code || 0);
        const isHighDemand503 = errStatus === 503 || /UNAVAILABLE|high demand|overloaded|503/i.test(rawErrMsg);

        const cooldownMs = getQuotaCooldownMs(modelErr);
        if (cooldownMs !== null) {
          modelQuotaCooldownUntil.set(modelName, Date.now() + cooldownMs);
          if (hasMoreFallbacks) {
            console.info(
              `[${logContext}] Model ${modelName} quota exhausted; switching immediately to fallback model (cooldown ${Math.round(cooldownMs / 60000)}m).`
            );
          }
          break;
        }
        if (isHighDemand503 && hasMoreFallbacks) {
          // Put overloaded model on brief 45s cooldown and immediately route to healthy fallback model
          modelQuotaCooldownUntil.set(modelName, Date.now() + 45_000);
          console.info(
            `[${logContext}] Model ${modelName} returned 503 UNAVAILABLE (high demand); switching immediately to fallback model.`
          );
          break;
        }
        if (attempt < maxAttempts && isTransientGeminiError(modelErr)) {
          const jitter = Math.floor(Math.random() * 400);
          await new Promise(resolve => setTimeout(resolve, 1100 * attempt + jitter));
          continue;
        }
        if (hasMoreFallbacks) {
          console.info(`[${logContext}] Model ${modelName} failed; trying fallback model.`);
        }
        break;
      }
    }
  }
  throw lastError || new Error('Không thể nhận phản hồi từ các mô hình AI.');
}

const testSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Tiêu đề đầy đủ của bài kiểm tra, ví dụ: "ĐỀ KIỂM TRA HỌC KỲ I - MÔN TIN HỌC LỚP 10"',
    },
    duration: {
      type: Type.INTEGER,
      description: 'Thời gian làm bài (đơn vị: phút)',
    },
    multipleChoiceQuestions: {
      type: Type.ARRAY,
      description: 'Danh sách các câu hỏi trắc nghiệm.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING, description: 'Nội dung câu hỏi trắc nghiệm.' },
          options: {
            type: Type.OBJECT,
            properties: {
              A: { type: Type.STRING, description: 'Phương án A (độ dài kí tự tương đương B, C, D)' },
              B: { type: Type.STRING, description: 'Phương án B (độ dài kí tự tương đương A, C, D)' },
              C: { type: Type.STRING, description: 'Phương án C (độ dài kí tự tương đương A, B, D)' },
              D: { type: Type.STRING, description: 'Phương án D (độ dài kí tự tương đương A, B, C)' },
            },
            required: ['A', 'B', 'C', 'D'],
          },
          answer: {
            type: Type.STRING,
            description: 'Đáp án đúng (phân bổ ngẫu nhiên hoặc bóc tách từ gạch chân/tô màu: một trong các chữ cái A, B, C, hoặc D).',
          },
          correctAnswerText: {
            type: Type.STRING,
            description: 'Nội dung văn bản thuần túy của phương án đúng được gạch chân hoặc tô màu trong tài liệu.',
          },
          explanation: {
            type: Type.STRING,
            description: 'Giải thích chi tiết, rõ ràng tại sao đáp án này là đúng dựa theo kiến thức SGK Tin học GDPT 2018.',
          },
          textbookPage: {
            type: Type.STRING,
            description: 'Vị trí trang trong SGK Tin học, ví dụ: "Trang 42 - 47, SGK Tin học 12 (Bộ Kết nối tri thức)"',
          },
          imageUrl: {
            type: Type.STRING,
            description: 'Mã hoặc URL hình ảnh của ĐỀ BÀI (ví dụ: IMG_1, IMG_2 từ thẻ [HÌNH_ẢNH_ĐỀ_BÀI: IMG_X] hoặc data URI).',
          },
          imagePosition: {
            type: Type.STRING,
            description: 'Xác định vị trí hình ảnh: "question" (ảnh thuộc về đề bài), "options" (ảnh là các phương án trả lời), hoặc "none".',
          },
          optionImages: {
            type: Type.OBJECT,
            description: 'Hình ảnh tương ứng của 4 phương án nếu bản thân phương án là hình ảnh (lấy từ các thẻ [HÌNH_ẢNH_PHƯƠNG_ÁN_A: IMG_X]...).',
            properties: {
              A: { type: Type.STRING, description: 'Mã ảnh hoặc URL cho phương án A' },
              B: { type: Type.STRING, description: 'Mã ảnh hoặc URL cho phương án B' },
              C: { type: Type.STRING, description: 'Mã ảnh hoặc URL cho phương án C' },
              D: { type: Type.STRING, description: 'Mã ảnh hoặc URL cho phương án D' },
            },
          },
          imageCaption: {
            type: Type.STRING,
            description: 'Chú thích hoặc tên hình vẽ minh họa nếu có.',
          },
          passageText: {
            type: Type.STRING,
            description: 'Nội dung đoạn văn đọc hiểu, bài điền từ cloze test, nội dung tờ rơi quảng cáo (flyer), tờ gấp (leaflet), thông báo (announcement) dùng chung cho một nhóm câu hỏi.',
          },
          passageTitle: {
            type: Type.STRING,
            description: 'Tiêu đề bài đọc hoặc tờ rơi nếu có (ví dụ: "PRESERVING LOCAL CRAFTS", "TEEN SUMMER VOLUNTEERING CAMP").',
          },
          passageInstruction: {
            type: Type.STRING,
            description: 'Chỉ dẫn cho nhóm câu hỏi (ví dụ: "Read the following advertisement/school announcement and mark the letter A, B, C, or D...", "Read the following passage and mark the letter A, B, C, or D...").',
          },
          groupId: {
            type: Type.STRING,
            description: 'Mã định danh nhóm bài đọc (ví dụ: "group_cloze_1", "group_reading_1", "group_reading_2").',
          },
          groupType: {
            type: Type.STRING,
            description: 'Loại nhóm: "cloze" (bài đọc điền khuyết), "reading" (bài đọc hiểu), "flyer" (tờ rơi/thông báo), hoặc "arrangement" (sắp xếp hội thoại/đoạn văn).',
          },
          keepQuestionOrder: {
            type: Type.BOOLEAN,
            description: 'True nếu các câu hỏi trong nhóm phải giữ nguyên thứ tự số (ví dụ các câu điền khuyết gắn liền với ô trống 6, 7, 8... trong bài đọc), chỉ đảo 4 phương án A, B, C, D.',
          },
        },
        required: ['question', 'options', 'answer'],
      },
    },
    trueFalseQuestions: {
      type: Type.ARRAY,
      description: 'Danh sách các câu hỏi dạng Đúng/Sai. Mỗi câu hỏi BẮT BUỘC gồm 1 tình huống thực tiễn cụ thể trước rồi mới đưa ra 4 nhận định đánh giá tình huống đó.',
      items: {
        type: Type.OBJECT,
        properties: {
          scenario: {
            type: Type.STRING,
            description: 'Tình huống thực tiễn CỤ THỂ, CHI TIẾT (tối thiểu 2-4 câu văn: nêu rõ nhân vật/đối tượng cụ thể như bạn An, nhóm học sinh lớp 11A, quản trị viên, thư viện...; hoàn cảnh/bài toán thực tế đang gặp; dữ liệu, thông số kỹ thuật, lược đồ bảng CSDL hoặc đoạn mã nguồn cụ thể; và kết thúc bằng câu dẫn như "Từ tình huống trên, có các nhận định sau:"). TUYỆT ĐỐI KHÔNG viết câu dẫn cụt ngủn hay chung chung kiểu "Xét tính đúng sai của các phát biểu sau".',
          },
          imageUrl: { type: Type.STRING, description: 'Hình ảnh hoặc sơ đồ minh họa cho tình huống nếu có.' },
          imageCaption: { type: Type.STRING, description: 'Chú thích hình ảnh tình huống nếu có.' },
          statements: {
            type: Type.ARRAY,
            description: 'Danh sách gồm chính xác 4 nhận định đánh giá trực tiếp tình huống cụ thể đã nêu ở trên.',
            items: {
              type: Type.OBJECT,
              properties: {
                statement: {
                  type: Type.STRING,
                  description: 'Nội dung nhận định gắn trực tiếp với nhân vật, dữ liệu, đoạn mã hoặc sự việc trong tình huống (scenario) để học sinh xác định Đúng hoặc Sai.',
                },
                answer: { type: Type.BOOLEAN, description: 'Đáp án cho nhận định (true cho Đúng, false cho Sai).' },
                explanation: { type: Type.STRING, description: 'Giải thích ngắn gọn tại sao nhận định này là Đúng hoặc Sai.' },
                textbookPage: { type: Type.STRING, description: 'Vị trí trang trong SGK Tin học chứa kiến thức nhận định này.' },
              },
              required: ['statement', 'answer'],
            },
          },
        },
        required: ['scenario', 'statements'],
      },
    },
    essayQuestions: {
      type: Type.ARRAY,
      description: 'Danh sách các câu hỏi tự luận.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING, description: 'Nội dung câu hỏi tự luận.' },
          suggestedAnswer: { type: Type.STRING, description: 'Gợi ý đáp án hoặc thang điểm chi tiết cho câu hỏi tự luận.' },
          imageUrl: { type: Type.STRING, description: 'Hình ảnh minh họa đề bài tự luận nếu có.' },
          imageCaption: { type: Type.STRING, description: 'Chú thích hình ảnh tự luận nếu có.' },
        },
        required: ['question', 'suggestedAnswer'],
      },
    },
    subject: {
      type: Type.STRING,
      description: 'Môn học của đề kiểm tra (ví dụ: "Tin học").',
    },
  },
  required: ['title', 'duration', 'multipleChoiceQuestions', 'trueFalseQuestions', 'essayQuestions'],
};

async function startServer() {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        try {
          const parsed = new URL(origin);
          const host = parsed.hostname.toLowerCase();
          if (
            host === 'localhost' ||
            host === '127.0.0.1' ||
            host.endsWith('.run.app') ||
            host.endsWith('.google.com')
          ) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        return callback(null, false);
      },
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Cache-Control',
        'Pragma',
        'x-user-id',
        'x-user-role',
        'x-user-name',
        'x-user-username',
      ],
    })
  );
  app.use(express.json({ limit: '50mb' }));

  // Disable HTTP caching for all API responses so dashboard and student views are always 100% fresh
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const ensureScenarioTransition = (rawScenario: string): string => {
    const clean = String(rawScenario || '').trim();
    if (!clean) return clean;
    if (/(?:nhận định|nhận xét|phát biểu|ý kiến)\s*(?:dưới đây|sau đây|như sau|sau)?\s*:?\s*$/i.test(clean)) {
      return clean.endsWith(':') ? clean : `${clean}:`;
    }
    const base = /[.!?]$/.test(clean) ? clean : `${clean}.`;
    return `${base} Từ tình huống trên, có các nhận định sau:`;
  };

  const isWeakTrueFalseScenario = (rawScenario: string): boolean => {
    const text = String(rawScenario || '').trim();
    if (!text) return true;
    const hasRichBlock =
      /```|<[a-zA-Z]+[^>]*>|\bdef\s+[a-zA-Z_]|SELECT\s+.+FROM|\([a-zA-Z0-9_]+,\s*[a-zA-Z0-9_]+/i.test(text);
    const bodyWithoutTransition = text
      .replace(/(?:từ tình huống trên|khi tìm hiểu tình huống trên|dựa vào[\s\S]{0,60})?,?\s*(?:hãy\s+)?(?:xét|xác định|có|dưới đây là|sau đây là)[\s\S]{0,80}(?:nhận định|nhận xét|phát biểu|ý kiến)[\s\S]*$/i, '')
      .trim();
    const sentenceCount = bodyWithoutTransition
      .split(/[.!?;\n]+/)
      .map(s => s.trim())
      .filter(s => s.length > 10).length;

    if (!hasRichBlock && bodyWithoutTransition.length < 110) return true;
    if (!hasRichBlock && sentenceCount < 2 && bodyWithoutTransition.length < 150) return true;
    if (
      /^(?:xét|hãy\s+(?:xét|xác định|chọn)|cho\s+(?:các|những|4|bốn)?\s*(?:nhận định|phát biểu|ý kiến)|dưới đây là|sau đây là|trong bài\s*(?:học)?|về\s+kiến thức)/i.test(
        text
      ) &&
      !hasRichBlock
    ) {
      return true;
    }
    return false;
  };

  const upgradeWeakTrueFalseScenarios = async (
    tfList: any[],
    subjectContext: string,
    preferredModel?: string
  ): Promise<any[]> => {
    if (!Array.isArray(tfList) || tfList.length === 0) return [];
    const weakIndices: number[] = [];
    tfList.forEach((tf, idx) => {
      if (isWeakTrueFalseScenario(tf?.scenario)) {
        weakIndices.push(idx);
      }
    });

    if (weakIndices.length === 0) {
      return tfList.map(tf => ({
        ...tf,
        scenario: ensureScenarioTransition(tf.scenario),
      }));
    }

    try {
      const itemsToUpgrade = weakIndices.map(idx => ({
        index: idx,
        currentScenario: tfList[idx]?.scenario || '',
        statements: (tfList[idx]?.statements || []).map((s: any) => ({
          statement: s?.statement || '',
          answer: Boolean(s?.answer),
        })),
      }));

      const upgradePrompt = `Bạn là chuyên gia khảo thí môn ${subjectContext} (GDPT 2018).
Các câu hỏi Đúng/Sai dưới đây đang thiếu TÌNH HUỐNG THỰC TIỄN CỤ THỂ ở phần dẫn (chỉ viết chung chung hoặc quá ngắn).
Nhiệm vụ: Viết lại phần "scenario" (và điều chỉnh nhẹ văn phong câu nhận định "statements" nếu cần để gắn chặt với tình huống nhưng GIỮ NGUYÊN tính Đúng/Sai "answer" và nội dung kiến thức cốt lõi) cho từng câu:
- "scenario" BẮT BUỘC phải là một tình huống cụ thể dài 2-4 câu: có chủ thể/nhân vật cụ thể (ví dụ: bạn An, nhóm học sinh lớp 11A, thư viện trường, quản trị viên web...), nhiệm vụ/sự việc thực tế đang giải quyết, kèm dữ liệu/thông số/lược đồ/đoạn mã cụ thể làm căn cứ, rồi kết thúc bằng câu dẫn tự nhiên như "Từ tình huống trên, có các nhận định sau:".
- 4 nhận định (a, b, c, d) phải trực tiếp phân tích hoặc đánh giá tình huống vừa nêu ở trên.

DỮ LIỆU CẦN NÂNG CẤP:
${JSON.stringify(itemsToUpgrade, null, 2)}

Trả về JSON theo schema.`;

      const modelsOrder = preferredModel
        ? [preferredModel, ...DEFAULT_CANDIDATE_MODELS.filter(m => m !== preferredModel)]
        : DEFAULT_CANDIDATE_MODELS;

      const { response } = await generateWithFallback(
        upgradePrompt,
        {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                index: { type: Type.INTEGER },
                scenario: { type: Type.STRING },
                statements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['index', 'scenario'],
            },
          },
          temperature: 0.25,
        },
        modelsOrder,
        'UpgradeTFScenarios'
      );

      const upgraded = JSON.parse((response.text || '[]').trim());
      if (Array.isArray(upgraded)) {
        for (const up of upgraded) {
          const idx = Number(up?.index);
          if (Number.isInteger(idx) && tfList[idx] && String(up?.scenario || '').trim().length > 60) {
            tfList[idx].scenario = ensureScenarioTransition(String(up.scenario).trim());
            if (Array.isArray(up.statements) && Array.isArray(tfList[idx].statements)) {
              tfList[idx].statements = tfList[idx].statements.map((st: any, sIdx: number) => ({
                ...st,
                statement: String(up.statements[sIdx] || '').trim() || st.statement,
              }));
            }
          }
        }
      }
    } catch (upgradeErr) {
      console.warn('[UpgradeTFScenarios] Skipping optional scenario upgrade:', upgradeErr);
    }

    return tfList.map(tf => ({
      ...tf,
      scenario: ensureScenarioTransition(tf?.scenario || ''),
    }));
  };

  // AI Test Generation
  app.post('/api/generate-test', async (req, res) => {
    try {
      const options: TestGenerationOptions = req.body;
      if (!options || !options.contentBlocks || options.contentBlocks.length === 0) {
        return res.status(400).json({ error: 'Vui lòng thêm ít nhất một nội dung vào đề.' });
      }

      const resolvedBlockRefs = options.contentBlocks.map((block) => {
        const textbookRef = getLessonTextbookReference(block.grade, block.topic, block.chapter);
        const effectiveCoreSummary =
          block.coreSummary && block.coreSummary.trim().length > 0
            ? block.coreSummary.trim()
            : textbookRef.keyFacts;
        const effectiveCoreConcepts =
          Array.isArray(block.coreConcepts) && block.coreConcepts.length > 0
            ? block.coreConcepts
            : textbookRef.coreConcepts;
        const effectiveRequirement =
          block.requirementSummary && block.requirementSummary.trim().length > 0
            ? block.requirementSummary.trim()
            : '';
        return {
          block,
          textbookRef,
          effectiveCoreSummary,
          effectiveCoreConcepts,
          effectiveRequirement,
        };
      });

      const contentBlocksPrompt = resolvedBlockRefs.map(({ block, textbookRef, effectiveCoreSummary, effectiveCoreConcepts, effectiveRequirement }, index) => {
        const totalMC = block.numMultipleChoice.knowledge + block.numMultipleChoice.comprehension + block.numMultipleChoice.application;
        const totalEssay = block.numEssay.knowledge + block.numEssay.comprehension + block.numEssay.application;

        return `
---
**PHẦN ${index + 1}: PHẠM VI KIẾN THỨC CỐT LÕI DUY NHẤT ĐƯỢC PHÉP HỎI:**
- **Khối lớp:** ${block.grade}
- **Chủ đề:** ${block.topic}
- **Bài học cụ thể:** ${block.chapter}
- **TỆP SÁCH GIÁO KHOA ĐÍNH KÈM:** "${textbookRef.textbookFile}" (${textbookRef.textbookTitle} - ${textbookRef.pageRange})
- **KIẾN THỨC CỐT LÕI TRONG BÀI CỦA SGK (CHỈ ĐƯỢC RA CÂU HỎI TỪ CÁC Ý NÀY):**
${effectiveCoreSummary}
- **Khái niệm trọng tâm trong bài:** ${effectiveCoreConcepts.join(', ')}${effectiveRequirement ? `\n- **Yêu cầu cần đạt (YCCĐ) của bài:** ${effectiveRequirement}` : ''}
- **Số lượng câu hỏi yêu cầu cho phần này:**
  * Trắc nghiệm (Tổng: ${totalMC} câu): ${block.numMultipleChoice.knowledge} Biết, ${block.numMultipleChoice.comprehension} Hiểu, ${block.numMultipleChoice.application} Vận dụng.
  * Đúng/Sai (Tổng: ${block.numTrueFalse} tình huống): Mỗi tình huống có đúng 4 nhận định (true/false).
  * Tự luận (Tổng: ${totalEssay} câu): ${block.numEssay.knowledge} Biết, ${block.numEssay.comprehension} Hiểu, ${block.numEssay.application} Vận dụng.
---`;
      }).join('\n');

      const grandTotals = options.contentBlocks.reduce(
        (acc, b) => {
          acc.mcKnow += b.numMultipleChoice?.knowledge || 0;
          acc.mcComp += b.numMultipleChoice?.comprehension || 0;
          acc.mcApp += b.numMultipleChoice?.application || 0;
          acc.tf += b.numTrueFalse || 0;
          acc.essayKnow += b.numEssay?.knowledge || 0;
          acc.essayComp += b.numEssay?.comprehension || 0;
          acc.essayApp += b.numEssay?.application || 0;
          return acc;
        },
        { mcKnow: 0, mcComp: 0, mcApp: 0, tf: 0, essayKnow: 0, essayComp: 0, essayApp: 0 }
      );
      const totalAllMC = grandTotals.mcKnow + grandTotals.mcComp + grandTotals.mcApp;
      const totalAllEssay = grandTotals.essayKnow + grandTotals.essayComp + grandTotals.essayApp;

      const prompt = `
Hãy đóng vai một chuyên gia ra đề kiểm tra môn Tin học THPT tại Việt Nam.
Nhiệm vụ của bạn là tạo ra bộ câu hỏi kiểm tra/ôn tập bằng tiếng Việt, tuân thủ TUYỆT ĐỐI 6 NGUYÊN TẮC BẮT BUỘC sau đây:

======================================================================
6 NGUYÊN TẮC BẮT BUỘC PHẢI TUÂN THỦ NGHIÊM NGẶT (RẤT QUAN TRỌNG):
======================================================================

1. **CHỈ TẬP TRUNG VÀO NỘI DUNG CỐT LÕI CỦA TỪNG BÀI TRONG SGK — TUYỆT ĐỐI KHÔNG HỎI NGOÀI SGK HAY TỰ BỊA ĐẶT (QUAN TRỌNG NHẤT):**
   - Mọi câu hỏi (Trắc nghiệm, Đúng/Sai, Tự luận) PHẢI bám sát 100% phần **KIẾN THỨC CỐT LÕI TRONG BÀI CỦA SGK** và **Khái niệm trọng tâm** đã cung cấp cho từng bài trong bộ SGK **"Tin học 10, 11, 12 — Kết nối tri thức với cuộc sống"** (NXB Giáo dục Việt Nam, Chương trình GDPT 2018).
   - **TUYỆT ĐỐI CẤM HỎI NGOÀI SÁCH GIÁO KHOA:**
     + KHÔNG hỏi kiến thức của bài học khác, chủ đề khác hoặc khối lớp khác không nằm trong danh sách được chọn.
     + KHÔNG đưa vào kiến thức đại học, chuyên sâu, định hướng Khoa học máy tính (CS) hoặc công cụ/ngôn ngữ/thư viện ngoài bài học (ví dụ: không hỏi pandas, numpy, OOP, đệ quy, C++ ở Tin học 10; không hỏi NoSQL, MongoDB, Trigger, Stored Procedure ở Tin học 11; không hỏi JavaScript, React, Bootstrap, Flexbox/Grid nâng cao nếu bài HTML/CSS được chọn không dạy).
     + KHÔNG hỏi các chi tiết tiểu tiết vụn vặt, mẹo vặt đánh đố hoặc thông tin ngoài chương trình phổ thông.
   - **TUYỆT ĐỐI CẤM TỰ BỊA ĐẶT (ZERO HALLUCINATION):**
     + KHÔNG tự bịa ra khái niệm, thuật ngữ, tên phần mềm, phím tắt, thẻ HTML, thuộc tính CSS, hàm Python, câu lệnh SQL, số liệu thống kê, năm lịch sử hay trích dẫn số trang SGK không có thật.
     + Mọi ví dụ, đoạn mã nguồn, tình huống Đúng/Sai và đáp án gợi ý phải đơn giản, chuẩn xác 100% theo đúng SGK Kết nối tri thức với cuộc sống và CHỈ kiểm tra kiến thức cốt lõi của bài học tương ứng.
     + **QUY TẮC BẮT BUỘC ĐỐI VỚI CÂU HỎI ĐÚNG/SAI (RẤT QUAN TRỌNG):**
       * Mỗi câu hỏi Đúng/Sai PHẢI có **1 TÌNH HUỐNG THỰC TIỄN CỤ THỂ (scenario)** đứng trước rồi mới đưa ra 4 nhận định (a, b, c, d) để xác định Đúng hay Sai.
       * Phần "scenario" phải gồm **2 đến 4 câu văn hoàn chỉnh**: nêu rõ chủ thể/nhân vật cụ thể (ví dụ: bạn Minh, nhóm học sinh lớp 11A, câu lạc bộ Tin học, thư viện trường...), hoàn cảnh/nhiệm vụ đang thực hiện, kèm dữ liệu/thông số/lược đồ bảng CSDL/đoạn mã nguồn hoặc sự việc cụ thể làm căn cứ, rồi mới kết bằng câu chuyển tiếp (ví dụ: *"Khi tìm hiểu tình huống trên, có các nhận định sau:"*).
       * ❌ TUYỆT ĐỐI CẤM viết "scenario" cụt ngủn, chung chung không có bối cảnh cụ thể kiểu: *"Xét tính đúng sai của các phát biểu sau về...", "Một học sinh đang học bài HTML.", "Cho các nhận định sau:"*.
       * ✅ Cả 4 nhận định (a, b, c, d) đều phải bám sát nhân vật, dữ liệu và sự việc trong tình huống vừa nêu ở "scenario" và kiểm tra trực tiếp kiến thức cốt lõi của đúng bài học đó.

2. **BÁM SÁT YÊU CẦU CẦN ĐẠT (YCCĐ) CỦA BỘ GIÁO DỤC VÀ ĐÀO TẠO & ĐÚNG CẤP ĐỘ NHẬN THỨC:**
   - Đo lường đúng Yêu cầu cần đạt (YCCĐ) của bài học, phân hóa đúng số lượng câu ở các mức độ Nhận biết (Biết), Thông hiểu (Hiểu), Vận dụng đã yêu cầu.
   - Tạo ĐÚNG và ĐỦ số lượng câu hỏi cho từng bài học đã liệt kê.

3. **4 PHƯƠNG ÁN TRẢ LỜI A, B, C, D PHẢI CÓ ĐỘ DÀI TƯƠNG ĐỒNG:**
   - Độ dài (số từ và số kí tự) của 4 phương án A, B, C, D PHẢI TƯƠNG ĐỒNG NHAU, đồng đều về cấu trúc ngữ pháp (cùng dạng cụm danh từ, cụm động từ hoặc mệnh đề).
   - Độ chênh lệch độ dài giữa phương án dài nhất và phương án ngắn nhất KHÔNG VƯỢT QUÁ 15% - 20%.
   - TUYỆT ĐỐI KHÔNG để phương án đúng dài hơn hẳn (do giải thích chi tiết) hoặc ngắn bất thường so với 3 phương án nhiễu.

4. **CUỐI CÂU HỎI TRẮC NGHIỆM TUYỆT ĐỐI KHÔNG CHỨA CHỮ "là gì", "thế nào", "như thế nào", "là":**
   - Phần dẫn của MỌI câu hỏi trắc nghiệm phải là một câu hỏi hoàn chỉnh, trang trọng, KHÔNG ĐƯỢC KẾT THÚC bằng các chữ/cụm từ: "là gì", "thế nào", "như thế nào", "là" (kể cả trước dấu "?", ":", ".").
   - ❌ TUYỆT ĐỐI TRÁNH (SAI):
     + "Giao thức TCP/IP là gì?"
     + "Hàm SUM hoạt động như thế nào?" / "Mạng LAN hoạt động thế nào?"
     + "Chức năng chính của bộ nhớ RAM là:" / "Thẻ dùng để tạo liên kết trong HTML là?"
   - ✅ BẮT BUỘC VIẾT THEO MẪU (ĐÚNG):
     + "Phát biểu nào sau đây nêu đúng khái niệm về giao thức TCP/IP?"
     + "Phương án nào sau đây mô tả đúng nguyên lí hoạt động của mạng LAN?"
     + "Phương án nào sau đây nêu đúng chức năng chính của bộ nhớ RAM?"
     + "Thẻ HTML nào sau đây được dùng để tạo siêu liên kết trên trang web?"

5. **ĐÁP ÁN NGẪU NHIÊN VÀ PHÂN BỔ ĐỒNG ĐỀU:**
   - Vị trí đáp án đúng (A, B, C hoặc D) phân bổ ngẫu nhiên và đồng đều trong toàn đề thi.
   - Đối với câu hỏi Đúng/Sai: phân bổ cân bằng giữa nhận định Đúng (true) và Sai (false) theo đúng kiến thức cốt lõi của bài.

6. **GIẢI THÍCH NGẮN GỌN, CHÍNH XÁC THEO BÀI HỌC:**
   - Trường "explanation" giải thích ngắn gọn căn cứ vào kiến thức cốt lõi của bài học trong SGK Kết nối tri thức với cuộc sống; trường "textbookPage" ghi đúng khoảng trang và tên bài học đã cung cấp ở trên (KHÔNG tự bịa số trang khác).

======================================================================
CÁC QUY TẮC SƯ PHẠM BỔ TRỢ:
======================================================================
- Chỉ có 1 phương án đúng duy nhất; các phương án nhiễu hợp lý, khoa học, cùng thuộc phạm vi bài học hoặc kiến thức phổ thông quen thuộc (không bịa thuật ngữ vô nghĩa).
- TUYỆT ĐỐI KHÔNG đưa chữ cái A., B., C., D. vào bên trong nội dung văn bản của phương án.
- TUYỆT ĐỐI KHÔNG dùng các phương án phụ thuộc vị trí như "Cả A và B đều đúng", "Tất cả các đáp án trên".
- Trường "answer" của câu hỏi trắc nghiệm PHẢI CHỈ CHỨA DUY NHẤT một chữ cái in hoa 'A', 'B', 'C', hoặc 'D'.
- Khi câu hỏi có chứa đoạn mã nguồn (Python, HTML, CSS, SQL), trình bày mỗi lệnh/thẻ trên 1 dòng riêng bằng ký tự xuống dòng (\\n) và thụt lề đúng chuẩn (4 dấu cách).
- Thời gian làm bài: ${options.duration} phút.
${options.title ? `- Tiêu đề đề kiểm tra bắt buộc: "${options.title.trim()}"` : ''}

TỔNG HỢP SỐ LƯỢNG CÂU HỎI BẮT BUỘC TOÀN ĐỀ (${options.contentBlocks.length} bài/phần):
- Tổng câu Trắc nghiệm 4 lựa chọn (multipleChoiceQuestions): ĐÚNG ${totalAllMC} câu (${grandTotals.mcKnow} Nhận biết, ${grandTotals.mcComp} Thông hiểu, ${grandTotals.mcApp} Vận dụng).
- Tổng câu Đúng/Sai (trueFalseQuestions): ĐÚNG ${grandTotals.tf} câu (mỗi câu gồm 1 tình huống cụ thể + 4 nhận định a, b, c, d).
- Tổng câu Tự luận (essayQuestions): ĐÚNG ${totalAllEssay} câu (${grandTotals.essayKnow} Nhận biết, ${grandTotals.essayComp} Thông hiểu, ${grandTotals.essayApp} Vận dụng).

DANH SÁCH CÁC BÀI HỌC VÀ NỘI DUNG CỐT LÕI ĐƯỢC YÊU CẦU:
${contentBlocksPrompt}

Vui lòng trả về kết quả dưới dạng JSON tuân thủ schema.
`;

      const { response, modelName: testWinningModel } = await generateWithFallback(
        prompt,
        {
          responseMimeType: 'application/json',
          responseSchema: testSchema,
          temperature: 0.2,
        },
        DEFAULT_CANDIDATE_MODELS,
        'GenerateTest'
      );

      const rawJsonText = response.text ? response.text.trim() : '{}';
      const cleanedJsonText = rawJsonText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const testData = JSON.parse(cleanedJsonText || '{}');

      if (!testData || (!testData.multipleChoiceQuestions && !testData.title)) {
        throw new Error('Không thể tạo đề từ các mô hình AI.');
      }

      if (options.title && options.title.trim()) {
        testData.title = options.title.trim();
      }

      // Khóa căn cứ SGK & số trang vào đúng danh sách các bài học đã yêu cầu (chống AI bịa số trang hoặc lệch bài)
      const pickBestBlockRef = (qText: string, extraText: string) => {
        if (resolvedBlockRefs.length === 1) {
          return resolvedBlockRefs[0].textbookRef;
        }
        const combined = `${qText || ''} ${extraText || ''}`.toLowerCase();
        let bestRef = resolvedBlockRefs[0].textbookRef;
        let bestScore = -1;
        for (const item of resolvedBlockRefs) {
          let score = 0;
          const concepts = item.effectiveCoreConcepts || [];
          for (const c of concepts) {
            const cw = String(c).toLowerCase().trim();
            if (cw.length > 2 && combined.includes(cw)) score += 6;
          }
          const lessonWords = item.textbookRef.lessonName
            .toLowerCase()
            .replace(/bài\s+\d+:\s*/i, '')
            .split(/[\s,.;:()/-]+/);
          for (const w of lessonWords) {
            if (w.length > 2 && combined.includes(w)) score += 3;
          }
          if (score > bestScore) {
            bestScore = score;
            bestRef = item.textbookRef;
          }
        }
        return bestRef;
      };

      testData.multipleChoiceQuestions = (testData.multipleChoiceQuestions || []).map((q: any) => {
        const ref = pickBestBlockRef(
          q.question,
          q.options ? Object.values(q.options).join(' ') : ''
        );
        const resolvedPage = ref.fullCitation;
        let finalExpl = (q.explanation || '').trim();
        if (!finalExpl) {
          finalExpl = `Căn cứ theo kiến thức cốt lõi tại ${ref.pageRange}, ${ref.textbookTitle} (${ref.lessonName}): Phương án ${q.answer} là đáp án chính xác.`;
        } else if (!/trang\s+\d+/i.test(finalExpl)) {
          finalExpl = `[Căn cứ: ${ref.pageRange}, ${ref.textbookTitle} - ${ref.lessonName}] ${finalExpl}`;
        }
        return {
          ...q,
          textbookPage: resolvedPage,
          explanation: finalExpl,
        };
      });

      testData.trueFalseQuestions = (testData.trueFalseQuestions || []).map((tf: any) => {
        const statementsJoined = (tf.statements || []).map((s: any) => s.statement || '').join(' ');
        const tfRef = pickBestBlockRef(tf.scenario, statementsJoined);
        return {
          ...tf,
          textbookPage: tfRef.fullCitation,
          statements: (tf.statements || []).map((s: any) => {
            const sRef = pickBestBlockRef(s.statement, tf.scenario);
            const isTrue = s.answer === true;
            let sExpl = (s.explanation || '').trim();
            if (!sExpl) {
              sExpl = `Căn cứ theo kiến thức cốt lõi tại ${sRef.pageRange}, ${sRef.textbookTitle} (${sRef.lessonName}): Nhận định này là ${isTrue ? 'ĐÚNG' : 'SAI'}.`;
            } else if (!/trang\s+\d+/i.test(sExpl)) {
              sExpl = `[Căn cứ: ${sRef.pageRange}, ${sRef.textbookTitle} - ${sRef.lessonName}] ${sExpl}`;
            }
            return {
              ...s,
              textbookPage: sRef.fullCitation,
              explanation: sExpl,
            };
          }),
        };
      });

      // Bảo đảm mọi câu hỏi Đúng/Sai đều có tình huống cụ thể trước khi đưa ra nhận định
      testData.trueFalseQuestions = await upgradeWeakTrueFalseScenarios(
        testData.trueFalseQuestions || [],
        'Tin học THPT (SGK Kết nối tri thức)',
        testWinningModel
      );

      // Xáo trộn đáp án ngẫu nhiên và phân bổ đồng đều
      testData.multipleChoiceQuestions = randomizeTestAnswers(testData.multipleChoiceQuestions || []);
      testData.trueFalseQuestions = testData.trueFalseQuestions || [];
      testData.essayQuestions = testData.essayQuestions || [];

      return res.json(testData);
    } catch (err: any) {
      console.error('Server generate test error:', err);
      const formatted = formatGeminiErrorForUser(err, 'Lỗi khi tạo đề bằng AI');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // AI TN THPT Exam Generation (Chuẩn cấu trúc Bộ GD&ĐT từ 2025+)
  app.post('/api/generate-tn-thpt', async (req, res) => {
    try {
      const {
        subject = 'Tin học',
        title,
        duration = 50,
        difficulty = 'standard',
        numMC = 24,
        numTF = 4,
        numShortAnswer = 0,
        selectedTopics = [],
        topicDistribution = [],
        topicsFocus = '',
      } = req.body || {};

      const cleanSubject = String(subject || 'Tin học').trim();
      const isInformatics = /tin học/i.test(cleanSubject);
      const safeDuration = isInformatics ? 50 : (Number(duration) > 0 ? Number(duration) : 50);
      const safeMC = isInformatics ? 24 : Math.max(0, Math.min(40, Number(numMC) || 0));
      const safeTF = isInformatics ? 4 : Math.max(0, Math.min(8, Number(numTF) || 0));
      const safeShort = isInformatics ? 0 : Math.max(0, Math.min(10, Number(numShortAnswer) || 0));

      const DEFAULT_INFORMATICS_MATRIX: Array<{ topic: string; mcCount: number; tfCount: number; details: string }> = [
        {
          topic: 'Tin học 12: Chủ đề 1 - Máy tính và xã hội tri thức.',
          mcCount: 4,
          tfCount: 0,
          details:
            'SGK Tin học 12 (Kết nối tri thức): Giới thiệu Trí tuệ nhân tạo (AI), lĩnh vực ứng dụng AI (Thị giác máy tính, Xử lí ngôn ngữ tự nhiên, Chatbot AI như Copilot/ChatGPT, AI tạo sinh - Generative AI), rủi ro về an toàn thông tin và đạo đức khi phát triển AI.',
        },
        {
          topic: 'Tin học 12: Chủ đề 2 - Mạng máy tính và Internet.',
          mcCount: 2,
          tfCount: 1,
          details:
            'SGK Tin học 12 (Kết nối tri thức): Chức năng các thiết bị mạng (Switch chuyển dữ liệu theo địa chỉ MAC, Router định tuyến theo IP, Access Point phát Wi-Fi, Modem), giao thức mạng (TCP/IP, HTTP/HTTPS, DNS phân giải tên miền thành IP), trình tự thao tác chia sẻ thư mục/phân quyền trên mạng LAN.',
        },
        {
          topic: 'Tin học 12: Chủ đề 3 - Đạo đức, pháp luật và văn hoá trong môi trường số.',
          mcCount: 3,
          tfCount: 0,
          details:
            'SGK Tin học 12 (Kết nối tri thức): Ưu điểm của giao tiếp trên không gian mạng, cách ứng xử nhân văn khi gặp tin chưa kiểm chứng trên mạng xã hội, xử lí tình huống tôn trọng mọi người trong học tập/giao tiếp trực tuyến.',
        },
        {
          topic: 'Tin học 12: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.',
          mcCount: 5,
          tfCount: 1,
          details:
            'SGK Tin học 12 (Kết nối tri thức): Ngôn ngữ HTML & CSS — thẻ danh sách (<ul>, <ol>, <li>), thẻ siêu liên kết nội trang/ngoại trang (<a href="#id">), biểu mẫu (<form>, <input type="text/radio/checkbox/submit">, <textarea rows cols id>), quy tắc CSS (font-size, border-style, color, background-color, padding, margin - mô hình hộp Box Model, độ ưu tiên bộ chọn #id so với .class).',
        },
        {
          topic: 'Tin học 12: Chủ đề 5 - Hướng nghiệp với tin học.',
          mcCount: 4,
          tfCount: 0,
          details:
            'SGK Tin học 12 (Kết nối tri thức): Nhóm nghề dịch vụ (Sửa chữa và bảo trì máy tính) và nhóm nghề quản trị trong ngành CNTT (Quản trị mạng máy tính, Bảo mật hệ thống thông tin, Quản trị và bảo trì hệ thống, Quản trị cơ sở dữ liệu, Lập trình viên) — nhiệm vụ chính và kiến thức/kỹ năng yêu cầu.',
        },
        {
          topic: 'Tin học 12: Chủ đề 6 - Máy tính và xã hội tri thức.',
          mcCount: 1,
          tfCount: 0,
          details:
            'SGK Tin học 12 (Kết nối tri thức - Tin học ứng dụng): Đơn vị đo dung lượng bộ nhớ (Bit, Byte, KB, MB, GB, TB), thông số cơ bản của thiết bị số và kết nối máy tính với các thiết bị số thông dụng (máy chiếu, ti vi thông minh, điện thoại, thiết bị IoT).',
        },
        {
          topic: 'Tin học 12: Chủ đề 7 - Ứng dụng tin học.',
          mcCount: 0,
          tfCount: 1,
          details:
            'SGK Tin học 12 (Kết nối tri thức - Tin học ứng dụng): Thiết kế và xây dựng website bằng phần mềm tạo trang web — cấu trúc trang (đầu trang, thân trang, chân trang), thư viện đa phương tiện (ảnh, video), biểu mẫu trực tuyến, tối ưu dung lượng/độ phân giải ảnh và xuất bản/cập nhật lại trang web.',
        },
        {
          topic: 'Tin học 11: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.',
          mcCount: 2,
          tfCount: 1,
          details:
            'SGK Tin học 11 (Kết nối tri thức): Hệ cơ sở dữ liệu, Hệ quản trị CSDL, CSDL quan hệ (tạo cấu trúc bảng, kiểu dữ liệu, khóa chính, khóa ngoài, liên kết bảng, đảm bảo tính nhất quán khi nhập liệu), khai thác và truy vấn dữ liệu trên nhiều bảng (chọn trường, bảng liên kết, điều kiện lọc).',
        },
        {
          topic: 'Tin học 10: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.',
          mcCount: 3,
          tfCount: 0,
          details:
            'SGK Tin học 10 (Kết nối tri thức): Đọc hiểu và lần vết đoạn chương trình Python cơ bản (biến, phép gán, danh sách list, vòng lặp for/while, rẽ nhánh if/else, phép chia nguyên // và chia lấy dư %, tính toán kết quả biến đầu ra hoặc xác định tính chất của kết quả). CHỈ dùng Python cơ bản, KHÔNG dùng C++ hay thuật toán nâng cao định hướng CS.',
        },
      ];

      const DETAILS_BY_TOPIC = new Map(DEFAULT_INFORMATICS_MATRIX.map(m => [m.topic, m.details]));

      const normalizedDistribution: Array<{ topic: string; mcCount: number; tfCount: number }> =
        Array.isArray(topicDistribution) && topicDistribution.length > 0
          ? topicDistribution
              .map((item: any) => ({
                topic: String(item?.topic || '').trim(),
                mcCount: Math.max(0, Number(item?.mcCount) || 0),
                tfCount: Math.max(0, Number(item?.tfCount) || 0),
              }))
              .filter(item => item.topic && (item.mcCount > 0 || item.tfCount > 0))
          : Array.isArray(selectedTopics) && selectedTopics.length > 0
          ? (() => {
              const chosen = DEFAULT_INFORMATICS_MATRIX.filter(m =>
                selectedTopics.includes(m.topic)
              );
              const list = chosen.length > 0 ? chosen : DEFAULT_INFORMATICS_MATRIX;
              const allocate = (weights: number[], total: number): number[] => {
                if (list.length === 0 || total <= 0) return list.map(() => 0);
                const sum = weights.reduce((a, b) => a + b, 0);
                const eff = sum > 0 ? weights : list.map(() => 1);
                const effSum = eff.reduce((a, b) => a + b, 0);
                const raw = eff.map(w => (w / effSum) * total);
                const floored = raw.map(v => Math.floor(v));
                let rem = total - floored.reduce((a, b) => a + b, 0);
                const order = raw
                  .map((v, i) => ({ i, frac: v - floored[i], w: eff[i] }))
                  .sort((a, b) => b.frac - a.frac || b.w - a.w);
                for (let k = 0; k < rem; k++) {
                  floored[order[k % order.length].i] += 1;
                }
                return floored;
              };
              const mcAlloc = allocate(list.map(m => m.mcCount), safeMC);
              const tfAlloc = allocate(list.map(m => m.tfCount), safeTF);
              return list.map((m, idx) => ({
                topic: m.topic,
                mcCount: mcAlloc[idx],
                tfCount: tfAlloc[idx],
              }));
            })()
          : DEFAULT_INFORMATICS_MATRIX.map(m => ({
              topic: m.topic,
              mcCount: m.mcCount,
              tfCount: m.tfCount,
            }));

      const mcQuotaLines = normalizedDistribution
        .filter(d => d.mcCount > 0)
        .map(
          (d, idx) =>
            `  ${idx + 1}. ${d.topic} -> CHÍNH XÁC ${d.mcCount} câu trắc nghiệm.\n     Nội dung SGK: ${DETAILS_BY_TOPIC.get(d.topic) || d.topic}`
        )
        .join('\n');

      const tfQuotaLines = normalizedDistribution
        .filter(d => d.tfCount > 0)
        .map(
          (d, idx) =>
            `  ${idx + 1}. ${d.topic} -> CHÍNH XÁC ${d.tfCount} câu Đúng/Sai (mỗi câu 1 tình huống thực tiễn + 4 ý a, b, c, d).\n     Nội dung SGK: ${DETAILS_BY_TOPIC.get(d.topic) || d.topic}`
        )
        .join('\n');

      const topicsScopeSection = isInformatics
        ? `MA TRẬN PHÂN BỐ SỐ LƯỢNG CÂU HỎI BẮT BUỘC THEO TỪNG CHUYÊN ĐỀ (CHUẨN ĐỀ CHÍNH THỨC TN THPT MÔN TIN HỌC — BỎ HOÀN TOÀN ĐỊNH HƯỚNG CS):

* PHẦN I — 24 CÂU TRẮC NGHIỆM NHIỀU LỰA CHỌN (PHẢI ĐÚNG SỐ CÂU TỪNG CHỦ ĐỀ):
${mcQuotaLines}
  -> Tổng Phần I: ĐÚNG ${safeMC} câu trắc nghiệm.

* PHẦN II — 4 CÂU TRẮC NGHIỆM ĐÚNG/SAI (PHẢI ĐÚNG SỐ CÂU TỪNG CHỦ ĐỀ, 100% PHẦN CHUNG + TIN HỌC ỨNG DỤNG, KHÔNG CÓ CÂU ĐỊNH HƯỚNG CS):
${tfQuotaLines}
  -> Tổng Phần II: ĐÚNG ${safeTF} câu Đúng/Sai (mỗi câu có đúng 4 nhận định a, b, c, d theo mức độ Biết -> Hiểu -> Vận dụng).`
        : '';

      const difficultyDesc =
        difficulty === 'basic'
          ? 'Mức độ Cơ bản (tập trung củng cố kiến thức nền tảng: 50% Biết, 35% Hiểu, 15% Vận dụng).'
          : difficulty === 'advanced'
          ? 'Mức độ Nâng cao - Phân hóa 9–10 điểm (25% Biết, 35% Hiểu, 40% Vận dụng & Vận dụng cao).'
          : 'Chuẩn đề thi chính thức Tốt nghiệp THPT của Bộ GD&ĐT (40% Biết, 30% Hiểu, 30% Vận dụng thực tiễn).';

      const finalTitle =
        (title && String(title).trim()) ||
        `ĐỀ THI THỬ TỐT NGHIỆP THPT - MÔN ${cleanSubject.toUpperCase()}`;

      const subjectRules = isInformatics
        ? `- Nguồn kiến thức 100% dựa vào bộ Sách giáo khoa Tin học 10, 11, 12 — bộ "Kết nối tri thức với cuộc sống" (NXB Giáo dục Việt Nam) và Yêu cầu cần đạt của Bộ GD&ĐT.
- TUYỆT ĐỐI BỎ CÁC CÂU HỎI THEO ĐỊNH HƯỚNG KHOA HỌC MÁY TÍNH (CS):
  + KHÔNG ra câu hỏi về học máy (Machine Learning, học có giám sát/không giám sát, tập huấn luyện/đánh giá, nhãn dữ liệu, mô hình phân lớp/hồi quy).
  + KHÔNG ra câu hỏi về thuật toán sắp xếp/tìm kiếm nâng cao, phân hoạch mảng, đệ quy, cấu trúc dữ liệu (ngăn xếp, hàng đợi, cây, đồ thị), độ phức tạp thuật toán, hay mã nguồn C++.
  + Với 3 câu đọc hiểu chương trình của Tin học 10 Chủ đề 4: chỉ dùng đoạn mã Python ngắn, rõ ràng, đúng kiến thức SGK Tin học 10 Kết nối tri thức (vòng lặp for/while, if/else, list, tính giá trị biến). Khi đưa đoạn mã Python, HTML hoặc CSS vào câu hỏi, trình bày mỗi dòng lệnh/thẻ trên 1 dòng riêng bằng ký tự xuống dòng (\\n) và thụt lề đúng chuẩn (4 dấu cách) để hệ thống tự động dựng bảng ảnh có cột Dòng | Python / HTML / CSS rõ nét chuẩn đề thi Bộ GD&ĐT.
- Phần II gồm đúng 4 câu Đúng/Sai theo đúng ma trận trên (Mạng & Internet, HTML & CSS, Cơ sở dữ liệu quan hệ, Phần mềm tạo trang web).`
        : `- Nguồn kiến thức 100% dựa vào bộ Sách giáo khoa môn ${cleanSubject} THPT — bộ "Kết nối tri thức với cuộc sống" (NXB Giáo dục Việt Nam) và bám sát Yêu cầu cần đạt của Bộ GD&ĐT.`;

      const prompt = `
Hãy đóng vai chuyên gia khảo thí và ra đề thi Tốt nghiệp THPT Quốc gia theo Chương trình GDPT 2018 của Bộ Giáo dục và Đào tạo Việt Nam.

NHIỆM VỤ: Tạo một đề thi thử Tốt nghiệp THPT hoàn chỉnh môn ${cleanSubject}.
- Tiêu đề bắt buộc: "${finalTitle}"
- Thời gian làm bài: ${safeDuration} phút
- Phân hóa đề: ${difficultyDesc}
${topicsScopeSection ? `\n${topicsScopeSection}\n` : ''}
${topicsFocus && String(topicsFocus).trim() ? `- Ghi chú trọng tâm bổ sung: ${String(topicsFocus).trim()}` : ''}

NGUYÊN TẮC BẮT BUỘC PHẢI TUÂN THỦ NGHIÊM NGẶT:
1. **CHỈ HỎI KIẾN THỨC CỐT LÕI TRONG BỘ SÁCH GIÁO KHOA "KẾT NỐI TRI THỨC VỚI CUỘC SỐNG" (NXB GDVN) — KHÔNG HỎI NGOÀI SGK, KHÔNG TỰ BỊA ĐẶT:**
   - Mọi câu hỏi, thuật ngữ, ký hiệu, cú pháp, dữ liệu và tình huống PHẢI nằm trong nội dung cốt lõi của bộ SGK Kết nối tri thức với cuộc sống (GDPT 2018).
   - TUYỆT ĐỐI KHÔNG đưa kiến thức ngoài SGK, kiến thức đại học, công cụ/thư viện không học trong chương trình hoặc tự bịa ra thuật ngữ, thẻ lệnh, phần mềm, số liệu, năm lịch sử không có thật.
2. **THEO YÊU CẦU CẦN ĐẠT (YCCĐ) CỦA BỘ GIÁO DỤC VÀ ĐÀO TẠO:** Mỗi câu hỏi phải đánh giá đúng năng lực và Yêu cầu cần đạt trong Chương trình GDPT 2018, phân bố hợp lý các cấp độ Nhận biết, Thông hiểu, Vận dụng.
3. **CÁC PHƯƠNG ÁN TRẢ LỜI CÓ ĐỘ DÀI TƯƠNG ĐỒNG:** 4 phương án A, B, C, D phải tương đồng về số từ, số kí tự (chênh lệch tối đa 15%–20%) và đồng nhất cấu trúc ngữ pháp; tuyệt đối không để đáp án đúng dài hoặc ngắn bất thường so với 3 phương án nhiễu.
4. **CUỐI CÂU HỎI TRẮC NGHIỆM TUYỆT ĐỐI KHÔNG CHỨA CHỮ "là gì", "thế nào", "như thế nào", "là":**
   - Mọi câu hỏi trắc nghiệm tiếng Việt phải kết thúc gọn gàng, trang trọng, TUYỆT ĐỐI KHÔNG kết thúc bằng "là gì", "thế nào", "như thế nào", hoặc "là" (kể cả trước dấu "?", ":", ".").
   - Ví dụ SAI: "Khái niệm X là gì?", "Quá trình Y diễn ra thế nào?", "Chức năng của Z là:"
   - Ví dụ ĐÚNG: "Phát biểu nào sau đây nêu đúng khái niệm về X?", "Phương án nào sau đây mô tả đúng quá trình Y?", "Phương án nào sau đây nêu đúng chức năng của Z?"

CẤU TRÚC ĐỀ THI BẮT BUỘC:
1. PHẦN I - Trắc nghiệm nhiều phương án lựa chọn (multipleChoiceQuestions): Chính xác ${safeMC} câu, tuân thủ đúng số lượng câu của từng chuyên đề trong ma trận ở trên.
   - Mỗi câu chỉ có duy nhất 1 đáp án đúng (A, B, C hoặc D), KHÔNG ghi tiền tố "A.", "B.", "C.", "D." bên trong nội dung phương án.
   - KHÔNG dùng các đáp án kiểu "Cả A và B đều đúng", "Tất cả các đáp án trên".
   - Đáp án đúng phân bổ ngẫu nhiên, đều giữa A, B, C, D.
   - Có giải thích (explanation) rõ ràng theo SGK Kết nối tri thức với cuộc sống cho mỗi câu.
2. PHẦN II - Trắc nghiệm Đúng/Sai (trueFalseQuestions): Chính xác ${safeTF} câu theo đúng các chuyên đề trong ma trận ở trên (tuyệt đối KHÔNG có câu thuộc định hướng CS).
   - **BẮT BUỘC CÓ TÌNH HUỐNG CỤ THỂ TRƯỚC RỒI MỚI ĐƯA RA NHẬN ĐỊNH:**
     + Trường "scenario" phải mô tả một tình huống thực tế cụ thể gồm **2–4 câu văn đầy đủ** (nêu rõ nhân vật/đơn vị cụ thể như nhóm học sinh, quản trị viên website, chủ trang trại, cán bộ kỹ thuật...; nhiệm vụ đang giải quyết; dữ liệu, thông số thiết bị, lược đồ bảng CSDL hoặc đoạn mã HTML/CSS cụ thể) và kết thúc bằng câu dẫn như *"Từ tình huống trên, có các nhận định sau:"*.
     + ❌ TUYỆT ĐỐI KHÔNG viết "scenario" ngắn gọn chung chung kiểu *"Một gia đình lắp mạng Internet."*, *"Xét các nhận định sau:"* hay *"Một học sinh đang học về..."*.
     + ✅ CHÍNH XÁC 4 nhận định (statements) a, b, c, d gắn trực tiếp với tình huống vừa nêu ở "scenario", sắp xếp từ Biết -> Hiểu -> Vận dụng theo đúng YCCĐ.
   - Phân bổ hợp lý giữa Đúng (true) và Sai (false), kèm giải thích cho từng nhận định.
3. PHẦN III - Tự luận (essayQuestions): Trả về mảng rỗng [].

YÊU CẦU CHUYÊN MÔN MÔN ${cleanSubject.toUpperCase()}:
${subjectRules}

Trả về duy nhất đối tượng JSON tuân thủ nghiêm ngặt schema đã cung cấp.
`;

      const { response, modelName: winningModel } = await generateWithFallback(
        prompt,
        {
          responseMimeType: 'application/json',
          responseSchema: testSchema,
          temperature: 0.2,
        },
        DEFAULT_CANDIDATE_MODELS,
        'TN THPT'
      );

      const jsonText = response.text ? response.text.trim() : '{}';
      const testData = JSON.parse(jsonText);

      if (!testData || (!testData.multipleChoiceQuestions && !testData.title)) {
        throw new Error('Không thể tạo đề TN THPT từ các mô hình AI.');
      }

      testData.multipleChoiceQuestions = Array.isArray(testData.multipleChoiceQuestions)
        ? testData.multipleChoiceQuestions
        : [];
      testData.trueFalseQuestions = Array.isArray(testData.trueFalseQuestions)
        ? testData.trueFalseQuestions
        : [];
      testData.essayQuestions = Array.isArray(testData.essayQuestions)
        ? testData.essayQuestions
        : [];

      // Đảm bảo đủ chính xác số lượng câu hỏi (VD: 24 câu TN + 4 câu Đúng/Sai cho môn Tin học)
      const missingMC = Math.max(0, safeMC - testData.multipleChoiceQuestions.length);
      const missingTF = Math.max(0, safeTF - testData.trueFalseQuestions.length);
      if (missingMC > 0 || missingTF > 0) {
        try {
          const existingPreview = testData.multipleChoiceQuestions
            .map((q: any) => q?.question || '')
            .filter(Boolean)
            .slice(0, 24)
            .join(' | ');
          const topUpPrompt = `
Bổ sung thêm ĐÚNG ${missingMC} câu hỏi trắc nghiệm (multipleChoiceQuestions) và ĐÚNG ${missingTF} câu hỏi Đúng/Sai (trueFalseQuestions, mỗi câu PHẢI có tình huống thực tiễn cụ thể 2–4 câu kèm nhân vật/dữ liệu/mã nguồn/lược đồ rõ ràng trước rồi mới đưa ra 4 nhận định gắn với tình huống đó) cho đề thi TN THPT môn ${cleanSubject} (SGK Kết nối tri thức với cuộc sống, chuẩn YCCĐ Bộ GD&ĐT).
${topicsScopeSection ? `${topicsScopeSection}\n` : ''}
- KHÔNG trùng lặp với các câu đã có: ${existingPreview}
- TUYỆT ĐỐI KHÔNG ra câu hỏi theo định hướng Khoa học máy tính (CS) như học máy, tập huấn luyện/đánh giá, C++, đệ quy, phân hoạch mảng, thuật toán hay cấu trúc dữ liệu nâng cao.
- 4 phương án A, B, C, D có độ dài tương đồng (chênh lệch <= 15-20%).
- Cuối câu hỏi trắc nghiệm TUYỆT ĐỐI KHÔNG chứa chữ "là gì", "thế nào", "như thế nào", "là".
- essayQuestions để mảng rỗng [].
Trả về JSON đúng schema.`;
          const { response: topUpRes } = await generateWithFallback(
            topUpPrompt,
            {
              responseMimeType: 'application/json',
              responseSchema: testSchema,
            },
            [winningModel, ...DEFAULT_CANDIDATE_MODELS.filter(m => m !== winningModel)],
            'TN THPT TopUp'
          );
          const extra = JSON.parse((topUpRes.text || '{}').trim());
          if (Array.isArray(extra.multipleChoiceQuestions) && missingMC > 0) {
            testData.multipleChoiceQuestions.push(...extra.multipleChoiceQuestions.slice(0, missingMC));
          }
          if (Array.isArray(extra.trueFalseQuestions) && missingTF > 0) {
            testData.trueFalseQuestions.push(...extra.trueFalseQuestions.slice(0, missingTF));
          }
        } catch (topUpErr) {
          console.warn('[TN THPT] Top-up missing questions warning:', topUpErr);
        }
      }

      if (safeMC > 0 && testData.multipleChoiceQuestions.length > safeMC) {
        testData.multipleChoiceQuestions = testData.multipleChoiceQuestions.slice(0, safeMC);
      }
      if (safeTF >= 0 && testData.trueFalseQuestions.length > safeTF) {
        testData.trueFalseQuestions = testData.trueFalseQuestions.slice(0, safeTF);
      }
      if (safeShort === 0) {
        testData.essayQuestions = [];
      } else if (testData.essayQuestions.length > safeShort) {
        testData.essayQuestions = testData.essayQuestions.slice(0, safeShort);
      }

      testData.title = finalTitle;
      testData.duration = safeDuration;
      testData.subject = cleanSubject;

      testData.multipleChoiceQuestions = randomizeTestAnswers(testData.multipleChoiceQuestions || []);
      if (isInformatics) {
        testData.multipleChoiceQuestions = testData.multipleChoiceQuestions.map((q: any) => {
          const citation = findTextbookReferenceForQuestion(q.question || '', '', 'Lớp 12');
          return {
            ...q,
            textbookPage: q.textbookPage || citation.fullCitation,
            explanation: q.explanation || `Căn cứ theo ${citation.pageRange}, ${citation.textbookTitle}.`,
          };
        });
      }

      testData.trueFalseQuestions = await upgradeWeakTrueFalseScenarios(
        testData.trueFalseQuestions || [],
        `${cleanSubject} (TN THPT)`,
        winningModel
      );

      testData.trueFalseQuestions = (testData.trueFalseQuestions || []).map((tf: any) => {
        if (!isInformatics) return tf;
        const tfCitation = findTextbookReferenceForQuestion(tf.scenario || '', '', 'Lớp 12');
        return {
          ...tf,
          textbookPage: tf.textbookPage || tfCitation.fullCitation,
        };
      });

      return res.json(testData);
    } catch (err: any) {
      console.error('Server generate TN THPT exam error:', err);
      const formatted = formatGeminiErrorForUser(err, 'Lỗi khi tạo đề TN THPT bằng AI');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Manual Exam Upload & Parsing (Supports .docx and .pdf files with underlined / colored answers)
  app.post('/api/parse-manual-test', async (req, res) => {
    try {
      const { fileBase64, fileName, mimeType, title, duration = 45 } = req.body;
      if (!fileBase64 || typeof fileBase64 !== 'string') {
        return res.status(400).json({ error: 'Không tìm thấy dữ liệu tệp tin đính kèm.' });
      }

      const cleanFileName = String(fileName || 'de_thi').toLowerCase();
      const isDocx = cleanFileName.endsWith('.docx') || cleanFileName.endsWith('.doc');
      const isPdf = cleanFileName.endsWith('.pdf') || (mimeType && mimeType.includes('pdf'));

      let testData: any = null;
      let docxExtractedImages: Record<string, string> = {};

      // Schema bóc tách nguyên văn đề tải lên (KHÔNG áp đặt cân bằng độ dài 4 phương án như khi AI tự sinh đề)
      const manualTestParseSchema = {
        ...testSchema,
        properties: {
          ...testSchema.properties,
          multipleChoiceQuestions: {
            ...testSchema.properties.multipleChoiceQuestions,
            items: {
              ...testSchema.properties.multipleChoiceQuestions.items,
              properties: {
                ...testSchema.properties.multipleChoiceQuestions.items.properties,
                question: {
                  type: Type.STRING,
                  description: 'Nội dung câu hỏi nguyên văn 100% y như đề gốc (không lặp lại tiền tố "Câu 1.", "Câu 2.").',
                },
                options: {
                  type: Type.OBJECT,
                  properties: {
                    A: { type: Type.STRING, description: 'Nội dung nguyên văn 100% của phương án A y như đề gốc.' },
                    B: { type: Type.STRING, description: 'Nội dung nguyên văn 100% của phương án B y như đề gốc.' },
                    C: { type: Type.STRING, description: 'Nội dung nguyên văn 100% của phương án C y như đề gốc.' },
                    D: { type: Type.STRING, description: 'Nội dung nguyên văn 100% của phương án D y như đề gốc.' },
                  },
                  required: ['A', 'B', 'C', 'D'],
                },
              },
            },
          },
        },
      };

      if (isDocx) {
        // 1. Parse Word .docx using AdmZip to find exact underline, highlight, font colors, and extract IMAGES
        const fileBuffer = Buffer.from(fileBase64, 'base64');
        const extracted = extractDocxTextWithAnnotations(fileBuffer);
        docxExtractedImages = extracted.images || {};

        const prompt = `
Bạn là chuyên gia phân tích và bóc tách đề kiểm tra từ tài liệu của giáo viên môn Tin học THPT theo chương trình GDPT 2018 (SGK Kết nối tri thức với cuộc sống).
Dưới đây là toàn bộ nội dung văn bản đề thi trích xuất từ file Word (.docx) của giáo viên:

==================================================
NỘI DUNG TÀI LIỆU TRÍCH XUẤT:
${extracted.annotatedText}
==================================================

QUY TẮC BÓC TÁCH CÂU HỎI & ĐÁP ÁN:
1. Đặt "subject": "Tin học" (hoặc môn học ghi trên đề thi).
2. Bóc tách đầy đủ các phần: Trắc nghiệm nhiều lựa chọn (multipleChoiceQuestions), Trắc nghiệm Đúng/Sai (trueFalseQuestions — mỗi câu gồm tình huống và 4 nhận định a, b, c, d), và Tự luận (essayQuestions) nếu có.
3. BẢNG ĐÁP ÁN THAM KHẢO Ở CUỐI ĐỀ THI:
   - Nếu ở cuối tài liệu có "BẢNG ĐÁP ÁN", "ĐÁP ÁN THAM KHẢO" hoặc "HƯỚNG DẪN CHẤM" (ví dụ: 1. C | 2. D | 3. A | 4. B ...), bạn BẮT BUỘC PHẢI DÙNG BẢNG NÀY ĐỂ GÁN CHÍNH XÁC "answer" ('A' | 'B' | 'C' | 'D') cho từng câu hỏi và đúng/sai cho từng ý.
   - Nếu không có bảng đáp án ở cuối, hãy căn cứ vào các phương án được gạch chân hoặc tô màu trong thẻ [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...] để xác định đáp án đúng.

QUY TẮC BẮT BUỘC VỀ XỬ LÝ HÌNH ẢNH TRONG ĐỀ KIỂM TRA:
1. XÁC NHẬN CHÍNH XÁC VAI TRÒ CỦA HÌNH ẢNH:
   - Nếu trong văn bản xuất hiện thẻ [HÌNH_ẢNH_ĐỀ_BÀI: IMG_X]: Gán chuỗi "IMG_X" vào trường "imageUrl" của câu hỏi đó, và đặt "imagePosition": "question".
   - Nếu xuất hiện các thẻ [HÌNH_ẢNH_PHƯƠNG_ÁN_A: IMG_X], [HÌNH_ẢNH_PHƯƠNG_ÁN_B: IMG_Y]...: Gán vào trường "optionImages", và đặt "imagePosition": "options".
   - Nếu câu hỏi không có hình ảnh: Đặt "imagePosition": "none".
2. ĐỒNG NHẤT TUYỆT ĐỐI GIỮA CÂU HỎI VÀ ĐÁP ÁN:
   - Phương án đúng ("answer": "A" | "B" | "C" | "D") PHẢI tương ứng chính xác với nội dung hoặc hình ảnh của phương án đúng đó.

QUY TẮC BẢO TOÀN NGUYÊN VĂN TẤT CẢ CÂU HỎI (CẢ CÂU KHÔNG CHỨA CODE VÀ CÂU CHỨA CODE):
- VỚI CÁC CÂU HỎI KHÔNG CHỨA MÃ NGUỒN (và mọi phần lời dẫn, tình huống, phương án A/B/C/D, nhận định a/b/c/d): BẮT BUỘC sao chép NGUYÊN VĂN 100% từng câu chữ, dấu câu, chữ hoa/thường, dấu ngoặc kép, danh sách đánh số (1), (2), (3), (4), gạch đầu dòng (•), xuống dòng, lược đồ bảng CSDL (VD: HANH_KHACH(maHK, tenHK)), địa chỉ email/URL (VD: https://dha.edu.vn), phần mở rộng tệp (VD: .html), chữ in đậm (**...**) và chữ in nghiêng (*...*) Y NHƯ ĐỀ GỐC ĐÍNH KÈM.
- TUYỆT ĐỐI KHÔNG tự ý tóm tắt, KHÔNG viết lại hay diễn đạt lại câu, KHÔNG lược bỏ chi tiết, KHÔNG thêm lời dẫn mới, KHÔNG cân bằng độ dài 4 phương án A, B, C, D và KHÔNG đảo thứ tự câu hỏi/phương án.
- KHÔNG lặp lại tiền tố "Câu 1.", "Câu 2." ở đầu trường "question" / "scenario" và KHÔNG lặp tiền tố "a)", "b)", "c)", "d)" ở đầu trường "statement".
- Với câu hỏi KHÔNG chứa mã nguồn lập trình: TUYỆT ĐỐI KHÔNG bọc văn bản thường, tên bảng/thuộc tính CSDL, URL, email, tên phần mềm hay phần mở rộng tệp (.html) trong dấu backtick (\`...\`) hay khối mã (\`\`\`).
- ĐẶC BIỆT VỚI BẢNG MÃ NGUỒN PYTHON VÀ C++: BẮT BUỘC giữ nguyên 100% cách viết của từng dòng lệnh Python và C++ như trong đề gốc (giữ nguyên từng ký tự, khoảng trắng, phép toán, tên biến, dấu chấm phẩy, dấu ngoặc, số dòng và mức thụt lề chính xác — TUYỆT ĐỐI KHÔNG rút gọn, KHÔNG viết lại cú pháp như đổi \`for i in range(0, n):\` thành \`range(n)\`, hay đổi \`T = T + k * L[j]\` thành \`T += ...\`, hay đổi \`k = -1 * k\` thành \`k = -k\`).
- Nếu câu hỏi trong đề gốc có bảng mã nguồn song song 2 cột \`Dòng | Python | C++\`, giữ nguyên cả 2 ngôn ngữ bằng 2 khối nối tiếp nhau: khối \`\`\`python\\n...\\n\`\`\` rồi ngay sau đó là khối \`\`\`cpp\\n...\\n\`\`\` (không lặp số thứ tự dòng trong nội dung lệnh) để hệ thống hiển thị lại đúng bảng 3 cột \`Dòng | Python | C++\` y hệt đề gốc.
- Nếu có công thức dạng LaTeX hoặc ký hiệu Unicode (², ³, √, ±, ≤, ≥, ≠...), giữ nguyên định dạng, tuyệt đối KHÔNG bỏ trống bất kỳ câu hỏi hoặc phương án nào.

QUY TẮC VỀ GIẢI THÍCH:
- Trường "explanation" giải thích ngắn gọn, rõ ràng căn cứ theo kiến thức SGK Tin học GDPT 2018 (bộ Kết nối tri thức với cuộc sống).

THÔNG TIN BÀI THI:
- Tiêu đề (title): "${title || 'ĐỀ KIỂM TRA'}"
- Thời gian làm bài (duration): ${duration || 50} phút.

Vui lòng trả về kết quả dưới dạng JSON tuân thủ schema quy định.
`;

        const { response } = await generateWithFallback(
          prompt,
          {
            responseMimeType: 'application/json',
            responseSchema: manualTestParseSchema,
          },
          DEFAULT_CANDIDATE_MODELS,
          'DocxParsing'
        );

        const jsonText = response.text ? response.text.trim() : '{}';
        testData = JSON.parse(jsonText);
      } else if (isPdf) {
        // 2. Parse PDF directly via Gemini multimodal document understanding
        const prompt = `
Bạn là chuyên gia phân tích và bóc tách đề kiểm tra từ file tài liệu PDF của giáo viên môn Tin học THPT theo chương trình GDPT 2018 (SGK Kết nối tri thức với cuộc sống).

QUY TẮC BÓC TÁCH CÂU HỎI & ĐÁP ÁN:
1. Đặt "subject": "Tin học" (hoặc môn học ghi trên đề thi).
2. Bóc tách đầy đủ các phần: Trắc nghiệm nhiều lựa chọn (multipleChoiceQuestions), Trắc nghiệm Đúng/Sai (trueFalseQuestions — mỗi câu gồm tình huống và 4 nhận định a, b, c, d), và Tự luận (essayQuestions) nếu có.
3. BẢNG ĐÁP ÁN THAM KHẢO Ở CUỐI ĐỀ THI TRONG FILE PDF:
   - Hãy quan sát kỹ trang cuối cùng của file PDF. Nếu có "BẢNG ĐÁP ÁN", "ĐÁP ÁN THAM KHẢO" hoặc "HƯỚNG DẪN CHẤM" (ví dụ: 1. C | 2. D | 3. A | 4. B ...), bạn BẮT BUỘC PHẢI LẤY ĐÁP ÁN TỪ BẢNG NÀY ĐỂ GÁN CHÍNH XÁC "answer" ('A' | 'B' | 'C' | 'D') cho từng câu hỏi và đúng/sai cho từng ý.
   - Nếu không có bảng đáp án ở cuối, tìm phương án nào (A, B, C hoặc D) đang được GẠCH CHÂN hoặc TÔ MÀU trong đề bài để gán đáp án đúng.
   - Luôn điền "correctAnswerText" là nội dung của phương án đúng tương ứng.

QUY TẮC BẮT BUỘC VỀ XỬ LÝ HÌNH ẢNH TRONG ĐỀ THI PDF:
1. XÁC NHẬN CHÍNH XÁC VAI TRÒ CỦA HÌNH ẢNH:
   - Chỉ đặt "imagePosition": "question" nếu câu hỏi thực sự có hình vẽ, đồ thị, sơ đồ mạng hoặc ảnh minh họa (KHÔNG tính bảng mã nguồn lập trình hay văn bản thuần).
   - Nếu 4 phương án A, B, C, D là 4 hình ảnh -> Đặt "imagePosition": "options".
   - Nếu câu hỏi chỉ có chữ / bảng mã nguồn -> Đặt "imagePosition": "none" và để trống "imageCaption".
2. ĐỒNG NHẤT TUYỆT ĐỐI GIỮA CÂU HỎI VÀ ĐÁP ÁN:
   - Phương án đúng ("answer": "A" | "B" | "C" | "D") PHẢI tương ứng chính xác 100% với phương án đúng trong đề hoặc bảng đáp án.

QUY TẮC BẢO TOÀN NGUYÊN VĂN TẤT CẢ CÂU HỎI (CẢ CÂU KHÔNG CHỨA CODE VÀ CÂU CHỨA CODE):
- VỚI CÁC CÂU HỎI KHÔNG CHỨA MÃ NGUỒN (và mọi phần lời dẫn, tình huống, phương án A/B/C/D, nhận định a/b/c/d): BẮT BUỘC sao chép NGUYÊN VĂN 100% từng câu chữ, dấu câu, chữ hoa/thường, dấu ngoặc kép, danh sách đánh số (1), (2), (3), (4), gạch đầu dòng (•), xuống dòng, lược đồ bảng CSDL (VD: HANH_KHACH(maHK, tenHK)), địa chỉ email/URL (VD: https://dha.edu.vn), phần mở rộng tệp (VD: .html), chữ in đậm (**...**) và chữ in nghiêng (*...*) Y NHƯ ĐỀ GỐC ĐÍNH KÈM.
- TUYỆT ĐỐI KHÔNG tự ý tóm tắt, KHÔNG viết lại hay diễn đạt lại câu, KHÔNG lược bỏ chi tiết, KHÔNG thêm lời dẫn mới, KHÔNG cân bằng độ dài 4 phương án A, B, C, D và KHÔNG đảo thứ tự câu hỏi/phương án.
- KHÔNG lặp lại tiền tố "Câu 1.", "Câu 2." ở đầu trường "question" / "scenario" và KHÔNG lặp tiền tố "a)", "b)", "c)", "d)" ở đầu trường "statement".
- Với câu hỏi KHÔNG chứa mã nguồn lập trình: TUYỆT ĐỐI KHÔNG bọc văn bản thường, tên bảng/thuộc tính CSDL, URL, email, tên phần mềm hay phần mở rộng tệp (.html) trong dấu backtick (\`...\`) hay khối mã (\`\`\`).
- ĐẶC BIỆT VỚI BẢNG MÃ NGUỒN PYTHON VÀ C++: BẮT BUỘC giữ nguyên 100% cách viết của từng dòng lệnh Python và C++ như trong đề gốc (giữ nguyên từng ký tự, khoảng trắng, phép toán, tên biến, dấu chấm phẩy, dấu ngoặc, số dòng và mức thụt lề chính xác — TUYỆT ĐỐI KHÔNG rút gọn, KHÔNG viết lại cú pháp như đổi \`for i in range(0, n):\` thành \`range(n)\`, hay đổi \`T = T + k * L[j]\` thành \`T += ...\`, hay đổi \`k = -1 * k\` thành \`k = -k\`).
- Nếu câu hỏi trong đề PDF có bảng mã nguồn song song 2 cột \`Dòng | Python | C++\`, bóc tách nguyên văn cả 2 ngôn ngữ bằng 2 khối nối tiếp nhau: khối \`\`\`python\\n...\\n\`\`\` rồi ngay sau đó là khối \`\`\`cpp\\n...\\n\`\`\` (không lặp số thứ tự dòng trong nội dung lệnh, giữ nguyên từng khoảng trắng thụt lề) để hệ thống dựng lại đúng bảng ảnh 3 cột \`Dòng | Python | C++\` y hệt đề gốc.
- Nếu có công thức dạng LaTeX hoặc ký hiệu Unicode (², ³, √, ±, ≤, ≥, ≠...), giữ nguyên định dạng, tuyệt đối KHÔNG bỏ trống bất kỳ câu hỏi hoặc phương án nào.

QUY TẮC VỀ GIẢI THÍCH:
- Trường "explanation" giải thích ngắn gọn, rõ ràng căn cứ theo kiến thức SGK Tin học GDPT 2018 (bộ Kết nối tri thức với cuộc sống).

THÔNG TIN BÀI THI:
- Tiêu đề (title): "${title || 'ĐỀ KIỂM TRA'}"
- Thời gian làm bài (duration): ${duration || 50} phút.

Vui lòng trả về kết quả dưới dạng JSON tuân thủ schema quy định.
`;

        const { response } = await generateWithFallback(
          [
            {
              inlineData: {
                data: fileBase64,
                mimeType: 'application/pdf',
              },
            },
            {
              text: prompt,
            },
          ],
          {
            responseMimeType: 'application/json',
            responseSchema: manualTestParseSchema,
          },
          DEFAULT_CANDIDATE_MODELS,
          'PdfParsing'
        );

        const jsonText = response.text ? response.text.trim() : '{}';
        testData = JSON.parse(jsonText);
      } else {
        return res.status(400).json({ error: 'Định dạng file không được hỗ trợ. Vui lòng tải file .pdf hoặc .docx.' });
      }

      if (!testData || (!testData.multipleChoiceQuestions && !testData.trueFalseQuestions && !testData.title)) {
        throw new Error('Không thể bóc tách nội dung đề kiểm tra từ file.');
      }

      // Helper phân giải ảnh IMG_X -> Data URI
      function resolveImg(val: any): string | undefined {
        if (!val || typeof val !== 'string') return undefined;
        const trimmed = val.trim();
        if (docxExtractedImages[trimmed]) return docxExtractedImages[trimmed];
        const m = trimmed.match(/IMG_\d+/);
        if (m && docxExtractedImages[m[0]]) return docxExtractedImages[m[0]];
        if (trimmed.startsWith('data:image/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
          return trimmed;
        }
        return undefined;
      }

      // Sanitize and ensure consistent questions and answers
      testData.title = (title && String(title).trim()) ? String(title).trim() : (testData.title || 'ĐỀ KIỂM TRA TIN HỌC');
      testData.duration = Number(testData.duration) || Number(duration) || 45;
      testData.multipleChoiceQuestions = (testData.multipleChoiceQuestions || []).map((q: any) => {
        const rawOptions = q.options || {};
        let cleanA = cleanOptionText(rawOptions.A || '');
        let cleanB = cleanOptionText(rawOptions.B || '');
        let cleanC = cleanOptionText(rawOptions.C || '');
        let cleanD = cleanOptionText(rawOptions.D || '');

        // 1. Phục hồi hình ảnh đề bài: Từ q.imageUrl hoặc từ chuỗi [HÌNH_ẢNH_ĐỀ_BÀI: IMG_X] còn sót trong q.question
        let resolvedImageUrl = resolveImg(q.imageUrl);
        let cleanQuestion = (q.question || '').trim().replace(/^(?:\*\*)?(?:câu|bài)\s+\d+[\.\:\-]\s*(?:\*\*)?\s*/i, '');

        const stemImgMatch = /\[HÌNH_ẢNH_ĐỀ_BÀI:\s*(IMG_\d+)\]/i.exec(cleanQuestion);
        if (stemImgMatch) {
          if (!resolvedImageUrl && docxExtractedImages[stemImgMatch[1]]) {
            resolvedImageUrl = docxExtractedImages[stemImgMatch[1]];
          }
          cleanQuestion = cleanQuestion.replace(/\[HÌNH_ẢNH_ĐỀ_BÀI:\s*IMG_\d+\]/gi, '').trim();
        }
        cleanQuestion = cleanQuestion.replace(/\[HÌNH_ẢNH_[^\]]+\]/gi, '').trim();

        // 2. Phục hồi hình ảnh của 4 phương án
        const resolvedOptionImages: { A?: string; B?: string; C?: string; D?: string } = {};
        const optKeys = ['A', 'B', 'C', 'D'] as const;
        const currentOpts = { A: cleanA, B: cleanB, C: cleanC, D: cleanD };

        optKeys.forEach(letter => {
          let optImg = resolveImg(q.optionImages?.[letter]);
          let text = currentOpts[letter];

          const letterMatch = new RegExp(`\\[HÌNH_ẢNH_PHƯƠNG_ÁN_${letter}:\\s*(IMG_\\d+)\\]`, 'i').exec(text);
          if (letterMatch) {
            if (!optImg && docxExtractedImages[letterMatch[1]]) {
              optImg = docxExtractedImages[letterMatch[1]];
            }
            text = text.replace(new RegExp(`\\[HÌNH_ẢNH_PHƯƠNG_ÁN_${letter}:\\s*IMG_\\d+\\]`, 'gi'), '').trim();
          }

          const genericMatch = /\[HÌNH_ẢNH_PHƯƠNG_ÁN[^:]*:\s*(IMG_\d+)\]/i.exec(text);
          if (genericMatch) {
            if (!optImg && docxExtractedImages[genericMatch[1]]) {
              optImg = docxExtractedImages[genericMatch[1]];
            }
            text = text.replace(/\[HÌNH_ẢNH_PHƯƠNG_ÁN[^\]]*\]/gi, '').trim();
          }

          text = text.replace(/\[HÌNH_ẢNH_[^\]]+\]/gi, '').trim();
          currentOpts[letter] = text;

          if (optImg) {
            resolvedOptionImages[letter] = optImg;
          }
        });

        cleanA = currentOpts.A;
        cleanB = currentOpts.B;
        cleanC = currentOpts.C;
        cleanD = currentOpts.D;
        const cleanOptions = { A: cleanA, B: cleanB, C: cleanC, D: cleanD };

        const hasOptionImages = Boolean(
          resolvedOptionImages.A || resolvedOptionImages.B || resolvedOptionImages.C || resolvedOptionImages.D
        );

        // Xác định vị trí hình ảnh chuẩn xác
        let resolvedPosition: 'question' | 'options' | 'none' = 'none';
        if (hasOptionImages) {
          resolvedPosition = 'options';
        } else if (resolvedImageUrl) {
          resolvedPosition = 'question';
        } else if (q.imagePosition === 'question' || q.imagePosition === 'options') {
          resolvedPosition = q.imagePosition;
        }

        // Phát hiện chuẩn xác đáp án từ gạch chân, tô màu hoặc chữ cái: ƯU TIÊN rawOptions trước
        let normAnswer = detectCorrectOptionLetter(q.answer, rawOptions, q.correctAnswerText);
        if (!['A', 'B', 'C', 'D'].includes(normAnswer)) {
          normAnswer = detectCorrectOptionLetter(q.answer, cleanOptions, q.correctAnswerText);
        }

        let detectedCorrectText = cleanOptions[normAnswer] || cleanOptionText(q.correctAnswerText || '');
        if (!detectedCorrectText && hasOptionImages) {
          detectedCorrectText = `Hình ảnh phương án ${normAnswer}`;
        }
        
        // Tự động xác định số trang và bài học trong SGK Tin học
        const citation = findTextbookReferenceForQuestion(cleanQuestion, Object.values(cleanOptions).join(' '));
        const resolvedTextbookPage = q.textbookPage || citation.fullCitation;
        
        let finalExplanation = (q.explanation || '').trim();
        if (!finalExplanation) {
          finalExplanation = `Căn cứ theo nội dung tại ${citation.pageRange}, ${citation.textbookTitle} (${citation.lessonName}): Phương án ${normAnswer} ("${detectedCorrectText}") là đáp án chính xác theo chuẩn kiến thức bài học.`;
        } else if (!/trang\s+\d+/i.test(finalExplanation)) {
          finalExplanation = `[Căn cứ: ${citation.pageRange}, ${citation.textbookTitle} - ${citation.lessonName}] ${finalExplanation}`;
        }

        return {
          question: cleanQuestion,
          options: cleanOptions,
          answer: normAnswer,
          correctAnswerText: detectedCorrectText,
          explanation: finalExplanation,
          textbookPage: resolvedTextbookPage,
          imageUrl: resolvedImageUrl,
          imagePosition: resolvedPosition,
          optionImages: hasOptionImages ? resolvedOptionImages : undefined,
          imageCaption: q.imageCaption || undefined,
        };
      });

      testData.trueFalseQuestions = (testData.trueFalseQuestions || []).map((tf: any) => {
        let tfImg = resolveImg(tf.imageUrl);
        let tfScenario = (tf.scenario || '').trim().replace(/^(?:\*\*)?(?:câu|bài)\s+\d+[\.\:\-]\s*(?:\*\*)?\s*/i, '');
        const tfMatch = /\[HÌNH_ẢNH_ĐỀ_BÀI:\s*(IMG_\d+)\]/i.exec(tfScenario);
        if (tfMatch) {
          if (!tfImg && docxExtractedImages[tfMatch[1]]) {
            tfImg = docxExtractedImages[tfMatch[1]];
          }
          tfScenario = tfScenario.replace(/\[HÌNH_ẢNH_ĐỀ_BÀI:\s*IMG_\d+\]/gi, '').trim();
        }
        tfScenario = tfScenario.replace(/\[HÌNH_ẢNH_[^\]]+\]/gi, '').trim();

        const tfCitation = findTextbookReferenceForQuestion(tfScenario, (tf.statements || []).map((s: any) => s.statement).join(' '));
        return {
          scenario: tfScenario,
          explanation: tf.explanation || '',
          textbookPage: tf.textbookPage || tfCitation.fullCitation,
          imageUrl: tfImg,
          imageCaption: tf.imageCaption || undefined,
          statements: (tf.statements || []).map((s: any) => {
            const cleanStatement = String(s.statement || '').trim().replace(/^(?:\*\*)?[a-dA-D][\)\.]\s*(?:\*\*)?\s*/, '');
            const sCitation = findTextbookReferenceForQuestion(cleanStatement, tfScenario);
            const isAnsTrue = typeof s.answer === 'boolean' ? s.answer : true;
            let sExplanation = (s.explanation || '').trim();
            if (!sExplanation) {
              sExplanation = `Căn cứ theo nội dung tại ${sCitation.pageRange}, ${sCitation.textbookTitle}: Nhận định này là ${isAnsTrue ? 'ĐÚNG' : 'SAI'}.`;
            } else if (!/trang\s+\d+/i.test(sExplanation)) {
              sExplanation = `[Căn cứ: ${sCitation.pageRange}, ${sCitation.textbookTitle}] ${sExplanation}`;
            }
            return {
              statement: cleanStatement,
              answer: isAnsTrue,
              explanation: sExplanation,
              textbookPage: s.textbookPage || sCitation.fullCitation,
            };
          }),
        };
      });

      testData.essayQuestions = (testData.essayQuestions || []).map((eq: any) => {
        let eqImg = resolveImg(eq.imageUrl);
        let eqQ = (eq.question || '').trim().replace(/^(?:\*\*)?(?:câu|bài)\s+\d+[\.\:\-]\s*(?:\*\*)?\s*/i, '');
        const eqMatch = /\[HÌNH_ẢNH_ĐỀ_BÀI:\s*(IMG_\d+)\]/i.exec(eqQ);
        if (eqMatch) {
          if (!eqImg && docxExtractedImages[eqMatch[1]]) {
            eqImg = docxExtractedImages[eqMatch[1]];
          }
          eqQ = eqQ.replace(/\[HÌNH_ẢNH_ĐỀ_BÀI:\s*IMG_\d+\]/gi, '').trim();
        }
        eqQ = eqQ.replace(/\[HÌNH_ẢNH_[^\]]+\]/gi, '').trim();

        return {
          question: eqQ,
          suggestedAnswer: eq.suggestedAnswer || '',
          imageUrl: eqImg,
          imageCaption: eq.imageCaption || undefined,
        };
      });

      return res.json(testData);
    } catch (err: any) {
      console.error('Parse manual test error:', err);
      const formatted = formatGeminiErrorForUser(err, 'Lỗi khi phân tích đề thi từ file');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // AI Lesson Plan Generator (Kế hoạch bài dạy Tin học 10, 11, 12 theo Công văn 5512, tích hợp Năng lực số CV 3456 và tích hợp AI CV 2422 từ file SGK đính kèm)
  app.post('/api/generate-lesson-plan', async (req, res) => {
    try {
      const options: LessonPlanGenerationOptions = req.body || {};
      const grade = options.grade || 'Lớp 12';
      const topic = options.topic || 'Chủ đề 1: Máy tính và xã hội tri thức';
      const lessonTitle = options.lessonTitle || 'Bài 1: Làm quen với Trí tuệ nhân tạo';
      const periods = Number(options.periods) > 0 ? Number(options.periods) : 2;
      const schoolName = (options.schoolName || 'TRƯỜNG THPT ...').trim();
      const departmentName = (options.departmentName || 'TỔ: TIN HỌC').trim();
      const teacherName = (options.teacherName || 'Mai Thanh Vũ').replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim();
      const textbookName = (options.textbookName || 'Kết nối tri thức với cuộc sống').trim();

      const textbookRef = getLessonTextbookReference(grade, topic, lessonTitle);
      const appendix6Mapping = findAppendix6CyberSecurityForLesson(grade, lessonTitle);
      const atmGroupLabels =
        appendix6Mapping.atmGroups.length > 0
          ? appendix6Mapping.atmGroups
              .map((g) => `${g} (${ATM_GROUP_DESCRIPTIONS[g] || g})`)
              .join('; ')
          : 'Tích hợp lồng ghép an toàn thông tin, bảo vệ dữ liệu cá nhân và kiểm chứng độ tin cậy theo Phụ lục 6';

      // Process attached SGK file if provided (.docx, .pdf, .txt, or image)
      let extractedSgkText = '';
      let inlineFilePart: { inlineData: { data: string; mimeType: string } } | null = null;

      if (options.fileBase64 && typeof options.fileBase64 === 'string') {
        const cleanFileName = String(options.fileName || 'sgk_tinhoc').toLowerCase();
        const mimeType = String(options.mimeType || '').toLowerCase();

        if (cleanFileName.endsWith('.docx') || cleanFileName.endsWith('.doc') || mimeType.includes('wordprocessingml')) {
          try {
            const fileBuffer = Buffer.from(options.fileBase64, 'base64');
            const extracted = extractDocxTextWithAnnotations(fileBuffer);
            extractedSgkText = extracted.annotatedText || '';
          } catch (e) {
            console.warn('Failed to parse attached DOCX SGK file:', e);
          }
        } else if (cleanFileName.endsWith('.txt') || mimeType.includes('text/plain')) {
          try {
            extractedSgkText = Buffer.from(options.fileBase64, 'base64').toString('utf-8');
          } catch (e) {
            console.warn('Failed to decode attached TXT SGK file:', e);
          }
        } else if (cleanFileName.endsWith('.pdf') || mimeType.includes('pdf')) {
          inlineFilePart = {
            inlineData: {
              data: options.fileBase64,
              mimeType: 'application/pdf',
            },
          };
        } else if (mimeType.startsWith('image/') || /\.(png|jpg|jpeg|webp)$/i.test(cleanFileName)) {
          inlineFilePart = {
            inlineData: {
              data: options.fileBase64,
              mimeType: mimeType.startsWith('image/') ? mimeType : 'image/png',
            },
          };
        }
      }

      const lessonPlanSchema = {
        type: Type.OBJECT,
        properties: {
          lessonTitle: {
            type: Type.STRING,
            description: 'Tên bài dạy chính xác theo SGK đính kèm (ví dụ: BÀI 9: AN TOÀN TRÊN KHÔNG GIAN MẠNG).',
          },
          topic: {
            type: Type.STRING,
            description: 'Tên chủ đề theo SGK Tin học (ví dụ: Chủ đề 2: Mạng máy tính và Internet).',
          },
          integrationSubtitle: {
            type: Type.STRING,
            description: 'Dòng tiêu đề phụ ghi rõ mã Năng lực số và nhóm An toàn mạng toàn diện theo Phụ lục 6-7, ví dụ: "(Tích hợp Năng lực số – Mã 4.1.NC1a, 4.1.NC1b, 4.1.NC1c, 4.1.NC1d, 4.2.NC1a, 2.6.NC1b & An toàn mạng toàn diện – Nhóm ATM4 [B])".',
          },
          ppctInfo: {
            type: Type.STRING,
            description: 'Thông tin số tiết và tiết PPCT theo Phụ lục 6, ví dụ: "02 tiết (tiết 9, 10 theo PPCT – Phụ lục 6)".',
          },
          objectives: {
            type: Type.OBJECT,
            properties: {
              knowledge: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1. Về kiến thức: Danh sách các mục tiêu kiến thức theo SGK đính kèm.',
              },
              informaticsCompetencies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING, description: 'Mã năng lực tin học (NLa, NLb, NLc, NLd, NLe).' },
                    name: { type: Type.STRING, description: 'Tên thành phần năng lực tin học.' },
                    description: { type: Type.STRING, description: '2.a) Năng lực Tin học: Biểu hiện cụ thể học sinh đạt được theo YCCĐ SGK.' },
                  },
                  required: ['code', 'name', 'description'],
                },
              },
              digitalCompetencies3456: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING, description: 'Mã chỉ báo năng lực số cụ thể theo Phụ lục 6 & CV 3456 (ví dụ: 4.1.NC1a, 4.1.NC1b, 4.1.NC1c, 4.1.NC1d, 4.2.NC1a, 2.6.NC1b, 3.4.NC1a, 6.1.CB2a...).' },
                    domain: { type: Type.STRING, description: 'Miền năng lực số theo Công văn 3456.' },
                    indicator: { type: Type.STRING, description: 'Chỉ báo biểu hiện năng lực số cụ thể học sinh đạt được.' },
                    applicationInLesson: { type: Type.STRING, description: 'Các hoạt động cụ thể trong bài dạy thực hiện chỉ báo này (ví dụ: "Hoạt động 1, Hoạt động 2.1, Hoạt động 2.2, Hoạt động 3").' },
                  },
                  required: ['code', 'domain', 'indicator', 'applicationInLesson'],
                },
              },
              cyberSecurityCompetenciesAtm: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    atmGroup: { type: Type.STRING, description: 'Nhóm An toàn mạng toàn diện theo Phụ lục 6 (ví dụ: "Nhóm ATM4", "Nhóm ATM2, ATM6", "Nhóm ATM7").' },
                    level: { type: Type.STRING, description: 'Mức độ tích hợp theo Phụ lục 6: "[B]" (Bắt buộc) hoặc "[KK]" (Khuyến khích).' },
                    requirement: { type: Type.STRING, description: 'c) [Yêu cầu An toàn mạng toàn diện]: Nội dung yêu cầu cần đạt về An toàn mạng của bài học theo đúng Phụ lục 6 & mẫu KHBD Phụ lục 7.' },
                    processAndSkills: { type: Type.STRING, description: 'Quy trình vận dụng trong bài (ví dụ: Quy trình Nhận biết – Suy xét – Hành động; quy trình SIFT kiểm chứng thông tin; nguyên tắc sao lưu 3-2-1; kiểm thử mã nguồn AI...).' },
                    expectedProduct: { type: Type.STRING, description: 'Sản phẩm minh chứng của học sinh (ví dụ: Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động", Bộ thẻ tình huống/Hồ sơ tin nhắn, Bảng kiểm tự rà soát an toàn tài khoản, Sơ đồ ứng phó và lời khuyên hướng dẫn người thân – biểu hiện Bậc 5).' },
                  },
                  required: ['atmGroup', 'level', 'requirement', 'processAndSkills', 'expectedProduct'],
                },
              },
              generalCompetencies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: 'Tên năng lực chung (Tự chủ và tự học, Giao tiếp và hợp tác, Giải quyết vấn đề và sáng tạo).' },
                    description: { type: Type.STRING, description: 'Biểu hiện cụ thể gắn với việc hoàn thành Phiếu học tập số 1 và thảo luận nhóm.' },
                  },
                  required: ['name', 'description'],
                },
              },
              aiCompetencies2422: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    competencyArea: { type: Type.STRING, description: 'Mạch năng lực / Định hướng tích hợp AI theo Công văn 2422/BGDĐT-GDTrH.' },
                    learningObjective: { type: Type.STRING, description: 'Mục tiêu phát triển năng lực AI cho học sinh trong bài dạy.' },
                    aiToolAndMethod: { type: Type.STRING, description: 'Công cụ AI và phương pháp GV - HS sử dụng trong hoạt động dạy học.' },
                    ethicalAndSafetyNote: { type: Type.STRING, description: 'Nguyên tắc đạo đức AI, kiểm chứng kết quả với SGK và bảo mật dữ liệu cá nhân theo CV 2422 & ATM7.' },
                  },
                  required: ['competencyArea', 'learningObjective', 'aiToolAndMethod', 'ethicalAndSafetyNote'],
                },
              },
              qualities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: '3. Về phẩm chất: Tên phẩm chất (Trách nhiệm, Trung thực, Chăm chỉ).' },
                    description: { type: Type.STRING, description: 'Biểu hiện phẩm chất gắn với bài học, bảo vệ thông tin/tài khoản và văn hóa số.' },
                  },
                  required: ['name', 'description'],
                },
              },
              integratedObjective: {
                type: Type.STRING,
                description: '4. Mục tiêu tích hợp (chuẩn mẫu KHBD Phụ lục 7): Đoạn văn tổng hợp kết nối YCCĐ Tin học của bài + quy trình Nhận biết – Suy xét – Hành động cho Yêu cầu An toàn mạng toàn diện + hướng dẫn người thân cách ứng phó kèm mã chỉ báo (ví dụ: 4.1.NC1b; 4.1.NC1c; 4.1.NC1d – ATM4).',
              },
            },
            required: [
              'knowledge',
              'informaticsCompetencies',
              'digitalCompetencies3456',
              'cyberSecurityCompetenciesAtm',
              'generalCompetencies',
              'aiCompetencies2422',
              'qualities',
              'integratedObjective',
            ],
          },
          equipmentAndMaterials: {
            type: Type.OBJECT,
            properties: {
              teacherPreparation: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1. Giáo viên: SGK Tin học (trang cụ thể), máy tính, máy chiếu, Bộ ngữ liệu thẻ tình huống giả định, Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động" (khổ A3), Bảng kiểm tự rà soát (5 câu), Sơ đồ ứng phó và Rubric đánh giá (mục IV).',
              },
              studentPreparation: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2. Học sinh: SGK Tin học, vở ghi; lưu ý an toàn không yêu cầu học sinh truy cập tài khoản thật hay nhập dữ liệu cá nhân thật trên lớp.',
              },
            },
            required: ['teacherPreparation', 'studentPreparation'],
          },
          activities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: {
                  type: Type.STRING,
                  description: 'Tên hoạt động theo đúng mẫu KHBD Phụ lục 7 & CV 5512 (ví dụ: "1. Hoạt động 1: Mở đầu – Xác định vấn đề", "2.1. Tìm hiểu...", "2.2. Phòng phân tích tình huống: Nhận biết – Suy xét – Hành động (nội dung thực hiện mục tiêu tích hợp trọng tâm)", "3. Hoạt động 3: Luyện tập", "4. Hoạt động 4: Vận dụng").',
                },
                durationMinutes: { type: Type.INTEGER },
                psychologicalSafetyNote: {
                  type: Type.STRING,
                  description: 'Lưu ý an toàn tâm lí và bảo mật dữ liệu (nếu có, đặc biệt ở hoạt động phân tích tình huống An toàn mạng: các mẫu tình huống là giả định, không dùng thông tin thật của học sinh/gia đình).',
                },
                objective: { type: Type.STRING, description: 'a) Mục tiêu của hoạt động.' },
                integrationCode: {
                  type: Type.STRING,
                  description: 'Mã chỉ báo tích hợp ghi ngay dưới mục tiêu hoạt động theo mẫu Phụ lục 7 (ví dụ: "NLS 4.1.NC1b (Nhận biết), 4.1.NC1d (Suy xét – kiểm chứng độ tin cậy), 4.1.NC1c (Hành động); Yêu cầu An toàn mạng toàn diện – Nhóm ATM4 [B]").',
                },
                content: { type: Type.STRING, description: 'b) Nội dung hoạt động (bám sát SGK đính kèm và nhiệm vụ phân tích Nhận biết – Suy xét – Hành động).' },
                product: { type: Type.STRING, description: 'c) Sản phẩm học tập cụ thể (Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động", Bảng tổng kết, Bảng kiểm tự rà soát 5 câu + kế hoạch 3 việc, Sơ đồ ứng phó + ghi chép hướng dẫn người thân).' },
                implementation: {
                  type: Type.OBJECT,
                  properties: {
                    step1TransferTask: { type: Type.STRING, description: 'Bước 1 - Chuyển giao nhiệm vụ.' },
                    step2PerformTask: { type: Type.STRING, description: 'Bước 2 - Thực hiện nhiệm vụ.' },
                    step3ReportDiscuss: { type: Type.STRING, description: 'Bước 3 - Báo cáo, thảo luận.' },
                    step4ConcludeJudge: { type: Type.STRING, description: 'Bước 4 - Kết luận, nhận định (lấy minh chứng đánh giá thường xuyên theo rubric mục IV).' },
                  },
                  required: ['step1TransferTask', 'step2PerformTask', 'step3ReportDiscuss', 'step4ConcludeJudge'],
                },
                digitalCompetencyIntegration3456: {
                  type: Type.STRING,
                  description: 'Mô tả cụ thể việc tích hợp Năng lực số (mã NLS theo Phụ lục 6 & CV 3456) trong hoạt động này.',
                },
                cyberSecurityIntegrationAtm: {
                  type: Type.STRING,
                  description: 'Mô tả cụ thể việc tích hợp An toàn mạng toàn diện (Nhóm ATM theo Phụ lục 6-7, quy trình Nhận biết – Suy xét – Hành động và sản phẩm minh chứng) trong hoạt động này.',
                },
                aiIntegration2422: {
                  type: Type.STRING,
                  description: 'Mô tả cụ thể việc tích hợp Trí tuệ nhân tạo (AI) có trách nhiệm theo Công văn 2422 trong hoạt động này.',
                },
              },
              required: [
                'id',
                'title',
                'durationMinutes',
                'objective',
                'integrationCode',
                'content',
                'product',
                'implementation',
                'digitalCompetencyIntegration3456',
                'cyberSecurityIntegrationAtm',
                'aiIntegration2422',
              ],
            },
          },
          assessmentRubric: {
            type: Type.ARRAY,
            description: 'IV. CÔNG CỤ ĐÁNH GIÁ HOẠT ĐỘNG TÍCH HỢP NLS - ATM: Gồm 4 tiêu chí chuẩn mẫu Phụ lục 7 (1. NHẬN BIẾT – Nhận diện dấu hiệu; 2. SUY XÉT – Phân tích thủ đoạn/rủi ro và kiểm chứng; 3. HÀNH ĐỘNG – Hành động an toàn; 4. Hướng dẫn người khác – biểu hiện Bậc 5) với 4 mức đánh giá Tốt, Khá, Đạt, Chưa đạt theo Thông tư 22/2021/TT-BGDĐT.',
            items: {
              type: Type.OBJECT,
              properties: {
                criteria: { type: Type.STRING, description: 'Tiêu chí (chỉ báo), ví dụ: "1. NHẬN BIẾT – Nhận diện dấu hiệu (4.1.NC1b; ATM4)"' },
                levelGood: { type: Type.STRING, description: 'Mức Tốt' },
                levelFair: { type: Type.STRING, description: 'Mức Khá' },
                levelPass: { type: Type.STRING, description: 'Mức Đạt' },
                levelNeedEffort: { type: Type.STRING, description: 'Mức Chưa đạt' },
              },
              required: ['criteria', 'levelGood', 'levelFair', 'levelPass', 'levelNeedEffort'],
            },
          },
          rubricConclusionRule: {
            type: Type.STRING,
            description: 'Quy ước kết luận dưới bảng Rubric theo Thông tư 22/2021/TT-BGDĐT (ví dụ: Nhóm đạt yêu cầu ATM và các chỉ báo NLS khi đạt từ mức Đạt trở lên ở cả bốn tiêu chí; tiêu chí 4 đồng thời là minh chứng cho biểu hiện Bậc 5 – hướng dẫn người khác cách ứng phó...).',
          },
          worksheetSampleAnswers: {
            type: Type.ARRAY,
            description: 'V. GHI CHÚ CHO GIÁO VIÊN: GỢI Ý ĐÁP ÁN PHIẾU HỌC TẬP SỐ 1 (Bảng 5 cột gồm 4-6 Mẫu/Tình huống giả định cụ thể: Mẫu / Kết luận | NHẬN BIẾT – Dấu hiệu bất thường | SUY XÉT – Thủ đoạn, nguy cơ, cách kiểm chứng | HÀNH ĐỘNG – Hành động an toàn (theo thứ tự) | Lời khuyên gửi người thân).',
            items: {
              type: Type.OBJECT,
              properties: {
                sampleAndConclusion: { type: Type.STRING, description: 'Cột 1: Mẫu / Kết luận (ví dụ: "Mẫu 1: ❌ Lừa đảo" hoặc "Mẫu 6: ✅ Hợp lệ")' },
                recognizeSigns: { type: Type.STRING, description: 'Cột 2: NHẬN BIẾT – Dấu hiệu bất thường' },
                considerTacticsAndVerify: { type: Type.STRING, description: 'Cột 3: SUY XÉT – Thủ đoạn, nguy cơ, cách kiểm chứng' },
                safeActionSequence: { type: Type.STRING, description: 'Cột 4: HÀNH ĐỘNG – Hành động an toàn (theo thứ tự mũi tên →)' },
                adviceForRelatives: { type: Type.STRING, description: 'Cột 5: Lời khuyên gửi người thân (ngắn gọn, dễ nhớ, đặt trong ngoặc kép)' },
              },
              required: [
                'sampleAndConclusion',
                'recognizeSigns',
                'considerTacticsAndVerify',
                'safeActionSequence',
                'adviceForRelatives',
              ],
            },
          },
        },
        required: [
          'lessonTitle',
          'topic',
          'integrationSubtitle',
          'ppctInfo',
          'objectives',
          'equipmentAndMaterials',
          'activities',
          'assessmentRubric',
          'rubricConclusionRule',
          'worksheetSampleAnswers',
        ],
      };

      const selectedDomainsText = Array.isArray(options.selectedDigitalDomains3456) && options.selectedDigitalDomains3456.length > 0
        ? options.selectedDigitalDomains3456.join('; ')
        : 'Tất cả 6 miền năng lực số cốt lõi theo Công văn 3456/BGDĐT-GDTrH';

      const selectedAtmGroupsText = Array.isArray(options.selectedCyberSecurityAtmGroups) && options.selectedCyberSecurityAtmGroups.length > 0
        ? options.selectedCyberSecurityAtmGroups.join('; ')
        : atmGroupLabels;

      const selectedAiModesText = Array.isArray(options.selectedAiModes2422) && options.selectedAiModes2422.length > 0
        ? options.selectedAiModes2422.join('; ')
        : 'Tích hợp toàn diện theo Công văn 2422/BGDĐT-GDTrH';

      const prompt = `
Bạn là Chuyên gia Sư phạm Tin học THPT hàng đầu của Bộ Giáo dục và Đào tạo Việt Nam.
Hãy biên soạn một **KẾ HOẠCH BÀI DẠY (GIÁO ÁN MINH HOẠ)** môn **Tin học (${grade})** hoàn chỉnh, chi tiết, chuẩn mực theo đúng **MẪU KẾ HOẠCH BÀI DẠY MINH HOẠ (PHỤ LỤC 7)** và **BẢNG KẾ HOẠCH DẠY HỌC TIN HỌC TÍCH HỢP NLS - ATM CẤP THPT (PHỤ LỤC 6)** đính kèm, kết hợp đồng bộ:
1. **Công văn số 5512/BGDĐT-GDTrH** (cấu trúc I. Mục tiêu; II. Thiết bị dạy học và học liệu; III. Tiến trình dạy học; IV. Công cụ đánh giá hoạt động tích hợp NLS - ATM; V. Ghi chú cho giáo viên: Gợi ý đáp án Phiếu học tập số 1).
2. **Phụ lục 6 & Phụ lục 7 - Tích hợp Năng lực số (CV 3456) và An toàn mạng toàn diện (ATM1 đến ATM8)**:
   - Ghi rõ các mã chỉ báo Năng lực số chuẩn xác theo Phụ lục 6 (ví dụ: \`4.1.NC1a\`, \`4.1.NC1b\`, \`4.1.NC1c\`, \`4.1.NC1d\`, \`4.2.NC1a\`, \`2.6.NC1b\`, \`3.4.NC1a\`, \`6.1.CB2a\`...) và nhóm An toàn mạng toàn diện (\`ATM1\`..\`ATM8\`, mức \`[B]\` Bắt buộc hoặc \`[KK]\` Khuyến khích).
   - Trong mục **I. MỤC TIÊU**, bắt buộc có đầy đủ:
     + \`1. Về kiến thức\`
     + \`2. Về năng lực\`: gồm \`a) Năng lực Tin học\`, \`b) Năng lực số\` (ghi rõ mã chỉ báo + biểu hiện + áp dụng tại Hoạt động nào), \`c) [Yêu cầu An toàn mạng toàn diện] (Nhóm ATM... – mức [B]/[KK])\`, \`d) Năng lực chung\`, \`e) Tích hợp AI theo CV 2422\`.
     + \`3. Về phẩm chất\` (Trách nhiệm, Trung thực, Chăm chỉ).
     + \`4. Mục tiêu tích hợp\`: Đoạn văn tổng hợp kết nối YCCĐ Tin học + Yêu cầu An toàn mạng toàn diện theo quy trình **Nhận biết – Suy xét – Hành động** + hướng dẫn người thân cách ứng phó (biểu hiện Bậc 5) kèm mã chỉ báo \`(NLS... – ATM...)\`.
3. **Trong mục III. TIẾN TRÌNH DẠY HỌC (Theo mẫu Phụ lục 7)**:
   - Mỗi hoạt động (1, 2.1, 2.2, 2.3, 2.4, 3, 4) đều phải có dòng **Mã chỉ báo tích hợp:** (ví dụ: \`NLS 4.1.NC1b (Nhận biết), 4.1.NC1d (Suy xét – kiểm chứng độ tin cậy), 4.1.NC1c (Hành động); Yêu cầu An toàn mạng toàn diện – Nhóm ATM4 [B]\`).
   - Thiết kế hoạt động trọng tâm thực hiện mục tiêu tích hợp An toàn mạng (như phân tích bộ thẻ tình huống / Hồ sơ tin nhắn / kịch bản giả định theo 3 bước **Nhận biết – Suy xét – Hành động**, có *Lưu ý an toàn tâm lí*, sản phẩm là **Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động"**, **Bảng kiểm tự rà soát an toàn (5 câu)**, **Sơ đồ ứng phó** và **Lời khuyên hướng dẫn người thân**).
4. **Trong mục IV. CÔNG CỤ ĐÁNH GIÁ HOẠT ĐỘNG TÍCH HỢP NLS - ATM**:
   - Xây dựng bảng Rubric đánh giá Phiếu học tập số 1 theo **Thông tư 22/2021/TT-BGDĐT** gồm 4 mức: **Tốt | Khá | Đạt | Chưa đạt** cho 4 tiêu chí chuẩn mẫu Phụ lục 7:
     1. \`1. NHẬN BIẾT – Nhận diện dấu hiệu (...; ATM...)\`
     2. \`2. SUY XÉT – Phân tích thủ đoạn/rủi ro và kiểm chứng (...; ATM...)\`
     3. \`3. HÀNH ĐỘNG – Hành động an toàn (...; ATM...)\`
     4. \`4. Hướng dẫn người khác (biểu hiện Bậc 5; ATM...)\`
   - Kèm theo **Quy ước kết luận** đánh giá thường xuyên theo Thông tư 22/2021/TT-BGDĐT.
5. **Trong mục V. GHI CHÚ CHO GIÁO VIÊN: GỢI Ý ĐÁP ÁN PHIẾU HỌC TẬP SỐ 1**:
   - Xây dựng bảng gợi ý đáp án chi tiết gồm **5 đến 6 Mẫu/Tình huống giả định** (bao gồm các mẫu rủi ro/lừa đảo/vi phạm \`❌\` và ít nhất 1 mẫu an toàn/hợp lệ \`✅\` để học sinh phân biệt) theo đúng 5 cột của mẫu KHBD đính kèm:
     \`Mẫu / Kết luận\` | \`NHẬN BIẾT – Dấu hiệu bất thường\` | \`SUY XÉT – Thủ đoạn, nguy cơ, cách kiểm chứng\` | \`HÀNH ĐỘNG – Hành động an toàn (theo thứ tự)\` | \`Lời khuyên gửi người thân\`.

======================================================================
THÔNG TIN BÀI DẠY & CHỈ SỐ PHỤ LỤC 6 ĐỐI CHIẾU CHÍNH XÁC CHO BÀI NÀY:
======================================================================
- **Khối lớp:** ${grade}
- **Chủ đề:** ${topic}
- **Tên bài dạy:** ${lessonTitle}
- **Thời lượng thực hiện:** ${periods} tiết (${periods * 45} phút) — Tiết PPCT theo Phụ lục 6: ${appendix6Mapping.ppctPeriods} (${appendix6Mapping.periods})
- **Chỉ báo Năng lực số (NLS) theo Phụ lục 6 của bài này:** ${appendix6Mapping.nlsCodes.join(', ')}
- **Nhóm An toàn mạng toàn diện (ATM) theo Phụ lục 6 của bài này:** ${appendix6Mapping.atmGroups.length > 0 ? `${appendix6Mapping.atmGroups.join(', ')} (Mức: [${appendix6Mapping.level || 'KK'}])` : 'Tích hợp ATM theo ngữ cảnh bài học'}
- **Chi tiết nhóm ATM:** ${selectedAtmGroupsText}
${appendix6Mapping.cyberSecurityRequirement ? `- **[Yêu cầu An toàn mạng toàn diện] chuẩn theo Phụ lục 6 của bài này (BẮT BUỘC ĐƯA NGUYÊN VẸN VÀO MỤC I.2.c VÀ TRIỂN KHAI TRONG HOẠT ĐỘNG DẠY HỌC):**\n  "${appendix6Mapping.cyberSecurityRequirement}"` : ''}
${appendix6Mapping.suggestedProductsAndActivities ? `- **Sản phẩm học tập & Học liệu tích hợp An toàn mạng bắt buộc có trong bài:**\n  ${appendix6Mapping.suggestedProductsAndActivities}` : ''}
- **Tài liệu SGK tham chiếu:** "${textbookRef.textbookFile}" (${textbookRef.textbookTitle}, ${textbookRef.pageRange})
- **Kiến thức cốt lõi chuẩn của bài học trong SGK:**
${textbookRef.keyFacts}
- **Các khái niệm trọng tâm trong SGK:** ${textbookRef.coreConcepts.join(', ')}
${options.fileName ? `- **Tệp SGK giáo viên đính kèm trực tiếp:** "${options.fileName}"` : ''}
${extractedSgkText ? `\n======================================================================\nNỘI DUNG TRÍCH XUẤT TRỰC TIẾP TỪ FILE SGK ĐÍNH KÈM ("${options.fileName}"):\n======================================================================\n${extractedSgkText.slice(0, 28000)}\n======================================================================` : ''}
- **Miền Năng lực số ưu tiên tích hợp (CV 3456):** ${selectedDomainsText}
- **Định hướng tích hợp AI ưu tiên (CV 2422):** ${selectedAiModesText}
${options.additionalInstructions ? `- **Yêu cầu sư phạm bổ sung của Giáo viên:** ${options.additionalInstructions}` : ''}

Trả về kết quả JSON hợp lệ theo đúng schema.
`;

      const contentsPayload = inlineFilePart
        ? [inlineFilePart, { text: prompt }]
        : prompt;

      const { response } = await generateWithFallback(
        contentsPayload,
        {
          responseMimeType: 'application/json',
          responseSchema: lessonPlanSchema,
        },
        DEFAULT_CANDIDATE_MODELS,
        'GenerateLessonPlan5512'
      );

      const jsonText = response.text ? response.text.trim() : '{}';
      const parsed = JSON.parse(jsonText);

      const nowIso = new Date().toISOString();
      const defaultSubtitle = `(Tích hợp Năng lực số – Mã ${appendix6Mapping.nlsCodes.join(', ')}${
        appendix6Mapping.atmGroups.length > 0
          ? ` & An toàn mạng toàn diện – Nhóm ${appendix6Mapping.atmGroups.join(', ')} [${appendix6Mapping.level || 'KK'}]`
          : ''
      })`;

      const lessonPlan: LessonPlan5512 = {
        id: 'KHBD-' + Date.now().toString(36).toUpperCase().slice(-6),
        schoolName,
        departmentName,
        teacherName,
        subject: 'Tin học',
        grade,
        topic: parsed.topic || topic,
        lessonTitle: parsed.lessonTitle || lessonTitle,
        integrationSubtitle: parsed.integrationSubtitle || defaultSubtitle,
        ppctInfo: parsed.ppctInfo || `0${periods} tiết (tiết ${appendix6Mapping.ppctPeriods} theo PPCT – Phụ lục 6)`,
        periods,
        textbookName,
        sourceFileName: options.fileName || textbookRef.textbookFile,
        createdAt: nowIso,
        objectives: {
          knowledge: Array.isArray(parsed.objectives?.knowledge) ? parsed.objectives.knowledge : [],
          generalCompetencies: Array.isArray(parsed.objectives?.generalCompetencies) ? parsed.objectives.generalCompetencies : [],
          informaticsCompetencies: Array.isArray(parsed.objectives?.informaticsCompetencies) ? parsed.objectives.informaticsCompetencies : [],
          digitalCompetencies3456: Array.isArray(parsed.objectives?.digitalCompetencies3456) ? parsed.objectives.digitalCompetencies3456 : [],
          cyberSecurityCompetenciesAtm: Array.isArray(parsed.objectives?.cyberSecurityCompetenciesAtm)
            ? parsed.objectives.cyberSecurityCompetenciesAtm
            : appendix6Mapping.cyberSecurityRequirement
            ? [
                {
                  atmGroup: `Nhóm ${appendix6Mapping.atmGroups.join(', ') || 'ATM4'}`,
                  level: `[${appendix6Mapping.level || 'B'}]`,
                  requirement: appendix6Mapping.cyberSecurityRequirement,
                  processAndSkills: 'Quy trình Nhận biết – Suy xét – Hành động và kiểm chứng qua kênh độc lập.',
                  expectedProduct:
                    appendix6Mapping.suggestedProductsAndActivities ||
                    'Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động", Bảng kiểm tự rà soát và Sơ đồ ứng phó.',
                },
              ]
            : [],
          aiCompetencies2422: Array.isArray(parsed.objectives?.aiCompetencies2422) ? parsed.objectives.aiCompetencies2422 : [],
          qualities: Array.isArray(parsed.objectives?.qualities) ? parsed.objectives.qualities : [],
          integratedObjective: parsed.objectives?.integratedObjective || '',
        },
        equipmentAndMaterials: {
          teacherPreparation: Array.isArray(parsed.equipmentAndMaterials?.teacherPreparation)
            ? parsed.equipmentAndMaterials.teacherPreparation
            : [],
          studentPreparation: Array.isArray(parsed.equipmentAndMaterials?.studentPreparation)
            ? parsed.equipmentAndMaterials.studentPreparation
            : [],
        },
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        assessmentRubric: Array.isArray(parsed.assessmentRubric) ? parsed.assessmentRubric : [],
        rubricConclusionRule:
          parsed.rubricConclusionRule ||
          'Nhóm đạt yêu cầu An toàn mạng toàn diện (ATM) và các chỉ báo Năng lực số khi đạt từ mức Đạt trở lên ở cả bốn tiêu chí; tiêu chí 4 đồng thời là minh chứng cho biểu hiện Bậc 5 (hướng dẫn người khác cách ứng phó). Kết quả dùng để nhận xét trong đánh giá thường xuyên (Thông tư số 22/2021/TT-BGDĐT), không quy đổi điểm, không lập hồ sơ minh chứng riêng.',
        worksheetSampleAnswers: Array.isArray(parsed.worksheetSampleAnswers)
          ? parsed.worksheetSampleAnswers
          : [],
      };

      // Persist generated lesson plan on server so desktop and mobile stay synchronized
      try {
        const allPlans = getSyncedLessonPlans();
        deletedLessonPlanIds.delete(lessonPlan.id);
        const filtered = allPlans.filter(p => p.id !== lessonPlan.id);
        persistLessonPlansToDisk([lessonPlan, ...filtered].slice(0, 100));
      } catch (persistErr) {
        console.warn('Could not persist generated lesson plan:', persistErr);
      }

      return res.json(lessonPlan);
    } catch (err: any) {
      console.error('Generate lesson plan 5512 error:', err);
      const formatted = formatGeminiErrorForUser(err, 'Lỗi khi soạn Kế hoạch bài dạy 5512 bằng AI');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Synthesize YCCĐ-aligned structured review content (main content + practical steps + commands/calculations & examples)
  app.post('/api/generate-review-content', async (req, res) => {
    try {
      const { grade, lessons } = req.body || {};
      if (!Array.isArray(lessons) || lessons.length === 0) {
        return res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 bài học để soạn nội dung ôn tập.' });
      }

      const boundedLessons = lessons.slice(0, 6).map((l: any) => ({
        id: String(l?.id || ''),
        lessonTitle: String(l?.lessonTitle || ''),
        topic: String(l?.topic || ''),
        requirementSummary: String(l?.requirementSummary || ''),
        coreSummary: String(l?.coreSummary || ''),
        coreConcepts: Array.isArray(l?.coreConcepts) ? l.coreConcepts.map(String) : [],
      }));

      const lessonsContext = boundedLessons
        .map(
          (l, i) => `--- BÀI ${i + 1} ---
ID: ${l.id}
Tên bài: ${l.lessonTitle}
Chủ đề: ${l.topic}
Yêu cầu cần đạt (YCCĐ): ${l.requirementSummary || 'Bám sát chương trình GDPT 2018 môn Tin học'}
Từ khoá cốt lõi: ${l.coreConcepts.join(', ')}
Tóm tắt SGK tham khảo:
${l.coreSummary}`
        )
        .join('\n\n');

      const prompt = `Bạn là giáo viên cốt cán môn Tin học THPT (${grade || 'THPT'}, bộ sách Kết nối tri thức với cuộc sống - GDPT 2018).
Hãy biên soạn NỘI DUNG ÔN TẬP CỐT LÕI cho từng bài học sau đây, tuân thủ TUYỆT ĐỐI 4 yêu cầu:
1. "coreSummary" (Nội dung cốt lõi bám sát YCCĐ & Từ khoá/Quy tắc/Nguyên tắc): Chắt lọc đúng nội dung trọng tâm của bài theo Yêu cầu cần đạt (YCCĐ). BẮT BUỘC liệt kê rõ các từ khoá quan trọng, các quy tắc, nguyên tắc, quy định (nếu có) của bài học theo Sách giáo khoa, trình bày đánh số 1., 2., 3. ngắn gọn, chính xác, KHÔNG bịa kiến thức ngoài SGK.
2. "practicalSteps" (Các bước thao tác thực hành): Nếu bài có thao tác thực hành phần mềm/thiết bị/mạng/CSDL/web (ví dụ Inkscape, GIMP, HeidiSQL, làm phim, chia sẻ mạng, tạo trang web, sử dụng thiết bị số, viết & gỡ lỗi chương trình...), viết rõ từng bước "Bước 1: ...\\nBước 2: ...". Nếu bài thuần lí thuyết không có thao tác thực hành thì trả về chuỗi rỗng "".
3. "commandsAndExamples" (Ý nghĩa câu lệnh / Công thức tính toán & Ví dụ minh hoạ): Nếu bài có tính toán (đổi đơn vị đo thông tin, nhị phân ↔ thập phân, phép toán lôgic, tính dung lượng ảnh, cổng lôgic, địa chỉ IPv4...) HOẶC có câu lệnh/thẻ code (Python, SQL, HTML, CSS), hãy:
   - Nêu rõ ý nghĩa của từng câu lệnh / thẻ / công thức cốt lõi trong bài.
   - Đưa ra 1 ví dụ minh hoạ ngắn gọn, dễ hiểu kèm kết quả cụ thể để học sinh tự ôn được ngay.
   - Nếu bài không có tính toán hay câu lệnh code thì trả về chuỗi rỗng "".
4. Giữ nguyên trường "id" đúng như đầu vào cho từng bài.

DANH SÁCH BÀI HỌC CẦN SOẠN:
${lessonsContext}`;

      const { response } = await generateWithFallback(
        prompt,
        {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: 'ID bài học giống hệt đầu vào' },
                coreSummary: { type: Type.STRING, description: 'Nội dung chính cốt lõi bám sát YCCĐ' },
                practicalSteps: { type: Type.STRING, description: 'Các bước thao tác thực hành nếu bài có thực hành, ngược lại để rỗng' },
                commandsAndExamples: { type: Type.STRING, description: 'Ý nghĩa các câu lệnh (HTML, CSS, Python, SQL) hoặc công thức tính toán kèm ví dụ minh hoạ dễ hiểu; để rỗng nếu bài không có' },
              },
              required: ['id', 'coreSummary', 'practicalSteps', 'commandsAndExamples'],
            },
          },
        },
        DEFAULT_CANDIDATE_MODELS,
        'GenerateReviewContent'
      );

      const rawText = (response.text || '[]').trim();
      const parsed = JSON.parse(rawText);
      return res.json({ items: Array.isArray(parsed) ? parsed : [] });
    } catch (err: any) {
      console.error('Generate review content error:', err);
      const formatted = formatGeminiErrorForUser(err, 'Lỗi khi AI biên soạn nội dung ôn tập');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // On-demand AI explanation generator strictly grounded in attached textbooks with exact textbook page
  app.post('/api/explain-question', async (req, res) => {
    try {
      const { questionText, options, correctChoice, correctText, type = 'mc', statementText, isTrue } = req.body;

      // Tự động tìm kiếm và định vị chính xác bài học và số trang trong SGK Tin học
      const citation = findTextbookReferenceForQuestion(
        questionText || '',
        options ? Object.values(options).join(' ') : statementText || ''
      );

      let prompt = '';
      if (type === 'tf') {
        prompt = `Bạn là giáo viên chuyên môn môn Tin học THPT theo chương trình GDPT 2018.
DỰA VÀO NỘI DUNG 3 BỘ SÁCH GIÁO KHOA TIN HỌC THPT ĐÍNH KÈM (Bộ sách Kết nối tri thức với cuộc sống - NXB Giáo dục Việt Nam: Tin học 10, Tin học 11, Tin học 12).
Tài liệu tham khảo đối chiếu: ${citation.textbookTitle}, ${citation.lessonName}, ${citation.pageRange}.

Hãy giải thích ngắn gọn, súc tích và chuẩn mực khoa học (2-3 câu) vì sao nhận định sau đây là ${isTrue ? 'ĐÚNG' : 'SAI'}:
- Tình huống bài học: "${questionText || ''}"
- Nhận định cần xét: "${statementText || questionText}"
- Kết luận: ${isTrue ? 'ĐÚNG' : 'SAI'}

YÊU CẦU BẮT BUỘC:
1. ĐƯA RA NỘI DUNG ĐÚNG CỦA CÂU HỎI Ở TRANG NÀO TRONG SÁCH GIÁO KHOA: Mở đầu bằng chỉ dẫn cụ thể (ví dụ: "Căn cứ theo nội dung tại ${citation.pageRange}, ${citation.textbookTitle} (${citation.lessonName}): ...").
2. Dẫn chứng căn cứ lý thuyết / quy tắc / định nghĩa chuẩn từ Sách giáo khoa Tin học THPT.
3. Nêu rõ nguyên nhân vì sao nhận định là ${isTrue ? 'Đúng' : 'Sai'}.
4. Trả về trực tiếp lời giải thích súc tích để giáo viên hiển thị trực tiếp khi Xem & Chấm bài thi của học sinh. Không dùng lời chào rườm rà.`;
      } else {
        const optSummary = options ? `\nPhương án A: ${options.A}\nPhương án B: ${options.B}\nPhương án C: ${options.C}\nPhương án D: ${options.D}` : '';
        const answerText = correctText || (options ? options[correctChoice] : '');
        prompt = `Bạn là giáo viên chuyên môn môn Tin học THPT theo chương trình GDPT 2018.
DỰA VÀO NỘI DUNG 3 BỘ SÁCH GIÁO KHOA TIN HỌC THPT ĐÍNH KÈM (Bộ sách Kết nối tri thức với cuộc sống - NXB Giáo dục Việt Nam: Tin học 10, Tin học 11, Tin học 12).
Tài liệu tham khảo đối chiếu: ${citation.textbookTitle}, ${citation.lessonName}, ${citation.pageRange}.

Câu hỏi trắc nghiệm: "${questionText}"${optSummary}
Đáp án đúng là: Phương án ${correctChoice} ("${answerText}")

YÊU CẦU BẮT BUỘC:
1. ĐƯA RA NỘI DUNG ĐÚNG CỦA CÂU HỎI Ở TRANG NÀO TRONG SÁCH GIÁO KHOA: Mở đầu bằng trích dẫn trang cụ thể trong SGK (ví dụ: "Căn cứ theo nội dung tại ${citation.pageRange}, ${citation.textbookTitle} (${citation.lessonName}): ...").
2. Dựa vào nội dung tài liệu Sách giáo khoa Tin học THPT đính kèm, giải thích chi tiết, rõ ràng (2-4 câu) tại sao Phương án ${correctChoice} ("${answerText}") là đáp án chính xác.
3. Trích dẫn khái niệm/bài học/nguyên lý trong SGK Tin học làm căn cứ thuyết phục.
4. Nếu cần, nêu ngắn gọn vì sao các phương án còn lại chưa đúng.
5. Trả về trực tiếp văn bản giải thích súc tích, chuyên nghiệp để giáo viên xem trong chức năng "Xem & Chấm" bài thi.`;
      }

      let explanation = '';
      try {
        const { response: aiResp } = await generateWithFallback(
          prompt,
          {},
          DEFAULT_CANDIDATE_MODELS,
          'ExplainQuestion'
        );
        if (aiResp.text && aiResp.text.trim()) {
          explanation = aiResp.text.trim();
        }
      } catch (explainErr: any) {
        console.warn('[ExplainQuestion] AI explanation failed, using textbook citation fallback:', explainErr?.message || explainErr);
      }

      if (!explanation) {
        const answerText = correctText || (options ? options[correctChoice] : '');
        explanation = `Căn cứ theo nội dung tại ${citation.pageRange}, ${citation.textbookTitle} (${citation.lessonName}): Phương án ${correctChoice} ("${answerText}") là đáp án chính xác theo chuẩn kiến thức bài học.`;
      } else if (!/trang\s+\d+/i.test(explanation)) {
        explanation = `Căn cứ theo nội dung tại ${citation.pageRange}, ${citation.textbookTitle} (${citation.lessonName}): ${explanation}`;
      }

      return res.json({ 
        explanation,
        textbookPage: citation.fullCitation,
        pageRange: citation.pageRange,
        textbookTitle: citation.textbookTitle,
        lessonName: citation.lessonName,
      });
    } catch (err: any) {
      console.error('Explain question error:', err);
      return res.status(500).json({ error: err.message || 'Lỗi khi tạo lời giải thích.' });
    }
  });

  // Server Info endpoint to detect public URL for student access
  app.get('/api/server-info', (req, res) => {
    const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
    const rawProto = (req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http')).toString();
    let publicHost = rawHost;
    
    // Always return the exact current server URL so teacher and students connect to the same server
    let publicBaseUrl = DEFAULT_SHARED_APP_URL;
    if (rawHost && !rawHost.includes('localhost') && !rawHost.includes('127.0.0.1')) {
      publicBaseUrl = `${rawProto}://${publicHost}`;
    }

    res.json({
      host: rawHost,
      publicHost,
      publicBaseUrl,
      defaultSharedUrl: DEFAULT_SHARED_APP_URL,
      timestamp: new Date().toISOString(),
    });
  });

  // Real-time Server-Sent Events (SSE) for instant live updates across devices
  const sseClients = new Set<express.Response>();

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify({ type: 'connected', time: Date.now() })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch (_) {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  const broadcastEvent = (type: string, data: any) => {
    const payload = `data: ${JSON.stringify({ type, data, submission: data, timestamp: Date.now() })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch (_) {
        sseClients.delete(client);
      }
    }
  };

  // 1. Create and Publish Exam for Online Test
  app.post('/api/exams', (req, res) => {
    try {
      const { 
        test, 
        allowReview = true, 
        shuffleQuestions = true, 
        shuffleOptions = true,
        preventScreenExit = true,
        maxScreenExitsAllowed = 3,
        preferredId
      } = req.body || {};

      if (!test || typeof test !== 'object') {
        return res.status(400).json({ error: 'Dữ liệu bài thi không hợp lệ.' });
      }

      const normalizedTest: Test = {
        ...test,
        title: (test.title && String(test.title).trim()) || 'ĐỀ KIỂM TRA MỚI',
        duration: Number(test.duration) > 0 ? Number(test.duration) : 45,
        multipleChoiceQuestions: Array.isArray(test.multipleChoiceQuestions) ? test.multipleChoiceQuestions : [],
        trueFalseQuestions: Array.isArray(test.trueFalseQuestions) ? test.trueFalseQuestions : [],
        essayQuestions: Array.isArray(test.essayQuestions) ? test.essayQuestions : [],
      };

      const allExams = getSyncedExams();

      let examId = typeof preferredId === 'string' && preferredId.trim().length >= 4
        ? preferredId.trim().toUpperCase()
        : generateExamId();
      while (allExams.some(e => (e.id || '').trim().toUpperCase() === examId)) {
        examId = generateExamId();
      }

      deletedExamIds.delete(examId);

      const authorId = (req.body?.createdBy || req.headers['x-user-id'] || 'USR-ADMIN-01').toString().trim();
      let rawName = req.body?.createdByName || req.headers['x-user-name'] || 'Thầy Mai Thanh Vũ';
      try {
        rawName = decodeURIComponent(String(rawName));
      } catch (_) {}
      const authorUsername = (req.body?.createdByUsername || req.headers['x-user-username'] || 'admin').toString().trim();
      const matchedAuthor = getSyncedUsers().find(
        u => u.id === authorId || u.username.toLowerCase() === authorUsername.toLowerCase()
      );
      const authorSubject = (
        req.body?.createdBySubject ||
        matchedAuthor?.subject ||
        normalizedTest?.subject ||
        'TIN HỌC'
      ).toString().trim();

      const nowIso = new Date().toISOString();
      const newExam: PublishedExam = {
        id: examId,
        title: normalizedTest.title,
        duration: normalizedTest.duration,
        createdAt: nowIso,
        test: normalizedTest,
        status: 'active',
        isArchived: req.body?.isArchived !== undefined ? Boolean(req.body.isArchived) : true,
        archivedAt: nowIso,
        allowReview,
        shuffleQuestions: shuffleQuestions !== false,
        shuffleOptions: shuffleOptions !== false,
        preventScreenExit: preventScreenExit !== false,
        maxScreenExitsAllowed: typeof maxScreenExitsAllowed === 'number' ? maxScreenExitsAllowed : 3,
        createdBy: authorId,
        createdByName: String(rawName),
        createdByUsername: authorUsername,
        createdBySubject: authorSubject,
      };

      allExams.unshift(newExam);
      persistExamsToDisk(allExams);

      try {
        broadcastEvent('exam:created', newExam);
      } catch (_) {}

      return res.status(201).json(newExam);
    } catch (err: any) {
      console.error('Publish exam error:', err);
      return res.status(500).json({ error: 'Không thể tạo mã thi trực tuyến: ' + (err.message || 'Lỗi server') });
    }
  });

  // 1a. Update an existing saved exam (preserves exam ID & student submissions while saving edits)
  app.put('/api/exams/:id', (req, res) => {
    try {
      const cleanId = (req.params.id || '').trim().toUpperCase();
      const { test } = req.body || {};
      if (!test || typeof test !== 'object') {
        return res.status(400).json({ error: 'Dữ liệu đề thi cập nhật không hợp lệ.' });
      }

      const allExams = getSyncedExams();
      const idx = allExams.findIndex(e => (e.id || '').trim().toUpperCase() === cleanId);
      const callerUserId = (req.headers['x-user-id'] || req.body?.createdBy || '').toString().trim();
      const callerRole = (req.headers['x-user-role'] || '').toString().trim();
      const callerUsername = (req.headers['x-user-username'] || req.body?.createdByUsername || '').toString().trim();

      const normalizedTest: Test = {
        ...test,
        title: (test.title && String(test.title).trim()) || 'ĐỀ KIỂM TRA MỚI',
        duration: Number(test.duration) > 0 ? Number(test.duration) : 45,
        multipleChoiceQuestions: Array.isArray(test.multipleChoiceQuestions) ? test.multipleChoiceQuestions : [],
        trueFalseQuestions: Array.isArray(test.trueFalseQuestions) ? test.trueFalseQuestions : [],
        essayQuestions: Array.isArray(test.essayQuestions) ? test.essayQuestions : [],
      };

      if (idx === -1) {
        // Auto-rehydrate if server container restarted and lost this exam from disk
        deletedExamIds.delete(cleanId);
        let rawName = req.body?.createdByName || req.headers['x-user-name'] || 'Giáo viên';
        try { rawName = decodeURIComponent(String(rawName)); } catch (_) {}
        const nowIso = new Date().toISOString();
        const rehydrated: PublishedExam = {
          id: cleanId,
          title: normalizedTest.title,
          duration: normalizedTest.duration,
          createdAt: req.body?.createdAt || nowIso,
          test: normalizedTest,
          status: 'active',
          isArchived: req.body?.isArchived !== undefined ? Boolean(req.body.isArchived) : true,
          archivedAt: req.body?.archivedAt || nowIso,
          allowReview: req.body?.allowReview !== false,
          shuffleQuestions: req.body?.shuffleQuestions !== false,
          shuffleOptions: req.body?.shuffleOptions !== false,
          preventScreenExit: req.body?.preventScreenExit !== false,
          maxScreenExitsAllowed: typeof req.body?.maxScreenExitsAllowed === 'number' ? req.body.maxScreenExitsAllowed : 3,
          createdBy: callerUserId || 'USR-ADMIN-01',
          createdByName: String(rawName),
          createdByUsername: callerUsername || 'admin',
          createdBySubject: req.body?.createdBySubject || normalizedTest.subject || 'TIN HỌC',
        };
        allExams.unshift(rehydrated);
        persistExamsToDisk(allExams);
        try { broadcastEvent('exam:created', rehydrated); } catch (_) {}
        return res.json(rehydrated);
      }

      const existing = allExams[idx];
      if (callerUserId && !isExamOwnerMatch(existing, callerUserId, callerUsername, callerRole)) {
        return res.status(403).json({ error: 'Chỉ giáo viên tạo ra bài kiểm tra này mới có quyền cập nhật.' });
      }

      const nowIso = new Date().toISOString();
      const updatedExam: PublishedExam = {
        ...existing,
        title: normalizedTest.title,
        duration: normalizedTest.duration,
        test: normalizedTest,
        isArchived: existing.isArchived !== undefined ? existing.isArchived : true,
        archivedAt: existing.archivedAt || nowIso,
        ...(req.body?.createdBySubject ? { createdBySubject: req.body.createdBySubject } : {}),
      };
      (updatedExam as any).updatedAt = nowIso;

      allExams[idx] = updatedExam;
      persistExamsToDisk(allExams);
      try { broadcastEvent('exam:updated', updatedExam); } catch (_) {}
      return res.json(updatedExam);
    } catch (err: any) {
      console.error('Update exam error:', err);
      return res.status(500).json({ error: 'Không thể cập nhật đề thi: ' + (err.message || 'Lỗi server') });
    }
  });

  // 1b. Bulk Sync Exams from Client Persistent Storage (guarantees teacher exams persist forever)
  app.post('/api/exams/sync', (req, res) => {
    try {
      const clientExams: PublishedExam[] = Array.isArray(req.body)
        ? req.body
        : (req.body && typeof req.body === 'object' && req.body.id ? [req.body] : []);
      if (clientExams.length === 0) {
        return res.json({ synced: 0, total: getSyncedExams().length });
      }

      const allExams = getSyncedExams();
      const existingMap = new Map<string, PublishedExam>();
      for (const e of allExams) {
        if (e && e.id) existingMap.set((e.id || '').trim().toUpperCase(), e);
      }

      let added = 0;
      let updated = 0;
      for (const ce of clientExams) {
        if (!ce || !ce.id) continue;
        const cleanId = (ce.id || '').trim().toUpperCase();
        if (deletedExamIds.has(cleanId) && req.query.force !== 'true') continue;

        if (!existingMap.has(cleanId)) {
          deletedExamIds.delete(cleanId);
          const createdIso = ce.createdAt || new Date().toISOString();
          existingMap.set(cleanId, {
            ...ce,
            id: cleanId,
            title: ce.title || ce.test?.title || 'ĐỀ KIỂM TRA MỚI',
            duration: ce.duration || ce.test?.duration || 45,
            createdAt: createdIso,
            status: ce.status || 'active',
            isArchived: ce.isArchived !== undefined ? ce.isArchived : true,
            archivedAt: ce.archivedAt || createdIso,
          });
          added++;
        } else {
          const existing = existingMap.get(cleanId)!;
          let changed = false;
          if (ce.isArchived !== undefined && ce.isArchived !== existing.isArchived) {
            existing.isArchived = ce.isArchived;
            existing.archivedAt = ce.archivedAt;
            changed = true;
          }
          if (ce.status && ce.status !== existing.status) {
            existing.status = ce.status;
            changed = true;
          }
          const ceUpdated = new Date((ce as any).updatedAt || ce.createdAt || 0).getTime();
          const exUpdated = new Date((existing as any).updatedAt || existing.createdAt || 0).getTime();
          if (ce.test && ceUpdated > exUpdated) {
            existing.test = ce.test;
            existing.title = ce.title || ce.test.title || existing.title;
            existing.duration = ce.duration || ce.test.duration || existing.duration;
            (existing as any).updatedAt = (ce as any).updatedAt || new Date().toISOString();
            changed = true;
          }
          if (changed) updated++;
        }
      }

      if (added > 0 || updated > 0) {
        persistExamsToDisk(Array.from(existingMap.values()));
      }

      return res.json({ success: true, synced: added, updated, total: exams.length });
    } catch (e: any) {
      console.error('Sync exams error:', e);
      return res.status(500).json({ error: 'Sync exams failed: ' + e.message });
    }
  });

  // 2. Get list of published exams (filtered by account so teachers only see their own tests)
  app.get('/api/exams', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const allExams = getSyncedExams();
    const allSubs = getSyncedSubmissions();

    const callerUserId = (req.headers['x-user-id'] || req.query.userId || '').toString().trim();
    const callerRole = (req.headers['x-user-role'] || req.query.role || '').toString().trim();
    const callerUsername = (req.headers['x-user-username'] || req.query.username || '').toString().trim().toLowerCase();
    const viewAll = req.query.viewAll === 'true' && callerRole === 'admin';
    const onlyMine = req.query.onlyMine === 'true';

    // Filter for teachers (always own exams) or admin explicitly filtering to own exams
    const shouldFilterByOwner =
      Boolean(callerUserId || callerUsername) &&
      !viewAll &&
      (callerRole !== 'admin' || onlyMine);

    const visibleExams = shouldFilterByOwner
      ? allExams.filter(e => {
          const ownerId = (e.createdBy || '').trim();
          const ownerUsername = (e.createdByUsername || '').trim().toLowerCase();
          return (
            (callerUserId && ownerId === callerUserId) ||
            (callerUsername && ownerUsername === callerUsername)
          );
        })
      : allExams;

    const list = visibleExams.map(e => {
      const eId = (e.id || '').trim().toUpperCase();
      const count = allSubs.filter(s => (s.examId || '').trim().toUpperCase() === eId).length;
      return {
        ...e,
        submissionsCount: count,
      };
    });
    return res.json(list);
  });

  // 3. Get single exam full detail (for admin)
  app.get('/api/exams/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const cleanId = (req.params.id || '').trim().toUpperCase();
    const allExams = getSyncedExams();
    const allSubs = getSyncedSubmissions();
    const exam = allExams.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    if (!exam) {
      return res.status(404).json({ error: 'Không tìm thấy đề thi với mã này.' });
    }
    const count = allSubs.filter(s => (s.examId || '').trim().toUpperCase() === cleanId).length;
    return res.json({ ...exam, submissionsCount: count });
  });

  // Helper to get active or specific exam
  const findExamForStudent = (cleanId?: string) => {
    const all = getSyncedExams();
    if (cleanId && cleanId !== 'LATEST' && cleanId !== 'ACTIVE' && cleanId !== 'CURRENT' && cleanId !== 'DEFAULT') {
      const match = all.find(e => (e.id || '').trim().toUpperCase() === cleanId.trim().toUpperCase());
      return match || null;
    }

    // Fallback: Return the latest active exam, or latest exam ONLY when no specific ID was given
    return all.find(e => e.status === 'active') || all[0] || null;
  };

  // 4. Get exam for student taking the test (ANTI-CHEAT: Randomly shuffles question order & options per student)
  // Also supports /api/exams/latest/student
  app.get(['/api/exams/latest/student', '/api/exams/:id/student'], (req, res) => {
    const rawParam = req.params.id;
    const cleanId = (Array.isArray(rawParam) ? rawParam[0] : String(rawParam || '')).trim().toUpperCase();
    const exam = findExamForStudent(cleanId);
    if (!exam) {
      return res.status(404).json({ error: 'Hiện tại chưa có đề kiểm tra nào được mở.' });
    }

    if (exam.status === 'closed') {
      return res.status(403).json({ 
        error: 'Đề kiểm tra này hiện đã được giáo viên TẮT NỘP BÀI (Dừng nhận bài làm).',
        isClosed: true,
        examId: exam.id,
        examTitle: exam.title,
        duration: exam.duration,
      });
    }

    // Tự động trộn đề và phương án ngẫu nhiên cho mỗi học sinh khi vào phòng thi (hoặc quét mã QR)
    // Giữ nguyên mã đề nếu học sinh truyền lên variant (khi tải lại trang)
    const requestedVariant = typeof req.query.variant === 'string' && req.query.variant.trim() 
      ? req.query.variant.trim() 
      : undefined;

    const studentShuffledTest = createStudentShuffledTest(exam.test, requestedVariant, {
      shuffleQuestions: exam.shuffleQuestions !== false,
      shuffleOptions: exam.shuffleOptions !== false,
    });

    return res.json({
      id: exam.id,
      title: exam.title,
      duration: exam.duration,
      createdAt: exam.createdAt,
      status: exam.status,
      allowReview: exam.allowReview,
      variantCode: studentShuffledTest.variantCode,
      shuffleQuestions: exam.shuffleQuestions !== false,
      shuffleOptions: exam.shuffleOptions !== false,
      preventScreenExit: exam.preventScreenExit !== false,
      maxScreenExitsAllowed: typeof exam.maxScreenExitsAllowed === 'number' ? exam.maxScreenExitsAllowed : 3,
      test: studentShuffledTest,
    });
  });

  // 5. Submit Exam from Student Phone (Supports both shuffled & master exams)
  app.post(['/api/exams/submit', '/api/exams/latest/submit', '/api/exams/:id/submit'], (req, res) => {
    try {
      const rawParamId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const paramId = rawParamId && String(rawParamId).toLowerCase() !== 'submit' ? rawParamId : undefined;
      const rawParam = paramId || req.body?.examId || req.params.id;
      const cleanId = (Array.isArray(rawParam) ? rawParam[0] : String(rawParam || '')).trim().toUpperCase();

      const { 
        studentName, 
        studentClass, 
        studentIdCode, 
        answers, 
        timeSpentSeconds = 0, 
        variantCode, 
        shuffledTest,
        examTitle,
        examDuration,
        screenExitCount = 0,
        violationLogs = [],
        isTimeoutSubmission = false,
      } = req.body;

      let exam = findExamForStudent(cleanId);

      // Self-healing: if server restarted while student was taking the exam, reconstruct the exam from shuffledTest so submission is never lost!
      if (!exam && shuffledTest && typeof shuffledTest === 'object') {
        const recoveredId = (cleanId && cleanId !== 'LATEST' && cleanId !== 'SUBMIT') ? cleanId : ('EX' + Date.now().toString().slice(-4));
        const recoveredExam: PublishedExam = {
          id: recoveredId,
          title: examTitle || shuffledTest.title || 'Đề kiểm tra trực tuyến',
          createdAt: new Date().toISOString(),
          duration: Number(examDuration) || 45,
          status: 'active',
          allowReview: true,
          shuffleQuestions: true,
          shuffleOptions: true,
          preventScreenExit: true,
          maxScreenExitsAllowed: 3,
          createdBy: 'USR-ADMIN-01',
          createdByName: 'Thầy Mai Thanh Vũ',
          createdByUsername: 'admin',
          test: shuffledTest,
          submissionsCount: 0,
        };
        const currentExams = getSyncedExams();
        currentExams.unshift(recoveredExam);
        exams = currentExams;
        saveJsonFile(EXAMS_FILE, exams);
        saveJsonFile(EXAMS_BACKUP_FILE, exams);
        exam = recoveredExam;
      }

      if (!exam) {
        return res.status(404).json({ error: 'Đề thi không tồn tại.' });
      }

      if (exam.status === 'closed') {
        return res.status(403).json({ 
          error: 'Giáo viên đã TẮT NỘP BÀI cho đề thi này. Hệ thống không tiếp nhận thêm bài nộp mới.',
          isClosed: true,
          examId: exam.id,
          examTitle: exam.title,
        });
      }

      if (!studentName || !studentName.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập họ và tên học sinh.' });
      }

      if (!studentClass || !studentClass.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập lớp học.' });
      }

      const cleanName = studentName.trim();
      const cleanClass = studentClass.trim();
      const cleanStudentCode = (studentIdCode || '').trim();

      // Ghi nhận số lần làm bài của học sinh (Lần 1, Lần 2, Lần 3...)
      const currentSubmissions = getSyncedSubmissions();
      const previousAttempts = currentSubmissions.filter(s => {
        if ((s.examId || '').trim().toUpperCase() !== exam!.id.toUpperCase()) return false;
        
        // If student code is provided on both sides, compare student code
        if (cleanStudentCode !== '' && s.studentIdCode && s.studentIdCode.trim() !== '') {
          return s.studentIdCode.trim().toLowerCase() === cleanStudentCode.toLowerCase();
        }

        // Otherwise compare student full name and class
        return (
          s.studentName.trim().toLowerCase() === cleanName.toLowerCase() &&
          s.studentClass.trim().toLowerCase() === cleanClass.toLowerCase()
        );
      });

      const attemptNumber = previousAttempts.length + 1;

      // Grade submission: Chấm điểm chuẩn xác theo đúng hoán vị câu hỏi & đáp án mà học sinh đã làm
      let gradedResult: GradedResult;
      if (shuffledTest && shuffledTest.multipleChoiceQuestions && shuffledTest.multipleChoiceQuestions.length > 0) {
        gradedResult = gradeStudentShuffledSubmission(exam.test, shuffledTest, answers || { mc: {}, tf: {}, essay: {} });
      } else {
        gradedResult = gradeExam(exam.test, answers || { mc: {}, tf: {}, essay: {} });
      }

      const assignedVariant = variantCode || shuffledTest?.variantCode || '101';

      const submission: ExamSubmission = {
        id: 'sub_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
        examId: exam.id,
        examTitle: exam.title,
        variantCode: assignedVariant,
        attempt: attemptNumber,
        studentName: cleanName,
        studentClass: cleanClass,
        studentIdCode: cleanStudentCode || undefined,
        startedAt: new Date(Date.now() - (timeSpentSeconds * 1000)).toISOString(),
        submittedAt: new Date().toISOString(),
        timeSpentSeconds,
        answers: answers || { mc: {}, tf: {}, essay: {} },
        result: gradedResult,
        screenExitCount: typeof screenExitCount === 'number' ? screenExitCount : 0,
        violationLogs: Array.isArray(violationLogs) ? violationLogs : [],
        isTimeoutSubmission: Boolean(isTimeoutSubmission),
      };

      currentSubmissions.unshift(submission);
      saveSyncedSubmissions(currentSubmissions);

      // Instantly notify all admin dashboards in real-time
      broadcastEvent('submission:created', submission);

      // Return graded result immediately to the student
      return res.status(201).json(submission);
    } catch (err: any) {
      console.error('Submit exam error:', err);
      return res.status(500).json({ error: 'Lỗi khi nộp bài: ' + err.message });
    }
  });

  // Check if a student already submitted this exam
  app.get('/api/exams/:id/check-student', (req, res) => {
    const rawParam = req.params.id;
    const cleanId = (Array.isArray(rawParam) ? rawParam[0] : String(rawParam || '')).trim().toUpperCase();
    const exam = findExamForStudent(cleanId);
    if (!exam) {
      return res.json({ submitted: false });
    }

    const name = String(req.query.name || '').trim().toLowerCase();
    const studentClass = String(req.query.class || '').trim().toLowerCase();
    const code = String(req.query.code || '').trim().toLowerCase();

    if (!name || !studentClass) {
      return res.json({ submitted: false });
    }

    const allSubs = getSyncedSubmissions();
    const matchingSubs = allSubs.filter(s => {
      if ((s.examId || '').trim().toUpperCase() !== exam.id.toUpperCase()) return false;
      if (code !== '' && s.studentIdCode && s.studentIdCode.trim() !== '') {
        return s.studentIdCode.trim().toLowerCase() === code;
      }
      return (
        s.studentName.trim().toLowerCase() === name &&
        s.studentClass.trim().toLowerCase() === studentClass
      );
    });

    if (matchingSubs.length > 0) {
      return res.json({
        submitted: true,
        attemptCount: matchingSubs.length,
        latestSubmission: matchingSubs[0],
        submission: matchingSubs[0],
        allSubmissions: matchingSubs,
      });
    }

    return res.json({ submitted: false, attemptCount: 0 });
  });

  // 6. Get all submissions across exams (filtered by owner's exams for teacher)
  app.get('/api/submissions', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const allSubs = getSyncedSubmissions();
    const allExams = getSyncedExams();

    const callerUserId = (req.headers['x-user-id'] || req.query.userId || '').toString().trim();
    const callerRole = (req.headers['x-user-role'] || req.query.role || '').toString().trim();
    const callerUsername = (req.headers['x-user-username'] || req.query.username || '').toString().trim();
    const viewAll = req.query.viewAll === 'true' && callerRole === 'admin';
    const extraExamIds = String(req.query.examIds || '')
      .split(',')
      .map(id => id.trim().toUpperCase())
      .filter(Boolean);

    if (callerUserId && !viewAll && callerRole !== 'admin') {
      const myExamIds = new Set(
        allExams
          .filter(e => {
            const ownerId = (e.createdBy || '').trim();
            const ownerUsername = (e.createdByUsername || '').trim();
            return ownerId === callerUserId || (callerUsername && ownerUsername === callerUsername);
          })
          .map(e => (e.id || '').trim().toUpperCase())
      );
      for (const extraId of extraExamIds) {
        myExamIds.add(extraId);
      }
      return res.json(allSubs.filter(s => myExamIds.has((s.examId || '').trim().toUpperCase())));
    }

    return res.json(allSubs);
  });

  // 7. Get all submissions for a specific exam
  app.get('/api/exams/:id/submissions', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const rawParam = req.params.id;
    const cleanId = (Array.isArray(rawParam) ? rawParam[0] : String(rawParam || '')).trim().toUpperCase();
    let targetId = cleanId;
    if (cleanId === 'LATEST' || cleanId === 'ACTIVE' || cleanId === 'CURRENT') {
      const exam = findExamForStudent(cleanId);
      if (exam) targetId = exam.id.toUpperCase();
    }
    const allSubs = getSyncedSubmissions();
    const examSubmissions = allSubs.filter(s => (s.examId || '').trim().toUpperCase() === targetId);
    return res.json(examSubmissions);
  });

  // Bulk sync submissions from client local cache if needed
  app.post('/api/submissions/sync', (req, res) => {
    try {
      const clientSubs: ExamSubmission[] = Array.isArray(req.body) ? req.body : [];
      if (clientSubs.length === 0) {
        return res.json({ synced: 0, total: getSyncedSubmissions().length });
      }

      const allSubs = getSyncedSubmissions();
      const existingMap = new Map<string, ExamSubmission>();
      for (const s of allSubs) {
        if (s && s.id) existingMap.set(s.id, s);
      }

      let added = 0;
      for (const cs of clientSubs) {
        if (cs && cs.id && !existingMap.has(cs.id)) {
          existingMap.set(cs.id, cs);
          added++;
        }
      }

      if (added > 0) {
        const mergedList = Array.from(existingMap.values());
        saveSyncedSubmissions(mergedList);
      }

      return res.json({ synced: added, total: submissions.length });
    } catch (e: any) {
      return res.status(500).json({ error: 'Sync failed: ' + e.message });
    }
  });

  // Delete a submission
  app.delete('/api/submissions/:subId', (req, res) => {
    const subId = req.params.subId;
    const allSubs = getSyncedSubmissions();
    const beforeCount = allSubs.length;
    const remaining = allSubs.filter(s => s.id !== subId);
    saveSyncedSubmissions(remaining);
    broadcastEvent('submission:deleted', { id: subId });
    return res.json({ success: true, deleted: beforeCount > submissions.length });
  });

  // Purge any lingering dummy/mock test student accounts
  app.post('/api/admin/clean-mock-data', (req, res) => {
    try {
      const mockKeywords = [
        '123a', 'realtime_demo_mock'
      ];
      const allSubs = getSyncedSubmissions();
      const realSubs = allSubs.filter(s => {
        const name = (s.studentName || '').toLowerCase().trim();
        return !mockKeywords.some(k => name.includes(k));
      });
      const removedCount = allSubs.length - realSubs.length;
      saveSyncedSubmissions(realSubs);

      broadcastEvent('submissions:purged', { removed: removedCount });
      return res.json({ success: true, removedCount, remaining: submissions.length });
    } catch (e: any) {
      return res.status(500).json({ error: 'Không thể làm sạch dữ liệu: ' + e.message });
    }
  });

  // 8. Get single submission detail
  app.get('/api/submissions/:subId', (req, res) => {
    const allSubs = getSyncedSubmissions();
    const sub = allSubs.find(s => s.id === req.params.subId);
    if (!sub) {
      return res.status(404).json({ error: 'Không tìm thấy bài làm.' });
    }
    return res.json(sub);
  });

  // 9. Teacher updates essay grade or feedback
  app.patch('/api/submissions/:subId/grade-essay', (req, res) => {
    const allSubs = getSyncedSubmissions();
    const sub = allSubs.find(s => s.id === req.params.subId);
    if (!sub) {
      return res.status(404).json({ error: 'Không tìm thấy bài làm.' });
    }

    const { questionIndex, score, feedback } = req.body;
    if (sub.result.essayDetails[questionIndex]) {
      sub.result.essayDetails[questionIndex].score = Number(score) || 0;
      if (feedback !== undefined) {
        sub.result.essayDetails[questionIndex].teacherFeedback = feedback;
      }

      // Recompute essay score & total score
      const totalEssayScore = sub.result.essayDetails.reduce((sum, item) => sum + (item.score || 0), 0);
      sub.result.essayScore = Number(totalEssayScore.toFixed(2));
      sub.result.totalScore = Number((sub.result.mcScore + sub.result.tfScore + sub.result.essayScore).toFixed(2));

      saveSyncedSubmissions(allSubs);
      broadcastEvent('submission:updated', sub);
      return res.json(sub);
    }

    return res.status(400).json({ error: 'Chỉ mục câu hỏi tự luận không tồn tại.' });
  });

  // 10. Toggle exam status (active/closed - Tắt nộp bài / Mở nhận bài)
  app.patch('/api/exams/:id/status', (req, res) => {
    const cleanId = (req.params.id || '').trim().toUpperCase();
    const allExams = getSyncedExams();
    const exam = allExams.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    if (!exam) {
      return res.status(404).json({ error: 'Không tìm thấy đề thi.' });
    }

    // Ownership check: only creator (or admin) can change status
    const callerUserId = (req.headers['x-user-id'] || req.query.userId || req.body?.callerUserId || '').toString().trim();
    const callerRole = (req.headers['x-user-role'] || req.query.role || req.body?.callerRole || '').toString().trim();
    const callerUsername = (req.headers['x-user-username'] || req.query.username || '').toString().trim();
    if ((callerUserId || callerUsername) && !isExamOwnerMatch(exam, callerUserId, callerUsername, callerRole)) {
      return res.status(403).json({ error: 'Chỉ giáo viên tạo ra bài kiểm tra này mới có quyền thao tác và xử lí.' });
    }

    const newStatus = req.body?.status === 'active' || req.body?.status === 'closed'
      ? req.body.status
      : (exam.status === 'active' ? 'closed' : 'active');
    exam.status = newStatus;
    persistExamsToDisk(allExams);
    broadcastEvent('exam:status_changed', exam);
    return res.json(exam);
  });

  // 10b. Toggle exam archive status (Lưu trữ làm hồ sơ minh chứng sư phạm)
  app.patch('/api/exams/:id/archive', (req, res) => {
    const cleanId = (req.params.id || '').trim().toUpperCase();
    const allExams = getSyncedExams();
    const exam = allExams.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    if (!exam) {
      return res.status(404).json({ error: 'Không tìm thấy đề thi.' });
    }

    // Ownership check: only creator (or admin) can archive
    const callerUserId = (req.headers['x-user-id'] || req.query.userId || req.body?.callerUserId || '').toString().trim();
    const callerRole = (req.headers['x-user-role'] || req.query.role || req.body?.callerRole || '').toString().trim();
    const callerUsername = (req.headers['x-user-username'] || req.query.username || '').toString().trim();
    if ((callerUserId || callerUsername) && !isExamOwnerMatch(exam, callerUserId, callerUsername, callerRole)) {
      return res.status(403).json({ error: 'Chỉ giáo viên tạo ra bài kiểm tra này mới có quyền thao tác và xử lí.' });
    }

    const willArchive = req.body?.isArchived !== undefined ? Boolean(req.body.isArchived) : !exam.isArchived;
    exam.isArchived = willArchive;
    exam.archivedAt = willArchive ? new Date().toISOString() : undefined;
    if (req.body?.closeSubmissions === true) {
      exam.status = 'closed';
    }
    persistExamsToDisk(allExams);
    broadcastEvent('exam:status_changed', exam);
    return res.json(exam);
  });

  // 11. Delete exam (Only owner or admin can delete)
  app.delete('/api/exams/:id', (req, res) => {
    const cleanId = (req.params.id || '').trim().toUpperCase();
    const allExams = getSyncedExams();
    const allSubs = getSyncedSubmissions();
    const exam = allExams.find(e => (e.id || '').trim().toUpperCase() === cleanId);
    if (!exam) {
      deletedExamIds.add(cleanId);
      return res.json({ success: true, deleted: false });
    }

    // Ownership check: only creator (or admin) can delete
    const callerUserId = (req.headers['x-user-id'] || req.query.userId || req.body?.callerUserId || '').toString().trim();
    const callerRole = (req.headers['x-user-role'] || req.query.role || req.body?.callerRole || '').toString().trim();
    const callerUsername = (req.headers['x-user-username'] || req.query.username || '').toString().trim();
    if ((callerUserId || callerUsername) && !isExamOwnerMatch(exam, callerUserId, callerUsername, callerRole)) {
      return res.status(403).json({ error: 'Chỉ giáo viên tạo ra bài kiểm tra này mới có quyền thao tác và xử lí.' });
    }

    const initialExamsCount = allExams.length;
    deletedExamIds.add(cleanId);
    const remainingExams = allExams.filter(e => (e.id || '').trim().toUpperCase() !== cleanId);
    const remainingSubs = allSubs.filter(s => (s.examId || '').trim().toUpperCase() !== cleanId);
    persistExamsToDisk(remainingExams);
    saveSyncedSubmissions(remainingSubs);
    try {
      broadcastEvent('exam:deleted', { id: cleanId });
    } catch (_) {}
    return res.json({ success: true, deleted: initialExamsCount > remainingExams.length });
  });

  // ==========================================
  // AUTH & USER MANAGEMENT APIs (SERVER-AUTHORITATIVE)
  // ==========================================

  // 12. User Login (strictly verified against server password hashes)
  app.post('/api/auth/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
    }
    const cleanUser = String(username).trim().toLowerCase();
    const cleanPass = String(password).trim();
    const allUsers = getSyncedUsers();

    const userIndex = allUsers.findIndex(
      u => u.username.toLowerCase() === cleanUser || (u.email && u.email.toLowerCase() === cleanUser)
    );

    if (userIndex === -1) {
      return res.status(401).json({
        error:
          'Tên đăng nhập hoặc mật khẩu không chính xác. Nếu tài khoản của bạn đã gắn Email Google, hãy bấm "Đăng nhập bằng Google" để đồng bộ vĩnh viễn từ đám mây.',
      });
    }

    const user = allUsers[userIndex];

    // Strictly verify password against authoritative server hash — NEVER overwrite from client
    if (!verifyPassword(cleanPass, user.password)) {
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Tài khoản này hiện đang bị tạm khóa. Vui lòng liên hệ Quản trị viên để kích hoạt.' });
    }

    // Update last login and persist
    user.lastLogin = new Date().toISOString();
    persistUsersToDisk(allUsers);

    const token = createSessionToken(user);
    return res.json({ user: sanitizeUser(user), token });
  });

  // 12a. Firebase Google Sign-In Login (persistent cloud accounts across container restarts & days)
  app.post('/api/auth/firebase-login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    try {
      const { idToken, cloudAccount } = req.body || {};
      const verified = await verifyFirebaseIdToken(String(idToken || ''));
      if (!verified || !verified.emailVerified || !verified.email) {
        return res.status(401).json({
          error: 'Không thể xác thực phiên đăng nhập Google. Vui lòng thử đăng nhập lại.',
        });
      }

      const allUsers = getSyncedUsers();
      const verifiedEmail = verified.email.toLowerCase();
      const isBootstrapAdmin = verifiedEmail === BOOTSTRAP_ADMIN_EMAIL;

      let matchedIndex = allUsers.findIndex(
        u =>
          (isBootstrapAdmin && (u.id === 'USR-ADMIN-01' || u.role === 'admin')) ||
          (u.email && u.email.trim().toLowerCase() === verifiedEmail)
      );

      // If teacher account was loaded from persistent Firestore cloudAccount (e.g. after overnight server restart),
      // verify email ownership matches the Google token and hydrate it into the running server immediately!
      if (
        cloudAccount &&
        typeof cloudAccount === 'object' &&
        (isBootstrapAdmin ||
          (typeof cloudAccount.emailLower === 'string' &&
            cloudAccount.emailLower.trim().toLowerCase() === verifiedEmail))
      ) {
        const cloudId = String(cloudAccount.id || '').trim();
        const cloudUsername = String(cloudAccount.username || verifiedEmail.split('@')[0] || 'giaovien').trim();
        const cloudRole: UserRole = isBootstrapAdmin
          ? 'admin'
          : cloudAccount.role === 'admin'
          ? 'admin'
          : cloudAccount.role === 'student'
          ? 'student'
          : 'teacher';
        const cloudPassHash = isSupportedPasswordHash(cloudAccount.passwordHash)
          ? String(cloudAccount.passwordHash)
          : undefined;
        const cloudPwdVer = String(cloudAccount.passwordLastChanged || '').trim() || undefined;

        if (matchedIndex === -1 && cloudId) {
          matchedIndex = allUsers.findIndex(
            u => u.id === cloudId || u.username.toLowerCase() === cloudUsername.toLowerCase()
          );
        }

        if (matchedIndex === -1) {
          const hydratedUser: User = {
            id: cloudId || `USR-TCH-${Date.now().toString().slice(-6)}`,
            username: cloudUsername,
            password: cloudPassHash || hashPassword(crypto.randomBytes(16).toString('hex')),
            fullName: String(cloudAccount.fullName || verified.name || cloudUsername).trim(),
            email: String(cloudAccount.email || verifiedEmail).trim(),
            role: cloudRole,
            subject: String(cloudAccount.subject || 'Tin học THPT (GDPT 2018)').trim(),
            phone: String(cloudAccount.phone || '').trim(),
            createdAt:
              typeof cloudAccount.createdAt === 'string' && cloudAccount.createdAt
                ? cloudAccount.createdAt
                : new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            passwordLastChanged: cloudPwdVer,
            isActive: cloudAccount.isActive !== false,
            isRoot: isBootstrapAdmin || Boolean(cloudAccount.isRoot),
          };
          allUsers.push(hydratedUser);
          matchedIndex = allUsers.length - 1;
        } else {
          const existingUser = allUsers[matchedIndex];
          existingUser.fullName = String(cloudAccount.fullName || existingUser.fullName).trim();
          existingUser.email = String(cloudAccount.email || existingUser.email || verifiedEmail).trim();
          existingUser.subject = String(cloudAccount.subject || existingUser.subject || 'Tin học THPT (GDPT 2018)').trim();
          existingUser.phone = String(cloudAccount.phone ?? existingUser.phone ?? '').trim();
          existingUser.isActive = isBootstrapAdmin ? true : cloudAccount.isActive !== false;
          if (cloudPassHash) {
            existingUser.password = cloudPassHash;
            if (existingUser.id === 'USR-ADMIN-01' || existingUser.role === 'admin') {
              adminRuntimePasswordOverride = true;
            }
          }
          if (cloudPwdVer) {
            existingUser.passwordLastChanged = cloudPwdVer;
          }
          allUsers[matchedIndex] = existingUser;
        }
      }

      if (matchedIndex === -1) {
        return res.status(403).json({
          error: `Tài khoản Google (${verifiedEmail}) chưa được Quản trị viên cấp quyền giáo viên. Vui lòng liên hệ Quản trị viên để thêm email này vào danh sách tài khoản.`,
        });
      }

      const user = allUsers[matchedIndex];
      if (!user.isActive) {
        return res.status(403).json({
          error: 'Tài khoản này hiện đang bị tạm khóa. Vui lòng liên hệ Quản trị viên để kích hoạt.',
        });
      }

      user.lastLogin = new Date().toISOString();
      persistUsersToDisk(allUsers);
      const token = createSessionToken(user);
      return res.json({ user: sanitizeUser(user), token });
    } catch (err: any) {
      console.error('Firebase login error:', err);
      return res.status(500).json({ error: 'Lỗi xác thực Google: ' + (err?.message || 'Unknown error') });
    }
  });

  // 12b. Verify active session & detect cross-device password changes
  app.get('/api/auth/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const auth = resolveAuthenticatedUser(req);
    if (!auth.user) {
      if (auth.errorCode === 'PASSWORD_CHANGED') {
        return res.status(401).json({
          error: 'Mật khẩu tài khoản đã được thay đổi từ thiết bị khác. Vui lòng đăng nhập lại bằng mật khẩu mới.',
          code: 'PASSWORD_CHANGED',
        });
      }
      if (auth.errorCode === 'INACTIVE') {
        return res.status(403).json({
          error: 'Tài khoản hiện đang bị tạm khóa.',
          code: 'INACTIVE',
        });
      }
      return res.status(401).json({
        error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        code: auth.errorCode || 'SESSION_EXPIRED',
      });
    }
    return res.json({ user: sanitizeUser(auth.user) });
  });

  // 13. Get all users (authenticated; passwords are NEVER returned)
  app.get('/api/users', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const auth = resolveAuthenticatedUser(req);
    if (!auth.user) {
      return res.status(401).json({
        error: auth.errorCode === 'PASSWORD_CHANGED'
          ? 'Mật khẩu đã được cập nhật từ thiết bị khác. Vui lòng đăng nhập lại.'
          : 'Vui lòng đăng nhập để xem danh sách tài khoản.',
        code: auth.errorCode,
      });
    }

    const allUsers = getSyncedUsers();
    if (auth.user.role === 'admin') {
      return res.json(allUsers.map(sanitizeUser));
    }
    // Non-admin users only receive their own profile record
    return res.json([sanitizeUser(auth.user)]);
  });

  // 14. Create teacher/student account (ADMIN ONLY)
  app.post('/api/users', (req, res) => {
    const auth = resolveAuthenticatedUser(req);
    if (!auth.user || auth.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Chỉ Quản trị viên đã đăng nhập mới có quyền thêm tài khoản mới.',
      });
    }

    const { id: requestedId, username, password, passwordHash, fullName, email, subject, phone, role } = req.body || {};
    if (!username || (!password && !isSupportedPasswordHash(passwordHash)) || !fullName) {
      return res.status(400).json({ error: 'Họ tên, tên đăng nhập và mật khẩu là bắt buộc.' });
    }

    const cleanUsername = String(username).trim();
    const cleanPass = String(password || '').trim();
    if (!isSupportedPasswordHash(passwordHash) && cleanPass.length < 3) {
      return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 3 ký tự.' });
    }

    const allUsers = getSyncedUsers();

    if (allUsers.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return res.status(400).json({ error: 'Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.' });
    }

    const userRole: UserRole = role === 'student' ? 'student' : 'teacher';
    const prefix = userRole === 'student' ? 'USR-STD' : 'USR-TCH';
    const nowIso = new Date().toISOString();
    const safeRequestedId =
      typeof requestedId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(requestedId.trim())
        ? requestedId.trim()
        : `${prefix}-${Date.now().toString().slice(-6)}`;

    const newUser: User = {
      id: safeRequestedId,
      username: cleanUsername,
      password: isSupportedPasswordHash(passwordHash) ? String(passwordHash) : hashPassword(cleanPass),
      fullName: String(fullName).trim(),
      email: email ? String(email).trim() : '',
      role: userRole,
      subject: subject ? String(subject).trim() : 'Tin học THPT (GDPT 2018)',
      phone: phone ? String(phone).trim() : '',
      createdAt: nowIso,
      passwordLastChanged: nowIso,
      isActive: true,
      isRoot: false,
    };

    allUsers.push(newUser);
    persistUsersToDisk(allUsers);
    try {
      broadcastEvent('users:updated', { action: 'created', userId: newUser.id });
    } catch (_) {}

    return res.status(201).json(sanitizeUser(newUser));
  });

  // 14a-cloud. Hydrate permanent teacher/admin accounts from Firestore (verified Google Admin only)
  app.post('/api/users/hydrate-from-cloud', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
      const { idToken, accounts } = req.body || {};
      const verified = await verifyFirebaseIdToken(String(idToken || ''));
      if (!verified || !verified.emailVerified) {
        return res.status(401).json({ error: 'Phiên xác thực Google không hợp lệ.' });
      }
      const allUsers = getSyncedUsers();
      const isVerifiedAdmin =
        verified.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ||
        allUsers.some(
          u => u.role === 'admin' && u.email && u.email.trim().toLowerCase() === verified.email.toLowerCase()
        );
      if (!isVerifiedAdmin) {
        return res.status(403).json({ error: 'Chỉ Quản trị viên mới có quyền đồng bộ danh sách tài khoản từ đám mây.' });
      }

      if (!Array.isArray(accounts) || accounts.length === 0) {
        return res.json({ success: true, hydrated: 0, total: allUsers.length, users: allUsers.map(sanitizeUser) });
      }

      let hydrated = 0;
      for (const acc of accounts) {
        if (!acc || typeof acc !== 'object' || !acc.id || !acc.username) continue;
        const cleanId = String(acc.id).trim();
        const cleanUsername = String(acc.username).trim();
        const idx = allUsers.findIndex(
          u => u.id === cleanId || u.username.toLowerCase() === cleanUsername.toLowerCase()
        );
        const validHash = isSupportedPasswordHash(acc.passwordHash) ? String(acc.passwordHash) : undefined;
        const role: UserRole =
          acc.role === 'admin' ? 'admin' : acc.role === 'student' ? 'student' : 'teacher';

        if (idx === -1) {
          allUsers.push({
            id: cleanId,
            username: cleanUsername,
            password: validHash || hashPassword(crypto.randomBytes(16).toString('hex')),
            fullName: String(acc.fullName || cleanUsername).trim(),
            email: String(acc.email || '').trim(),
            role,
            subject: String(acc.subject || 'Tin học THPT (GDPT 2018)').trim(),
            phone: String(acc.phone || '').trim(),
            createdAt: typeof acc.createdAt === 'string' && acc.createdAt ? acc.createdAt : new Date().toISOString(),
            passwordLastChanged: String(acc.passwordLastChanged || '').trim() || undefined,
            isActive: acc.isActive !== false,
            isRoot: Boolean(acc.isRoot),
          });
          hydrated++;
        } else {
          const existingUser = allUsers[idx];
          existingUser.fullName = String(acc.fullName || existingUser.fullName).trim();
          existingUser.email = String(acc.email ?? existingUser.email ?? '').trim();
          existingUser.subject = String(acc.subject || existingUser.subject || 'Tin học THPT (GDPT 2018)').trim();
          existingUser.phone = String(acc.phone ?? existingUser.phone ?? '').trim();
          existingUser.isActive = existingUser.isRoot ? true : acc.isActive !== false;
          if (validHash) {
            existingUser.password = validHash;
            if (existingUser.id === 'USR-ADMIN-01' || existingUser.role === 'admin') {
              adminRuntimePasswordOverride = true;
            }
          }
          if (acc.passwordLastChanged) {
            existingUser.passwordLastChanged = String(acc.passwordLastChanged).trim();
          }
          allUsers[idx] = existingUser;
          hydrated++;
        }
      }

      persistUsersToDisk(allUsers);
      if (hydrated > 0) {
        try {
          broadcastEvent('users:updated', { action: 'cloud_hydrated', hydrated });
        } catch (_) {}
      }
      return res.json({
        success: true,
        hydrated,
        total: allUsers.length,
        users: allUsers.map(sanitizeUser),
      });
    } catch (err: any) {
      console.error('Hydrate from cloud error:', err);
      return res.status(500).json({ error: 'Lỗi đồng bộ tài khoản đám mây: ' + (err?.message || 'Unknown error') });
    }
  });

  // 14a. Legacy /api/users/sync endpoint: NEVER allows any client to overwrite passwords on the server
  app.post('/api/users/sync', (req, res) => {
    const allUsers = getSyncedUsers();
    return res.json({ success: true, added: 0, updated: 0, total: allUsers.length });
  });

  // 14b. Change Password for Admin or Teacher (server-authoritative + cross-device SSE sync)
  app.post('/api/auth/change-password', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    try {
      const auth = resolveAuthenticatedUser(req);
      if (!auth.user) {
        return res.status(401).json({
          error: auth.errorCode === 'PASSWORD_CHANGED'
            ? 'Mật khẩu tài khoản đã thay đổi từ thiết bị khác. Vui lòng đăng nhập lại bằng mật khẩu mới.'
            : 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
          code: auth.errorCode,
        });
      }

      const { userId, oldPassword, newPassword, confirmPassword, passwordHash } = req.body || {};

      if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length === 0) {
        return res.status(400).json({ error: 'Vui lòng nhập mật khẩu mới.' });
      }

      const cleanNewPass = newPassword.trim();
      if (cleanNewPass.length < 3) {
        return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 3 ký tự.' });
      }

      if (confirmPassword !== undefined && cleanNewPass !== String(confirmPassword).trim()) {
        return res.status(400).json({ error: 'Mật khẩu mới và xác nhận mật khẩu không khớp nhau.' });
      }

      const allUsers = getSyncedUsers();
      const targetId = String(userId || auth.user.id).trim();
      const userIndex = allUsers.findIndex(
        u =>
          u.id === targetId ||
          (targetId.toLowerCase() === 'admin' && (u.username.toLowerCase() === 'admin' || u.role === 'admin'))
      );

      if (userIndex === -1) {
        return res.status(404).json({ error: 'Không tìm thấy tài khoản người dùng.' });
      }

      const targetUser = allUsers[userIndex];
      const isSelfChange = auth.user.id === targetUser.id;
      const isCallerAdmin = auth.user.role === 'admin';

      // Students are not allowed to change passwords
      if (auth.user.role === 'student') {
        return res.status(403).json({ error: 'Tài khoản học sinh không có quyền đổi mật khẩu.' });
      }

      // Non-admin can ONLY change their own password
      if (!isCallerAdmin && !isSelfChange) {
        return res.status(403).json({ error: 'Bạn không có quyền đổi mật khẩu cho tài khoản này.' });
      }

      // Self password change ALWAYS requires verifying current password
      if (isSelfChange) {
        const cleanOldPass = String(oldPassword || '').trim();
        if (!cleanOldPass || !verifyPassword(cleanOldPass, targetUser.password)) {
          return res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại.' });
        }
      } else if (oldPassword !== undefined && String(oldPassword).trim() !== '') {
        const cleanOldPass = String(oldPassword).trim();
        if (!verifyPassword(cleanOldPass, targetUser.password)) {
          return res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại.' });
        }
      }

      if (verifyPassword(cleanNewPass, targetUser.password)) {
        return res.status(400).json({ error: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' });
      }

      const changedAt = new Date().toISOString();
      const verifiedClientHash =
        typeof passwordHash === 'string' &&
        isSupportedPasswordHash(passwordHash) &&
        verifyPassword(cleanNewPass, passwordHash)
          ? passwordHash
          : null;
      targetUser.password = verifiedClientHash || hashPassword(cleanNewPass);
      targetUser.passwordLastChanged = changedAt;
      if (targetUser.id === 'USR-ADMIN-01' || targetUser.role === 'admin') {
        adminRuntimePasswordOverride = true;
      }
      allUsers[userIndex] = targetUser;
      persistUsersToDisk(allUsers);

      const freshToken = isSelfChange ? createSessionToken(targetUser) : undefined;
      const responsePayload = {
        success: true,
        message: `Đổi mật khẩu cho tài khoản "${targetUser.fullName}" thành công và đã đồng bộ trên toàn hệ thống!`,
        user: sanitizeUser(targetUser),
        token: freshToken,
      };

      // Broadcast AFTER HTTP response finishes so the originating browser adopts freshToken first
      const targetUserId = targetUser.id;
      const targetUsername = targetUser.username;
      setTimeout(() => {
        try {
          broadcastEvent('user:password_changed', {
            userId: targetUserId,
            username: targetUsername,
            passwordLastChanged: changedAt,
          });
          broadcastEvent('users:updated', { action: 'password_changed', userId: targetUserId });
        } catch (_) {}
      }, 250);

      return res.json(responsePayload);
    } catch (err: any) {
      console.error('Change password error:', err);
      return res.status(500).json({ error: 'Lỗi máy chủ khi đổi mật khẩu: ' + err.message });
    }
  });

  // 15. Update user profile / status / password (server-authoritative)
  app.put('/api/users/:id', (req, res) => {
    const auth = resolveAuthenticatedUser(req);
    if (!auth.user) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập lại để thực hiện thao tác này.', code: auth.errorCode });
    }

    const targetId = req.params.id;
    const isCallerAdmin = auth.user.role === 'admin';
    const allUsers = getSyncedUsers();

    const userIndex = allUsers.findIndex(u => u.id === targetId);
    if (userIndex === -1) {
      return res.status(404).json({ error: 'Không tìm thấy người dùng.' });
    }

    const user = allUsers[userIndex];

    // Non-admin can only update their own profile and cannot change role, active status, or password here
    if (!isCallerAdmin && auth.user.id !== targetId) {
      return res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa tài khoản này.' });
    }

    const { fullName, email, subject, phone, isActive, password, passwordHash, role } = req.body || {};
    let passwordChanged = false;
    if (fullName) user.fullName = String(fullName).trim();
    if (email !== undefined) user.email = String(email).trim();
    if (subject !== undefined) user.subject = String(subject).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (isCallerAdmin && password && String(password).trim().length >= 3) {
      const cleanPass = String(password).trim();
      const verifiedHash =
        typeof passwordHash === 'string' &&
        isSupportedPasswordHash(passwordHash) &&
        verifyPassword(cleanPass, passwordHash)
          ? passwordHash
          : null;
      user.password = verifiedHash || hashPassword(cleanPass);
      user.passwordLastChanged = new Date().toISOString();
      if (user.id === 'USR-ADMIN-01' || user.role === 'admin') {
        adminRuntimePasswordOverride = true;
      }
      passwordChanged = true;
    }
    if (isCallerAdmin && role && !user.isRoot && (role === 'teacher' || role === 'student')) {
      user.role = role;
    }

    // Only Admin can change isActive status
    if (isCallerAdmin && isActive !== undefined) {
      if (user.isRoot && isActive === false) {
        return res.status(400).json({ error: 'Không thể khóa tài khoản Quản trị viên gốc của hệ thống.' });
      }
      user.isActive = Boolean(isActive);
    }

    allUsers[userIndex] = user;
    persistUsersToDisk(allUsers);

    const freshToken = passwordChanged && auth.user.id === user.id ? createSessionToken(user) : undefined;
    const responseBody = freshToken ? { ...sanitizeUser(user), token: freshToken } : sanitizeUser(user);

    const changedUserId = user.id;
    const changedUsername = user.username;
    const changedAt = user.passwordLastChanged;
    setTimeout(() => {
      try {
        if (passwordChanged) {
          broadcastEvent('user:password_changed', {
            userId: changedUserId,
            username: changedUsername,
            passwordLastChanged: changedAt,
          });
        }
        broadcastEvent('users:updated', { action: 'updated', userId: changedUserId });
      } catch (_) {}
    }, 250);

    return res.json(responseBody);
  });

  // 16. Delete teacher/student account (ADMIN ONLY)
  app.delete('/api/users/:id', (req, res) => {
    const auth = resolveAuthenticatedUser(req);
    if (!auth.user || auth.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Chỉ Quản trị viên mới có quyền xoá tài khoản.',
      });
    }

    const targetId = req.params.id;
    const allUsers = getSyncedUsers();
    const targetUser = allUsers.find(u => u.id === targetId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản để xoá.' });
    }

    if (targetUser.isRoot || targetUser.role === 'admin') {
      return res.status(400).json({ error: 'Không thể xoá tài khoản Quản trị viên.' });
    }

    const updated = allUsers.filter(u => u.id !== targetId);
    persistUsersToDisk(updated);
    try {
      broadcastEvent('users:updated', { action: 'deleted', userId: targetId });
    } catch (_) {}
    return res.json({ success: true, message: `Đã xoá tài khoản ${targetUser.fullName} thành công.` });
  });

  // 17. Reset default accounts (ADMIN ONLY)
  app.post('/api/auth/reset-default-users', (req, res) => {
    const auth = resolveAuthenticatedUser(req);
    if (!auth.user || auth.user.role !== 'admin') {
      return res.status(403).json({ error: 'Chỉ Quản trị viên mới có quyền thiết lập lại tài khoản mẫu.' });
    }
    adminRuntimePasswordOverride = false;
    const defaults = buildInitialDefaultUsers();
    persistUsersToDisk(defaults);
    setTimeout(() => {
      try {
        broadcastEvent('users:updated', { action: 'reset' });
      } catch (_) {}
    }, 250);
    return res.json({
      success: true,
      users: defaults.map(sanitizeUser),
    });
  });

  // 18. Lesson Plans 5512 Cross-Device Sync Endpoints (PC <-> Mobile)
  app.get('/api/lesson-plans', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    return res.json(getSyncedLessonPlans());
  });

  app.post('/api/lesson-plans', (req, res) => {
    try {
      const plan: LessonPlan5512 = req.body;
      if (!plan || typeof plan !== 'object' || !plan.id) {
        return res.status(400).json({ error: 'Dữ liệu Kế hoạch bài dạy không hợp lệ.' });
      }
      deletedLessonPlanIds.delete(plan.id);
      const allPlans = getSyncedLessonPlans();
      const filtered = allPlans.filter(p => p.id !== plan.id);
      const updated = [plan, ...filtered].slice(0, 100);
      persistLessonPlansToDisk(updated);
      try {
        broadcastEvent('lesson_plan:created', plan);
      } catch (_) {}
      return res.status(201).json(plan);
    } catch (e: any) {
      return res.status(500).json({ error: 'Không thể lưu Kế hoạch bài dạy: ' + e.message });
    }
  });

  app.post('/api/lesson-plans/sync', (req, res) => {
    try {
      const clientPlans: LessonPlan5512[] = Array.isArray(req.body)
        ? req.body
        : req.body && typeof req.body === 'object' && req.body.id
        ? [req.body]
        : [];
      const allPlans = getSyncedLessonPlans();
      const map = new Map<string, LessonPlan5512>();
      for (const p of allPlans) {
        if (p && p.id) map.set(p.id, p);
      }
      let added = 0;
      for (const cp of clientPlans) {
        if (!cp || !cp.id) continue;
        if (deletedLessonPlanIds.has(cp.id)) continue;
        if (!map.has(cp.id)) {
          map.set(cp.id, cp);
          added++;
        }
      }
      if (added > 0) {
        persistLessonPlansToDisk(Array.from(map.values()).slice(0, 100));
        try {
          broadcastEvent('lesson_plan:updated', { synced: added });
        } catch (_) {}
      }
      return res.json({
        success: true,
        synced: added,
        plans: getSyncedLessonPlans(),
      });
    } catch (e: any) {
      return res.status(500).json({ error: 'Sync lesson plans failed: ' + e.message });
    }
  });

  app.delete('/api/lesson-plans/:id', (req, res) => {
    const id = (req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Thiếu mã Kế hoạch bài dạy.' });
    deletedLessonPlanIds.add(id);
    const allPlans = getSyncedLessonPlans().filter(p => p.id !== id);
    persistLessonPlansToDisk(allPlans);
    try {
      broadcastEvent('lesson_plan:deleted', { id });
    } catch (_) {}
    return res.json({ success: true, id });
  });

  // 19. STEM Lesson Authoring, Product Technical Illustration & Storage Endpoints
  const requireTeacherOrAdminForStem = (req: express.Request, res: express.Response): User | null => {
    const authCheck = resolveAuthenticatedUser(req);
    if (!authCheck.user) {
      res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản giáo viên hoặc quản trị để sử dụng chức năng STEM.' });
      return null;
    }
    if (authCheck.user.role !== 'admin' && authCheck.user.role !== 'teacher') {
      res.status(403).json({ error: 'Chỉ tài khoản giáo viên hoặc quản trị mới có quyền soạn bài dạy STEM.' });
      return null;
    }
    return authCheck.user;
  };

  app.post('/api/generate-stem-lesson', async (req, res) => {
    const actor = requireTeacherOrAdminForStem(req, res);
    if (!actor) return;

    try {
      const body = (req.body || {}) as Partial<StemGenerationOptions>;
      const grade = String(body.grade || '').trim();
      const rawTopic = String(body.stemTheme || '').trim();
      const lessonTitle = String(body.lessonTitle || '').trim();
      const productName = String(body.productName || '').trim().slice(0, 220);
      const periods = Math.min(Math.max(Number(body.periods) || 2, 1), 12);
      const schoolName = String(body.schoolName || 'TRƯỜNG THPT').trim().slice(0, 160);
      const departmentName = String(body.departmentName || 'TỔ TIN HỌC').trim().slice(0, 160);
      const teacherName = String(body.teacherName || actor.fullName || 'Giáo viên bộ môn').trim().slice(0, 120);
      const additionalInstructions = String(body.additionalInstructions || '').trim().slice(0, 1800);

      const gradeTopics = CURRICULUM_DATA[grade];
      if (!gradeTopics) {
        return res.status(400).json({
          error: 'Khối lớp soạn bài STEM phải thuộc sách giáo khoa Tin học Lớp 10, Lớp 11 hoặc Lớp 12.',
        });
      }

      // Strictly verify topic/lesson exists in the official Informatics 10/11/12 curriculum catalog
      // Supports BOTH whole-topic STEM lessons ("Tất cả các bài trong chủ đề" or exact topic name) AND single official lessons
      let resolvedTopic = '';
      let isWholeTopicStem = false;
      const isTopicAllRequest =
        !lessonTitle ||
        lessonTitle === 'Tất cả các bài trong chủ đề' ||
        (rawTopic && lessonTitle === rawTopic);

      if (isTopicAllRequest && rawTopic && Array.isArray(gradeTopics[rawTopic])) {
        resolvedTopic = rawTopic;
        isWholeTopicStem = true;
      } else if (
        rawTopic &&
        Array.isArray(gradeTopics[rawTopic]) &&
        gradeTopics[rawTopic].includes(lessonTitle) &&
        lessonTitle !== 'Tất cả các bài trong chủ đề'
      ) {
        resolvedTopic = rawTopic;
      } else {
        for (const [topicName, lessons] of Object.entries(gradeTopics)) {
          if (lessonTitle === topicName) {
            resolvedTopic = topicName;
            isWholeTopicStem = true;
            break;
          }
          if (lessons.includes(lessonTitle) && lessonTitle !== 'Tất cả các bài trong chủ đề') {
            resolvedTopic = topicName;
            break;
          }
        }
      }

      if (!resolvedTopic) {
        return res.status(400).json({
          error: 'Bài dạy STEM chỉ được chọn theo Chủ đề hoặc Tên bài học trong danh mục sách giáo khoa Tin học lớp 10, 11, 12.',
        });
      }

      const subject = 'Tin học (GDPT 2018) - Kết nối tri thức với cuộc sống';
      const stemTheme = resolvedTopic;
      const officialLessonsInTopic = (gradeTopics[resolvedTopic] || []).filter(
        (item) => item !== 'Tất cả các bài trong chủ đề'
      );
      const displayLessonTitle = isWholeTopicStem ? resolvedTopic : lessonTitle;

      // Gather authentic textbook knowledge (either single lesson or aggregated across all lessons of the topic)
      let textbookCitation = '';
      let coreConceptsSummary = '';
      let keyFactsSummary = '';

      if (isWholeTopicStem) {
        const refs = officialLessonsInTopic.map((l) => getLessonTextbookReference(grade, resolvedTopic, l));
        const firstBook = refs[0]?.textbookTitle || `Sách giáo khoa Tin học ${grade} (Kết nối tri thức với cuộc sống)`;
        textbookCitation = `${firstBook} — Bao quát toàn bộ ${officialLessonsInTopic.length} bài: ${officialLessonsInTopic.join('; ')}`;
        coreConceptsSummary = Array.from(
          new Set(refs.flatMap((r) => r.coreConcepts || []))
        )
          .slice(0, 18)
          .join('; ');
        keyFactsSummary = refs
          .slice(0, 6)
          .map((r) => `${r.lessonName}: ${r.keyFacts}`)
          .join(' | ');
      } else {
        const textbookRef = getLessonTextbookReference(grade, resolvedTopic, lessonTitle);
        textbookCitation = `${textbookRef.textbookTitle} (${textbookRef.pageRange})`;
        coreConceptsSummary = textbookRef.coreConcepts.join('; ');
        keyFactsSummary = textbookRef.keyFacts;
      }

      const productGuidanceLine = productName
        ? `- Hướng sản phẩm STEM gợi ý từ hệ thống (bạn hãy chuẩn hóa hoặc đề xuất tên sản phẩm cụ thể, hấp dẫn và khả thi nhất vào trường proposedProductName): ${productName}`
        : `- Tên sản phẩm STEM: TỰ ĐỀ XUẤT tên một sản phẩm STEM cụ thể, trực quan, khả thi với học sinh THPT và gắn chặt kiến thức Tin học của ${isWholeTopicStem ? 'chủ đề' : 'bài học'} này (ghi vào trường proposedProductName).`;

      const stemPrompt = `Bạn là chuyên gia giáo dục STEM môn Tin học THPT hàng đầu Việt Nam theo Chương trình GDPT 2018 và Công văn 3089/BGDĐT-GDTrH.
Hãy soạn KẾ HOẠCH BÀI DẠY STEM hoàn chỉnh kèm PHIẾU HỌC TẬP HỌC SINH (QUY TRÌNH THIẾT KẾ KỸ THUẬT) bằng tiếng Việt chuẩn mực, bám sát CHẶT CHẼ nội dung trong Sách giáo khoa Tin học sau:

THÔNG TIN BÀI DẠY STEM (THEO DANH MỤC SGK TIN HỌC ${grade.toUpperCase()}):
- Trường: ${schoolName} | Tổ chuyên môn: ${departmentName} | Giáo viên: ${teacherName}
- Môn học: ${subject} | Khối lớp: ${grade}
- Phạm vi thiết kế STEM: ${isWholeTopicStem ? `BÀI HỌC STEM TÍCH HỢP CẢ CHỦ ĐỀ (${officialLessonsInTopic.length} bài trong chủ đề)` : 'BÀI HỌC STEM THEO BÀI HỌC CỤ THỂ'}
- Tài liệu gốc: ${textbookCitation}
- Chủ đề SGK: ${resolvedTopic}
- Tên bài / Chủ đề STEM (bắt buộc giữ đúng danh mục SGK): ${displayLessonTitle}
- Kiến thức cốt lõi SGK: ${coreConceptsSummary}
- Nội dung trọng tâm SGK: ${keyFactsSummary}
${productGuidanceLine}
- Thời lượng: ${periods} tiết (${periods * 45} phút)
${additionalInstructions ? `- Yêu cầu bổ sung từ giáo viên: ${additionalInstructions}` : ''}

YÊU CẦU CẤU TRÚC BẮT BUỘC:
1. Đề xuất tên sản phẩm STEM rõ ràng, thực tiễn và giàu tính sáng tạo trong trường "proposedProductName", đồng nhất tên sản phẩm đó xuyên suốt bài dạy, các bước thiết kế kỹ thuật, bảng chi phí và mô tả bản vẽ.
2. Tích hợp đầy đủ 4 trụ cột S-T-E-M (Khoa học - Công nghệ - Kỹ thuật - Toán học) cụ thể, lấy kiến thức Tin học của "${displayLessonTitle}" (${grade}) làm kiến thức nền trung tâm gắn trực tiếp vào sản phẩm STEM đã đề xuất.
3. Đáp ứng đủ 4 yêu cầu bài học STEM: Tích hợp kiến thức/kỹ năng STEM, Có tính thực tiễn, Khuyến khích tư duy sáng tạo, Tăng cường khả năng vận dụng kiến thức.
4. Nêu rõ 4 lưu ý khi thiết kế bài học STEM: Lựa chọn vấn đề phù hợp, Xây dựng kế hoạch chi tiết (nội dung, hoạt động, thời gian), Chuẩn bị đầy đủ nguyên vật liệu, Tạo môi trường học tập tích cực.
4. Tiến trình tổ chức dạy học STEM ĐÚNG ĐỦ 9 BƯỚC theo chuẩn thiết kế bài học STEM:
   - Bước 1: Xác định vấn đề
   - Bước 2: Nghiên cứu kiến thức nền
   - Bước 3: Đề xuất các giải pháp
   - Bước 4: Lựa chọn giải pháp
   - Bước 5: Chế tạo mô hình (nguyên mẫu)
   - Bước 6: Thử nghiệm và đánh giá
   - Bước 7: Chia sẻ thảo luận
   - Bước 8: Điều chỉnh thiết kế
   - Bước 9: Đánh giá (định tính và định lượng)
   (Tổng thời lượng các bước cộng lại khớp ${periods * 45} phút).
5. Phiếu học tập Học sinh bám sát Quy trình Thiết kế Kỹ thuật 7 bước:
   - Bước 1 (Vấn đề): Vấn đề cần giải quyết, 3-4 câu hỏi ôn tập kiến thức nền trọng tâm, danh sách vật liệu/dụng cụ cung cấp.
   - Bước 2 (Ý tưởng): Hướng dẫn học sinh phác thảo 4 ý tưởng và khoanh tròn ý tưởng tốt nhất.
   - Bước 3 (Lập kế hoạch): Hướng dẫn phác họa sản phẩm chỉ rõ nguyên lí/kiến thức áp dụng, danh sách vật liệu, phân công công việc trong nhóm.
   - Bước 4 (Tạo dựng): Các bước chế tạo chi tiết + lưu ý an toàn khi sử dụng dụng cụ/thiết bị.
   - Bước 5 (Kiểm tra): 3-4 câu hỏi kiểm tra thực tế (dạng Có/Chưa) và hướng dẫn phân tích Thành phần tốt / Thành phần chưa tốt.
   - Bước 6 (Cải thiện): Câu hỏi phân tích nguyên nhân hạn chế và đề xuất phương án cải thiện.
   - Bước 7 (Chia sẻ):
     + Bảng dự toán chi phí vật liệu mẫu thực tế tại Việt Nam (VNĐ): 5-7 vật liệu phổ thông với Tên vật liệu, Đơn vị tính, Đơn giá, Số lượng, Thành tiền (= Đơn giá * Số lượng).
     + Dàn ý thuyết trình chia sẻ ĐÚNG 6 MỤC:
       a. Tên nhóm và thành viên
       b. Lí do tạo dựng sản phẩm
       c. Cấu tạo của sản phẩm
       d. Thử nghiệm và nguyên lí hoạt động
       e. Đánh giá tính hiệu quả, sáng tạo, thẩm mĩ
       g. Mặt hạn chế và ý tưởng cải thiện
     + Đúng 7 tiêu chí cụ thể cho Phiếu đánh giá chéo giữa các nhóm (thang 5 sao: Xuất sắc=5, Tốt=4, Khá=3, Trung bình=2, Yếu=1).
6. Bảng Rubric đánh giá định lượng & định tính gồm 5 tiêu chí rõ ràng (tổng 100 điểm).`;

      const stemResponseSchema = {
        type: Type.OBJECT,
        properties: {
          proposedProductName: { type: Type.STRING },
          requirementsMet: {
            type: Type.OBJECT,
            properties: {
              stemIntegration: {
                type: Type.OBJECT,
                properties: {
                  science: { type: Type.STRING },
                  technology: { type: Type.STRING },
                  engineering: { type: Type.STRING },
                  mathematics: { type: Type.STRING },
                },
                required: ['science', 'technology', 'engineering', 'mathematics'],
              },
              practicalValue: { type: Type.STRING },
              creativeThinking: { type: Type.STRING },
              realWorldApplication: { type: Type.STRING },
            },
            required: ['stemIntegration', 'practicalValue', 'creativeThinking', 'realWorldApplication'],
          },
          objectives: {
            type: Type.OBJECT,
            properties: {
              knowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
              stemCompetencies: { type: Type.ARRAY, items: { type: Type.STRING } },
              qualities: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['knowledge', 'stemCompetencies', 'qualities'],
          },
          productCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
          designNotes: {
            type: Type.OBJECT,
            properties: {
              problemSelection: { type: Type.STRING },
              detailedPlanNote: { type: Type.STRING },
              materialsPrep: { type: Type.ARRAY, items: { type: Type.STRING } },
              positiveEnvironment: { type: Type.STRING },
            },
            required: ['problemSelection', 'detailedPlanNote', 'materialsPrep', 'positiveEnvironment'],
          },
          steps9: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                stepName: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
                objective: { type: Type.STRING },
                teacherActivity: { type: Type.STRING },
                studentActivity: { type: Type.STRING },
                expectedProduct: { type: Type.STRING },
              },
              required: ['stepNumber', 'stepName', 'durationMinutes', 'objective', 'teacherActivity', 'studentActivity', 'expectedProduct'],
            },
          },
          assessmentRubric: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criteria: { type: Type.STRING },
                maxScore: { type: Type.INTEGER },
                excellent: { type: Type.STRING },
                good: { type: Type.STRING },
                pass: { type: Type.STRING },
                needImprovement: { type: Type.STRING },
              },
              required: ['criteria', 'maxScore', 'excellent', 'good', 'pass', 'needImprovement'],
            },
          },
          studentWorksheet: {
            type: Type.OBJECT,
            properties: {
              step1Problem: {
                type: Type.OBJECT,
                properties: {
                  problemStatement: { type: Type.STRING },
                  backgroundQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  providedMaterials: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['problemStatement', 'backgroundQuestions', 'providedMaterials'],
              },
              step2Ideas: {
                type: Type.OBJECT,
                properties: {
                  instruction: { type: Type.STRING },
                  guidingPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['instruction', 'guidingPrompts'],
              },
              step3Plan: {
                type: Type.OBJECT,
                properties: {
                  sketchInstruction: { type: Type.STRING },
                  requiredMaterialsHint: { type: Type.ARRAY, items: { type: Type.STRING } },
                  teamRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['sketchInstruction', 'requiredMaterialsHint', 'teamRoles'],
              },
              step4Create: {
                type: Type.OBJECT,
                properties: {
                  buildSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  safetyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['buildSteps', 'safetyNotes'],
              },
              step5Test: {
                type: Type.OBJECT,
                properties: {
                  testQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  goodBadHint: { type: Type.STRING },
                },
                required: ['testQuestions', 'goodBadHint'],
              },
              step6Improve: {
                type: Type.OBJECT,
                properties: {
                  guidingQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['guidingQuestions'],
              },
              step7Share: {
                type: Type.OBJECT,
                properties: {
                  estimatedCosts: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        unit: { type: Type.STRING },
                        unitPrice: { type: Type.NUMBER },
                        quantity: { type: Type.NUMBER },
                        totalPrice: { type: Type.NUMBER },
                      },
                      required: ['name', 'unit', 'unitPrice', 'quantity', 'totalPrice'],
                    },
                  },
                  presentationOutline: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        title: { type: Type.STRING },
                        prompt: { type: Type.STRING },
                      },
                      required: ['label', 'title', 'prompt'],
                    },
                  },
                  peerEvaluationCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['estimatedCosts', 'presentationOutline', 'peerEvaluationCriteria'],
              },
            },
            required: ['step1Problem', 'step2Ideas', 'step3Plan', 'step4Create', 'step5Test', 'step6Improve', 'step7Share'],
          },
          productBlueprintDescription: { type: Type.STRING },
        },
        required: [
          'proposedProductName',
          'requirementsMet',
          'objectives',
          'productCriteria',
          'designNotes',
          'steps9',
          'assessmentRubric',
          'studentWorksheet',
          'productBlueprintDescription',
        ],
      };

      const { response } = await generateWithFallback(
        stemPrompt,
        {
          responseMimeType: 'application/json',
          responseSchema: stemResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        DEFAULT_CANDIDATE_MODELS,
        'STEM Lesson Plan'
      );

      const rawStemJson = String(response?.text || '{}')
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(rawStemJson || '{}');
      const finalProductName =
        String(parsed?.proposedProductName || productName || `Sản phẩm STEM ${displayLessonTitle}`).trim().slice(0, 220);

      const materialsForDiagram: string[] = Array.isArray(parsed?.studentWorksheet?.step1Problem?.providedMaterials)
        ? parsed.studentWorksheet.step1Problem.providedMaterials
        : Array.isArray(parsed?.designNotes?.materialsPrep)
        ? parsed.designNotes.materialsPrep
        : [];

      // Generate a tailored technical diagram SVG illustration for the STEM product
      const illustrations: StemProductIllustration[] = [];
      try {
        const blueprint = await generateStemTechnicalSvg({
          productName: finalProductName,
          lessonTitle: displayLessonTitle,
          stemTheme: stemTheme || subject,
          materials: materialsForDiagram,
          viewType: 'technical_blueprint',
          customPrompt: parsed?.productBlueprintDescription || additionalInstructions,
        });
        illustrations.push({
          id: `STEM-IMG-${Date.now()}-1`,
          title: blueprint.title,
          caption: blueprint.caption,
          viewType: 'technical_diagram',
          imageUrl: blueprint.imageUrl,
          materialsCallouts: materialsForDiagram.slice(0, 6),
        });
      } catch (imgErr: any) {
        console.warn('[STEM] Optional technical blueprint SVG generation skipped:', imgErr?.message);
      }

      // Normalize estimated cost totals safely
      const rawCosts = Array.isArray(parsed?.studentWorksheet?.step7Share?.estimatedCosts)
        ? parsed.studentWorksheet.step7Share.estimatedCosts
        : [];
      const normalizedCosts = rawCosts.map((c: any) => {
        const unitPrice = Math.max(0, Number(c?.unitPrice) || 0);
        const quantity = Math.max(0, Number(c?.quantity) || 1);
        return {
          name: String(c?.name || 'Vật liệu').trim(),
          unit: String(c?.unit || 'Cái').trim(),
          unitPrice,
          quantity,
          totalPrice: unitPrice * quantity,
        };
      });

      const stemPlan: StemLessonPlan = {
        id: `STEM-${Date.now().toString(36).toUpperCase()}`,
        schoolName,
        departmentName,
        teacherName,
        subject,
        grade,
        lessonTitle: displayLessonTitle,
        stemTheme: stemTheme || displayLessonTitle,
        productName: finalProductName,
        periods,
        createdAt: new Date().toISOString(),
        createdBy: actor.id,
        requirementsMet: parsed.requirementsMet,
        objectives: parsed.objectives,
        productCriteria: Array.isArray(parsed.productCriteria) ? parsed.productCriteria : [],
        designNotes: parsed.designNotes,
        steps9: Array.isArray(parsed.steps9) ? parsed.steps9 : [],
        assessmentRubric: Array.isArray(parsed.assessmentRubric) ? parsed.assessmentRubric : [],
        studentWorksheet: {
          ...parsed.studentWorksheet,
          step7Share: {
            ...parsed.studentWorksheet.step7Share,
            estimatedCosts: normalizedCosts,
          },
        },
        illustrations,
        productBlueprintDescription: String(parsed?.productBlueprintDescription || ''),
      };

      const existing = getSyncedStemLessons().filter(p => p.id !== stemPlan.id);
      persistStemLessonsToDisk([stemPlan, ...existing].slice(0, 80));

      return res.status(201).json(stemPlan);
    } catch (err: any) {
      const formatted = formatGeminiErrorForUser(err, 'Không thể soạn bài dạy STEM');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  app.post('/api/generate-stem-product-image', async (req, res) => {
    const actor = requireTeacherOrAdminForStem(req, res);
    if (!actor) return;

    try {
      const productName = String(req.body?.productName || '').trim().slice(0, 220);
      const lessonTitle = String(req.body?.lessonTitle || productName).trim().slice(0, 240);
      const stemTheme = String(req.body?.stemTheme || 'Bài học STEM').trim().slice(0, 200);
      const customPrompt = String(req.body?.customPrompt || '').trim().slice(0, 1000);
      const rawView = String(req.body?.viewType || 'technical_blueprint');
      const viewType: 'product_showcase' | 'technical_blueprint' | 'workflow_diagram' =
        rawView === 'product_showcase' || rawView === 'workflow_diagram' ? rawView : 'technical_blueprint';
      const materials = Array.isArray(req.body?.materials)
        ? req.body.materials.map((m: any) => String(m || '').trim().slice(0, 80)).filter(Boolean).slice(0, 12)
        : [];

      if (!productName) {
        return res.status(400).json({ error: 'Vui lòng cung cấp tên sản phẩm STEM để vẽ hình minh họa.' });
      }

      const generated = await generateStemTechnicalSvg({
        productName,
        lessonTitle,
        stemTheme,
        materials,
        viewType,
        customPrompt,
      });

      const illustration: StemProductIllustration = {
        id: `STEM-IMG-${Date.now().toString(36).toUpperCase()}`,
        title: generated.title,
        caption: generated.caption,
        viewType: 'technical_diagram',
        imageUrl: generated.imageUrl,
        materialsCallouts: materials.slice(0, 6),
      };

      return res.json(illustration);
    } catch (err: any) {
      const formatted = formatGeminiErrorForUser(err, 'Không thể tạo hình ảnh minh họa sản phẩm STEM');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  app.get('/api/stem-lessons', (req, res) => {
    const actor = requireTeacherOrAdminForStem(req, res);
    if (!actor) return;
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    const all = getSyncedStemLessons();
    if (actor.role === 'admin') {
      return res.json(all);
    }
    return res.json(all.filter(item => !item.createdBy || item.createdBy === actor.id));
  });

  app.post('/api/stem-lessons', (req, res) => {
    const actor = requireTeacherOrAdminForStem(req, res);
    if (!actor) return;
    try {
      const plan = req.body as StemLessonPlan;
      if (!plan || typeof plan !== 'object' || !plan.id || !/^[A-Za-z0-9_-]{3,80}$/.test(String(plan.id))) {
        return res.status(400).json({ error: 'Dữ liệu bài dạy STEM không hợp lệ.' });
      }
      const existing = getSyncedStemLessons().find(p => p.id === plan.id);
      if (existing && existing.createdBy && existing.createdBy !== actor.id && actor.role !== 'admin') {
        return res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa bài dạy STEM của giáo viên khác.' });
      }
      const safePlan: StemLessonPlan = {
        ...plan,
        createdBy: existing?.createdBy || actor.id,
      };
      deletedStemLessonIds.delete(safePlan.id);
      const updated = [safePlan, ...getSyncedStemLessons().filter(p => p.id !== safePlan.id)].slice(0, 80);
      persistStemLessonsToDisk(updated);
      return res.status(201).json(safePlan);
    } catch (err: any) {
      return res.status(500).json({ error: 'Không thể lưu bài dạy STEM: ' + err.message });
    }
  });

  app.delete('/api/stem-lessons/:id', (req, res) => {
    const actor = requireTeacherOrAdminForStem(req, res);
    if (!actor) return;
    const id = String(req.params.id || '').trim();
    if (!id || !/^[A-Za-z0-9_-]{3,80}$/.test(id)) {
      return res.status(400).json({ error: 'Mã bài dạy STEM không hợp lệ.' });
    }
    const all = getSyncedStemLessons();
    const target = all.find(p => p.id === id);
    if (target && target.createdBy && target.createdBy !== actor.id && actor.role !== 'admin') {
      return res.status(403).json({ error: 'Bạn không có quyền xóa bài dạy STEM này.' });
    }
    deletedStemLessonIds.add(id);
    persistStemLessonsToDisk(all.filter(p => p.id !== id));
    return res.json({ success: true, id });
  });

  // 20. Bilingual Informatics Glossary ("Song ngữ") Endpoints
  const requireTeacherOrAdminForBilingual = (req: express.Request, res: express.Response): User | null => {
    const authCheck = resolveAuthenticatedUser(req);
    if (!authCheck.user) {
      res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản giáo viên hoặc quản trị để sử dụng chức năng Song ngữ.' });
      return null;
    }
    if (authCheck.user.role !== 'admin' && authCheck.user.role !== 'teacher') {
      res.status(403).json({ error: 'Chỉ tài khoản giáo viên hoặc quản trị mới có quyền sử dụng chức năng Song ngữ.' });
      return null;
    }
    return authCheck.user;
  };

  app.post('/api/generate-bilingual-glossary', async (req, res) => {
    const actor = requireTeacherOrAdminForBilingual(req, res);
    if (!actor) return;

    try {
      const body = (req.body || {}) as Partial<BilingualGenerationOptions>;
      const grade = String(body.grade || '').trim();
      const topic = String(body.topic || '').trim();
      const lessonTitle = String(body.lessonTitle || '').trim();
      const includeAbbreviations = body.includeAbbreviations !== false;
      const includeTextbookEnglish = body.includeTextbookEnglish !== false;
      const includeKeyVocabulary = body.includeKeyVocabulary !== false;
      const additionalInstructions = String(body.additionalInstructions || '').trim().slice(0, 1000);

      if (!includeAbbreviations && !includeTextbookEnglish && !includeKeyVocabulary) {
        return res.status(400).json({ error: 'Vui lòng chọn ít nhất một nhóm từ cần lọc (Từ viết tắt, Từ tiếng Anh trong bài, hoặc Từ khóa cần thiết).' });
      }

      const gradeTopics = CURRICULUM_DATA[grade];
      if (!gradeTopics) {
        return res.status(400).json({ error: 'Khối lớp không hợp lệ. Chỉ hỗ trợ SGK Tin học Lớp 10, Lớp 11, Lớp 12.' });
      }

      const topicLessons = gradeTopics[topic];
      if (!Array.isArray(topicLessons) || topicLessons.length === 0) {
        return res.status(400).json({ error: 'Chủ đề không thuộc danh mục SGK Tin học đã chọn.' });
      }

      if (!topicLessons.includes(lessonTitle)) {
        return res.status(400).json({ error: 'Bài học không thuộc danh mục SGK Tin học đã chọn.' });
      }

      const isWholeTopic = lessonTitle === 'Tất cả các bài trong chủ đề';
      const concreteLessons = isWholeTopic
        ? topicLessons.filter(l => l !== 'Tất cả các bài trong chủ đề')
        : [lessonTitle];

      const refSnippets: string[] = [];
      let combinedPages = '';
      const pageList: string[] = [];

      for (const lTitle of concreteLessons.slice(0, 8)) {
        const ref = getLessonTextbookReference(grade, topic, lTitle);
        if (ref) {
          if (ref.pageRange) pageList.push(ref.pageRange);
          const concepts = Array.isArray(ref.coreConcepts)
            ? ref.coreConcepts.join('; ')
            : String(ref.coreConcepts || '');
          const facts = Array.isArray(ref.keyFacts)
            ? (ref.keyFacts as string[]).slice(0, 6).join(' | ')
            : String(ref.keyFacts || '').slice(0, 600);
          refSnippets.push(`- ${lTitle} (${ref.pageRange || 'SGK'}): Khái niệm cốt lõi: ${concepts}. Kiến thức trọng tâm: ${facts}`);
        } else {
          refSnippets.push(`- ${lTitle}`);
        }
      }
      combinedPages = pageList.length > 0 ? Array.from(new Set(pageList)).slice(0, 3).join(', ') : `SGK Tin học ${grade} (KNTT)`;

      const requestedCategoryInstructions: string[] = [];
      const allowedCategories = new Set<BilingualTermCategory>();
      if (includeAbbreviations) {
        allowedCategories.add('abbreviation');
        requestedCategoryInstructions.push(
          `- Nhóm "abbreviation" (Từ viết tắt tiếng Anh xuất hiện hoặc gắn với bài học, ví dụ: CPU, RAM, ROM, LAN, WAN, HTML, CSS, SQL, DBMS, URL, HTTP, DNS, AI, IoT, RGB, DPI, USB, OS, IDE...): BẮT BUỘC điền trường fullForm là từ tiếng Anh viết đầy đủ chính xác (ví dụ term: "CPU", fullForm: "Central Processing Unit").`
        );
      }
      if (includeTextbookEnglish) {
        allowedCategories.add('textbook_english');
        requestedCategoryInstructions.push(
          `- Nhóm "textbook_english" (Từ tiếng Anh, từ khóa câu lệnh, thẻ HTML/CSS, lệnh Python/SQL, tên phần mềm/thiết bị/menu có trực tiếp trong bài SGK, ví dụ: print, input, def, SELECT, PRIMARY KEY, <table>, Router, Switch, Pixel, Bit, Byte, Layer, Vector...): trường fullForm để chuỗi rỗng "" nếu không phải từ viết tắt.`
        );
      }
      if (includeKeyVocabulary) {
        allowedCategories.add('key_vocabulary');
        requestedCategoryInstructions.push(
          `- Nhóm "key_vocabulary" (Từ khóa tiếng Anh chuyên ngành Tin học cần thiết giúp học sinh học song ngữ hiểu sâu bài này, ví dụ: Algorithm, Variable, Database, Encryption, Cybersecurity, Network Topology, Machine Learning...): trường fullForm để chuỗi rỗng "" nếu không phải từ viết tắt.`
        );
      }

      const targetCount = isWholeTopic ? '18 đến 24' : '14 đến 20';

      const prompt = `Bạn là giáo viên Tin học THPT giàu kinh nghiệm giảng dạy song ngữ Anh - Việt theo bộ sách giáo khoa Tin học Kết nối tri thức với cuộc sống (GDPT 2018).

NHIỆM VỤ:
Lọc và biên soạn bảng thuật ngữ SONG NGỮ ANH - VIỆT bám sát nội dung bài học SGK Tin học sau:
- Khối lớp: ${grade}
- Chủ đề: ${topic}
- Phạm vi: ${isWholeTopic ? `Toàn bộ chủ đề (${concreteLessons.join('; ')})` : lessonTitle}
- Tư liệu tham chiếu SGK:
${refSnippets.join('\n')}
${additionalInstructions ? `- Yêu cầu bổ sung của giáo viên: ${additionalInstructions}` : ''}

YÊU CẦU CÁC NHÓM TỪ CẦN LỌC (${targetCount} thuật ngữ quan trọng nhất, KHÔNG trùng lặp, ưu tiên các từ thực sự xuất hiện trong bài học SGK):
${requestedCategoryInstructions.join('\n')}

QUY ĐỊNH CHẤT LƯỢNG CHO TỪNG DÒNG KẾT QUẢ:
1. term: Từ tiếng Anh hoặc từ viết tắt tiếng Anh chuẩn xác (viết hoa đúng chuẩn với từ viết tắt, đúng cú pháp với từ khóa lập trình/HTML/SQL).
2. fullForm: Nếu là từ viết tắt (category = "abbreviation" hoặc cụm viết tắt), BẮT BUỘC ghi đầy đủ bằng tiếng Anh chuẩn (ví dụ: "HyperText Markup Language"). Nếu không phải từ viết tắt, trả về "".
3. category: Chỉ chọn 1 trong các giá trị được yêu cầu: ${Array.from(allowedCategories).map(c => `"${c}"`).join(', ')}.
4. vietnameseMeaning: Ý nghĩa khi dịch sang tiếng Việt chính xác theo thuật ngữ SGK Tin học THPT, ngắn gọn, dễ hiểu (có thể mở ngoặc giải thích ngắn gọn chức năng nếu cần).
5. ipaPronunciation: Phiên âm quốc tế IPA chuẩn tiếng Anh (đặt trong dấu gạch chéo /.../, ví dụ: /ˌeɪtʃ.tiː.emˈel/ hoặc /ˈæl.ɡə.rɪ.ðəm/). Với từ viết tắt có fullForm, ghi IPA của từ viết tắt (và có thể kèm IPA từ đầy đủ nếu ngắn).
6. vietnamesePhonetic: Cách đọc phiên âm mô phỏng bằng âm tiếng Việt dễ đọc cho học sinh phổ thông (ví dụ: "ây-ch ti-em-eo" hoặc "an-go-ri-đầm").
7. simpleExampleEn: Một câu ví dụ tiếng Anh ĐƠN GIẢN, ngắn gọn (6–14 từ), sát ngữ cảnh bài học Tin học để học sinh dễ đọc và ghi nhớ.
8. simpleExampleVi: Câu dịch nghĩa tiếng Việt tự nhiên tương ứng với simpleExampleEn.

Hãy sắp xếp các thuật ngữ theo trình tự hợp lý: ưu tiên Từ viết tắt (abbreviation) trước, tiếp theo là Từ tiếng Anh trong bài (textbook_english), sau cùng là Từ khóa chuyên ngành cần thiết (key_vocabulary).
Trả về JSON hợp lệ theo schema quy định.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          terms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                fullForm: { type: Type.STRING },
                category: { type: Type.STRING },
                vietnameseMeaning: { type: Type.STRING },
                ipaPronunciation: { type: Type.STRING },
                vietnamesePhonetic: { type: Type.STRING },
                simpleExampleEn: { type: Type.STRING },
                simpleExampleVi: { type: Type.STRING },
              },
              required: [
                'term',
                'fullForm',
                'category',
                'vietnameseMeaning',
                'ipaPronunciation',
                'vietnamesePhonetic',
                'simpleExampleEn',
                'simpleExampleVi',
              ],
            },
          },
        },
        required: ['terms'],
      };

      let normalizedTerms: BilingualGlossaryTerm[] = [];

      try {
        const aiResponse = await generateWithFallback(
          prompt,
          {
            responseMimeType: 'application/json',
            responseSchema,
          },
          DEFAULT_CANDIDATE_MODELS,
          'Bilingual Glossary'
        );

        const rawText = String(aiResponse.response?.text || '').trim();
        const cleanedJson = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();

        const parsed = JSON.parse(cleanedJson || '{}') as { terms?: Array<Partial<BilingualGlossaryTerm>> };
        const rawTerms = Array.isArray(parsed.terms) ? parsed.terms : [];

        const seen = new Set<string>();
        const fallbackCategory: BilingualTermCategory =
          includeAbbreviations ? 'abbreviation' : includeTextbookEnglish ? 'textbook_english' : 'key_vocabulary';

        for (const item of rawTerms) {
          const term = String(item?.term || '').trim();
          if (!term) continue;
          const dedupeKey = term.toLowerCase();
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          const rawCat = String(item?.category || '').trim() as BilingualTermCategory;
          let category: BilingualTermCategory = allowedCategories.has(rawCat) ? rawCat : fallbackCategory;
          const fullFormClean = String(item?.fullForm || '').trim();
          if (fullFormClean && includeAbbreviations && rawCat !== 'textbook_english' && rawCat !== 'key_vocabulary') {
            category = 'abbreviation';
          }

          normalizedTerms.push({
            id: `term_${Date.now()}_${normalizedTerms.length + 1}`,
            term,
            fullForm: fullFormClean || undefined,
            category,
            vietnameseMeaning: String(item?.vietnameseMeaning || '').trim() || 'Thuật ngữ Tin học',
            ipaPronunciation: String(item?.ipaPronunciation || '').trim() || `/${term.toLowerCase()}/`,
            vietnamesePhonetic: String(item?.vietnamesePhonetic || '').trim() || term,
            simpleExampleEn: String(item?.simpleExampleEn || '').trim() || `We learn about ${term} in this lesson.`,
            simpleExampleVi: String(item?.simpleExampleVi || '').trim() || `Chúng ta tìm hiểu về ${term} trong bài học này.`,
          });

          if (normalizedTerms.length >= 30) break;
        }
      } catch (aiErr: any) {
        console.warn(
          '[Bilingual Glossary] Live Gemini models unavailable/busy; falling back to textbook-grounded glossary engine:',
          aiErr?.message || aiErr
        );
      }

      // Guaranteed zero-failure textbook-grounded fallback when live AI models hit 503 UNAVAILABLE or 429 quota
      if (normalizedTerms.length === 0) {
        const localFallback = buildLocalBilingualGlossary({
          grade,
          topic,
          lessonTitle,
          includeAbbreviations,
          includeTextbookEnglish,
          includeKeyVocabulary,
        });
        normalizedTerms = localFallback.terms;
        if (!combinedPages && localFallback.textbookPages) {
          combinedPages = localFallback.textbookPages;
        }
      }

      const sheet: BilingualGlossarySheet = {
        id: `bi_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        grade,
        topic,
        lessonTitle,
        textbookPages: combinedPages,
        createdAt: new Date().toISOString(),
        createdBy: actor.id,
        terms: normalizedTerms,
      };

      deletedBilingualGlossaryIds.delete(sheet.id);
      const updated = [sheet, ...getSyncedBilingualGlossaries().filter(s => s.id !== sheet.id)].slice(0, 80);
      persistBilingualGlossariesToDisk(updated);

      return res.status(201).json(sheet);
    } catch (err: any) {
      console.error('Error generating bilingual glossary:', err);
      const formatted = formatGeminiErrorForUser(err, 'Không thể tạo bảng thuật ngữ Song ngữ');
      return res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  app.get('/api/bilingual-glossaries', (req, res) => {
    const actor = requireTeacherOrAdminForBilingual(req, res);
    if (!actor) return;
    const all = getSyncedBilingualGlossaries();
    if (actor.role === 'admin') {
      return res.json(all);
    }
    return res.json(all.filter(item => !item.createdBy || item.createdBy === actor.id));
  });

  app.delete('/api/bilingual-glossaries/:id', (req, res) => {
    const actor = requireTeacherOrAdminForBilingual(req, res);
    if (!actor) return;
    const id = String(req.params.id || '').trim();
    if (!id || !/^[A-Za-z0-9_-]{3,80}$/.test(id)) {
      return res.status(400).json({ error: 'Mã bảng từ vựng Song ngữ không hợp lệ.' });
    }
    const all = getSyncedBilingualGlossaries();
    const target = all.find(item => item.id === id);
    if (target && target.createdBy && target.createdBy !== actor.id && actor.role !== 'admin') {
      return res.status(403).json({ error: 'Bạn không có quyền xóa bảng thuật ngữ này.' });
    }
    deletedBilingualGlossaryIds.add(id);
    persistBilingualGlossariesToDisk(all.filter(item => item.id !== id));
    return res.json({ success: true, id });
  });

  // Always return JSON for unmatched /api routes and API errors (never fall through to HTML)
  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'Không tìm thấy đường dẫn API yêu cầu.' });
  });
  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled /api error:', err);
    if (res.headersSent) return;
    return res.status(err?.status || 500).json({
      error: err?.message || 'Lỗi máy chủ API. Vui lòng thử lại.',
    });
  });

  // Vite middleware for development vs static build for production
  const distPath = path.join(process.cwd(), 'dist');
  const isProduction = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distPath, 'index.html'));

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
          })
          .end(template);
      } catch (e) {
        next(e);
      }
    });
  } else {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api')) {
        return next();
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
