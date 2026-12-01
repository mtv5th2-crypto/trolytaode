import { User, UserRole, AuthResponse } from '../types';

const SESSION_KEY = 'tin_hoc_auth_current_user_session';
const STORAGE_KEY = 'tin_hoc_auth_current_user';
const TOKEN_KEY = 'tin_hoc_auth_token';
const USERS_CACHE_KEY = 'tin_hoc_all_users_cache_v2';
const PERSISTED_USERS_KEY = 'tin_hoc_persisted_users_v2';
const PERSISTED_CREDENTIALS_KEY = 'tin_hoc_persisted_credentials_v2';

// Fallback initial admin for zero-friction access
export const ROOT_ADMIN_USER: User = {
  id: 'USR-ADMIN-01',
  username: 'admin',
  password: '123',
  fullName: 'Thầy Mai Thanh Vũ',
  email: 'MTV5TH2@gmail.com',
  role: 'admin',
  subject: 'Tin học THPT (GDPT 2018)',
  phone: '0912345678',
  createdAt: '2026-09-01T08:00:00.000Z',
  lastLogin: new Date().toISOString(),
  isActive: true,
  isRoot: true,
};

export const DEFAULT_STUDENT_USER: User = {
  id: 'USR-STD-01',
  username: 'hocsinh',
  password: '123',
  fullName: 'Học sinh Ôn luyện',
  email: 'hocsinh@thpt.edu.vn',
  role: 'student',
  subject: 'Tin học THPT (GDPT 2018)',
  phone: '',
  createdAt: '2026-09-01T08:00:00.000Z',
  lastLogin: new Date().toISOString(),
  isActive: true,
  isRoot: false,
};

class AuthService {
  private currentUser: User | null = null;
  private listeners: ((user: User | null) => void)[] = [];
  private syncInProgress = false;

  constructor() {
    this.initUser();
  }

  private initUser() {
    try {
      // Check session storage first
      const sessionUser = sessionStorage.getItem(SESSION_KEY);
      if (sessionUser) {
        const parsed = JSON.parse(sessionUser);
        if (parsed && parsed.id) {
          this.currentUser = parsed;
          return;
        }
      }

      // Check local storage fallback if session storage was cleared
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.id) {
          this.currentUser = parsed;
          try {
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
          } catch (_) {}
          return;
        }
      }

      this.currentUser = null;
    } catch {
      this.currentUser = null;
    }
  }

  public getPersistedUsers(): User[] {
    try {
      const raw = localStorage.getItem(PERSISTED_USERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasStudent = parsed.some((u: User) => u && u.username?.toLowerCase() === 'hocsinh');
          if (!hasStudent) {
            parsed.push(DEFAULT_STUDENT_USER);
          }
          return parsed;
        }
      }
    } catch (_) {}
    return [ROOT_ADMIN_USER, DEFAULT_STUDENT_USER];
  }

  public savePersistedUsers(users: User[]): void {
    try {
      localStorage.setItem(PERSISTED_USERS_KEY, JSON.stringify(users));
      localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(users));
    } catch (_) {}
  }

  public getPersistedCredential(username: string): { password?: string; passwordLastChanged?: string } | null {
    try {
      const raw = localStorage.getItem(PERSISTED_CREDENTIALS_KEY);
      if (raw) {
        const creds = JSON.parse(raw);
        return creds[username.toLowerCase().trim()] || null;
      }
    } catch (_) {}
    return null;
  }

  public savePersistedCredential(username: string, password?: string, passwordLastChanged?: string): void {
    try {
      const cleanU = username.toLowerCase().trim();
      const raw = localStorage.getItem(PERSISTED_CREDENTIALS_KEY);
      const creds = raw ? JSON.parse(raw) : {};
      creds[cleanU] = {
        password: password || '123',
        passwordLastChanged: passwordLastChanged || new Date().toISOString()
      };
      localStorage.setItem(PERSISTED_CREDENTIALS_KEY, JSON.stringify(creds));
    } catch (_) {}
  }

  /**
   * Pushes all client-side persisted users and credentials to the server.
   * Guarantees that even if the container restarts on Cloud Run, the server's disk
   * immediately receives the admin's chosen password and all created teacher accounts.
   */
  public async syncUsersToServer(): Promise<void> {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const persisted = this.getPersistedUsers();
      const credsRaw = localStorage.getItem(PERSISTED_CREDENTIALS_KEY);
      const creds = credsRaw ? JSON.parse(credsRaw) : {};

      const usersToSync = persisted.map(u => {
        const c = creds[u.username.toLowerCase().trim()];
        return {
          ...u,
          password: c?.password || u.password || (u.isRoot ? undefined : '123'),
          passwordLastChanged: c?.passwordLastChanged || u.passwordLastChanged
        };
      });

      await fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(usersToSync)
      });
    } catch (e) {
      console.warn('Sync users to server failed:', e);
    } finally {
      this.syncInProgress = false;
    }
  }

  public setCurrentUser(user: User | null): void {
    this.currentUser = user;
    try {
      if (user) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch (_) {}
    this.notify();
  }

  public subscribe(listener: (user: User | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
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
    if (!this.currentUser) {
      this.initUser();
    }
    return this.currentUser;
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

  public async login(username: string, password: string, isQuickDemo?: boolean): Promise<User> {
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    // Prepare clientSyncUser from local persistent store
    const localUsers = this.getPersistedUsers();
    const matchedLocal = localUsers.find(
      u => u.username.toLowerCase() === cleanUser || (u.email && u.email.toLowerCase() === cleanUser)
    );
    const localCred = this.getPersistedCredential(cleanUser);

    const clientSyncUser = matchedLocal ? {
      ...matchedLocal,
      password: localCred?.password || matchedLocal.password || cleanPass,
      passwordLastChanged: localCred?.passwordLastChanged || matchedLocal.passwordLastChanged
    } : (cleanUser === 'admin' ? {
      ...ROOT_ADMIN_USER,
      password: localCred?.password || cleanPass,
      passwordLastChanged: localCred?.passwordLastChanged
    } : cleanUser === 'hocsinh' ? {
      ...DEFAULT_STUDENT_USER,
      password: localCred?.password || cleanPass,
      passwordLastChanged: localCred?.passwordLastChanged
    } : undefined);

    let res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        username, 
        password, 
        isQuickDemo,
        clientSyncUser 
      })
    });

    // If initial attempt failed with 401 because server restarted, trigger full sync and retry once
    if (!res.ok && res.status === 401 && clientSyncUser && clientSyncUser.password === cleanPass) {
      try {
        await this.syncUsersToServer();
        res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password, isQuickDemo, clientSyncUser })
        });
      } catch (_) {}
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Đăng nhập không thành công.');
    }

    this.currentUser = data.user;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
    if (data.token) {
      sessionStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(TOKEN_KEY, data.token);
    }

    // Persist credentials and user info locally
    this.savePersistedCredential(data.user.username, cleanPass, data.user.passwordLastChanged);
    const currentPersisted = this.getPersistedUsers().filter(
      u => u.id !== data.user.id && u.username.toLowerCase() !== data.user.username.toLowerCase()
    );
    currentPersisted.push(data.user);
    this.savePersistedUsers(currentPersisted);

    this.notify();
    return data.user;
  }

  public logout(): void {
    this.currentUser = null;
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    this.notify();
  }

  public quickSwitchUser(role: 'admin' | 'teacher' | 'student', targetUser?: User): User {
    const target = targetUser
      ? targetUser
      : role === 'student'
      ? DEFAULT_STUDENT_USER
      : ROOT_ADMIN_USER;
    this.currentUser = target;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(target));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
    this.notify();
    return target;
  }

  public async getAllUsers(): Promise<User[]> {
    const current = this.getCurrentUser();
    const localUsers = this.getPersistedUsers();
    const credsRaw = localStorage.getItem(PERSISTED_CREDENTIALS_KEY);
    const creds = credsRaw ? JSON.parse(credsRaw) : {};

    let serverUsers: User[] = [];
    let fetchSuccess = false;

    try {
      const res = await fetch(`/api/users?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'x-user-role': current?.role || 'admin',
          'x-user-id': current?.id || ''
        }
      });
      if (res.ok) {
        serverUsers = await res.json();
        fetchSuccess = true;
      }
    } catch (err) {
      console.warn('Could not fetch users from server, falling back to local cache:', err);
    }

    // Bidirectional merge:
    // 1. Populate map with local users (includes all teachers created by admin and saved passwords)
    const userMap = new Map<string, User>();
    for (const u of localUsers) {
      if (u && u.id) {
        const c = creds[u.username.toLowerCase().trim()];
        userMap.set(u.id, {
          ...u,
          password: c?.password || u.password,
          passwordLastChanged: c?.passwordLastChanged || u.passwordLastChanged
        });
      }
    }

    // 2. Merge server users without wiping out created teachers
    if (fetchSuccess && Array.isArray(serverUsers)) {
      for (const su of serverUsers) {
        if (su && su.id) {
          const existing = userMap.get(su.id);
          const c = creds[su.username.toLowerCase().trim()];
          userMap.set(su.id, {
            ...existing,
            ...su,
            password: existing?.password || c?.password || su.password,
            passwordLastChanged: existing?.passwordLastChanged || c?.passwordLastChanged || su.passwordLastChanged
          });
        }
      }
    }

    const mergedUsers = Array.from(userMap.values());
    this.savePersistedUsers(mergedUsers);

    // 3. If server was restarted and is missing any local teachers, auto-sync back to server!
    if (fetchSuccess && Array.isArray(serverUsers)) {
      const serverIds = new Set(serverUsers.map(u => u.id));
      const missingOnServer = mergedUsers.filter(u => !serverIds.has(u.id));
      if (missingOnServer.length > 0) {
        this.syncUsersToServer().catch(() => {});
      }
    }

    // Update current user session if modified
    if (current) {
      const freshCurrent = mergedUsers.find(
        u => u.id === current.id || u.username.toLowerCase() === current.username.toLowerCase()
      );
      if (freshCurrent) {
        this.currentUser = { ...current, ...freshCurrent };
        try {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.currentUser));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser));
        } catch (_) {}
      }
    }

    return mergedUsers;
  }

  public async createTeacher(userData: {
    username: string;
    password: string;
    fullName: string;
    email?: string;
    subject?: string;
    phone?: string;
    role?: UserRole;
  }): Promise<User> {
    const current = this.getCurrentUser();
    if (current?.role !== 'admin') {
      throw new Error('Chỉ Quản trị viên mới có quyền thêm tài khoản mới.');
    }

    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'admin',
        'x-user-id': current.id
      },
      body: JSON.stringify({
        ...userData,
        callerRole: 'admin'
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Thêm tài khoản giáo viên thất bại.');
    }

    const createdUser: User = {
      ...data,
      password: userData.password // Retain password for admin viewing and offline login
    };

    // Save password in persistent credentials
    this.savePersistedCredential(userData.username, userData.password);

    // Immediately cache in local persistent users list
    const persisted = this.getPersistedUsers().filter(
      u => u.id !== createdUser.id && u.username.toLowerCase() !== createdUser.username.toLowerCase()
    );
    persisted.push(createdUser);
    this.savePersistedUsers(persisted);

    // Ensure server backup is also updated
    await this.syncUsersToServer();

    return createdUser;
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
    const current = this.getCurrentUser();
    const res = await fetch(`/api/users/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': current?.role || 'teacher',
        'x-user-id': current?.id || ''
      },
      body: JSON.stringify({
        ...updates,
        callerRole: current?.role || 'teacher',
        callerUserId: current?.id || ''
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Cập nhật tài khoản thất bại.');
    }

    if (updates.password && data.username) {
      this.savePersistedCredential(data.username, updates.password);
    }

    // Update local cache
    const persisted = this.getPersistedUsers().map(u => (u.id === id ? { ...u, ...data } : u));
    this.savePersistedUsers(persisted);

    // If current logged in user was updated, refresh local state
    if (this.currentUser && this.currentUser.id === id) {
      this.currentUser = { ...this.currentUser, ...data };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.currentUser));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser));
      this.notify();
    }

    await this.syncUsersToServer();
    return data;
  }

  public async deleteTeacher(id: string): Promise<boolean> {
    const current = this.getCurrentUser();
    if (current?.role !== 'admin') {
      throw new Error('Chỉ Quản trị viên mới có quyền xoá tài khoản giáo viên.');
    }

    // Remove from local persistent storage immediately
    const persisted = this.getPersistedUsers().filter(u => u.id !== id);
    this.savePersistedUsers(persisted);

    const res = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: {
        'x-user-role': 'admin',
        'x-user-id': current.id
      }
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Xoá tài khoản thất bại.');
    }

    return true;
  }

  public async changePassword(params: {
    userId?: string;
    oldPassword?: string;
    newPassword: string;
    confirmPassword?: string;
  }): Promise<{ success: boolean; message: string; user?: User }> {
    const current = this.getCurrentUser();
    const targetUserId = params.userId || current?.id || 'USR-ADMIN-01';

    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': current?.id || '',
        'x-user-role': current?.role || 'admin',
      },
      body: JSON.stringify({
        userId: targetUserId,
        oldPassword: params.oldPassword,
        newPassword: params.newPassword,
        confirmPassword: params.confirmPassword,
        callerRole: current?.role || 'admin',
        callerUserId: current?.id || '',
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Đổi mật khẩu thất bại.');
    }

    const username = data.user?.username || current?.username || 'admin';
    const lastChanged = new Date().toISOString();

    // CRITICAL: Save the new password to client persistent credentials store
    this.savePersistedCredential(username, params.newPassword, lastChanged);

    // If current logged-in user changed their password, update state
    if (data.user && current && (current.id === data.user.id || current.role === 'admin')) {
      this.currentUser = { 
        ...this.currentUser, 
        ...data.user,
        passwordLastChanged: lastChanged
      };
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.currentUser));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser));
      } catch (_) {}
      this.notify();
    }

    // Update persisted users
    const persisted = this.getPersistedUsers();
    const updated = persisted.map(u => {
      if (u.id === targetUserId || u.username.toLowerCase() === username.toLowerCase()) {
        return { ...u, password: params.newPassword, passwordLastChanged: lastChanged };
      }
      return u;
    });
    this.savePersistedUsers(updated);

    // Sync to server so server disk is permanently updated
    await this.syncUsersToServer();

    return data;
  }

  public async resetDefaultUsers(): Promise<User[]> {
    const current = this.getCurrentUser();
    const res = await fetch('/api/auth/reset-default-users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': current?.role || 'admin'
      },
      body: JSON.stringify({ callerRole: 'admin' })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Không thể khôi phục tài khoản mẫu.');
    }

    this.savePersistedUsers(INITIAL_DEFAULT_USERS);
    this.savePersistedCredential('admin', '123');
    return data.users;
  }
}

const INITIAL_DEFAULT_USERS: User[] = [ROOT_ADMIN_USER];

export const authService = new AuthService();
