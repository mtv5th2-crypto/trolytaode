import React, { useState, useEffect } from 'react';
import { 
  KeyRound, 
  Lock, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ShieldCheck,
  Check
} from 'lucide-react';
import { User } from '../types';
import { authService, ROOT_ADMIN_USER } from '../services/authService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User | null;
  targetUser?: User | null;
  onPasswordChanged?: (user: User) => void;
}

export const ChangePasswordModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  targetUser,
  onPasswordChanged,
}) => {
  const activeUser = targetUser || currentUser || ROOT_ADMIN_USER;
  const isAdmin = activeUser.role === 'admin';
  const isAdminResettingOther =
    Boolean(currentUser && currentUser.role === 'admin' && targetUser && targetUser.id !== currentUser.id);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen, activeUser.id]);

  if (!isOpen || authService.isStudent(activeUser)) return null;

  const handleReset = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanOld = oldPassword.trim();
    const cleanNew = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!isAdminResettingOther && !cleanOld) {
      setErrorMessage('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }

    if (!cleanNew) {
      setErrorMessage('Vui lòng nhập mật khẩu mới.');
      return;
    }

    if (cleanNew.length < 3) {
      setErrorMessage('Mật khẩu mới phải có độ dài từ 3 ký tự trở lên.');
      return;
    }

    if (!isAdminResettingOther && cleanNew === cleanOld) {
      setErrorMessage('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    if (cleanNew !== cleanConfirm) {
      setErrorMessage('Xác nhận mật khẩu mới không khớp. Vui lòng nhập lại.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await authService.changePassword({
        userId: activeUser.id,
        oldPassword: isAdminResettingOther ? undefined : cleanOld,
        newPassword: cleanNew,
        confirmPassword: cleanConfirm,
      });

      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(res.message || 'Đổi mật khẩu thành công!');
      if (res.user && onPasswordChanged) {
        onPasswordChanged(res.user);
      }

      // Auto close after 2 seconds or let user close
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Đổi mật khẩu không thành công. Vui lòng kiểm tra lại mật khẩu cũ.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-600 via-amber-700 to-indigo-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs text-white">
              <KeyRound className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <span>Đổi Mật Khẩu {isAdmin ? 'Tài Khoản Quản Trị' : 'Tài Khoản'}</span>
              </h3>
              <p className="text-xs text-amber-100 opacity-90">
                {activeUser.fullName} • Tên đăng nhập: <strong className="font-mono">{activeUser.username}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Messages */}
        {errorMessage && (
          <div className="px-6 py-3 bg-red-50 text-red-700 text-xs border-b border-red-200 flex items-center gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="px-6 py-3 bg-emerald-50 text-emerald-800 text-xs border-b border-emerald-200 flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-bold leading-relaxed">{successMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Note on password state */}
          <div className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
            activeUser.passwordLastChanged 
              ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900' 
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}>
            <ShieldCheck className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
              activeUser.passwordLastChanged ? 'text-emerald-600' : 'text-amber-600'
            }`} />
            <div>
              {activeUser.passwordLastChanged ? (
                <span>
                  <strong>Bảo mật tài khoản:</strong> Mật khẩu tài khoản đã được tùy chỉnh và ghi nhớ an toàn trên hệ thống. Vui lòng nhập mật khẩu hiện tại để đổi sang mật khẩu mới.
                </span>
              ) : (
                <span>
                  <strong>Lưu ý bảo mật:</strong> Mật khẩu ban đầu mặc định của tài khoản là{' '}
                  <span className="font-mono bg-amber-200/60 px-1 py-0.2 rounded font-bold">123</span>. Vui lòng thiết lập mật khẩu mới an toàn để bảo vệ hệ thống.
                </span>
              )}
            </div>
          </div>

          {/* Current Password Field (hidden when Admin is resetting another user's password) */}
          {!isAdminResettingOther && (
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Mật khẩu hiện tại: <span className="text-red-500">*</span></span>
                {!activeUser.passwordLastChanged && !oldPassword && (
                  <button
                    type="button"
                    onClick={() => setOldPassword('123')}
                    className="text-[10px] text-amber-700 hover:text-amber-900 font-semibold underline"
                  >
                    Điền mật khẩu mặc định (123)
                  </button>
                )}
              </label>
              <div className="relative">
                <input
                  type={showOldPass ? 'text' : 'password'}
                  name="old-password"
                  autoComplete="current-password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder={activeUser.passwordLastChanged ? "Nhập mật khẩu hiện tại của bạn..." : "Nhập mật khẩu đang dùng (mặc định: 123)..."}
                  className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 focus:outline-hidden font-mono text-xs"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowOldPass(!showOldPass)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* New Password Field */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Mật khẩu mới: <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNewPass ? 'text' : 'password'}
                name="new-password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới (tối thiểu 3 ký tự)..."
                className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 focus:outline-hidden font-mono text-xs"
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPass(!showNewPass)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm New Password Field */}
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>Xác nhận mật khẩu mới: <span className="text-red-500">*</span></span>
              {newPassword && confirmPassword && (
                <span className={`text-[10px] font-bold flex items-center gap-1 ${
                  newPassword === confirmPassword ? 'text-emerald-600' : 'text-red-500'
                }`}>
                  {newPassword === confirmPassword ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Khớp nhau</span>
                    </>
                  ) : (
                    <span>Chưa khớp</span>
                  )}
                </span>
              )}
            </label>
            <div className="relative">
              <input
                type={showConfirmPass ? 'text' : 'password'}
                name="confirm-password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới..."
                className={`w-full pl-3.5 pr-10 py-2.5 border rounded-xl focus:ring-2 focus:outline-hidden font-mono text-xs transition ${
                  confirmPassword && newPassword !== confirmPassword
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-300 focus:ring-amber-500 focus:border-amber-500'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPass(!showConfirmPass)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading || (!isAdminResettingOther && !oldPassword) || !newPassword || !confirmPassword || newPassword !== confirmPassword}
              className="px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold rounded-xl transition flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Lưu mật khẩu mới</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
