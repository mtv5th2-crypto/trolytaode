import React, { useState } from 'react';
import { Sparkles, BarChart3, Smartphone, X, KeyRound, ArrowRight, Shuffle, LogIn, LogOut, UserPlus, Users, GraduationCap, FolderKanban, FlaskConical, Languages } from 'lucide-react';
import { User } from '../types';
import { authService } from '../services/authService';

export type CreationMode =
  | 'tn_thpt'
  | 'ai'
  | 'manual'
  | 'shuffle'
  | 'lesson_plan'
  | 'educational_plan'
  | 'test_plan'
  | 'stem'
  | 'bilingual'
  | 'student_practice';

interface Props {
  currentView: 'generator' | 'admin' | 'student';
  onSelectView: (view: 'generator' | 'admin') => void;
  onEnterExamCode?: (code: string) => void;
  totalSubmissions?: number;
  creationMode?: CreationMode;
  onSelectCreationMode?: (mode: CreationMode) => void;
  lastPlanningMode?: 'lesson_plan' | 'educational_plan' | 'test_plan';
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
  lastPlanningMode = 'lesson_plan',
  currentUser,
  onOpenUserManagement,
  onOpenChangePassword,
  onLogout
}) => {
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [inputCode, setInputCode] = useState('');
  const isStudentAccount = authService.isStudent(currentUser);
  const isPlanningMode =
    creationMode === 'lesson_plan' ||
    creationMode === 'educational_plan' ||
    creationMode === 'test_plan';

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
    if (isStudentAccount) return;
    if (onSelectCreationMode) {
      onSelectCreationMode('tn_thpt');
    }
    onSelectView('generator');
  };

  const handleOpenGenerator = () => {
    if (isStudentAccount) {
      if (onSelectCreationMode) onSelectCreationMode('student_practice');
      onSelectView('generator');
      return;
    }
    if (
      onSelectCreationMode &&
      (creationMode === 'shuffle' ||
        creationMode === 'tn_thpt' ||
        creationMode === 'lesson_plan' ||
        creationMode === 'educational_plan' ||
        creationMode === 'test_plan' ||
        creationMode === 'stem' ||
        creationMode === 'bilingual' ||
        creationMode === 'student_practice')
    ) {
      onSelectCreationMode('ai');
    }
    onSelectView('generator');
  };

  const handleOpenShuffle = () => {
    if (isStudentAccount) return;
    if (onSelectCreationMode) {
      onSelectCreationMode('shuffle');
    }
    onSelectView('generator');
  };

  const handleOpenPlanning = () => {
    if (isStudentAccount) return;
    if (onSelectCreationMode) {
      onSelectCreationMode(isPlanningMode ? creationMode : lastPlanningMode);
    }
    onSelectView('generator');
  };

  const handleOpenStem = () => {
    if (isStudentAccount) return;
    if (onSelectCreationMode) {
      onSelectCreationMode('stem');
    }
    onSelectView('generator');
  };

  const handleOpenBilingual = () => {
    if (isStudentAccount) return;
    if (onSelectCreationMode) {
      onSelectCreationMode('bilingual');
    }
    onSelectView('generator');
  };

  const roleText = currentUser
    ? currentUser.role === 'admin'
      ? `Quản trị viên: ${currentUser.fullName}`
      : isStudentAccount
      ? `Học sinh: ${currentUser.fullName}`
      : `Giáo viên: ${currentUser.fullName}`
    : 'Giáo Viên: Mai Thanh Vũ';

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden shadow-xs">
        <div className="container mx-auto px-3 sm:px-4 md:px-8 py-2.5 sm:py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Top row on mobile: Logo + Quick User/Room Actions */}
          <div className="flex items-center justify-between gap-2">
            {/* Logo and App Title */}
            <div className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer min-w-0" onClick={() => handleOpenGenerator()}>
              <div className="bg-gradient-to-tr from-sky-600 to-indigo-600 p-2 sm:p-2.5 rounded-xl text-white shadow-sm shrink-0">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold text-slate-900 leading-tight truncate">
                  TRỢ LÝ TẠO ĐỀ & THI ONLINE
                </h1>
                <p className="text-[11px] text-sky-700 font-semibold flex items-center gap-1.5 truncate">
                  <span className="truncate">{roleText}</span>
                </p>
              </div>
            </div>

            {/* Mobile Quick Enter Exam & Logout */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              {!isStudentAccount && (
                <button
                  onClick={() => setShowCodeModal(true)}
                  className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm"
                  title="Vào phòng thi học sinh"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Vào thi</span>
                </button>
              )}
              {currentUser && onLogout && (
                <button
                  onClick={onLogout}
                  className="p-1.5 rounded-xl text-xs font-bold transition flex items-center border bg-white border-rose-300 text-rose-700 hover:bg-rose-50"
                  title={`Đăng xuất (${currentUser.fullName})`}
                >
                  <LogOut className="h-4 w-4 text-rose-600" />
                </button>
              )}
            </div>
          </div>

          {/* Navigation buttons & Account controls */}
          <div className="flex items-center justify-between lg:justify-end gap-2 flex-wrap">
            {isStudentAccount ? (
              <nav className="flex items-center bg-slate-100 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar gap-0.5">
                <button
                  onClick={handleOpenGenerator}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 bg-white text-sky-700 shadow-xs"
                >
                  Soạn đề
                </button>
              </nav>
            ) : (
              <nav className="flex items-center bg-slate-100 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar gap-0.5">
                <button
                  onClick={handleOpenTnThpt}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'generator' && creationMode === 'tn_thpt'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Tạo đề và luyện thi Tốt nghiệp THPT chuẩn cấu trúc Bộ GD&ĐT"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>TN THPT</span>
                </button>

                <button
                  onClick={handleOpenGenerator}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    currentView === 'generator' &&
                    creationMode !== 'shuffle' &&
                    creationMode !== 'tn_thpt' &&
                    !isPlanningMode &&
                    creationMode !== 'stem' &&
                    creationMode !== 'bilingual' &&
                    creationMode !== 'student_practice'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Soạn đề
                </button>

                <button
                  onClick={handleOpenShuffle}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'generator' && creationMode === 'shuffle'
                      ? 'bg-white text-purple-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  <span>Trộn đề</span>
                </button>

                <button
                  onClick={handleOpenPlanning}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'generator' && isPlanningMode
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Kế hoạch bài dạy, Kế hoạch giáo dục và Nội dung ôn tập"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                  <span>Kế hoạch</span>
                </button>

                <button
                  onClick={handleOpenStem}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'generator' && creationMode === 'stem'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Soạn bài dạy STEM theo 9 bước, Phiếu học tập Thiết kế Kỹ thuật và hình ảnh sản phẩm minh họa"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>STEM</span>
                </button>

                <button
                  onClick={handleOpenBilingual}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'generator' && creationMode === 'bilingual'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Lọc từ khóa tiếng Anh, từ viết tắt kèm nghĩa, phiên âm, ví dụ và loa hướng dẫn đọc"
                >
                  <Languages className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <span>Song ngữ</span>
                </button>

                <button
                  onClick={() => onSelectView('admin')}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    currentView === 'admin'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                  <span>Quản lý thi & Kết quả</span>
                  {typeof totalSubmissions === 'number' && totalSubmissions > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                      {totalSubmissions}
                    </span>
                  )}
                </button>
              </nav>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              {/* Desktop Quick Enter Exam for Student */}
              {!isStudentAccount && (
                <button
                  onClick={() => setShowCodeModal(true)}
                  className="hidden lg:flex px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition items-center gap-1.5 shadow-sm"
                  title="Vào phòng thi học sinh (Nhập mã hoặc vào trực tiếp)"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Phòng thi học sinh</span>
                </button>
              )}

              {/* Admin: Các nút chức năng Danh sách tài khoản, Tạo tài khoản và Đổi mật khẩu */}
              {currentUser?.role === 'admin' ? (
                <>
                  <button
                    onClick={() => onOpenUserManagement && onOpenUserManagement('teachers_list')}
                    className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100 shadow-2xs"
                    title="Xem và quản trị danh sách tất cả tài khoản trong hệ thống"
                  >
                    <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-600 flex-shrink-0" />
                    <span className="font-bold">Danh sách TK</span>
                  </button>
                  <button
                    onClick={() => onOpenUserManagement && onOpenUserManagement('create_teacher')}
                    className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-amber-50/90 border-amber-300 text-amber-900 hover:bg-amber-100 shadow-2xs"
                    title="Tạo tài khoản giáo viên hoặc học sinh mới"
                  >
                    <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-600 flex-shrink-0" />
                    <span className="font-bold">Tạo TK</span>
                  </button>
                  <button
                    onClick={onOpenChangePassword}
                    className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-amber-300 text-amber-900 hover:bg-amber-50 shadow-2xs"
                    title="Đổi mật khẩu cho tài khoản Quản trị viên (admin)"
                  >
                    <KeyRound className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-600 flex-shrink-0" />
                    <span className="font-bold">Đổi MK</span>
                  </button>
                </>
              ) : !currentUser ? (
                <button
                  onClick={() => onOpenUserManagement && onOpenUserManagement('login')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400"
                  title="Đăng nhập hệ thống"
                >
                  <LogIn className="h-4 w-4 text-slate-600 flex-shrink-0" />
                  <span className="font-bold">Đăng nhập</span>
                </button>
              ) : !isStudentAccount ? (
                <button
                  onClick={onOpenChangePassword}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border bg-white border-slate-300 text-slate-700 hover:bg-slate-50 shadow-2xs"
                  title="Đổi mật khẩu tài khoản"
                >
                  <KeyRound className="h-3.5 w-3.5 text-slate-600 flex-shrink-0" />
                  <span className="font-bold">Đổi MK</span>
                </button>
              ) : null}

              {/* Desktop Logout Button */}
              {currentUser && onLogout && (
                <button
                  onClick={onLogout}
                  className="hidden lg:flex px-3 py-1.5 rounded-xl text-xs font-bold transition items-center gap-1.5 border bg-white border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-400 shadow-2xs"
                  title={`Đăng xuất khỏi tài khoản (${currentUser.fullName})`}
                >
                  <LogOut className="h-4 w-4 text-rose-600 flex-shrink-0" />
                  <span className="font-bold">Đăng xuất</span>
                </button>
              )}
            </div>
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
