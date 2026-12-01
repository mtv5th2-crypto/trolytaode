import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { authService, ROOT_ADMIN_USER } from '../services/authService';
import { ChangePasswordModal } from './ChangePasswordModal';
import { 
  ShieldCheck, 
  ShieldAlert, 
  UserCheck, 
  UserPlus, 
  Trash2, 
  KeyRound, 
  LogOut, 
  LogIn, 
  X, 
  Check, 
  AlertCircle, 
  Lock, 
  Unlock, 
  Sparkles, 
  RefreshCw,
  Mail,
  BookOpen,
  Calendar,
  CheckCircle2,
  Users,
  Search,
  Phone,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onUserChanged: (user: User | null) => void;
  initialTab?: 'create_teacher' | 'teachers_list' | 'profile' | 'login';
}

export const UserManagementModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  onUserChanged,
  initialTab
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'create_teacher' | 'teachers_list' | 'profile' | 'login'>('teachers_list');
  const [searchQuery, setSearchQuery] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Add teacher / student account form state
  const [newRole, setNewRole] = useState<'teacher' | 'student'>('teacher');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('123');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSubject, setNewSubject] = useState('Tin học THPT (GDPT 2018)');
  const [addError, setAddError] = useState<string | null>(null);
  const [addLoading, setAddLoading] = useState(false);

  // Change password state
  const [showChangePass, setShowChangePass] = useState(false);
  const [targetUserForPass, setTargetUserForPass] = useState<User | null>(null);

  // Delete teacher modal state
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Notification / success banner
  const [bannerMessage, setBannerMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  // Load users list
  const loadUsersList = async () => {
    try {
      setLoading(true);
      const list = await authService.getAllUsers();
      setUsers(list);
    } catch (err: any) {
      console.warn('Could not load users list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadUsersList();
      if (initialTab) {
        setActiveTab(initialTab);
      } else if (!currentUser) {
        setActiveTab('login');
      } else if (currentUser?.role === 'admin') {
        setActiveTab('teachers_list');
      } else {
        setActiveTab('profile');
      }
    }
  }, [isOpen, initialTab]);

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setBannerMessage({ type, text });
    setTimeout(() => {
      setBannerMessage(null);
    }, 4500);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setLoginError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    try {
      setLoginLoading(true);
      const user = await authService.login(loginUsername, loginPassword);
      onUserChanged(user);
      showNotification(`Đăng nhập thành công! Xin chào ${user.fullName}`);
      setLoginUsername('');
      setLoginPassword('');
      await loadUsersList();
      if (user.role === 'admin') {
        setActiveTab('teachers_list');
      } else {
        setActiveTab('profile');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleQuickLogin = async (role: 'admin' | 'teacher' | 'student', targetUser?: User) => {
    try {
      setLoginLoading(true);
      setLoginError(null);
      const user = authService.quickSwitchUser(role, targetUser);
      onUserChanged(user);
      const roleLabel =
        user.role === 'admin'
          ? 'Quản trị viên'
          : user.role === 'student'
          ? 'Học sinh Ôn luyện'
          : 'Giáo viên';
      showNotification(`Đã chuyển sang vai trò: ${user.fullName} (${roleLabel})`);
      await loadUsersList();
      if (user.role === 'admin') {
        setActiveTab('teachers_list');
      } else {
        setActiveTab('profile');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Chuyển tài khoản thất bại.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    authService.logout();
    onUserChanged(null);
    setActiveTab('login');
    showNotification('Đã đăng xuất khỏi hệ thống.');
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const cleanFull = newFullName.trim();
    const cleanUser = newUsername.trim();
    const cleanPass = newPassword.trim();

    if (!cleanFull || !cleanUser || !cleanPass) {
      setAddError('Họ tên, tên đăng nhập và mật khẩu là thông tin bắt buộc.');
      return;
    }

    try {
      setAddLoading(true);
      const created = await authService.createTeacher({
        username: cleanUser,
        password: cleanPass,
        fullName: cleanFull,
        email: newEmail.trim() || undefined,
        phone: newPhone.trim() || undefined,
        subject: newSubject.trim() || undefined,
        role: newRole,
      });

      // Immediately append to local list
      setUsers(prev => {
        const withoutOld = prev.filter(u => u.id !== created.id && u.username.toLowerCase() !== created.username.toLowerCase());
        return [...withoutOld, created];
      });

      setJustCreatedId(created.id);

      // Reset form
      setNewUsername('');
      setNewPassword('123');
      setNewFullName('');
      setNewEmail('');
      setNewPhone('');

      showNotification(`Đã tạo thành công tài khoản "${created.fullName}" (Tên đăng nhập: ${created.username}, Mật khẩu: ${cleanPass}) và lưu vào danh sách tài khoản!`);

      // Refresh from server to guarantee sync
      await loadUsersList();

      // Switch to accounts list to show new account
      setActiveTab('teachers_list');
    } catch (err: any) {
      setAddError(err.message || 'Không thể tạo tài khoản giáo viên.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteTeacher = (user: User) => {
    if (!isAdmin) {
      showNotification('Chỉ Quản trị viên mới có quyền xoá tài khoản giáo viên.', 'error');
      return;
    }

    if (user.role === 'admin' || user.isRoot) {
      showNotification('Không thể xoá tài khoản Quản trị viên của hệ thống.', 'error');
      return;
    }

    setUserToDelete(user);
  };

  const executeDeleteTeacher = async () => {
    if (!userToDelete) return;

    try {
      setIsDeleting(true);
      await authService.deleteTeacher(userToDelete.id);
      setUsers(prev => prev.filter(u => u.id !== userToDelete.id));
      showNotification(`Đã xoá tài khoản giáo viên "${userToDelete.fullName}" khỏi danh sách thành công.`);
      setUserToDelete(null);
      await loadUsersList();
    } catch (err: any) {
      showNotification(err.message || 'Xoá tài khoản thất bại.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    if (!isAdmin) return;
    if (user.isRoot) {
      showNotification('Không thể khóa tài khoản Quản trị viên gốc.', 'error');
      return;
    }

    try {
      const updated = await authService.updateUser(user.id, {
        isActive: !user.isActive
      });
      setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, isActive: updated.isActive } : u)));
      showNotification(`Đã ${updated.isActive ? 'mở khóa' : 'tạm khóa'} tài khoản "${user.fullName}".`);
      await loadUsersList();
    } catch (err: any) {
      showNotification(err.message || 'Cập nhật trạng thái thất bại.', 'error');
    }
  };

  const SUBJECT_PRESETS = [
    'TIN HỌC',
    'CNCN',
    'CNNN',
    'ĐỊA LÍ',
    'LỊCH SỬ',
    'NGỮ VĂN',
    'VẬT LÍ',
    'HÓA HỌC',
    'SINH HỌC',
    'GDKT&PL',
  ];

  const handleUpdateUserSubject = async (user: User, newSubjectVal: string) => {
    const cleanSubj = newSubjectVal.trim();
    if (!cleanSubj) return;
    try {
      const updated = await authService.updateUser(user.id, { subject: cleanSubj });
      setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, ...updated, subject: cleanSubj } : u)));
      if (currentUser && currentUser.id === user.id) {
        onUserChanged({ ...currentUser, ...updated, subject: cleanSubj });
      }
      showNotification(`Đã cập nhật Tổ bộ môn của "${user.fullName}" thành: TỔ BỘ MÔN: ${cleanSubj.toUpperCase()}`);
    } catch (err: any) {
      showNotification(err.message || 'Không thể cập nhật môn học.', 'error');
    }
  };

  const handleUpdateUserRole = async (user: User, newRoleVal: UserRole) => {
    if (user.isRoot || user.role === 'admin') return;
    try {
      const updated = await authService.updateUser(user.id, { role: newRoleVal });
      setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, ...updated, role: newRoleVal } : u)));
      if (currentUser && currentUser.id === user.id) {
        onUserChanged({ ...currentUser, ...updated, role: newRoleVal });
      }
      showNotification(
        `Đã chuyển quyền tài khoản "${user.fullName}" sang: ${
          newRoleVal === 'student' ? 'Học sinh (Chỉ thấy thẻ Soạn đề & tự ôn luyện)' : 'Giáo viên bộ môn'
        }`
      );
    } catch (err: any) {
      showNotification(err.message || 'Không thể cập nhật quyền tài khoản.', 'error');
    }
  };

  if (!isOpen) return null;

  const teachersList = users.filter(u => u.role === 'teacher' || u.role === 'student');
  const activeTeachersCount = teachersList.filter(t => t.isActive).length;

  const filteredTeachers = teachersList.filter(t => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (t.fullName || '').toLowerCase().includes(q) ||
      (t.username || '').toLowerCase().includes(q) ||
      (t.subject || '').toLowerCase().includes(q) ||
      (t.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-sky-700 via-indigo-700 to-sky-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <Users className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <span>Quản Lý Tài Khoản & Phân Quyền</span>
                {currentUser && (
                  <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full ${
                    currentUser.role === 'admin' 
                      ? 'bg-amber-400 text-slate-900' 
                      : authService.isStudent(currentUser)
                      ? 'bg-purple-400 text-slate-950'
                      : 'bg-emerald-400 text-slate-900'
                  }`}>
                    {currentUser.role === 'admin'
                      ? 'Quản Trị Viên'
                      : authService.isStudent(currentUser)
                      ? 'Học Sinh'
                      : 'Giáo Viên'}
                  </span>
                )}
              </h2>
              <p className="text-xs text-sky-100 opacity-90">
                {currentUser 
                  ? `Đang đăng nhập: ${currentUser.fullName} (${currentUser.username})` 
                  : 'Đăng nhập để nhận quyền hạn tương ứng'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Notification Banner */}
        {bannerMessage && (
          <div className={`px-6 py-2.5 text-xs font-semibold flex items-center justify-between ${
            bannerMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200' : 'bg-red-50 text-red-800 border-b border-red-200'
          }`}>
            <span className="flex items-center gap-1.5">
              {bannerMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
              {bannerMessage.text}
            </span>
            <button onClick={() => setBannerMessage(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Tabs Bar */}
        <div className="px-6 pt-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <div className="flex space-x-1 flex-wrap">
            {/* Tab: Tạo tài khoản giáo viên (Admin only) */}
            {currentUser && isAdmin && (
              <button
                onClick={() => {
                  setAddError(null);
                  setActiveTab('create_teacher');
                }}
                className={`px-3 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'create_teacher'
                    ? 'border-emerald-600 text-emerald-700 bg-white shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                <span>+ Tạo tài khoản mới</span>
              </button>
            )}

            {/* Tab: Danh sách tài khoản */}
            {currentUser && isAdmin && (
              <button
                onClick={() => {
                  setActiveTab('teachers_list');
                  loadUsersList();
                }}
                className={`px-3 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'teachers_list'
                    ? 'border-sky-600 text-sky-700 bg-white shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-sky-600" />
                <span>Danh sách tài khoản ({users.length})</span>
              </button>
            )}

            {/* Tab: Thông tin cá nhân */}
            {currentUser && (
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-3 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 ${
                  activeTab === 'profile'
                    ? 'border-sky-600 text-sky-700 bg-white shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Thông tin cá nhân</span>
              </button>
            )}

            {/* Tab: Đổi tài khoản */}
            <button
              onClick={() => setActiveTab('login')}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 ${
                activeTab === 'login'
                  ? 'border-sky-600 text-sky-700 bg-white shadow-2xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{currentUser ? 'Đổi tài khoản khác' : 'Đăng nhập'}</span>
            </button>
          </div>

          {currentUser && (
            <button
              onClick={handleLogout}
              className="mb-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-slate-50/50">
          
          {/* TAB: TẠO TÀI KHOẢN GIÁO VIÊN MỚI (ADMIN ONLY) */}
          {activeTab === 'create_teacher' && isAdmin && (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 p-4 rounded-2xl border border-emerald-200">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm">
                      Tạo Tài Khoản Giáo Viên / Học Sinh Mới
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Điền thông tin bên dưới để cấp tài khoản cho giáo viên hoặc học sinh. Tài khoản Học sinh khi đăng nhập sẽ <strong>chỉ hiển thị duy nhất thẻ chức năng &quot;Soạn đề&quot;</strong> để tự ôn luyện.
                    </p>
                  </div>
                </div>
              </div>

              {addError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{addError}</span>
                </div>
              )}

              <form onSubmit={handleCreateTeacher} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Loại tài khoản (Phân quyền): <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewRole('teacher')}
                      className={`p-3 rounded-xl border text-left transition ${
                        newRole === 'teacher'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-400'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold text-xs">Giáo viên bộ môn</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Soạn đề, trộn đề, soạn KHBD 5512, mở phòng thi &amp; quản lý kết quả
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewRole('student')}
                      className={`p-3 rounded-xl border text-left transition ${
                        newRole === 'student'
                          ? 'bg-purple-50 border-purple-500 text-purple-950 ring-1 ring-purple-400'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold text-xs">Học sinh (Chỉ thấy thẻ Soạn đề)</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Chỉ thấy thẻ &quot;Soạn đề&quot; để tạo câu hỏi ôn luyện theo khối lớp, chủ đề, bài học, dạng câu, số câu, mức độ, thời gian
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {newRole === 'student' ? 'Họ và tên học sinh:' : 'Họ và tên giáo viên:'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder={
                      newRole === 'student'
                        ? 'Ví dụ: Em Nguyễn Văn An - Lớp 12A1'
                        : 'Ví dụ: Thầy Hoàng Văn Nam hoặc Cô Trần Thị Mai'
                    }
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    required
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên đăng nhập (Username): <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="Ví dụ: thaynam hoặc nam.hv"
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                      required
                    />
                    <span className="text-[10px] text-slate-400 block mt-1">Dùng để đăng nhập vào hệ thống</span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mật khẩu khởi tạo: <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mặc định: 123"
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                      required
                    />
                    <span className="text-[10px] text-slate-400 block mt-1">Giáo viên có thể tự đổi sau</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tên môn của giáo viên (Hiển thị sau "TỔ BỘ MÔN:" trên hồ sơ minh chứng):
                  </label>
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="Ví dụ: TIN HỌC, CNCN, CNNN, ĐỊA LÍ, LỊCH SỬ..."
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-semibold"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-slate-500 font-semibold">Chọn nhanh môn:</span>
                    {SUBJECT_PRESETS.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setNewSubject(subj)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                          newSubject.trim().toUpperCase() === subj
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Email liên hệ (nếu có):
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="nam@thpt.edu.vn"
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Số điện thoại (nếu có):
                    </label>
                    <input
                      type="tel"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="0912..."
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveTab('teachers_list')}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition"
                  >
                    Xem danh sách tài khoản ({users.length})
                  </button>

                  <button
                    type="submit"
                    disabled={addLoading}
                    className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl transition flex items-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>{addLoading ? 'Đang lưu tài khoản...' : '+ Lưu & Kích hoạt tài khoản'}</span>
                  </button>
                </div>
              </form>

              {/* LIVE PREVIEW: Danh sách các tài khoản giáo viên đã có */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-sky-600" />
                    <span>Danh sách tài khoản hiện có ({teachersList.length})</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('teachers_list')}
                    className="text-xs text-sky-600 hover:text-sky-800 font-bold flex items-center gap-1"
                  >
                    <span>Xem danh sách đầy đủ</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {teachersList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 italic text-center">Chưa có tài khoản giáo viên nào được tạo.</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {teachersList.map(t => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 font-bold flex items-center justify-center text-xs">
                            {t.fullName.charAt(0).toUpperCase()}
                          </span>
                          <div>
                            <span className="font-bold text-slate-800">{t.fullName}</span>
                            <span className="ml-2 font-mono text-[11px] text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded font-semibold">{t.username}</span>
                            {t.id === justCreatedId && (
                              <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-full">Vừa tạo</span>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-500">{t.subject || 'Tin học'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: DANH SÁCH TÀI KHOẢN (ADMIN ONLY) */}
          {activeTab === 'teachers_list' && isAdmin && (
            <div className="space-y-4">
              {/* Overview & Quick Actions */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <span>Danh Sách Tài Khoản Trong Hệ Thống</span>
                    <span className="bg-sky-100 text-sky-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      {users.length} tài khoản
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Quản trị viên (1) • Giáo viên &amp; Học sinh ({teachersList.length}) • Đang hoạt động ({activeTeachersCount})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={loadUsersList}
                    disabled={loading}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition"
                    title="Làm mới danh sách tài khoản"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={() => {
                      setAddError(null);
                      setActiveTab('create_teacher');
                    }}
                    className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Thêm tài khoản</span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm theo họ tên, tên đăng nhập, môn học..."
                  className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* ROOT ADMIN CARD */}
              <div className="p-4 bg-amber-50/70 border border-amber-300/80 rounded-2xl shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center font-black text-lg flex-shrink-0">
                      👑
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-amber-950 text-sm">
                          Thầy Mai Thanh Vũ
                        </span>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-400/40">
                          Quản trị viên tối cao (Root Admin)
                        </span>
                        {currentUser?.username === 'admin' && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                            Đang đăng nhập
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                        <div>
                          <span className="text-slate-400">Tên đăng nhập: </span>
                          <span className="font-mono font-bold text-amber-900">admin</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Nhiệm vụ: </span>
                          <span className="font-semibold text-slate-800">Quản trị toàn trường</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const adminUser = users.find(u => u.username === 'admin') || ROOT_ADMIN_USER;
                      setTargetUserForPass(adminUser);
                      setShowChangePass(true);
                    }}
                    className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-2xs flex-shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                    <span>Đổi mật khẩu</span>
                  </button>
                </div>
              </div>

              {/* TEACHERS LIST */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Danh sách Giáo viên &amp; Học sinh ({filteredTeachers.length}):</span>
                  {searchQuery && (
                    <span className="text-[11px] text-slate-500 font-normal">
                      Khớp với từ khóa "{searchQuery}"
                    </span>
                  )}
                </div>

                {filteredTeachers.length === 0 ? (
                  <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="text-xs text-slate-500">
                      {searchQuery ? 'Không tìm thấy tài khoản nào khớp với từ khóa.' : 'Chưa có tài khoản nào được tạo.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('create_teacher')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition inline-flex items-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>+ Thêm tài khoản đầu tiên</span>
                    </button>
                  </div>
                ) : (
                  filteredTeachers.map((t) => {
                    const isCurrent = currentUser?.id === t.id;
                    const isJustCreated = t.id === justCreatedId;
                    const isStudentUser = authService.isStudent(t);
                    return (
                      <div
                        key={t.id}
                        className={`p-4 bg-white rounded-2xl border transition ${
                          isJustCreated
                            ? 'border-emerald-500 ring-2 ring-emerald-300/40 shadow-sm'
                            : isCurrent
                            ? 'border-sky-500 ring-2 ring-sky-300/40 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start space-x-3">
                            <div className={`w-10 h-10 rounded-xl font-bold flex items-center justify-center text-sm flex-shrink-0 shadow-xs ${
                              isJustCreated
                                ? 'bg-gradient-to-tr from-emerald-500 to-teal-600 text-white'
                                : isStudentUser
                                ? 'bg-gradient-to-tr from-purple-500 to-indigo-600 text-white'
                                : 'bg-gradient-to-tr from-sky-500 to-indigo-600 text-white'
                            }`}>
                              {t.fullName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm">
                                  {t.fullName}
                                </span>
                                <select
                                  value={isStudentUser ? 'student' : 'teacher'}
                                  onChange={(e) => handleUpdateUserRole(t, e.target.value as UserRole)}
                                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border cursor-pointer focus:outline-hidden ${
                                    isStudentUser
                                      ? 'bg-purple-100 text-purple-800 border-purple-300'
                                      : 'bg-sky-100 text-sky-800 border-sky-300'
                                  }`}
                                  title="Đổi quyền tài khoản giữa Giáo viên và Học sinh"
                                >
                                  <option value="teacher">Giáo viên</option>
                                  <option value="student">Học sinh (Chỉ thấy thẻ Soạn đề)</option>
                                </select>
                                {isJustCreated && (
                                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                                    ✓ Vừa tạo mới
                                  </span>
                                )}
                                {isCurrent && (
                                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                                    Đang đăng nhập
                                  </span>
                                )}
                                {!t.isActive && (
                                  <span className="text-[10px] bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded-full">
                                    Đang khóa
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-500 mt-2">
                                <div>
                                  <span className="text-slate-400">Tên đăng nhập: </span>
                                  <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                                    {t.username}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-400">Mật khẩu: </span>
                                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {visiblePasswords[t.id] ? (t.password || '123') : '••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setVisiblePasswords(p => ({ ...p, [t.id]: !p[t.id] }))}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
                                    title={visiblePasswords[t.id] ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                  >
                                    {visiblePasswords[t.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-slate-400">Tổ bộ môn: </span>
                                  <select
                                    value={
                                      SUBJECT_PRESETS.includes((t.subject || '').trim().toUpperCase())
                                        ? (t.subject || '').trim().toUpperCase()
                                        : (t.subject || 'TIN HỌC')
                                    }
                                    onChange={(e) => handleUpdateUserSubject(t, e.target.value)}
                                    className="font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-2 py-0.5 text-[11px] focus:outline-hidden focus:ring-1 focus:ring-sky-500 cursor-pointer"
                                    title="Đổi nhanh môn học của giáo viên này (hiển thị sau TỔ BỘ MÔN: trên hồ sơ minh chứng)"
                                  >
                                    {!SUBJECT_PRESETS.includes((t.subject || '').trim().toUpperCase()) && t.subject && (
                                      <option value={t.subject}>{t.subject.toUpperCase()}</option>
                                    )}
                                    {SUBJECT_PRESETS.map((subj) => (
                                      <option key={subj} value={subj}>
                                        {subj}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                {t.phone && (
                                  <div>
                                    <span className="text-slate-400">SĐT: </span>
                                    <span className="text-slate-700">{t.phone}</span>
                                  </div>
                                )}
                                {t.email && (
                                  <div>
                                    <span className="text-slate-400">Email: </span>
                                    <span className="text-slate-700">{t.email}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {/* Quick login switch */}
                            <button
                              onClick={() => handleQuickLogin(t.role === 'student' ? 'student' : 'teacher', t)}
                              className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                              title="Chuyển sang làm việc với tài khoản này"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Vào việc</span>
                            </button>

                            {/* Change Password (not for student accounts) */}
                            {!isStudentUser && (
                              <button
                                onClick={() => {
                                  setTargetUserForPass(t);
                                  setShowChangePass(true);
                                }}
                                className="p-2 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-xl transition"
                                title="Đổi mật khẩu cho giáo viên này"
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>
                            )}

                            {/* Lock / Unlock */}
                            <button
                              onClick={() => handleToggleActive(t)}
                              className={`p-2 rounded-xl transition ${
                                t.isActive 
                                  ? 'text-slate-500 hover:text-amber-700 hover:bg-amber-50' 
                                  : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={t.isActive ? 'Khóa tài khoản này' : 'Mở khóa tài khoản'}
                            >
                              {t.isActive ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </button>

                            {/* Delete Teacher */}
                            <button
                              onClick={() => handleDeleteTeacher(t)}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition"
                              title="Xoá tài khoản giáo viên khỏi hệ thống"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB: THÔNG TIN CÁ NHÂN (PROFILE) */}
          {activeTab === 'profile' && currentUser && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border ${
                isAdmin 
                  ? 'bg-amber-50/90 border-amber-200 text-amber-900' 
                  : 'bg-sky-50/90 border-sky-200 text-sky-900'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl ${isAdmin ? 'bg-amber-200 text-amber-800' : 'bg-sky-200 text-sky-800'}`}>
                    {isAdmin ? <ShieldCheck className="w-6 h-6" /> : <UserCheck className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base">
                      {isAdmin
                        ? 'Quyền hạn: QUẢN TRỊ VIÊN HỆ THỐNG'
                        : authService.isStudent(currentUser)
                        ? 'Quyền hạn: HỌC SINH ÔN LUYỆN'
                        : 'Quyền hạn: GIÁO VIÊN BỘ MÔN'}
                    </h3>
                    <p className="text-xs mt-1 leading-relaxed">
                      {isAdmin ? (
                        <span>
                          <strong>Toàn quyền quản trị:</strong> Bạn có quyền cao nhất trong hệ thống, bao gồm sử dụng mọi tính năng tạo và tổ chức thi, đồng thời <strong>toàn quyền thêm mới hoặc xoá tài khoản giáo viên</strong> trong trường.
                        </span>
                      ) : authService.isStudent(currentUser) ? (
                        <span>
                          <strong>Quyền Học sinh:</strong> Tài khoản chỉ sử dụng thẻ chức năng <strong>Soạn đề</strong> để tạo câu hỏi ôn luyện theo khối lớp, chủ đề, bài học, dạng câu hỏi, số câu hỏi, mức độ và thời gian.
                        </span>
                      ) : (
                        <span>
                          <strong>Quyền Giáo viên:</strong> Bạn có toàn quyền sử dụng tất cả tính năng của ứng dụng (soạn đề AI, trộn đề, tải file, tổ chức kiểm tra online, quản lý điểm và xuất Excel). 
                          <span className="block mt-1 font-semibold text-sky-950 bg-white/70 px-2 py-1 rounded border border-sky-200/60">
                            🔒 Chức năng thêm hoặc xoá tài khoản giáo viên khác chỉ dành riêng cho Quản trị viên.
                          </span>
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Account Details */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <h4 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">
                  Chi tiết tài khoản hiện tại
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium">Họ và tên:</span>
                    <span className="font-bold text-slate-800 text-sm">{currentUser.fullName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Tên đăng nhập:</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{currentUser.username}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Email liên hệ:</span>
                    <span className="font-semibold text-slate-700">{currentUser.email || 'Chưa cập nhật'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium mb-1">Tổ bộ môn (Hiển thị trên hồ sơ minh chứng):</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={
                          SUBJECT_PRESETS.includes((currentUser.subject || '').trim().toUpperCase())
                            ? (currentUser.subject || '').trim().toUpperCase()
                            : (currentUser.subject || 'TIN HỌC')
                        }
                        onChange={(e) => handleUpdateUserSubject(currentUser, e.target.value)}
                        className="font-bold text-sky-900 bg-sky-50 border border-sky-300 rounded-xl px-2.5 py-1 text-xs focus:outline-hidden focus:ring-2 focus:ring-sky-500 cursor-pointer"
                      >
                        {!SUBJECT_PRESETS.includes((currentUser.subject || '').trim().toUpperCase()) && currentUser.subject && (
                          <option value={currentUser.subject}>{currentUser.subject}</option>
                        )}
                        {SUBJECT_PRESETS.map((subj) => (
                          <option key={subj} value={subj}>
                            TỔ BỘ MÔN: {subj}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Ngày kích hoạt:</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(currentUser.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Lần đăng nhập gần nhất:</span>
                    <span className="font-semibold text-slate-700">
                      {currentUser.lastLogin ? new Date(currentUser.lastLogin).toLocaleString('vi-VN') : 'Mới đăng nhập'}
                    </span>
                  </div>
                </div>

                {(!authService.isStudent(currentUser) || isAdmin) && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                    {!authService.isStudent(currentUser) && (
                      <button
                        onClick={() => {
                          setTargetUserForPass(currentUser);
                          setShowChangePass(true);
                        }}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-slate-600" />
                        <span>Đổi mật khẩu tài khoản này</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setActiveTab('teachers_list');
                          loadUsersList();
                        }}
                        className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-2xs"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Xem và Quản lý Giáo viên ({teachersList.length})</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ĐĂNG NHẬP / ĐỔI TÀI KHOẢN */}
          {activeTab === 'login' && (
            <div className="space-y-4 max-w-md mx-auto">
              <div className="text-center">
                <div className="w-12 h-12 bg-sky-100 text-sky-700 rounded-2xl flex items-center justify-center mx-auto mb-2">
                  <LogIn className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-lg">Đăng nhập tài khoản</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đăng nhập với vai trò Quản trị viên hoặc Giáo viên
                </p>
              </div>

              {loginError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-3.5 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên đăng nhập hoặc Email:
                  </label>
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Tên đăng nhập (ví dụ: admin hoặc thaynam)..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mật khẩu:
                  </label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Mật khẩu của bạn..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loginLoading ? 'Đang xác thực...' : 'Đăng nhập ngay'}</span>
                </button>
              </form>

              {/* Quick switch demo roles */}
              <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-700 block mb-1">
                  ⚡ Chọn nhanh tài khoản có sẵn trong hệ thống:
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin')}
                  className="w-full p-2.5 bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs font-bold transition flex items-center justify-between shadow-2xs"
                >
                  <span>👑 Thầy Mai Thanh Vũ (Quản trị viên)</span>
                  <span className="text-[10px] text-amber-800 font-mono">admin / 123</span>
                </button>

                {teachersList.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleQuickLogin('teacher', t)}
                    className="w-full p-2.5 bg-white hover:bg-sky-50 border border-sky-300 text-sky-900 rounded-xl text-xs font-bold transition flex items-center justify-between shadow-2xs"
                  >
                    <span>👨‍🏫 {t.fullName} ({t.subject || 'Giáo viên'})</span>
                    <span className="text-[10px] text-sky-800 font-mono">{t.username}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Phân quyền 2 cấp: <strong>1. Quản trị</strong> (toàn quyền) & <strong>2. Giáo viên</strong> (giảng dạy & thi)</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* MODAL CONFIRM DELETE TEACHER */}
      {userToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Xác nhận xoá tài khoản</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Bạn có chắc chắn muốn xoá tài khoản giáo viên <strong>"{userToDelete.fullName}"</strong> ({userToDelete.username}) khỏi danh sách tài khoản không?
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={executeDeleteTeacher}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition disabled:opacity-50"
              >
                {isDeleting ? 'Đang xoá...' : 'Xác nhận xoá'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-MODAL: CHANGE PASSWORD */}
      <ChangePasswordModal
        isOpen={showChangePass}
        onClose={() => {
          setShowChangePass(false);
          setTargetUserForPass(null);
        }}
        currentUser={currentUser}
        targetUser={targetUserForPass}
        onPasswordChanged={(u) => {
          showNotification(`Đổi mật khẩu cho "${u.fullName}" thành công!`);
          loadUsersList();
        }}
      />
    </div>
  );
};
