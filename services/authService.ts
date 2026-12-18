import { User, UserRole } from '../types';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  createCloudAccount,
  deleteCloudAccount,
  fetchAllCloudAccountsAsAdmin,
  fetchMyCloudAccount,
  getFirebaseCurrentUser,
  hashPasswordClient,
  isBootstrapAdminEmail,
  isFirebaseUserAdmin,
  serializeCloudAccountForServer,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeFirebaseAuth,
  updateCloudAccount,
  upsertCloudAccount,
} from './firebase';

const LEGACY_KEYS = [
  'tin_hoc_auth_current_user_session',
  'tin_hoc_auth_current_user',
  'tin_hoc_auth_token',
  'tin_hoc_all_users_cache_v2',
  'tin_hoc_persisted_users_v2',
  'tin_hoc_persisted_credentials_v2',
];

export interface CloudSyncStatus {
  connected: boolean;
  isAdmin: boolean;
  email: string | null;
  cloudCount: number;
  cloudAccountIds: string[];
  lastSyncedAt: string | null;
  syncing: boolean;
}

// Display-only fallback metadata (never contains passwords or grants auth)
export const ROOT_ADMIN_USER: User = {
  id: 'USR-ADMIN-01',
  username: 'admin',
  fullName: 'Thầy Mai Thanh Vũ',
  email: 'MTV5TH2@gmail.com',
  role: 'admin',
  subject: 'Tin học THPT (GDPT 2018)',
  phone: '0912345678',
  createdAt: '2026-09-01T08:00:00.000Z',
  isActive: true,
  isRoot: true,
};

export const DEFAULT_STUDENT_USER: User = {
  id: 'USR-STD-01',
  username: 'hocsinh',
  fullName: 'Học sinh Ôn luyện',
  email: 'hocsinh@thpt.edu.vn',
  role: 'student',
  subject: 'Tin học THPT (GDPT 2018)',
  phone: '',
  createdAt: '2026-09-01T08:00:00.000Z',
  isActive: true,
  isRoot: false,
};

class AuthService {
  // Session user, signed Bearer token, and sanitized user directory live strictly in memory (never in localStorage/sessionStorage)
  private currentUser: User | null = null;
  private authToken: string | null = null;
  private cachedUsers: User[] = [];
  private sessionNotice: string | null = null;
  private listeners: ((user: User | null) => void)[] = [];
  private cloudListeners: ((status: CloudSyncStatus) => void)[] = [];
  private verifyingSession = false;
  private lastVerifiedAt = 0;
  private passwordChangeInProgress = false;
  private lastSelfPasswordChangedAt: string | null = null;
  private explicitLogout = false;
  private cloudAccountIds = new Set<string>();
  private lastCloudSyncAt: string | null = null;
  private cloudSyncing = false;
  private firebaseAdminConnected = false;
  private firebaseEmail: string | null = null;
  private firebaseListenerInitialized = false;
  private lastAutoHydrateTimestamp = 0;

  constructor() {
    this.clearLegacyBrowserCaches();
    this.initFirebaseAuthBridge();
  }

  /**
   * Removes legacy localStorage/sessionStorage password & token caches from older versions
   * so stale credentials from one device can never interfere with server-synced passwords.
   */
  private clearLegacyBrowserCaches(): void {
    try {
      for (const key of LEGACY_KEYS) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
    } catch (_) {}
  }

  private initFirebaseAuthBridge(): void {
    if (this.firebaseListenerInitialized || typeof window === 'undefined') return;
    this.firebaseListenerInitialized = true;

    subscribeFirebaseAuth(async (fbUser) => {
      if (!fbUser || !fbUser.emailVerified) {
        this.firebaseAdminConnected = false;
        this.firebaseEmail = null;
        this.cloudAccountIds.clear();
        this.notifyCloud();
        return;
      }

      this.firebaseEmail = fbUser.email || null;
      const isAdminFb = await isFirebaseUserAdmin(fbUser);
      this.firebaseAdminConnected = isAdminFb;
      this.notifyCloud();

      // Always hydrate all permanent cloud accounts into the running server whenever Admin's Google session is present
      if (isAdminFb) {
        try {
          await this.hydrateAllCloudAccountsToServer(fbUser);
        } catch (err) {
          console.warn('Background cloud account hydration skipped:', err);
        }
      }

      // If no app session yet (e.g., fresh tab or after overnight container restart) and user did not manually log out,
      // seamlessly restore their app session from verified Google + Firestore!
      if (!this.currentUser && !this.explicitLogout) {
        try {
          await this.completeFirebaseServerLogin(fbUser, isAdminFb);
        } catch (err) {
          console.warn('Auto restore from Google session skipped:', err);
        }
      }
    });
  }

  public getCloudStatus(): CloudSyncStatus {
    return {
      connected: Boolean(this.firebaseEmail),
      isAdmin: this.firebaseAdminConnected,
      email: this.firebaseEmail,
      cloudCount: this.cloudAccountIds.size,
      cloudAccountIds: Array.from(this.cloudAccountIds),
      lastSyncedAt: this.lastCloudSyncAt,
      syncing: this.cloudSyncing,
    };
  }

  public isAccountInCloud(accountId: string): boolean {
    return this.cloudAccountIds.has(accountId);
  }

  public subscribeCloudStatus(listener: (status: CloudSyncStatus) => void): () => void {
    this.cloudListeners.push(listener);
    return () => {
      this.cloudListeners = this.cloudListeners.filter((l) => l !== listener);
    };
  }

  private notifyCloud(): void {
    const snapshot = this.getCloudStatus();
    for (const listener of this.cloudListeners) {
      try {
        listener(snapshot);
      } catch (err) {
        console.error('Error notifying cloud status listener:', err);
      }
    }
  }

  private async hydrateAllCloudAccountsToServer(fbUser: FirebaseUser): Promise<User[]> {
    this.cloudSyncing = true;
    this.notifyCloud();
    try {
      const cloudAccounts = await fetchAllCloudAccountsAsAdmin();
      this.cloudAccountIds = new Set(cloudAccounts.map((a) => a.id));
      const serialized = cloudAccounts.map(serializeCloudAccountForServer);
      const idToken = await fbUser.getIdToken();

      const res = await fetch('/api/users/hydrate-from-cloud', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          accounts: serialized,
        }),
      });

      this.lastCloudSyncAt = new Date().toISOString();
      this.lastAutoHydrateTimestamp = Date.now();

      if (res.ok) {
        const data = await res.json();
        const serverList: User[] = Array.isArray(data?.users) ? data.users : [];
        if (serverList.length > 0) {
          this.cachedUsers = serverList;
        }
        return serverList;
      }
      return this.cachedUsers;
    } finally {
      this.cloudSyncing = false;
      this.notifyCloud();
    }
  }

  private async completeFirebaseServerLogin(fbUser: FirebaseUser, isAdminHint?: boolean): Promise<User> {
    const idToken = await fbUser.getIdToken(true);
    const isAdminFb = isAdminHint !== undefined ? isAdminHint : await isFirebaseUserAdmin(fbUser);

    let cloudAccountForServer: Record<string, unknown> | null = null;

    if (isAdminFb) {
      const cloudAccounts = await fetchAllCloudAccountsAsAdmin();
      this.cloudAccountIds = new Set(cloudAccounts.map((a) => a.id));
      const serialized = cloudAccounts.map(serializeCloudAccountForServer);

      // Hydrate ALL permanent cloud accounts onto the running server immediately
      await fetch('/api/users/hydrate-from-cloud', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, accounts: serialized }),
      });

      this.lastCloudSyncAt = new Date().toISOString();
      this.lastAutoHydrateTimestamp = Date.now();

      const matchedAdmin = cloudAccounts.find(
        (a) =>
          a.id === 'USR-ADMIN-01' ||
          (fbUser.email && a.emailLower === fbUser.email.trim().toLowerCase())
      );
      if (matchedAdmin) {
        cloudAccountForServer = serializeCloudAccountForServer(matchedAdmin);
      }
    } else {
      const myCloud = await fetchMyCloudAccount(fbUser);
      if (myCloud) {
        this.cloudAccountIds.add(myCloud.id);
        cloudAccountForServer = serializeCloudAccountForServer(myCloud);
        this.lastCloudSyncAt = new Date().toISOString();
      }
    }

    const res = await fetch('/api/auth/firebase-login', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken,
        cloudAccount: cloudAccountForServer,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(
        data.error ||
          'Tài khoản Google này chưa được Quản trị viên cấp quyền. Vui lòng liên hệ Quản trị viên.'
      );
    }

    this.explicitLogout = false;
    this.sessionNotice = null;
    this.authToken = data.token || null;
    this.currentUser = data.user;
    this.firebaseEmail = fbUser.email || null;
    this.firebaseAdminConnected = isAdminFb;
    this.notify();
    this.notifyCloud();
    return data.user;
  }

  /**
   * Primary persistent cloud login via Google (works across server restarts & days for both Admin and Teachers).
   */
  public async loginWithGoogle(): Promise<User> {
    this.explicitLogout = false;
    const fbUser = await signInWithGooglePopup();
    if (!fbUser.emailVerified || !fbUser.email) {
      throw new Error('Tài khoản Google chưa xác minh địa chỉ email.');
    }
    try {
      return await this.completeFirebaseServerLogin(fbUser);
    } catch (err) {
      // Keep Firebase signed out if Google email is not authorized in this school system
      await signOutFirebase();
      this.firebaseEmail = null;
      this.firebaseAdminConnected = false;
      this.notifyCloud();
      throw err;
    }
  }

  /**
   * Connects the Admin's Google account (MTV5TH2@gmail.com) while already logged in via username/password,
   * immediately hydrating Firestore accounts and enabling permanent cloud writes.
   */
  public async connectGoogleAdminCloud(): Promise<{ email: string; cloudCount: number }> {
    const fbUser = await signInWithGooglePopup();
    if (!fbUser.emailVerified || !fbUser.email) {
      await signOutFirebase();
      throw new Error('Tài khoản Google chưa xác minh email.');
    }
    const adminAllowed = await isFirebaseUserAdmin(fbUser);
    if (!adminAllowed) {
      await signOutFirebase();
      this.firebaseEmail = null;
      this.firebaseAdminConnected = false;
      this.notifyCloud();
      throw new Error(
        `Email "${fbUser.email}" không phải tài khoản Google Quản trị viên (${BOOTSTRAP_ADMIN_EMAIL}). Vui lòng chọn đúng tài khoản Quản trị để bật lưu trữ vĩnh viễn.`
      );
    }

    this.firebaseEmail = fbUser.email;
    this.firebaseAdminConnected = true;
    await this.hydrateAllCloudAccountsToServer(fbUser);
    this.notifyCloud();
    return {
      email: fbUser.email,
      cloudCount: this.cloudAccountIds.size,
    };
  }

  /**
   * Manually syncs all Firestore accounts into the running server (Admin only).
   */
  public async syncCloudAccountsNow(): Promise<{ cloudCount: number; totalUsers: number }> {
    const fbUser = getFirebaseCurrentUser();
    if (!fbUser || !fbUser.emailVerified) {
      throw new Error('Chưa kết nối tài khoản Google Quản trị viên.');
    }
    const adminAllowed = await isFirebaseUserAdmin(fbUser);
    if (!adminAllowed) {
      throw new Error('Tài khoản Google hiện tại không có quyền Quản trị viên đám mây.');
    }
    const list = await this.hydrateAllCloudAccountsToServer(fbUser);
    return {
      cloudCount: this.cloudAccountIds.size,
      totalUsers: list.length,
    };
  }

  /**
   * Backs up an existing server account (created prior to cloud connection) permanently into Firestore.
   */
  public async backupAccountToCloud(targetUser: User, initialPassword = '123'): Promise<boolean> {
    const fbUser = getFirebaseCurrentUser();
    if (!fbUser || !fbUser.emailVerified) {
      throw new Error('Vui lòng kết nối Google Quản trị viên trước khi sao lưu lên đám mây.');
    }
    const adminAllowed = await isFirebaseUserAdmin(fbUser);
    if (!adminAllowed) {
      throw new Error('Chỉ tài khoản Google Quản trị viên mới có quyền sao lưu tài khoản lên đám mây.');
    }

    const pwdHash = await hashPasswordClient(initialPassword.trim() || '123');
    await upsertCloudAccount(
      {
        id: targetUser.id,
        username: targetUser.username,
        fullName: targetUser.fullName,
        email: targetUser.email || '',
        role: targetUser.role,
        subject: targetUser.subject || 'Tin học THPT (GDPT 2018)',
        phone: targetUser.phone || '',
        isActive: targetUser.isActive !== false,
        isRoot: Boolean(targetUser.isRoot),
        passwordLastChanged: targetUser.passwordLastChanged || new Date().toISOString(),
      },
      {
        passwordHash: pwdHash,
      }
    );

    this.cloudAccountIds.add(targetUser.id);
    this.lastCloudSyncAt = new Date().toISOString();
    this.notifyCloud();
    return true;
  }

  public getAuthToken(): string | null {
    return this.authToken;
  }

  public getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    if (this.currentUser) {
      headers['x-user-id'] = this.currentUser.id;
      headers['x-user-role'] = this.currentUser.role;
      headers['x-user-username'] = this.currentUser.username;
    }
    return headers;
  }

  public getSessionNotice(): string | null {
    return this.sessionNotice;
  }

  public clearSessionNotice(): void {
    this.sessionNotice = null;
  }

  /**
   * Deprecated no-op: the server + Firestore cloud directory are the authoritative sources of truth.
   */
  public async syncUsersToServer(): Promise<void> {
    return;
  }

  public setCurrentUser(user: User | null): void {
    this.currentUser = user;
    if (!user) {
      this.authToken = null;
    }
    this.notify();
  }

  public subscribe(listener: (user: User | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.currentUser);
      } catch (err) {
        console.error('Error notifying auth listener:', err);
      }
    }
  }

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  /**
   * Returns password-free user metadata fetched from the server in memory (for display/PDF subject lookup).
   */
  public getPersistedUsers(): User[] {
    if (this.cachedUsers.length > 0) return this.cachedUsers;
    return this.currentUser ? [this.currentUser] : [];
  }

  public isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  public isTeacher(): boolean {
    return !this.isAdmin() && !this.isStudent(this.currentUser);
  }

  public isStudent(user?: User | null): boolean {
    const target = user !== undefined ? user : this.currentUser;
    if (!target) return false;
    if (target.role === 'admin' || target.isRoot) return false;
    if (target.role === 'student') return true;
    const uname = (target.username || '').trim().toLowerCase();
    const fname = (target.fullName || '').trim().toLowerCase();
    const subj = (target.subject || '').trim().toLowerCase();
    if (
      /^(hs|hocsinh|hoc_sinh|student)(\d|_|-|$)/i.test(uname) ||
      uname.includes('hocsinh') ||
      fname.includes('học sinh') ||
      fname.includes('hoc sinh') ||
      subj.includes('học sinh') ||
      subj.includes('ôn luyện')
    ) {
      return true;
    }
    return false;
  }

  public async login(username: string, password: string): Promise<User> {
    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    // If Admin's Google session is already active in this browser, ensure cloud accounts are hydrated before password login
    const fbUser = getFirebaseCurrentUser();
    if (fbUser && fbUser.emailVerified && this.firebaseAdminConnected && Date.now() - this.lastAutoHydrateTimestamp > 15000) {
      try {
        await this.hydrateAllCloudAccountsToServer(fbUser);
      } catch (_) {}
    }

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: cleanUsername,
        password: cleanPassword,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
    }

    this.explicitLogout = false;
    this.sessionNotice = null;
    this.authToken = data.token || null;
    this.currentUser = data.user;
    this.notify();
    return data.user;
  }

  /**
   * Verifies the active session against the server. If the account's password
   * was changed on another device, immediately logs out this device with a clear notice.
   */
  public async verifySession(force = false): Promise<User | null> {
    if (!this.authToken || !this.currentUser || this.verifyingSession || this.passwordChangeInProgress) {
      return this.currentUser;
    }
    if (!force && Date.now() - this.lastVerifiedAt < 15000) {
      return this.currentUser;
    }
    this.verifyingSession = true;
    this.lastVerifiedAt = Date.now();
    try {
      const res = await fetch(`/api/auth/me?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          ...this.getAuthHeaders(),
          'Cache-Control': 'no-cache',
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          this.currentUser = data.user;
          this.notify();
        }
        return this.currentUser;
      }
      if (res.status === 401 || res.status === 403) {
        let msg = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        let code = '';
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
          if (data?.code) code = data.code;
        } catch (_) {}

        // If server restarted overnight (USER_NOT_FOUND) and Firebase Google session is still active, auto-heal!
        const fbUser = getFirebaseCurrentUser();
        if (code === 'USER_NOT_FOUND' && fbUser && fbUser.emailVerified) {
          try {
            const restored = await this.completeFirebaseServerLogin(fbUser);
            return restored;
          } catch (_) {}
        }

        this.forceLogoutWithNotice(msg);
        return null;
      }
      return this.currentUser;
    } catch {
      return this.currentUser;
    } finally {
      this.verifyingSession = false;
    }
  }

  /**
   * Handles SSE `user:password_changed` broadcasts without logging out the device
   * that initiated the change.
   */
  public handleRemotePasswordChanged(userId?: string, passwordLastChanged?: string): void {
    if (!userId || !this.currentUser || this.currentUser.id !== userId) {
      return;
    }
    if (this.passwordChangeInProgress) {
      return;
    }
    if (
      passwordLastChanged &&
      (passwordLastChanged === this.lastSelfPasswordChangedAt ||
        passwordLastChanged === this.currentUser.passwordLastChanged)
    ) {
      return;
    }
    this.verifySession(true).catch(() => {});
  }

  public forceLogoutWithNotice(notice: string): void {
    this.sessionNotice = notice;
    this.currentUser = null;
    this.authToken = null;
    this.lastSelfPasswordChangedAt = null;
    this.notify();
  }

  public logout(): void {
    this.explicitLogout = true;
    this.sessionNotice = null;
    this.currentUser = null;
    this.authToken = null;
    this.lastSelfPasswordChangedAt = null;
    this.firebaseEmail = null;
    this.firebaseAdminConnected = false;
    this.cloudAccountIds.clear();
    this.clearLegacyBrowserCaches();
    signOutFirebase().catch(() => {});
    this.notify();
    this.notifyCloud();
  }

  public async getAllUsers(): Promise<User[]> {
    if (!this.authToken) return [];

    // If Admin has Firebase Cloud connected, keep server hydrated with Firestore accounts
    const fbUser = getFirebaseCurrentUser();
    if (
      this.currentUser?.role === 'admin' &&
      fbUser &&
      fbUser.emailVerified &&
      this.firebaseAdminConnected &&
      Date.now() - this.lastAutoHydrateTimestamp > 10000
    ) {
      try {
        await this.hydrateAllCloudAccountsToServer(fbUser);
      } catch (err) {
        console.warn('Cloud hydrate before getAllUsers skipped:', err);
      }
    }

    const res = await fetch(`/api/users?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        ...this.getAuthHeaders(),
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      },
    });
    if (res.status === 401) {
      let msg = 'Mật khẩu tài khoản đã được cập nhật từ thiết bị khác. Vui lòng đăng nhập lại.';
      try {
        const errData = await res.json();
        if (errData?.error) msg = errData.error;
      } catch (_) {}
      this.forceLogoutWithNotice(msg);
      throw new Error(msg);
    }
    if (!res.ok) {
      throw new Error('Không thể tải danh sách tài khoản từ máy chủ.');
    }
    const serverUsers: User[] = await res.json();
    const list = Array.isArray(serverUsers) ? serverUsers : [];
    this.cachedUsers = list;
    if (this.currentUser && list.length > 0) {
      const freshCurrent = list.find(
        (u) =>
          u.id === this.currentUser?.id ||
          u.username.toLowerCase() === this.currentUser?.username.toLowerCase()
      );
      if (freshCurrent) {
        this.currentUser = { ...this.currentUser, ...freshCurrent };
        this.notify();
      }
    }
    return list;
  }

  public async createTeacher(userData: {
    username: string;
    password: string;
    fullName: string;
    email?: string;
    subject?: string;
    phone?: string;
    role?: UserRole;
  }): Promise<User & { persistedToCloud?: boolean }> {
    if (this.currentUser?.role !== 'admin' || !this.authToken) {
      throw new Error('Chỉ Quản trị viên mới có quyền thêm tài khoản mới.');
    }

    const cleanRole: UserRole = userData.role === 'student' ? 'student' : 'teacher';
    const prefix = cleanRole === 'student' ? 'USR-STD' : 'USR-TCH';
    const stableId = `${prefix}-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
    const nowIso = new Date().toISOString();
    const passwordHash = await hashPasswordClient(userData.password.trim());

    let persistedToCloud = false;
    const fbUser = getFirebaseCurrentUser();
    if (fbUser && fbUser.emailVerified && (this.firebaseAdminConnected || (await isFirebaseUserAdmin(fbUser)))) {
      this.firebaseAdminConnected = true;
      // Write permanently to Firebase Firestore FIRST so the account survives every container restart
      await createCloudAccount({
        id: stableId,
        username: userData.username.trim(),
        passwordHash,
        fullName: userData.fullName.trim(),
        email: userData.email?.trim() || '',
        role: cleanRole,
        subject: userData.subject?.trim() || 'Tin học THPT (GDPT 2018)',
        phone: userData.phone?.trim() || '',
        isActive: true,
        isRoot: false,
        passwordLastChanged: nowIso,
      });
      persistedToCloud = true;
      this.cloudAccountIds.add(stableId);
      this.lastCloudSyncAt = nowIso;
      this.notifyCloud();
    }

    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify({
        ...userData,
        id: stableId,
        passwordHash,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      // Roll back Firestore document if server rejected (e.g. duplicate username)
      if (persistedToCloud) {
        try {
          await deleteCloudAccount(stableId);
          this.cloudAccountIds.delete(stableId);
          this.notifyCloud();
        } catch (_) {}
      }
      if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
        this.forceLogoutWithNotice(data.error);
      }
      throw new Error(data.error || 'Thêm tài khoản thất bại.');
    }

    return { ...data, persistedToCloud };
  }

  public async updateUser(
    id: string,
    updates: {
      fullName?: string;
      email?: string;
      subject?: string;
      phone?: string;
      isActive?: boolean;
      password?: string;
      role?: UserRole;
    }
  ): Promise<User> {
    if (!this.authToken) {
      throw new Error('Vui lòng đăng nhập lại để cập nhật tài khoản.');
    }

    let passwordHash: string | undefined;
    if (updates.password && updates.password.trim().length >= 3) {
      passwordHash = await hashPasswordClient(updates.password.trim());
    }

    const res = await fetch(`/api/users/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify({
        ...updates,
        ...(passwordHash ? { passwordHash } : {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
        this.forceLogoutWithNotice(data.error);
      }
      throw new Error(data.error || 'Cập nhật tài khoản thất bại.');
    }

    // Mirror update permanently to Firebase Firestore if connected
    const fbUser = getFirebaseCurrentUser();
    if (fbUser && fbUser.emailVerified) {
      try {
        if (this.firebaseAdminConnected || isBootstrapAdminEmail(fbUser.email)) {
          const saved = await upsertCloudAccount(
            {
              id: data.id || id,
              username: data.username,
              fullName: data.fullName,
              email: data.email || '',
              role: data.role,
              subject: data.subject || 'Tin học THPT (GDPT 2018)',
              phone: data.phone || '',
              isActive: data.isActive !== false,
              isRoot: Boolean(data.isRoot),
              passwordLastChanged: data.passwordLastChanged || new Date().toISOString(),
            },
            {
              fullName: updates.fullName,
              email: updates.email,
              subject: updates.subject,
              phone: updates.phone,
              isActive: updates.isActive,
              role: updates.role,
              ...(passwordHash ? { passwordHash, passwordLastChanged: data.passwordLastChanged } : {}),
            }
          );
          if (saved) {
            this.cloudAccountIds.add(data.id || id);
            this.lastCloudSyncAt = new Date().toISOString();
            this.notifyCloud();
          }
        } else {
          await updateCloudAccount(data.id || id, {
            fullName: updates.fullName,
            subject: updates.subject,
            phone: updates.phone,
          });
        }
      } catch (cloudErr) {
        console.warn('Could not mirror user update to Firestore:', cloudErr);
      }
    }

    if (data.token && this.currentUser && this.currentUser.id === id) {
      this.authToken = data.token;
    }

    if (this.currentUser && this.currentUser.id === id) {
      const cleaned = { ...data };
      delete cleaned.token;
      if (cleaned.passwordLastChanged) {
        this.lastSelfPasswordChangedAt = cleaned.passwordLastChanged;
      }
      this.currentUser = { ...this.currentUser, ...cleaned };
      this.notify();
    }

    return data;
  }

  public async deleteTeacher(id: string): Promise<boolean> {
    if (this.currentUser?.role !== 'admin' || !this.authToken) {
      throw new Error('Chỉ Quản trị viên mới có quyền xoá tài khoản.');
    }

    const res = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: {
        ...this.getAuthHeaders(),
      },
    });

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
        this.forceLogoutWithNotice(data.error);
      }
      throw new Error(data.error || 'Xoá tài khoản thất bại.');
    }

    // Delete permanently from Firebase Firestore so deleted accounts do not return on next restart
    const fbUser = getFirebaseCurrentUser();
    if (fbUser && fbUser.emailVerified && (this.firebaseAdminConnected || isBootstrapAdminEmail(fbUser.email))) {
      try {
        await deleteCloudAccount(id);
        this.cloudAccountIds.delete(id);
        this.notifyCloud();
      } catch (cloudErr) {
        console.warn('Could not delete account from Firestore:', cloudErr);
      }
    }

    return true;
  }

  public async changePassword(params: {
    userId?: string;
    oldPassword?: string;
    newPassword: string;
    confirmPassword?: string;
  }): Promise<{ success: boolean; message: string; user?: User; token?: string }> {
    const current = this.getCurrentUser();
    if (!current || !this.authToken) {
      throw new Error('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.');
    }

    const targetUserId = params.userId || current.id;
    const isSelf =
      targetUserId === current.id ||
      (targetUserId.toLowerCase() === 'admin' && current.role === 'admin');
    if (isSelf) {
      this.passwordChangeInProgress = true;
    }

    try {
      const passwordHash = await hashPasswordClient(params.newPassword.trim());

      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({
          userId: targetUserId,
          oldPassword: params.oldPassword,
          newPassword: params.newPassword,
          confirmPassword: params.confirmPassword,
          passwordHash,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
          this.forceLogoutWithNotice(data.error);
        }
        throw new Error(data.error || 'Đổi mật khẩu thất bại.');
      }

      // Mirror new password hash permanently to Firebase Firestore so it persists across restarts
      const fbUser = getFirebaseCurrentUser();
      if (fbUser && fbUser.emailVerified && data.user) {
        try {
          if (this.firebaseAdminConnected || isBootstrapAdminEmail(fbUser.email)) {
            const saved = await upsertCloudAccount(
              {
                id: data.user.id,
                username: data.user.username,
                fullName: data.user.fullName,
                email: data.user.email || '',
                role: data.user.role,
                subject: data.user.subject || 'Tin học THPT (GDPT 2018)',
                phone: data.user.phone || '',
                isActive: data.user.isActive !== false,
                isRoot: Boolean(data.user.isRoot),
                passwordLastChanged: data.user.passwordLastChanged || new Date().toISOString(),
              },
              {
                passwordHash,
                passwordLastChanged: data.user.passwordLastChanged || new Date().toISOString(),
              }
            );
            if (saved) {
              this.cloudAccountIds.add(data.user.id);
              this.lastCloudSyncAt = new Date().toISOString();
              this.notifyCloud();
            }
          } else {
            await updateCloudAccount(data.user.id, {
              passwordHash,
              passwordLastChanged: data.user.passwordLastChanged || new Date().toISOString(),
            });
          }
        } catch (cloudErr) {
          console.warn('Could not sync changed password to Firestore:', cloudErr);
        }
      }

      // If current user changed their own password, immediately adopt the fresh signed token & version
      if (data.user && current.id === data.user.id) {
        if (data.token) {
          this.authToken = data.token;
        }
        if (data.user.passwordLastChanged) {
          this.lastSelfPasswordChangedAt = data.user.passwordLastChanged;
        }
        this.currentUser = {
          ...this.currentUser,
          ...data.user,
        };
        if (this.cachedUsers.length > 0) {
          this.cachedUsers = this.cachedUsers.map((u) =>
            u.id === data.user.id ? { ...u, ...data.user } : u
          );
        }
        this.notify();
      } else if (data.user && this.cachedUsers.length > 0) {
        this.cachedUsers = this.cachedUsers.map((u) =>
          u.id === data.user.id ? { ...u, ...data.user } : u
        );
      }

      return data;
    } finally {
      if (isSelf) {
        this.passwordChangeInProgress = false;
      }
    }
  }

  public async resetDefaultUsers(): Promise<User[]> {
    if (this.currentUser?.role !== 'admin' || !this.authToken) {
      throw new Error('Chỉ Quản trị viên mới có quyền thiết lập lại tài khoản mẫu.');
    }
    const res = await fetch('/api/auth/reset-default-users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Không thể khôi phục tài khoản mẫu.');
    }
    return data.users;
  }
}

export const authService = new AuthService();
