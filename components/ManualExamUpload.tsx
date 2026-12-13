import React, { useState, useRef } from 'react';
import { Test } from '../types';
import { 
  UploadCloud, 
  FileText, 
  FileCheck, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  X, 
  HelpCircle,
  FileSpreadsheet,
  Check,
  Smartphone,
  Share2,
  Shuffle,
  Save
} from 'lucide-react';

interface Props {
  onTestCreated: (test: Test) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  onPublishExam?: (test: Test) => void;
  isPublishing?: boolean;
  currentTest?: Test | null;
  onSaveExam?: (test: Test) => void;
  isSavingExam?: boolean;
  onGoToShuffle?: () => void;
}

export const ManualExamUpload: React.FC<Props> = ({ 
  onTestCreated, 
  isLoading, 
  setIsLoading,
  onPublishExam,
  isPublishing = false,
  currentTest = null,
  onSaveExam,
  isSavingExam = false,
  onGoToShuffle
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [examTitle, setExamTitle] = useState<string>('');
  const [duration, setDuration] = useState<number>(45);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const [parsingStep, setParsingStep] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanFileNameToTitle = (filename: string): string => {
    // Remove extension
    const base = filename.replace(/\.[^/.]+$/, '');
    // Replace underscores, dashes with space
    const cleaned = base.replace(/[_-]+/g, ' ').trim();
    // Capitalize first letter
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const handleFileSelection = (selectedFile: File) => {
    setError(null);
    setSuccessInfo(null);

    const validExtensions = ['.docx', '.doc', '.pdf'];
    const lowerName = selectedFile.name.toLowerCase();
    const hasValidExt = validExtensions.some(ext => lowerName.endsWith(ext));

    if (!hasValidExt) {
      setError('Hệ thống chỉ hỗ trợ file đề thi định dạng .docx hoặc .pdf');
      return;
    }

    if (selectedFile.size > 25 * 1024 * 1024) {
      setError('Kích thước file không được vượt quá 25MB.');
      return;
    }

    setFile(selectedFile);
    if (!examTitle.trim()) {
      setExamTitle(cleanFileNameToTitle(selectedFile.name));
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const handleClearFile = () => {
    setFile(null);
    setError(null);
    setSuccessInfo(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const parseFileInternal = async (): Promise<Test | null> => {
    if (!file) {
      setError('Vui lòng chọn hoặc kéo thả tệp .pdf hoặc .docx vào ô tải lên.');
      return null;
    }

    setIsLoading(true);
    setError(null);
    setSuccessInfo(null);
    setParsingStep('Đang đọc dữ liệu tệp tin...');

    try {
      // Convert file to Base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const res = reader.result as string;
          // Extract pure base64 (after comma)
          const base64Data = res.includes(',') ? res.split(',')[1] : res;
          resolve(base64Data);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);

      const fileBase64 = await base64Promise;

      setParsingStep('Đang nhận diện phương án gạch chân và tô màu...');

      const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

      const response = await fetch('/api/parse-manual-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64,
          fileName: file.name,
          mimeType,
          title: examTitle.trim() || cleanFileNameToTitle(file.name),
          duration: Number(duration) || 45,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Lỗi máy chủ (${response.status}) khi phân tích đề.`);
      }

      setParsingStep('Đang hoàn tất cấu trúc đề kiểm tra...');
      const testData: Test = await response.json();

      const mcCount = testData.multipleChoiceQuestions?.length || 0;
      const tfCount = testData.trueFalseQuestions?.length || 0;
      const essayCount = testData.essayQuestions?.length || 0;

      if (mcCount === 0 && tfCount === 0 && essayCount === 0) {
        throw new Error('Không bóc tách được câu hỏi nào từ file. Vui lòng kiểm tra lại định dạng đề thi.');
      }

      setSuccessInfo(`Đã bóc tách thành công ${mcCount} câu trắc nghiệm, ${tfCount} câu Đúng/Sai, ${essayCount} câu tự luận!`);
      
      const finalTitle = examTitle.trim() || cleanFileNameToTitle(file.name);
      testData.title = finalTitle || testData.title || 'ĐỀ KIỂM TRA TIN HỌC';
      testData.isManualUpload = true;
      
      // Update global test state in App
      onTestCreated(testData);
      return testData;
    } catch (err: any) {
      console.error('Parse manual test error:', err);
      setError(err.message || 'Không thể xử lý file đề thi này. Vui lòng thử lại.');
      return null;
    } finally {
      setIsLoading(false);
      setParsingStep('');
    }
  };

  const handleUploadAndParse = async (e: React.FormEvent) => {
    e.preventDefault();
    await parseFileInternal();
  };

  // Gửi đề để học sinh làm bài online trực tiếp
  const handleUploadAndPublishOnline = async () => {
    if (currentTest && !file && onPublishExam) {
      onPublishExam(currentTest);
      return;
    }
    const created = await parseFileInternal();
    if (created && onPublishExam) {
      onPublishExam(created);
    }
  };

  const isPdf = file?.name.toLowerCase().endsWith('.pdf');
  const isDocx = file?.name.toLowerCase().endsWith('.docx') || file?.name.toLowerCase().endsWith('.doc');

  return (
    <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-200">
      <div className="flex items-center space-x-3 mb-4">
        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
          <UploadCloud className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-800">Tải đề có sẵn (Thủ công)</h2>
          <p className="text-xs text-slate-500">Bóc tách đề thi từ file .pdf hoặc .docx</p>
        </div>
      </div>

      {/* Quy ước nhận diện đáp án chuẩn */}
      <div className="mb-5 p-3.5 bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 rounded-xl text-xs text-slate-700 space-y-2">
        <div className="flex items-center gap-1.5 font-bold text-sky-900">
          <HelpCircle className="w-4 h-4 text-sky-600 flex-shrink-0" />
          <span>Quy ước nhận diện đáp án trong file:</span>
        </div>
        <ul className="space-y-1 pl-4 list-disc text-slate-600 leading-relaxed text-[11px]">
          <li>
            <strong className="text-slate-800">Định dạng file:</strong> Hỗ trợ tệp <span className="font-mono text-indigo-700 font-bold">.docx</span> (Word) và <span className="font-mono text-rose-700 font-bold">.pdf</span>.
          </li>
          <li>
            <strong className="text-slate-800">Đáp án trắc nghiệm:</strong> Hệ thống tự động nhận diện phương án đúng qua chữ được <span className="underline font-bold text-indigo-700">gạch chân</span> hoặc <span className="bg-yellow-200 text-amber-900 px-1 py-0.2 rounded font-bold">tô màu</span> (chữ màu đỏ, highlight màu vàng/xanh...).
          </li>
          <li>
            <strong className="text-emerald-800">Nhận diện hình ảnh:</strong> Tự động phân định chính xác hình ảnh thuộc <strong>đề bài</strong> (sơ đồ, đồ thị) hay là <strong>phương án trả lời (A, B, C, D)</strong>, đảm bảo câu hỏi và đáp án luôn đồng nhất 100%.
          </li>
          <li>
            <strong className="text-slate-800">Phân loại câu hỏi:</strong> Tự động bóc tách Trắc nghiệm (A, B, C, D), Đúng/Sai (tình huống và 4 nhận định), và Tự luận.
          </li>
        </ul>
      </div>

      <form onSubmit={handleUploadAndParse} className="space-y-4">
        {/* Step 1: Drag and Drop Zone */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            1. Chọn tệp đề thi (.pdf / .docx) <span className="text-red-500">*</span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,.doc,.pdf"
            onChange={handleFileChange}
            className="hidden"
            id="manual-file-input"
          />

          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/70 scale-[0.99]'
                  : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center mx-auto mb-3 shadow-xs text-indigo-600">
                <UploadCloud className="w-6 h-6 animate-pulse" />
              </div>
              <p className="text-xs font-bold text-slate-800">
                Kéo thả file vào đây hoặc <span className="text-indigo-600 underline">bấm để chọn</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Hỗ trợ tệp Microsoft Word (.docx) hoặc Adobe PDF (.pdf) tối đa 25MB
              </p>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className={`p-2.5 rounded-xl flex-shrink-0 text-white font-bold text-xs flex items-center justify-center ${
                  isPdf ? 'bg-rose-500' : 'bg-blue-600'
                }`}>
                  {isPdf ? 'PDF' : 'DOCX'}
                </div>
                <div className="truncate text-left">
                  <p className="text-xs font-bold text-slate-800 truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • Sẵn sàng phân tích
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearFile}
                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                title="Bỏ chọn file này"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Step 2: Exam Title (Tên đề kiểm tra) */}
        <div className="bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/50 border border-indigo-200 rounded-xl p-3.5">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="examTitle" className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>2. Đặt tên đề kiểm tra:</span>
            </label>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Tự động lấy tên file nếu để trống</span>
          </div>
          <input
            id="examTitle"
            type="text"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            placeholder="Ví dụ: ĐỀ KIỂM TRA GIỮA KỲ I - MÔN TIN HỌC"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition shadow-2xs"
          />
          {/* Quick title suggestions */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-[10px] text-slate-400 font-medium">Gợi ý nhanh:</span>
            {[
              'Đề thi thử TN THPT Tin học',
              'Kiểm tra 15 phút Tin học',
              'Kiểm tra giữa kì 1 Tin học',
              'Kiểm tra cuối kì 1 Tin học',
              'Kiểm tra giữa kì 2 Tin học',
              'Kiểm tra cuối kì 2 Tin học',
            ].map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => setExamTitle(sug)}
                className={`text-[10px] px-2 py-0.5 rounded-md border transition font-medium shadow-2xs active:scale-95 ${
                  examTitle === sug
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white border-slate-200 hover:border-indigo-400 hover:text-indigo-600 text-slate-600'
                }`}
              >
                + {sug}
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div>
          <label htmlFor="duration" className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>3. Thời gian làm bài (phút)</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[15, 45, 50, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDuration(mins)}
                className={`py-2 rounded-xl text-xs font-bold transition border ${
                  duration === mins
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {mins} phút
              </button>
            ))}
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Success message */}
        {successInfo && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span className="leading-relaxed font-medium">{successInfo}</span>
          </div>
        )}

        {/* Active Exam Card if already loaded */}
        {currentTest && (
          <div className="p-3.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-300 rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Đề thi đã sẵn sàng:</span>
              </span>
              <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-extrabold px-2 py-0.5 rounded-full">
                {currentTest.duration} phút
              </span>
            </div>
            <p className="text-xs font-bold text-slate-800 line-clamp-2">
              {currentTest.title}
            </p>
            <div className="text-[11px] text-slate-500 flex items-center gap-2">
              <span>{currentTest.multipleChoiceQuestions?.length || 0} câu TN</span>
              {Boolean(currentTest.trueFalseQuestions?.length) && (
                <>
                  <span>•</span>
                  <span>{currentTest.trueFalseQuestions.length} câu Đ/S</span>
                </>
              )}
              {Boolean(currentTest.essayQuestions?.length) && (
                <>
                  <span>•</span>
                  <span>{currentTest.essayQuestions.length} câu TL</span>
                </>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onSaveExam && onSaveExam(currentTest)}
                disabled={isSavingExam}
                className="py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
                title="Lưu đề thi này vào kho đề của tài khoản"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu đề</span>
              </button>
              {onGoToShuffle && (
                <button
                  type="button"
                  onClick={onGoToShuffle}
                  className="py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                  title="Chuyển sang thẻ Trộn đề để xuất nhiều mã đề thi kèm ma trận đáp án"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Trộn mã đề</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onPublishExam && onPublishExam(currentTest)}
                disabled={isPublishing}
                className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
                title="Tạo link và mã QR làm bài online cho học sinh"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Thi online</span>
              </button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          {/* NÚT CHỨC NĂNG CHÍNH: Gửi đề để học sinh làm bài online */}
          <button
            type="button"
            onClick={handleUploadAndPublishOnline}
            disabled={(!file && !currentTest) || isLoading || isPublishing}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-black rounded-xl shadow-lg shadow-emerald-600/30 transition-all transform hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 text-xs"
            title="Tải lên tệp đề thi và tự động tạo mã QR / Link làm bài cho học sinh"
          >
            {isPublishing ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Đang tạo phòng thi online...</span>
              </>
            ) : isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{parsingStep || 'Đang bóc tách đề thi...'}</span>
              </>
            ) : (
              <>
                <Smartphone className="w-4 h-4" />
                <span>Gửi đề để học sinh làm bài online</span>
              </>
            )}
          </button>

          {/* Phân tích & Xem trước đề kiểm tra */}
          <button
            type="submit"
            disabled={!file || isLoading || isPublishing}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition flex items-center justify-center gap-2 text-xs border border-slate-200 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Phân tích & Xem trước đề kiểm tra</span>
          </button>
        </div>

        {/* Enhanced guidance note for Informatics exams */}
        <div className="p-3.5 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/70 border border-indigo-200 rounded-2xl text-[11px] text-slate-600 leading-relaxed space-y-1.5 shadow-2xs">
          <div className="font-bold text-indigo-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Hỗ trợ chuẩn đề Tin học THPT (GDPT 2018):</span>
          </div>
          <p>
            • <strong>Đề thi Tin học:</strong> Hỗ trợ đầy đủ cấu trúc TN THPT (24 câu trắc nghiệm + 4 câu Đúng/Sai) và đề kiểm tra định kỳ (Trắc nghiệm, Đúng/Sai, Tự luận).
          </p>
          <p>
            • <strong>Bảng đáp án tham khảo:</strong> Tự động nhận diện và đối chiếu bảng đáp án ở cuối đề thi (1. C | 2. D...) hoặc các phương án được gạch chân/tô màu.
          </p>
          <p>
            • <strong>Trộn đề an toàn:</strong> Bảo toàn hình ảnh, công thức và cấu trúc câu hỏi Đúng/Sai khi chuyển sang thẻ "Trộn đề" để xuất nhiều mã đề.
          </p>
        </div>
      </form>
    </div>
  );
};
