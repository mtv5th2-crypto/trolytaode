import React, { useState } from 'react';
import { Sparkles, BarChart3, Smartphone, X, KeyRound, ArrowRight, Shuffle, LogIn, UserCheck, ShieldCheck, LogOut, UserPlus, Users, GraduationCap } from 'lucide-react';
import { User } from '../types';

interface Props {
  currentView: 'generator' | 'admin' | 'student';
  onSelectView: (view: 'generator' | 'admin') => void;
  onEnterExamCode?: (code: string) => void;
  totalSubmissions?: number;
  creationMode?: 'tn_thpt' | 'ai' | 'manual' | 'shuffle';
  onSelectCreationMode?: (mode: 'tn_thpt' | 'ai' | 'manual' | 'shuffle') => void;
  currentUser?: User | null;
  onOpenUserManagement?: (tab?: 'create_teacher' | 'teachers_list' | 'profile' | 'login') => void;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
}

const Header: React.FC<Props> = ({ 
  currentView, 
  onSelectView, 
  onEnterExamCode, 
  totalSubmissions,
  creationMode = 'ai',
  onSelectCreationMode,
  currentUser,
  onOpenUserManagement,
  onOpenChangePassword,
  onLogout
}) => {
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [inputCode, setInputCode] = useState('');

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (clean && onEnterExamCode) {
      setShowCodeModal(false);
      setInputCode('');
      onEnterExamCode(clean);
    }
  };

  const handleEnterLatest = () => {
    setShowCodeModal(false);
    if (onEnterExamCode) {
      onEnterExamCode('LATEST');
    }
  };

  const handleOpenTnThpt = () => {
    if (onSelectCreationMode) {
      onSelectCreationMode('tn_thpt');
    }
    onSelectView('generator');
  };

  const handleOpenGenerator = () => {
    if (onSelectCreationMode && (creationMode === 'shuffle' || creationMode === 'tn_thpt')) {
      onSelectCreationMode('ai');
    }
    onSelectView('generator');
  };

  const handleOpenShuffle = () => {
    if (onSelectCreationMode) {
      onSelectCreationMode('shuffle');
    }
    onSelectView('generator');
  };

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden shadow-xs">
        <div className="container mx-auto px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Logo and App Title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => handleOpenGenerator()}>
            <div className="bg-gradient-to-tr from-sky-600 to-indigo-600 p-2.5 rounded-xl text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                TRỢ LÝ TẠO ĐỀ & THI ONLINE
              </h1>
              <p className="text-[11px] text-sky-700 font-semibold flex items-center gap-1.5">
                <span>{currentUser ? `${currentUser.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'}: ${currentUser.fullName}` : 'Giáo Viên: Mai Thanh Vũ'}</span>
              </p>
            </div>
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <nav className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                onClick={handleOpenTnThpt}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  currentView === 'generator' && creationMode === 'tn_thpt'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tạo đề và luyện thi Tốt nghiệp THPT chuẩn cấu trúc Bộ GD&ĐT"
              >
                <GraduationCap className="h-3.5 w-3.5 text-amber-600" />
                <span>TN THPT</span>
              </button>

              <button
                onClick={handleOpenGenerator}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  currentView === 'generator' && creationMode !== 'shuffle' && creationMode !== 'tn_thpt'
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Soạn đề
              </button>

              <button
                onClick={handleOpenShuffle}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  currentView === 'generator' && creationMode === 'shuffle'
                    ? 'bg-white text-purple-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5 text-purple-600" />
                <span>Trộn đề</span>
              </button>

              <button
                onClick={() => onSelectView('admin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  currentView === 'admin'
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Quản lý thi & Kết quả</span>
                {typeof totalSubmissions === 'number' && totalSubmissions > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                    {totalSubmissions}
                  </span>
                )}
              </button>
            </nav>

            {/* Quick Enter Exam for Student */}
            <button
              onClick={() => setShowCodeModal(true)}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              title="Vào phòng thi học sinh (Nhập mã hoặc vào trực tiếp)"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Phòng thi học sinh</span>
              <span className="sm:hidden">Vào thi</span>
            </button>

            {/* Admin: Các nút chức năng Danh sách tài khoản, Tạo tài khoản và Đổi mật khẩu */}
            {currentUser?.role === 'admin' ? (
              <>
                <button
                  onClick={() => onOpenUserManagement && onOpenUserManagement('teachers_list')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100 shadow-2xs"
                  title="Xem và quản trị danh sách tất cả tài khoản trong hệ thống"
                >
                  <Users className="h-4 w-4 text-sky-600 flex-shrink-0" />
                  <span className="font-bold">Danh sách tài khoản</span>
                </button>
                <button
                  onClick={() => onOpenUserManagement && onOpenUserManagement('create_teacher')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-amber-50/90 border-amber-300 text-amber-900 hover:bg-amber-100 shadow-2xs"
                  title="Tạo tài khoản giáo viên mới"
                >
                  <UserPlus className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="font-bold">Tạo tài khoản</span>
                </button>
                <button
                  onClick={onOpenChangePassword}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-amber-300 text-amber-900 hover:bg-amber-50 shadow-2xs"
                  title="Đổi mật khẩu cho tài khoản Quản trị viên (admin)"
                >
                  <KeyRound className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="font-bold">Đổi mật khẩu</span>
                </button>
              </>
            ) : !currentUser ? (
              <button
                onClick={onOpenUserManagement}
                className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400"
                title="Đăng nhập hệ thống"
              >
                <LogIn className="h-4 w-4 text-slate-600 flex-shrink-0" />
                <span className="font-bold">Đăng nhập</span>
              </button>
            ) : null}

            {/* Logout Button (Quick exit) */}
            {currentUser && onLogout && (
              <button
                onClick={onLogout}
                className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-400 shadow-2xs"
                title={`Đăng xuất khỏi tài khoản (${currentUser.fullName})`}
              >
                <LogOut className="h-4 w-4 text-rose-600 flex-shrink-0" />
                <span className="font-bold">Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Code Input Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-sky-100 text-sky-700 rounded-xl">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Vào phòng thi online</h3>
              </div>
              <button
                onClick={() => setShowCodeModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCode} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nhập mã bài thi (6 ký tự do giáo viên cấp):
                </label>
                <input
                  type="text"
                  autoFocus
                  value={inputCode}
                  onChange={e => setInputCode(e.target.value.toUpperCase())}
                  placeholder="Ví dụ: CNSN4U"
                  maxLength={10}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-300 rounded-2xl text-base font-mono font-bold tracking-widest text-center text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none transition uppercase"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={!inputCode.trim()}
                  className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Vào làm bài với mã này</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleEnterLatest}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
                >
                  ⚡ Vào bài thi mới nhất (Không cần mã)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
