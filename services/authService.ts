import { User, UserRole } from '../types';

const LEGACY_KEYS = [
  'tin_hoc_auth_current_user_session',
  'tin_hoc_auth_current_user',
  'tin_hoc_auth_token',
  'tin_hoc_all_users_cache_v2',
  'tin_hoc_persisted_users_v2',
  'tin_hoc_persisted_credentials_v2',
];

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
  private verifyingSession = false;
  private passwordChangeInProgress = false;
  private lastSelfPasswordChangedAt: string | null = null;

  constructor() {
    this.clearLegacyBrowserCaches();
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
   * Deprecated no-op: the server is the single authoritative source of truth for accounts & passwords.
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
  public async verifySession(): Promise<User | null> {
    if (!this.authToken || !this.currentUser || this.verifyingSession || this.passwordChangeInProgress) {
      return this.currentUser;
    }
    this.verifyingSession = true;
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
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch (_) {}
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
    this.verifySession().catch(() => {});
  }

  public forceLogoutWithNotice(notice: string): void {
    this.sessionNotice = notice;
    this.currentUser = null;
    this.authToken = null;
    this.lastSelfPasswordChangedAt = null;
    this.notify();
  }

  public logout(): void {
    this.sessionNotice = null;
    this.currentUser = null;
    this.authToken = null;
    this.lastSelfPasswordChangedAt = null;
    this.clearLegacyBrowserCaches();
    this.notify();
  }

  public async getAllUsers(): Promise<User[]> {
    if (!this.authToken) return [];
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
        u => u.id === this.currentUser?.id || u.username.toLowerCase() === this.currentUser?.username.toLowerCase()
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
  }): Promise<User> {
    if (this.currentUser?.role !== 'admin' || !this.authToken) {
      throw new Error('Chỉ Quản trị viên mới có quyền thêm tài khoản mới.');
    }

    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(userData),
    });

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
        this.forceLogoutWithNotice(data.error);
      }
      throw new Error(data.error || 'Thêm tài khoản thất bại.');
    }

    return data;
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

    const res = await fetch(`/api/users/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
        this.forceLogoutWithNotice(data.error);
      }
      throw new Error(data.error || 'Cập nhật tài khoản thất bại.');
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
    const isSelf = targetUserId === current.id || (targetUserId.toLowerCase() === 'admin' && current.role === 'admin');
    if (isSelf) {
      this.passwordChangeInProgress = true;
    }

    try {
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
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 && data?.code === 'PASSWORD_CHANGED') {
          this.forceLogoutWithNotice(data.error);
        }
        throw new Error(data.error || 'Đổi mật khẩu thất bại.');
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
          this.cachedUsers = this.cachedUsers.map(u => (u.id === data.user.id ? { ...u, ...data.user } : u));
        }
        this.notify();
      } else if (data.user && this.cachedUsers.length > 0) {
        this.cachedUsers = this.cachedUsers.map(u => (u.id === data.user.id ? { ...u, ...data.user } : u));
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
