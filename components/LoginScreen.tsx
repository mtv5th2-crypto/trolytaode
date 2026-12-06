import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  LogIn, 
  UserCheck, 
  GraduationCap, 
  ArrowRight, 
  AlertCircle, 
  Eye, 
  EyeOff
} from 'lucide-react';
import { User } from '../types';
import { authService } from '../services/authService';

interface Props {
  onLoginSuccess: (user: User) => void;
  onEnterStudentExam: (examId: string) => void;
}

export const LoginScreen: React.FC<Props> = ({ onLoginSuccess, onEnterStudentExam }) => {
  const [activeTab, setActiveTab] = useState<'teacher_admin' | 'student'>('teacher_admin');
  
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => authService.getSessionNotice());

  // Student exam code state
  const [studentExamCode, setStudentExamCode] = useState('');
  const [studentError, setStudentError] = useState<string | null>(null);

  useEffect(() => {
    const notice = authService.getSessionNotice();
    if (notice) {
      setErrorMessage(notice);
      authService.clearSessionNotice();
    }
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    try {
      setIsLoading(true);
      const user = await authService.login(cleanUsername, cleanPassword);
      setPassword('');
      onLoginSuccess(user);
    } catch (err: any) {
      setErrorMessage(err.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    try {
      setGoogleLoading(true);
      const user = await authService.loginWithGoogle();
      onLoginSuccess(user);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMessage('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng thử lại.');
      } else {
        setErrorMessage(err?.message || 'Đăng nhập bằng Google không thành công.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleStudentEnter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = studentExamCode.trim().toUpperCase();
    if (!cleanCode) {
      setStudentError('Vui lòng nhập mã đề thi (ví dụ: 8U4S42)');
      return;
    }
    onEnterStudentExam(cleanCode);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Top Header Logo */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between py-2 border-b border-slate-700/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 text-white font-black text-xl">
            T
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-tight text-white text-base sm:text-lg">
                TRỢ LÝ TẠO ĐỀ KIỂM TRA
              </span>
              <span className="bg-sky-500/20 text-sky-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-sky-400/30 uppercase tracking-wider">
                GDPT 2018
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Môn Tin học THPT • Khảo thí &amp; Thi trực tuyến phân quyền
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="hidden md:inline font-medium">Hệ thống bảo mật 2 cấp</span>
        </div>
      </header>

      {/* Main Login Card Area */}
      <main className="max-w-5xl mx-auto w-full my-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Role Overview & Feature Matrix */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Đăng nhập để nhận quyền hạn tương ứng</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
              Hệ Thống Khảo Thí &amp; Soạn Đề Thông Minh
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Vui lòng đăng nhập với tài khoản được cấp. Hệ thống tự động phân tách chức năng và phạm vi quản lý theo đúng vai trò chuyên môn của bạn.
            </p>
          </div>

          {/* Role Cards Breakdown */}
          <div className="space-y-3 pt-1">
            {/* Card 1: Quản trị viên */}
            <div className="bg-slate-800/80 backdrop-blur-md border border-amber-500/30 rounded-2xl p-3.5 transition hover:border-amber-500/60 shadow-lg">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex-shrink-0 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-white">Quản Trị Viên (Admin)</h3>
                    <span className="text-[10px] bg-amber-400/20 text-amber-300 font-black px-2 py-0.2 rounded uppercase border border-amber-400/30">
                      Toàn quyền
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    Toàn quyền quản lý tài khoản giáo viên (thêm/xoá/đổi mật khẩu), quản trị toàn bộ các phòng thi online, xem và xuất bảng điểm (.xlsx) tổng hợp toàn trường.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Giáo viên */}
            <div className="bg-slate-800/80 backdrop-blur-md border border-sky-500/30 rounded-2xl p-3.5 transition hover:border-sky-500/60 shadow-lg">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex-shrink-0 mt-0.5">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-white">Giáo Viên Bộ Môn (Teacher)</h3>
                    <span className="text-[10px] bg-sky-400/20 text-sky-300 font-black px-2 py-0.2 rounded uppercase border border-sky-400/30">
                      Giảng dạy &amp; Thi
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    Soạn đề trắc nghiệm &amp; tự luận bằng AI, tải file Word/PDF, trộn đề, gửi link/QR thi online cho học sinh, toàn quyền xem và quản lý kết quả học sinh làm bài của riêng mình.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Tài khoản Học sinh Ôn luyện & Thi */}
            <div className="bg-slate-800/80 backdrop-blur-md border border-purple-500/30 rounded-2xl p-3.5 transition hover:border-purple-500/60 shadow-lg space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 flex-shrink-0 mt-0.5">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-white">Tài Khoản Học Sinh (Student)</h3>
                    <span className="text-[10px] bg-purple-400/20 text-purple-300 font-black px-2 py-0.2 rounded uppercase border border-purple-400/30">
                      Chỉ Ôn Luyện
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    Tài khoản của học sinh chỉ được phép tạo câu hỏi tự ôn luyện theo <strong>khối lớp, chủ đề, bài học, dạng câu hỏi, số câu hỏi, mức độ, thời gian</strong> (hoặc nhập mã PIN vào phòng thi trực tuyến).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-700/60">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      setErrorMessage(null);
                      setIsLoading(true);
                      const studentUser = await authService.login('hocsinh', '123');
                      onLoginSuccess(studentUser);
                    } catch (err: any) {
                      setErrorMessage(err?.message || 'Vui lòng nhập tài khoản và mật khẩu học sinh do giáo viên cung cấp.');
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  className="px-3 py-1.5 bg-indigo-500/30 hover:bg-indigo-500/50 text-indigo-200 border border-indigo-400/40 rounded-xl font-bold transition flex items-center gap-1 text-[11px]"
                >
                  <span>Vào Ôn Luyện Học Sinh</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('student')}
                  className="px-3 py-1.5 bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 rounded-xl font-bold transition flex items-center gap-1 text-[11px]"
                >
                  <span>Nhập Mã Đề Thi</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Login Box */}
        <div className="lg:col-span-6">
          <div className="bg-white text-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 relative">
            
            {/* Tab switchers: Giáo viên/Quản trị VS Học sinh */}
            <div className="flex items-center p-1 bg-slate-100 rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => { setActiveTab('teacher_admin'); setErrorMessage(null); }}
                className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'teacher_admin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LogIn className="w-4 h-4 text-sky-600" />
                <span>Giáo Viên / Quản Trị</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('student'); setStudentError(null); }}
                className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'student'
                    ? 'bg-white text-purple-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-purple-600" />
                <span>Học Sinh Vào Thi</span>
              </button>
            </div>

            {/* TAB 1: TEACHER & ADMIN LOGIN FORM */}
            {activeTab === 'teacher_admin' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">
                    Đăng Nhập Tài Khoản
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Nhập thông tin xác thực để truy cập bảng điều khiển tương ứng
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-start gap-2 animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={googleLoading || isLoading}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 hover:border-sky-400 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2.5 disabled:opacity-50"
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  <span>
                    {googleLoading
                      ? 'Đang kết nối Google & đồng bộ tài khoản...'
                      : 'Đăng nhập bằng Google (Khuyên dùng - Đồng bộ vĩnh viễn)'}
                  </span>
                </button>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="flex-shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Hoặc tên đăng nhập &amp; mật khẩu
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tên đăng nhập hoặc Email:
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        name="username"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Nhập tên đăng nhập (admin hoặc tên giáo viên)..."
                        className="w-full pl-3.5 pr-10 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden transition"
                        required
                        autoFocus
                      />
                      <UserCheck className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mật khẩu:
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu..."
                        className="w-full pl-3.5 pr-10 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:outline-hidden font-mono transition"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isLoading ? 'Đang xác thực hệ thống...' : 'Đăng Nhập Ngay'}</span>
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Dành cho học sinh tự ôn luyện theo bài học:
                  </span>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={async () => {
                      try {
                        setErrorMessage(null);
                        setIsLoading(true);
                        const studentUser = await authService.login('hocsinh', '123');
                        onLoginSuccess(studentUser);
                      } catch (err: any) {
                        setErrorMessage(err?.message || 'Vui lòng nhập tài khoản và mật khẩu học sinh do giáo viên cung cấp.');
                      } finally {
                        setIsLoading(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-bold text-[11px] flex items-center gap-1 transition"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                    <span>Tài khoản Học sinh Ôn luyện</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: STUDENT DIRECT ACCESS (MÃ ĐỀ THI) */}
            {activeTab === 'student' && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-2xl flex items-center justify-center mx-auto mb-2">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">
                    Học Sinh Vào Phòng Thi
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Nhập mã đề 6 ký tự do giáo viên cung cấp để bắt đầu làm bài
                  </p>
                </div>

                {studentError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-start gap-2 animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span>{studentError}</span>
                  </div>
                )}

                <form onSubmit={handleStudentEnter} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 text-center">
                      Mã đề thi trực tuyến (PIN):
                    </label>
                    <input
                      type="text"
                      value={studentExamCode}
                      onChange={(e) => setStudentExamCode(e.target.value.toUpperCase())}
                      placeholder="VÍ DỤ: 8U4S42"
                      maxLength={10}
                      className="w-full px-4 py-3 text-center text-lg font-mono font-black tracking-widest uppercase border-2 border-purple-300 rounded-2xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-hidden text-purple-900 bg-purple-50/30"
                      required
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-purple-600/20 flex items-center justify-center gap-2"
                  >
                    <span>Vào Làm Bài Thi</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-[11px] text-slate-600 leading-relaxed text-center">
                  💡 <strong>Gợi ý:</strong> Nếu giáo viên gửi đường link thi hoặc mã QR, bạn chỉ cần mở camera điện thoại quét mã là vào thi ngay mà không cần nhập lại mã đề.
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto w-full text-center text-xs text-slate-400 py-3 border-t border-slate-800">
        <p>Hệ Thống Trợ Lý Tạo Đề &amp; Thi Trực Tuyến Tin Học THPT • GDPT 2018</p>
      </footer>
    </div>
  );
};
