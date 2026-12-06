import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { User, UserRole } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const BOOTSTRAP_ADMIN_EMAIL = 'mtv5th2@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity verification against Firestore server
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export interface CloudTeacherAccount {
  id: string;
  username: string;
  usernameLower: string;
  passwordHash: string;
  fullName: string;
  email: string;
  emailLower: string;
  role: UserRole;
  subject: string;
  phone: string;
  isActive: boolean;
  isRoot: boolean;
  ownerUid: string;
  createdByUid: string;
  passwordLastChanged: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const ACCOUNTS_COLLECTION = 'teacherAccounts';

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeAccountId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  return cleaned || `USR-TCH-${Date.now().toString().slice(-6)}`;
}

/**
 * Cryptographic salted PBKDF2-SHA256 password hashing in browser (Web Crypto API)
 * so no plaintext password is ever stored in Firestore.
 */
export async function hashPasswordClient(plainPassword: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(plainPassword),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const derivedHex = Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `pbkdf2$${saltHex}$${derivedHex}`;
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
}

export async function isFirebaseUserAdmin(fbUser: FirebaseUser | null = auth.currentUser): Promise<boolean> {
  if (!fbUser || !fbUser.emailVerified) return false;
  if (isBootstrapAdminEmail(fbUser.email)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function getFirebaseCurrentUser(): FirebaseUser | null {
  return auth.currentUser;
}

export function subscribeFirebaseAuth(
  callback: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Firebase signOut warning:', err);
  }
}

function toIsoDateString(val: unknown): string {
  if (val && typeof (val as any).toDate === 'function') {
    return (val as any).toDate().toISOString();
  }
  if (val && typeof (val as any).seconds === 'number') {
    return new Date((val as any).seconds * 1000).toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  return new Date().toISOString();
}

export function serializeCloudAccountForServer(acc: CloudTeacherAccount): Record<string, unknown> {
  return {
    id: acc.id,
    username: acc.username,
    usernameLower: acc.usernameLower || acc.username.toLowerCase(),
    passwordHash: acc.passwordHash || '',
    fullName: acc.fullName,
    email: acc.email || '',
    emailLower: acc.emailLower || (acc.email || '').toLowerCase(),
    role: acc.role,
    subject: acc.subject || 'Tin học THPT (GDPT 2018)',
    phone: acc.phone || '',
    isActive: acc.isActive !== false,
    isRoot: Boolean(acc.isRoot),
    ownerUid: acc.ownerUid || '',
    passwordLastChanged: acc.passwordLastChanged || '',
    createdAt: toIsoDateString(acc.createdAt),
    updatedAt: toIsoDateString(acc.updatedAt),
  };
}

export function cloudAccountToUser(acc: CloudTeacherAccount): User {
  const createdAtIso = toIsoDateString(acc.createdAt);
  return {
    id: acc.id,
    username: acc.username,
    fullName: acc.fullName,
    email: acc.email || '',
    role: acc.role,
    subject: acc.subject || 'Tin học THPT (GDPT 2018)',
    phone: acc.phone || '',
    createdAt: createdAtIso,
    passwordLastChanged: acc.passwordLastChanged || undefined,
    isActive: acc.isActive !== false,
    isRoot: Boolean(acc.isRoot),
  };
}

/**
 * Fetches all permanent accounts from Firestore (Admin only).
 */
export async function fetchAllCloudAccountsAsAdmin(): Promise<CloudTeacherAccount[]> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return [];
  try {
    const q = query(collection(db, ACCOUNTS_COLLECTION), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudTeacherAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COLLECTION);
  }
}

/**
 * Fetches the signed-in verified teacher's own permanent account from Firestore.
 * Automatically binds their Firebase Auth UID once on first Google Sign-In.
 */
export async function fetchMyCloudAccount(
  fbUser: FirebaseUser
): Promise<CloudTeacherAccount | null> {
  if (!fbUser || !fbUser.emailVerified || !fbUser.email) return null;
  const emailLower = fbUser.email.trim().toLowerCase();

  try {
    // 1. Query by verified emailLower
    const qEmail = query(
      collection(db, ACCOUNTS_COLLECTION),
      where('emailLower', '==', emailLower),
      limit(5)
    );
    const snapEmail = await getDocs(qEmail);
    let matchedDoc = snapEmail.docs[0] || null;

    // 2. Fallback query by already-linked ownerUid
    if (!matchedDoc) {
      const qUid = query(
        collection(db, ACCOUNTS_COLLECTION),
        where('ownerUid', '==', fbUser.uid),
        limit(5)
      );
      const snapUid = await getDocs(qUid);
      matchedDoc = snapUid.docs[0] || null;
    }

    if (!matchedDoc) return null;
    const data = matchedDoc.data() as CloudTeacherAccount;

    // Link ownerUid once on first Google login if account is active and unbound
    if (data.isActive && (!data.ownerUid || data.ownerUid === '')) {
      const docPath = `${ACCOUNTS_COLLECTION}/${data.id}`;
      try {
        await updateDoc(doc(db, ACCOUNTS_COLLECTION, data.id), {
          ownerUid: fbUser.uid,
          updatedAt: serverTimestamp(),
        });
        data.ownerUid = fbUser.uid;
      } catch (linkErr) {
        console.warn('Could not link ownerUid on first Google login:', linkErr);
      }
    }

    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COLLECTION);
  }
}

/**
 * Creates a permanent account document in Firestore adhering strictly to firebase-blueprint.json.
 */
export async function createCloudAccount(params: {
  id: string;
  username: string;
  passwordHash: string;
  fullName: string;
  email?: string;
  role: UserRole;
  subject?: string;
  phone?: string;
  isActive?: boolean;
  isRoot?: boolean;
  ownerUid?: string;
  passwordLastChanged?: string;
}): Promise<CloudTeacherAccount> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    throw new Error('Cần đăng nhập Google Quản trị viên để lưu tài khoản lên đám mây Firebase.');
  }

  const cleanId = sanitizeAccountId(params.id);
  const cleanUsername = clampString(params.username, 64);
  if (cleanUsername.length < 2) {
    throw new Error('Tên đăng nhập phải có ít nhất 2 ký tự.');
  }
  const cleanFullName = clampString(params.fullName, 120);
  if (cleanFullName.length < 1) {
    throw new Error('Họ tên không được để trống.');
  }
  const cleanEmail = clampString(params.email || '', 120);
  const cleanRole: UserRole =
    params.role === 'admin' || params.role === 'student' ? params.role : 'teacher';

  const payload = {
    id: cleanId,
    username: cleanUsername,
    usernameLower: cleanUsername.toLowerCase(),
    passwordHash: clampString(params.passwordHash, 256),
    fullName: cleanFullName,
    email: cleanEmail,
    emailLower: cleanEmail.toLowerCase(),
    role: cleanRole,
    subject: clampString(params.subject || 'Tin học THPT (GDPT 2018)', 120),
    phone: clampString(params.phone || '', 30),
    isActive: params.isActive !== false,
    isRoot: Boolean(params.isRoot),
    ownerUid: clampString(params.ownerUid || '', 128),
    createdByUid: clampString(fbUser.uid, 128),
    passwordLastChanged: clampString(
      params.passwordLastChanged || new Date().toISOString(),
      64
    ),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docPath = `${ACCOUNTS_COLLECTION}/${cleanId}`;
  try {
    await setDoc(doc(db, ACCOUNTS_COLLECTION, cleanId), payload);
    return payload as CloudTeacherAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Updates mutable fields of an existing account document in Firestore.
 */
export async function updateCloudAccount(
  accountId: string,
  updates: {
    username?: string;
    passwordHash?: string;
    fullName?: string;
    email?: string;
    role?: UserRole;
    subject?: string;
    phone?: string;
    isActive?: boolean;
    passwordLastChanged?: string;
  }
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const cleanId = sanitizeAccountId(accountId);
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.username !== undefined) {
    const u = clampString(updates.username, 64);
    if (u.length >= 2) {
      patch.username = u;
      patch.usernameLower = u.toLowerCase();
    }
  }
  if (updates.passwordHash !== undefined) {
    patch.passwordHash = clampString(updates.passwordHash, 256);
  }
  if (updates.fullName !== undefined) {
    const f = clampString(updates.fullName, 120);
    if (f.length >= 1) patch.fullName = f;
  }
  if (updates.email !== undefined) {
    const e = clampString(updates.email, 120);
    patch.email = e;
    patch.emailLower = e.toLowerCase();
  }
  if (updates.role !== undefined && ['admin', 'teacher', 'student'].includes(updates.role)) {
    patch.role = updates.role;
  }
  if (updates.subject !== undefined) {
    patch.subject = clampString(updates.subject, 120);
  }
  if (updates.phone !== undefined) {
    patch.phone = clampString(updates.phone, 30);
  }
  if (updates.isActive !== undefined) {
    patch.isActive = Boolean(updates.isActive);
  }
  if (updates.passwordLastChanged !== undefined) {
    patch.passwordLastChanged = clampString(updates.passwordLastChanged, 64);
  }

  const docPath = `${ACCOUNTS_COLLECTION}/${cleanId}`;
  try {
    await updateDoc(doc(db, ACCOUNTS_COLLECTION, cleanId), patch);
  } catch (error) {
    // Ignore NOT_FOUND if account only existed on legacy local disk before cloud migration
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('No document to update') || msg.includes('not-found')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Updates an existing Firestore account document, or creates it if it did not exist in Firestore yet
 * (Admin only — e.g. promoting USR-ADMIN-01 or legacy accounts to Firestore on password/profile update).
 */
export async function upsertCloudAccount(
  fallbackAccount: {
    id: string;
    username: string;
    fullName: string;
    email?: string;
    role: UserRole;
    subject?: string;
    phone?: string;
    isActive?: boolean;
    isRoot?: boolean;
    passwordLastChanged?: string;
  },
  updates: {
    username?: string;
    passwordHash?: string;
    fullName?: string;
    email?: string;
    role?: UserRole;
    subject?: string;
    phone?: string;
    isActive?: boolean;
    passwordLastChanged?: string;
  }
): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const cleanId = sanitizeAccountId(fallbackAccount.id);
  const docRef = doc(db, ACCOUNTS_COLLECTION, cleanId);
  const docPath = `${ACCOUNTS_COLLECTION}/${cleanId}`;

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateCloudAccount(cleanId, updates);
      return true;
    }
    const adminAllowed = await isFirebaseUserAdmin(fbUser);
    if (!adminAllowed) return false;

    await createCloudAccount({
      id: cleanId,
      username: updates.username ?? fallbackAccount.username,
      passwordHash: updates.passwordHash ?? '',
      fullName: updates.fullName ?? fallbackAccount.fullName,
      email: updates.email ?? fallbackAccount.email ?? '',
      role: updates.role ?? fallbackAccount.role,
      subject: updates.subject ?? fallbackAccount.subject ?? 'Tin học THPT (GDPT 2018)',
      phone: updates.phone ?? fallbackAccount.phone ?? '',
      isActive: updates.isActive !== undefined ? updates.isActive : fallbackAccount.isActive !== false,
      isRoot: Boolean(fallbackAccount.isRoot),
      ownerUid:
        fallbackAccount.email &&
        fbUser.email &&
        fallbackAccount.email.trim().toLowerCase() === fbUser.email.trim().toLowerCase()
          ? fbUser.uid
          : '',
      passwordLastChanged: updates.passwordLastChanged ?? fallbackAccount.passwordLastChanged,
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

/**
 * Deletes an account document from Firestore (Admin only; root accounts blocked by rules).
 */
export async function deleteCloudAccount(accountId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const cleanId = sanitizeAccountId(accountId);
  const docPath = `${ACCOUNTS_COLLECTION}/${cleanId}`;
  try {
    await deleteDoc(doc(db, ACCOUNTS_COLLECTION, cleanId));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('not-found')) return;
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
