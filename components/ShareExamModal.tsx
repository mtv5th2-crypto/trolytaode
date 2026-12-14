import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { PublishedExam } from '../types';
import { examApi } from '../services/examApi';
import { 
  Copy, 
  Check, 
  QrCode, 
  Share2, 
  Smartphone, 
  Eye, 
  X, 
  Globe, 
  Info,
  CheckCircle2,
  ExternalLink,
  Edit2,
  BarChart3,
  Shuffle,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { generateMultipleVariants, StudentShuffledTest } from '../utils/examShuffle';
import MathText from './MathText';

const DEFAULT_PUBLIC_APP_URL = 'https://ais-pre-xa4x2tyqdc6gyzgrlf5yht-632314829270.asia-southeast1.run.app';

interface Props {
  exam: PublishedExam;
  onClose: () => void;
  onOpenAsStudent?: (examId: string) => void;
  onOpenResults?: (examId: string) => void;
}

const ShareExamModal: React.FC<Props> = ({ exam, onClose, onOpenAsStudent, onOpenResults }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [serverBaseUrl, setServerBaseUrl] = useState<string>('');
  const [customBaseUrl, setCustomBaseUrl] = useState<string>('');
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  // Default to 'current' browser URL to guarantee real-time connectivity and avoid Rate Exceeded proxy limits
  const [urlMode, setUrlMode] = useState<'current' | 'public'>('current');
  const [showShufflePreview, setShowShufflePreview] = useState(false);
  const [previewTab, setPreviewTab] = useState<number>(0);

  // Generate 3 sample randomized variants to preview
  const simulatedVariants = useMemo(() => {
    if (!exam.test) return [];
    return generateMultipleVariants(exam.test, 3);
  }, [exam.test]);

  // Discover server public URL on mount
  useEffect(() => {
    examApi.getServerInfo().then(info => {
      if (info && info.publicBaseUrl && !info.publicBaseUrl.includes('localhost') && !info.publicBaseUrl.includes('127.0.0.1')) {
        setServerBaseUrl(info.publicBaseUrl);
      }
    }).catch(e => console.warn('Server info fetch error:', e));
  }, []);

  // Determine the best accessible public base URL for students
  const activeBaseUrl = useMemo(() => {
    // 1. If user typed a custom URL
    if (customBaseUrl.trim()) {
      return customBaseUrl.trim().replace(/\/+$/, '');
    }

    // 2. If user explicitly selected public Cloud Run URL mode
    if (urlMode === 'public') {
      return DEFAULT_PUBLIC_APP_URL.replace(/\/+$/, '');
    }

    // 3. Direct current origin: Guarantees teacher and students connect to the exact same server where exam was published
    const origin = window.location.origin;
    if (origin && origin.startsWith('http') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return origin.replace(/\/+$/, '');
    }

    // 4. Fallback from server info
    if (serverBaseUrl && serverBaseUrl.startsWith('http')) {
      return serverBaseUrl.replace(/\/+$/, '');
    }

    return origin || DEFAULT_PUBLIC_APP_URL;
  }, [customBaseUrl, serverBaseUrl, urlMode]);

  // Full student exam link
  const examUrl = useMemo(() => {
    let pathname = window.location.pathname;
    if (pathname.endsWith('index.html')) {
      pathname = pathname.replace(/index\.html$/, '');
    }
    if (!pathname.endsWith('/')) {
      pathname = pathname + '/';
    }

    return `${activeBaseUrl}${pathname}?id=${exam.id}&mode=exam#exam=${exam.id}`;
  }, [activeBaseUrl, exam.id]);

  // Generate QR code whenever examUrl changes (High contrast dark slate on pure white for instant scanning on any camera)
  useEffect(() => {
    QRCode.toDataURL(examUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a', // Deep slate for sharp camera focus
        light: '#ffffff',
      },
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error('Error generating QR code:', err));
  }, [examUrl]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(examUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(exam.id);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `Ma_QR_Phong_Thi_${exam.id}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-blue-800 p-5 sm:p-6 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/15 rounded-2xl backdrop-blur-sm shadow-xs">
              <Share2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold leading-tight">Gửi link thi cho học sinh</h3>
              <p className="text-sky-100 text-xs mt-0.5">Quét mã QR hoặc mở link trên điện thoại để làm bài</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition"
            aria-label="Đóng"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Direct Access Banner - Zero PIN required */}
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-300 rounded-2xl p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-emerald-600 text-white rounded-2xl flex-shrink-0 mt-0.5 shadow-sm">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-900">
                    VÀO LÀM BÀI TRỰC TIẾP
                  </span>
                  <span className="bg-emerald-200/90 text-emerald-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    Đã bỏ qua nhập mã phòng
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Học sinh chỉ cần quét mã QR bằng <strong>Camera điện thoại</strong> hoặc <strong>Zalo</strong> là hệ thống tự động tải đề thi và cho phép làm bài ngay lập tức.
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-mono text-slate-500">Mã đề phòng: <strong className="text-slate-800 font-bold">{exam.id}</strong></span>
                  <button
                    onClick={handleCopyCode}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 underline flex items-center gap-1"
                  >
                    {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedCode ? 'Đã sao chép mã' : 'Sao chép mã đề'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Anti-Cheat & Shuffle Banner: Trộn đề và đáp án ngẫu nhiên cho từng học sinh */}
          <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border-2 border-indigo-200 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-indigo-600 text-white rounded-2xl flex-shrink-0 mt-0.5 shadow-sm">
                <Shuffle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                    🎲 TỰ ĐỘNG TRỘN ĐỀ & ĐÁP ÁN KHI QUÉT MÃ QR
                  </span>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                    Đang bật (Anti-Cheat)
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Mỗi học sinh khi quét mã QR sẽ nhận được <strong>đề thi hoàn toàn khác biệt</strong>:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2 text-[11px] text-slate-700">
                  <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-indigo-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                    <span><strong>Trắc nghiệm nhiều lựa chọn:</strong> Trộn câu hỏi & phương án (A, B, C, D)</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-indigo-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600"></span>
                    <span><strong>Trắc nghiệm Đúng/Sai:</strong> Trộn câu hỏi & các ý trả lời (a, b, c, d)</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-indigo-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-600"></span>
                    <span><strong>Mã đề riêng:</strong> Cấp tự động (101, 204...)</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-indigo-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    <span><strong>Chấm điểm:</strong> Chuẩn xác theo từng mã đề</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1.5 rounded-xl border border-indigo-100 sm:col-span-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    <span><strong>Làm lại lần 2+:</strong> Cho phép làm lại, tự sinh mã đề & đảo câu hỏi mới</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-900 border border-emerald-300 px-3 py-1.5 rounded-xl sm:col-span-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span><strong>Cam kết nhất quán 100%:</strong> Dù thứ tự câu hỏi và phương án trả lời (A, B, C, D và a, b, c, d) bị đảo ngẫu nhiên giữa các học sinh, đáp án đúng của từng câu hỏi luôn đồng nhất tuyệt đối về mặt nội dung!</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Multi-Variant Preview Toggle */}
            {simulatedVariants.length > 0 && (
              <div className="pt-2 border-t border-indigo-200/70">
                <button
                  type="button"
                  onClick={() => setShowShufflePreview(!showShufflePreview)}
                  className="w-full text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-white/90 hover:bg-white p-2 rounded-xl border border-indigo-200 flex items-center justify-between transition shadow-2xs"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span>Xem mô phỏng 3 học sinh quét mã cùng lúc (3 đề thi khác nhau)</span>
                  </span>
                  <span className="text-[11px] underline">
                    {showShufflePreview ? 'Đóng so sánh' : 'Xem chi tiết'}
                  </span>
                </button>

                {showShufflePreview && (
                  <div className="mt-3 bg-white p-3.5 rounded-2xl border border-indigo-200 space-y-3 animate-fadeIn">
                    <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100 overflow-x-auto">
                      {simulatedVariants.map((variant, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPreviewTab(idx)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 flex-shrink-0 ${
                            previewTab === idx
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Shuffle className="h-3 w-3" />
                          <span>Học sinh {idx + 1} (Mã đề {variant.variantCode})</span>
                        </button>
                      ))}
                    </div>

                    {/* Preview detail of selected variant */}
                    {simulatedVariants[previewTab] && (
                      <div className="text-xs space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg">
                          <span>
                            Phiên bản đề thi dành riêng cho <strong>Học sinh {previewTab + 1}</strong>
                          </span>
                          <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            Mã đề: {simulatedVariants[previewTab].variantCode}
                          </span>
                        </div>

                        {/* First question sample comparison */}
                        {simulatedVariants[previewTab].multipleChoiceQuestions?.[0] && (
                          <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                            <p className="font-bold text-slate-800 text-[11px]">
                              Câu 1 trên máy học sinh này (gốc: Câu {simulatedVariants[previewTab].multipleChoiceQuestions[0].originalIndex + 1}):
                            </p>
                            <div className="text-slate-700 font-medium">
                              <MathText text={simulatedVariants[previewTab].multipleChoiceQuestions[0].question} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2 text-[11px]">
                              {(['A', 'B', 'C', 'D'] as const).map(letter => {
                                const opt = simulatedVariants[previewTab].multipleChoiceQuestions[0].options[letter];
                                const origLetter = simulatedVariants[previewTab].multipleChoiceQuestions[0].optionMap[letter];
                                return (
                                  <div key={letter} className="bg-white p-2 rounded-lg border border-slate-200 flex items-center gap-1.5">
                                    <span className="font-bold text-indigo-700">{letter}.</span>
                                    <span className="flex-1 min-w-0 break-words"><MathText text={opt} isOption /></span>
                                    <span className="text-[9px] text-slate-400 font-mono flex-shrink-0">(gốc: {origLetter})</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <p className="text-[10px] text-emerald-700 font-medium italic">
                          ✓ Học sinh khác quét mã sẽ nhận câu hỏi số 1 khác và các phương án A, B, C, D được đảo vị trí ngẫu nhiên!
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* QR Code Section */}
          <div className="text-center flex flex-col items-center">
            <div className="p-3.5 bg-white border-2 border-dashed border-sky-400 rounded-3xl shadow-sm hover:shadow-md transition">
              {qrDataUrl ? (
                <img 
                  src={qrDataUrl} 
                  alt={`Mã QR bài thi ${exam.id}`} 
                  className="w-52 h-52 sm:w-56 sm:h-56 rounded-2xl" 
                />
              ) : (
                <div className="w-52 h-52 sm:w-56 sm:h-56 bg-slate-100 flex items-center justify-center text-slate-400 text-xs animate-pulse rounded-2xl">
                  Đang tạo mã QR...
                </div>
              )}
            </div>

            <p className="text-xs text-slate-700 mt-3 flex items-center justify-center gap-1.5 font-medium">
              <Smartphone className="h-4 w-4 text-sky-600 flex-shrink-0" />
              <span>Học sinh mở <strong>Camera</strong> hoặc <strong>Zalo</strong> quét mã là vào thi ngay</span>
            </p>
          </div>

          {/* Anti-Rate-Limit Support & Guide */}
          <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-3.5 text-xs text-amber-950 space-y-2 shadow-2xs">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-amber-900 leading-snug">
                  Khắc phục nếu học sinh quét mã báo lỗi <span className="underline decoration-amber-500 font-extrabold">"Rate exceeded"</span>:
                </p>
                <div className="text-[11px] text-amber-900 mt-1.5 space-y-1 leading-relaxed">
                  <p>
                    • <strong>Cách 1 (Nhanh nhất):</strong> Học sinh chỉ cần mở trang web và bấm <strong>"Phòng thi học sinh"</strong> rồi nhập mã phòng thi: <span className="font-mono font-black text-amber-950 bg-amber-200/90 px-2 py-0.5 rounded text-xs border border-amber-400">{exam.id}</span>
                  </p>
                  <p>
                    • <strong>Cách 2:</strong> Chọn tab <strong>"Link trực tiếp"</strong> bên dưới để tạo lại mã QR không qua proxy trung gian.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Domain Selector & Share Link */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-sky-600" />
                Đường link bài thi:
              </label>

              {/* Mode switch pills */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px]">
                <button
                  type="button"
                  onClick={() => setUrlMode('current')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    urlMode === 'current'
                      ? 'bg-sky-600 text-white shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Link chạy trực tiếp, tốc độ cao nhất, không bị lỗi Rate Exceeded"
                >
                  ⚡ Link trực tiếp (Khuyên dùng)
                </button>
                <button
                  type="button"
                  onClick={() => setUrlMode('public')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    urlMode === 'public'
                      ? 'bg-sky-600 text-white shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Link preview Cloud Run công khai"
                >
                  🌐 Link Cloud Run
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={examUrl}
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 select-all focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                onClick={handleCopyLink}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition flex-shrink-0 shadow-sm ${
                  copiedLink
                    ? 'bg-emerald-600 text-white'
                    : 'bg-sky-600 text-white hover:bg-sky-700'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4" /> Đã chép!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> Sao chép link
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-emerald-700 font-medium mt-1.5 flex items-center gap-1">
              <Info className="h-3 w-3 text-emerald-600 flex-shrink-0" />
              <span>Link đã tích hợp sẵn mã bài thi, học sinh mở link là vào làm bài ngay lập tức.</span>
            </p>
          </div>

          {/* Direct Taking Guide */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-600 space-y-1.5">
            <p className="font-bold text-slate-800 text-[11px] uppercase tracking-wide">Hướng dẫn học sinh:</p>
            <div className="space-y-1 pl-1">
              <p>• <strong>Bước 1:</strong> Mở Camera điện thoại hoặc Zalo quét mã QR ở trên (hoặc bấm vào link).</p>
              <p>• <strong>Bước 2:</strong> Nhập họ tên & lớp rồi bấm <strong>"Bắt đầu làm bài"</strong>.</p>
              <p>• <strong>Bước 3:</strong> Trả lời các câu hỏi và bấm <strong>"Nộp bài"</strong> để xem điểm số tức thì.</p>
            </div>
          </div>

          {/* Primary Action: View live submissions / results */}
          {onOpenResults && (
            <button
              onClick={() => {
                onClose();
                onOpenResults(exam.id);
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-md shadow-emerald-600/20"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Xem kết quả làm bài của học sinh (Trang kết quả)</span>
            </button>
          )}

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={handleDownloadQR}
              className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <QrCode className="h-4 w-4 text-slate-500" />
              Tải ảnh mã QR về máy
            </button>

            {onOpenAsStudent && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAsStudent(exam.id);
                }}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Eye className="h-4 w-4 text-sky-400" />
                Mở làm thử ngay (HS)
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareExamModal;
