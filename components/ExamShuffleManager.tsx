import React, { useState, useEffect, useMemo } from 'react';
import { Test } from '../types';
import { 
  TeacherExamVariant, 
  createTeacherShuffledVariants, 
  cleanOptionText,
  ShuffleOptions,
  buildMasterQuestionMapping,
  buildMasterTFMapping,
  buildGradingSheetRows,
  convertTestMathToImages,
  containsMathFormula
} from '../utils/examShuffle';
import { QuestionImageViewer } from './QuestionImageViewer';
import { 
  printShuffledExamVariant, 
  printAllShuffledVariants, 
  printAnswerKeyMatrix 
} from '../utils/shuffledExamPrint';
import {
  generateDocx,
  generateVariantDocx,
  generateCombinedAllVariantsDocx,
  generateAnswerKeyMatrixDocx
} from '../utils/docxGenerator';
import {
  getExamOfficialMeta,
  computeExamSectionPoints,
  formatPointsVi,
  getOptionLayoutColumns,
} from '../utils/examFormatHelpers';
import FileSaver from 'file-saver';
import { SAMPLE_INFORMATICS_TEST } from '../data/sampleExam';
import { MathText } from './MathText';
import {
  Shuffle,
  Sparkles,
  Printer,
  FileText,
  CheckCircle2,
  Table as TableIcon,
  Eye,
  EyeOff,
  Copy,
  Layers,
  ArrowRight,
  BookOpen,
  Smartphone,
  Info,
  Check,
  AlertTriangle,
  RotateCcw,
  UploadCloud,
  FileSpreadsheet,
  Download,
  ChevronDown,
  Save,
  BookmarkCheck
} from 'lucide-react';
import { examApi } from '../services/examApi';
import { authService } from '../services/authService';

interface Props {
  test: Test | null;
  onSelectTest: (test: Test) => void;
  onBackToGenerator?: () => void;
  onGoToManualUpload?: () => void;
  onPublishExam?: (test: Test) => void;
  onSaveExam?: (test: Test, options?: { silent?: boolean; forceNew?: boolean }) => Promise<any> | void;
  isSavingExam?: boolean;
}

export const ExamShuffleManager: React.FC<Props> = ({
  test,
  onSelectTest,
  onBackToGenerator,
  onGoToManualUpload,
  onPublishExam,
  onSaveExam,
  isSavingExam = false,
}) => {
  // Settings
  const [variantCount, setVariantCount] = useState<number>(4);
  const [codePreset, setCodePreset] = useState<'10x' | '20x' | 'custom'>('10x');
  const [customCodesInput, setCustomCodesInput] = useState<string>('101, 102, 103, 104');
  
  // Shuffle toggles
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [shuffleTFQuestions, setShuffleTFQuestions] = useState<boolean>(true);
  const [shuffleTFStatements, setShuffleTFStatements] = useState<boolean>(true);
  const [shuffleEssay, setShuffleEssay] = useState<boolean>(false);
  const [convertMathToImages, setConvertMathToImages] = useState<boolean>(true);

  // Tự động nhận diện xem bài thi có chứa công thức toán hay không
  const hasMathContent = useMemo(() => {
    if (!test) return false;
    const hasInMC = (test.multipleChoiceQuestions || []).some(
      q => containsMathFormula(q.question) ||
           containsMathFormula(q.options?.A || '') ||
           containsMathFormula(q.options?.B || '') ||
           containsMathFormula(q.options?.C || '') ||
           containsMathFormula(q.options?.D || '')
    );
    const hasInTF = (test.trueFalseQuestions || []).some(
      q => containsMathFormula(q.scenario) || (q.statements || []).some(s => containsMathFormula(s.statement))
    );
    const hasInEssay = (test.essayQuestions || []).some(
      q => containsMathFormula(q.question) || containsMathFormula(q.suggestedAnswer)
    );
    return hasInMC || hasInTF || hasInEssay;
  }, [test]);

  useEffect(() => {
    if (hasMathContent) {
      setConvertMathToImages(true);
    }
  }, [hasMathContent]);

  // Results & UI
  const [variants, setVariants] = useState<TeacherExamVariant[]>([]);
  const [activeTab, setActiveTab] = useState<string>('matrix'); // 'matrix' or variantCode
  const [matrixSubView, setMatrixSubView] = useState<'master_mapping' | 'grading_key'>('master_mapping');
  const [showAnswers, setShowAnswers] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copiedMatrix, setCopiedMatrix] = useState<boolean>(false);
  const [showWordDownloadMenu, setShowWordDownloadMenu] = useState<boolean>(false);

  // Trạng thái lưu trữ bài thi vào kho đề
  const [savedExamsMap, setSavedExamsMap] = useState<Record<string, string>>({});
  const [isSavingLocal, setIsSavingLocal] = useState<boolean>(false);
  const [saveExamTitleInput, setSaveExamTitleInput] = useState<string>(test?.title || '');

  useEffect(() => {
    if (test?.title) {
      setSaveExamTitleInput(test.title);
    }
  }, [test?.title]);

  const effectiveIsSaving = isSavingExam || isSavingLocal;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleConvertMasterExamMathToImages = () => {
    if (!test) return;
    const converted = convertTestMathToImages(test);
    onSelectTest(converted);
    showToast('Đã chuyển đổi thành công toàn bộ công thức toán trong đề và các phương án sang dạng hình ảnh!');
  };

  // Mảng đối chiếu câu hỏi theo đề gốc (Bảo đảm tính nhất quán câu hỏi - đáp án tuyệt đối)
  const masterMappingRows = useMemo(() => {
    if (!test || variants.length === 0) return [];
    return buildMasterQuestionMapping(variants, test);
  }, [variants, test]);

  const masterTFMappingRows = useMemo(() => {
    if (!test || variants.length === 0) return [];
    return buildMasterTFMapping(variants, test);
  }, [variants, test]);

  // Mảng phiếu đáp án chấm thi nhanh theo bài làm học sinh
  const gradingSheetRows = useMemo(() => {
    if (variants.length === 0) return [];
    return buildGradingSheetRows(variants);
  }, [variants]);

  // Compute variant codes based on count and preset
  const targetCodes = useMemo(() => {
    if (codePreset === 'custom') {
      const parsed = customCodesInput
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(Boolean);
      return parsed.length > 0 ? parsed : ['101', '102', '103', '104'];
    }

    const startNum = codePreset === '20x' ? 201 : 101;
    const codes: string[] = [];
    for (let i = 0; i < variantCount; i++) {
      codes.push(String(startNum + i));
    }
    return codes;
  }, [variantCount, codePreset, customCodesInput]);

  // Execute shuffle
  const handleGenerateVariants = () => {
    if (!test) return;

    const options: ShuffleOptions = {
      shuffleQuestions,
      shuffleOptions,
      shuffleTFQuestions,
      shuffleTFStatements,
      shuffleEssay,
      convertMathToImages,
    };

    const newVariants = createTeacherShuffledVariants(test, targetCodes, options);
    setVariants(newVariants);
    showToast(`Đã trộn thành công ${newVariants.length} mã đề độc lập! Các công thức toán đã được chuyển thành ảnh để bảo toàn tuyệt đối.`);
  };

  // 1. Lưu đề thi gốc vào kho đề
  const handleSaveMasterExam = async () => {
    if (!test) return;
    setIsSavingLocal(true);
    try {
      const finalTitle = saveExamTitleInput.trim() || test.title;
      const targetTest: Test = {
        ...test,
        title: finalTitle,
      };
      let savedId = '';
      if (onSaveExam) {
        const res: any = await onSaveExam(targetTest, { silent: true, forceNew: false });
        savedId = res?.id || 'SAVED';
      } else {
        const saved = await examApi.publishExam(targetTest, true, true, true, true, 3, authService.getCurrentUser());
        savedId = saved.id;
      }
      setSavedExamsMap(prev => ({ ...prev, master: savedId }));
      showToast(`Đã lưu Đề thi gốc "${finalTitle}" vào kho đề thành công! (Mã: ${savedId})`);
    } catch (e: any) {
      alert('Lỗi khi lưu đề thi: ' + (e?.message || 'Vui lòng thử lại.'));
    } finally {
      setIsSavingLocal(false);
    }
  };

  // 2. Lưu riêng 1 mã đề vào kho đề
  const handleSaveVariantExam = async (variant: TeacherExamVariant) => {
    if (!test) return;
    setIsSavingLocal(true);
    try {
      const baseTitle = saveExamTitleInput.trim() || test.title;
      const variantTitle = `${baseTitle} - Mã đề ${variant.variantCode}`;
      const variantTest: Test = {
        ...variant.test,
        title: variantTitle,
      };
      let savedId = '';
      if (onSaveExam) {
        const res: any = await onSaveExam(variantTest, { silent: true, forceNew: true });
        savedId = res?.id || 'SAVED';
      } else {
        const saved = await examApi.publishExam(variantTest, true, true, true, true, 3, authService.getCurrentUser());
        savedId = saved.id;
      }
      setSavedExamsMap(prev => ({ ...prev, [variant.variantCode]: savedId }));
      showToast(`Đã lưu Mã đề ${variant.variantCode} vào kho đề thành công! (Mã: ${savedId})`);
    } catch (e: any) {
      alert('Lỗi khi lưu mã đề: ' + (e?.message || 'Vui lòng thử lại.'));
    } finally {
      setIsSavingLocal(false);
    }
  };

  // 3. Lưu trọn bộ tất cả các mã đề vào kho đề
  const handleSaveAllVariantsBatch = async () => {
    if (!test || variants.length === 0) return;
    setIsSavingLocal(true);
    try {
      const baseTitle = saveExamTitleInput.trim() || test.title;
      const newSavedMap = { ...savedExamsMap };

      // Lưu đề gốc nếu chưa lưu
      if (!newSavedMap.master) {
        const targetTest: Test = { ...test, title: baseTitle };
        if (onSaveExam) {
          const res: any = await onSaveExam(targetTest, { silent: true, forceNew: false });
          newSavedMap.master = res?.id || 'SAVED';
        } else {
          const saved = await examApi.publishExam(targetTest, true, true, true, true, 3, authService.getCurrentUser());
          newSavedMap.master = saved.id;
        }
      }

      // Lưu lần lượt từng mã đề
      for (const v of variants) {
        if (!newSavedMap[v.variantCode]) {
          const vTest: Test = {
            ...v.test,
            title: `${baseTitle} - Mã đề ${v.variantCode}`,
          };
          if (onSaveExam) {
            const res: any = await onSaveExam(vTest, { silent: true, forceNew: true });
            newSavedMap[v.variantCode] = res?.id || 'SAVED';
          } else {
            const saved = await examApi.publishExam(vTest, true, true, true, true, 3, authService.getCurrentUser());
            newSavedMap[v.variantCode] = saved.id;
          }
          await new Promise(r => setTimeout(r, 150));
        }
      }

      setSavedExamsMap(newSavedMap);
      showToast(`Đã lưu trọn bộ ${variants.length} mã đề và đề gốc vào kho đề!`);
    } catch (e: any) {
      alert('Lỗi khi lưu các mã đề: ' + (e?.message || 'Vui lòng thử lại.'));
    } finally {
      setIsSavingLocal(false);
    }
  };

  // Automatically generate variants when test is first provided or changes
  useEffect(() => {
    if (test) {
      const options: ShuffleOptions = {
        shuffleQuestions,
        shuffleOptions,
        shuffleTFQuestions,
        shuffleTFStatements,
        shuffleEssay,
      };
      const initialVariants = createTeacherShuffledVariants(test, targetCodes, options);
      setVariants(initialVariants);
    }
  }, [test]);

  // 1. Tải 1 file Word gộp trọn bộ tất cả các mã đề (ngắt trang A4 cho từng đề + Bảng ma trận đáp án ở cuối)
  const handleDownloadAllCombinedDocx = async () => {
    if (variants.length === 0) return;
    setIsExporting(true);
    setShowWordDownloadMenu(false);
    try {
      const blob = await generateCombinedAllVariantsDocx(variants, {
        schoolName: 'TRƯỜNG THPT TỊNH BIÊN',
        masterTitle: test?.title || 'ĐỀ KIỂM TRA ĐỊNH KỲ',
      });
      const filename = `Tron_bo_${variants.length}_MaDe_${test?.title?.replace(/\s+/g, '_') || 'De_thi'}.docx`;
      FileSaver.saveAs(blob, filename);
      showToast(`Đã tải file Word trọn bộ ${variants.length} mã đề (kèm Bảng đáp án)!`);
    } catch (e) {
      console.error(e);
      alert('Có lỗi xảy ra khi xuất file Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // 2. Tải riêng từng file Word cho mỗi mã đề (Tải hàng loạt từng file riêng biệt)
  const handleDownloadAllSeparateDocx = async () => {
    if (variants.length === 0) return;
    setIsExporting(true);
    setShowWordDownloadMenu(false);
    try {
      showToast(`Bắt đầu tải ${variants.length} file Word mã đề...`);
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const blob = await generateVariantDocx(v, { schoolName: 'TRƯỜNG THPT TỊNH BIÊN', includeAnswers: false });
        const filename = `De_thi_${test?.title?.replace(/\s+/g, '_') || 'De_thi'}_MaDe_${v.variantCode}.docx`;
        FileSaver.saveAs(blob, filename);
        await new Promise(r => setTimeout(r, 350));
      }
      showToast(`Đã tải hoàn tất ${variants.length} file Word mã đề!`);
    } catch (e) {
      console.error(e);
      alert('Có lỗi xảy ra khi xuất file Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // 3. Tải file Word mã đề cụ thể
  const handleExportVariantDocx = async (variant: TeacherExamVariant, includeAnswers = false) => {
    setIsExporting(true);
    setShowWordDownloadMenu(false);
    try {
      const blob = await generateVariantDocx(variant, {
        schoolName: 'TRƯỜNG THPT TỊNH BIÊN',
        includeAnswers,
      });
      const filename = `De_thi_${test?.title?.replace(/\s+/g, '_') || 'De_thi'}_MaDe_${variant.variantCode}.docx`;
      FileSaver.saveAs(blob, filename);
      showToast(`Đã tải file Word cho Mã đề ${variant.variantCode}`);
    } catch (e) {
      console.error(e);
      alert('Có lỗi xảy ra khi xuất file Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // 4. Tải file Word Bảng ma trận đáp án
  const handleExportMatrixDocx = async () => {
    if (variants.length === 0) return;
    setIsExporting(true);
    setShowWordDownloadMenu(false);
    try {
      const blob = await generateAnswerKeyMatrixDocx(variants, test?.title || 'ĐỀ KIỂM TRA ĐỊNH KỲ');
      const filename = `Bang_dap_an_MaTran_${variants.length}_MaDe.docx`;
      FileSaver.saveAs(blob, filename);
      showToast('Đã tải file Word Bảng ma trận đáp án!');
    } catch (e) {
      console.error(e);
      alert('Có lỗi xảy ra khi xuất file Word.');
    } finally {
      setIsExporting(false);
    }
  };

  // Copy Matrix to Clipboard
  const handleCopyMatrix = () => {
    if (variants.length === 0) return;
    let text = '';
    if (matrixSubView === 'master_mapping') {
      text = `BẢNG ĐỐI CHIẾU CÂU HỎI THEO ĐỀ GỐC (ĐỒNG NHẤT 100% CÂU HỎI & ĐÁP ÁN)\n`;
      if (masterMappingRows.length > 0) {
        text += `PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN\n`;
        text += `Câu gốc\tNội dung câu hỏi\tPhương án đúng chuẩn\t` + variants.map(v => `Mã ${v.variantCode}`).join('\t') + `\tTrạng thái\n`;
        masterMappingRows.forEach(row => {
          const placements = row.variantPlacements.map(p => `Câu ${p.newQNum} (${p.answerLetter})`).join('\t');
          const rowOk = row.variantPlacements.every(p => p.isConsistent);
          text += `Câu ${row.originalQNum}\t${row.questionText}\t${cleanOptionText(row.correctOptionText)}\t${placements}\t${rowOk ? 'Khớp 100%' : 'Cần kiểm tra'}\n`;
        });
      }
      if (masterTFMappingRows.length > 0) {
        text += `\nPHẦN II: TRẮC NGHIỆM ĐÚNG / SAI\n`;
        text += `Câu gốc\tTình huống & Đáp án gốc\t` + variants.map(v => `Mã ${v.variantCode}`).join('\t') + `\tTrạng thái\n`;
        masterTFMappingRows.forEach(row => {
          const origAns = row.originalStatements.map(s => `${s.originalLetter}:${s.answer ? 'Đ' : 'S'}`).join(' ');
          const placements = row.variantPlacements
            .map(vp => `Câu ${vp.newQNum} (${vp.statements.map(s => `${s.char}(${s.originalChar}):${s.answer ? 'Đ' : 'S'}`).join(', ')})`)
            .join('\t');
          const rowOk = row.variantPlacements.every(vp => vp.isConsistent);
          text += `Câu ${row.originalQNum}\t${origAns}\t${placements}\t${rowOk ? 'Khớp 100%' : 'Cần kiểm tra'}\n`;
        });
      }
    } else {
      text = `PHIẾU ĐÁP ÁN CHẤM THI (${variants.map(v => `Mã ${v.variantCode}`).join(' | ')})\n\n`;
      if (gradingSheetRows.length > 0) {
        text += `PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN\n`;
        text += `Câu\t` + variants.map(v => `Mã ${v.variantCode}`).join('\t') + '\n';
        gradingSheetRows.forEach(row => {
          text += `Câu ${row.qNum}\t` + row.variantAnswers.map(a => a.answer).join('\t') + '\n';
        });
      }
      if (tfCount > 0) {
        text += `\nPHẦN II: TRẮC NGHIỆM ĐÚNG / SAI\n`;
        text += `Câu\t` + variants.map(v => `Mã ${v.variantCode}`).join('\t') + '\n';
        for (let t = 0; t < tfCount; t++) {
          const vals = variants.map(v => {
            const st = v.test.trueFalseQuestions[t]?.statements || [];
            return st.map((s, idx) => `${String.fromCharCode(97 + idx)}:${s.answer ? 'Đ' : 'S'}`).join('; ');
          });
          text += `Câu ${t + 1}\t` + vals.join('\t') + '\n';
        }
      }
    }

    navigator.clipboard.writeText(text).then(() => {
      setCopiedMatrix(true);
      showToast('Đã sao chép bảng đối chiếu vào bộ nhớ tạm!');
      setTimeout(() => setCopiedMatrix(false), 2500);
    });
  };

  // Empty state: no test loaded
  if (!test) {
    return (
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-200">
        <div className="max-w-2xl mx-auto text-center py-6">
          <div className="w-20 h-20 bg-gradient-to-tr from-purple-500 to-indigo-600 text-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
            <Shuffle className="w-10 h-10" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-3">
            Trộn đề thi & Xuất nhiều mã đề tự động
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-8">
            Chức năng đảo ngẫu nhiên thứ tự câu hỏi và 4 phương án A, B, C, D thành nhiều mã đề khác nhau (101, 102, 103, 104...). 
            <strong> Cam kết sự nhất quán giữa câu hỏi và đáp án chính xác tuyệt đối 100%</strong>, kèm Bảng ma trận đáp án tổng hợp cho giáo viên.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <button
              onClick={() => onSelectTest(SAMPLE_INFORMATICS_TEST)}
              className="p-5 rounded-2xl border-2 border-purple-200 hover:border-purple-600 bg-purple-50/50 hover:bg-purple-50 transition-all text-left group shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="font-bold text-slate-900 text-sm mb-1">Đề mẫu Tin học 12</div>
              <div className="text-xs text-slate-500">12 câu trắc nghiệm + 4 câu Đúng/Sai + 2 câu Tự luận SGK</div>
            </button>

            <button
              onClick={onGoToManualUpload}
              className="p-5 rounded-2xl border-2 border-sky-200 hover:border-sky-600 bg-sky-50/50 hover:bg-sky-50 transition-all text-left group shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div className="font-bold text-slate-900 text-sm mb-1">Tải đề từ file Word/PDF</div>
              <div className="text-xs text-slate-500">Tải đề Tin học từ máy tính để đảo câu hỏi & phương án</div>
            </button>

            <button
              onClick={onBackToGenerator}
              className="p-5 rounded-2xl border-2 border-indigo-200 hover:border-indigo-600 bg-indigo-50/50 hover:bg-indigo-50 transition-all text-left group shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="font-bold text-slate-900 text-sm mb-1">Soạn đề bằng AI</div>
              <div className="text-xs text-slate-500">Tạo đề mới chuẩn ma trận GDPT 2018 theo từng bài học SGK</div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const mcCount = test.multipleChoiceQuestions?.length || 0;
  const tfCount = test.trueFalseQuestions?.length || 0;
  const essayCount = test.essayQuestions?.length || 0;
  const currentVariant = variants.find(v => v.variantCode === activeTab);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-sm font-medium animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner: Source Exam Summary & Shuffle Configuration */}
      <div className="bg-gradient-to-br from-white via-purple-50/40 to-indigo-50/40 rounded-3xl p-6 sm:p-8 shadow-xl border border-purple-100">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-purple-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-600 text-white rounded-2xl shadow-md shadow-purple-600/30">
              <Shuffle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
                  Đề gốc đang nạp
                </span>
                <span className="text-xs text-slate-500">Thời gian: {test.duration} phút</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1 leading-snug">
                {test.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
              <span>{mcCount} trắc nghiệm</span>
              {tfCount > 0 && (
                <>
                  <span className="text-slate-300">•</span>
                  <span>{tfCount} đúng/sai</span>
                </>
              )}
              {essayCount > 0 && (
                <>
                  <span className="text-slate-300">•</span>
                  <span>{essayCount} tự luận</span>
                </>
              )}
            </div>

            {hasMathContent && (
              <button
                onClick={handleConvertMasterExamMathToImages}
                className="px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition flex items-center gap-1.5 shadow-2xs"
                title="Chuyển toàn bộ các công thức trong đề thi gốc sang dạng ảnh ngay lập tức"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Chuyển công thức sang dạng ảnh</span>
              </button>
            )}

            <button
              onClick={() => onSelectTest(SAMPLE_INFORMATICS_TEST)}
              className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-purple-700 hover:bg-purple-100/60 rounded-xl transition flex items-center gap-1.5 border border-slate-200"
              title="Đổi sang đề mẫu Tin học 12"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đề mẫu Tin học</span>
            </button>
          </div>
        </div>

        {/* Configuration Form Controls */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Number of Variants */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              1. Số lượng mã đề cần tạo
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {[2, 4, 6, 8].map(count => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setVariantCount(count)}
                  className={`py-2 text-xs font-bold rounded-xl transition border ${
                    variantCount === count && codePreset !== 'custom'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  {count} đề
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Hoặc tùy chỉnh:</span>
              <input
                type="number"
                min="1"
                max="20"
                value={variantCount}
                onChange={e => setVariantCount(Math.max(1, Math.min(20, parseInt(e.target.value) || 1)))}
                className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center"
              />
              <span className="text-xs text-slate-500">mã đề</span>
            </div>
          </div>

          {/* Column 2: Code Prefix Scheme */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              2. Quy tắc đánh mã đề
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCodePreset('10x')}
                className={`py-2 px-2 text-xs font-bold rounded-xl transition border text-center ${
                  codePreset === '10x'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                101, 102...
              </button>
              <button
                type="button"
                onClick={() => setCodePreset('20x')}
                className={`py-2 px-2 text-xs font-bold rounded-xl transition border text-center ${
                  codePreset === '20x'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                201, 202...
              </button>
              <button
                type="button"
                onClick={() => setCodePreset('custom')}
                className={`py-2 px-2 text-xs font-bold rounded-xl transition border text-center ${
                  codePreset === 'custom'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                Tùy chỉnh
              </button>
            </div>

            {codePreset === 'custom' && (
              <input
                type="text"
                placeholder="Ví dụ: 101, 103, 105, 107"
                value={customCodesInput}
                onChange={e => setCustomCodesInput(e.target.value)}
                className="mt-2 w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
              />
            )}
          </div>

          {/* Column 3: Detailed Shuffle Toggles */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              3. Tùy chọn xáo trộn
            </label>
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-800">1. Trắc nghiệm nhiều lựa chọn</div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={e => setShuffleQuestions(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
                  />
                  <span>Trộn thứ tự câu hỏi</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={e => setShuffleOptions(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
                  />
                  <span>Trộn phương án trả lời (A, B, C, D)</span>
                </label>
              </div>

              <div className="p-2.5 rounded-xl bg-sky-50/60 border border-sky-200/80 space-y-1.5">
                <div className="text-[11px] font-bold text-sky-900">2. Trắc nghiệm Đúng / Sai</div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleTFQuestions}
                    onChange={e => setShuffleTFQuestions(e.target.checked)}
                    className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5"
                  />
                  <span>Trộn thứ tự câu hỏi</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleTFStatements}
                    onChange={e => setShuffleTFStatements(e.target.checked)}
                    className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5"
                  />
                  <span>Trộn phương án trả lời (ý a, b, c, d)</span>
                </label>
              </div>

              <label className="flex items-start gap-2 text-xs text-indigo-950 cursor-pointer bg-indigo-50/90 hover:bg-indigo-100/90 p-2 rounded-xl border border-indigo-200 transition mt-2">
                <input
                  type="checkbox"
                  checked={convertMathToImages}
                  onChange={e => setConvertMathToImages(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 mt-0.5"
                />
                <div className="flex-1">
                  <div className="font-bold flex items-center gap-1.5 flex-wrap">
                    <span>Chuyển công thức sang dạng ảnh</span>
                    {hasMathContent && (
                      <span className="px-1.5 py-0.2 bg-blue-600 text-white text-[10px] rounded font-bold">
                        Phát hiện công thức
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-indigo-700 leading-tight mt-0.5">
                    Tự động tạo ảnh vector cho câu hỏi & phương án chứa công thức/ký hiệu để trộn đề an toàn, chống lỗi font và giữ nguyên cấu trúc.
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Action Button & Consistency Guarantee */}
        <div className="mt-6 pt-5 border-t border-purple-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Cam kết nhất quán 100%:</strong> Khi đảo phương án A, B, C, D, đáp án đúng tự động hoán vị chính xác. Bảo vệ câu hỏi có phương án phụ thuộc vị trí ("Cả A và B").
            </span>
          </div>

          <button
            onClick={handleGenerateVariants}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-purple-600/30 transition-all transform hover:scale-105 flex items-center gap-2 shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            <span>Thực hiện trộn đề ngay ({targetCodes.length} mã đề)</span>
          </button>
        </div>
      </div>

      {/* Main Results Section */}
      {variants.length > 0 && (
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Sub Navigation Bar: Matrix vs Individual Variant Tabs */}
          <div className="bg-slate-100/80 p-2 sm:p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            {/* Tabs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setActiveTab('matrix')}
                className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition ${
                  activeTab === 'matrix'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                    : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Bảng ma trận đáp án tổng hợp</span>
              </button>

              <span className="text-slate-300 mx-1">|</span>

              {variants.map(v => (
                <button
                  key={v.variantCode}
                  onClick={() => setActiveTab(v.variantCode)}
                  className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                    activeTab === v.variantCode
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200'
                  }`}
                >
                  <span>Mã đề {v.variantCode}</span>
                </button>
              ))}
            </div>

            {/* Quick Actions (Lưu bài thi, Tải Word, Print all, In bảng đáp án) */}
            <div className="flex items-center gap-2 relative">
              {/* Nút nhanh Mở thẻ Lưu bài thi */}
              <button
                type="button"
                onClick={() => setActiveTab('save_exam')}
                className={`px-3.5 py-2 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 ${
                  activeTab === 'save_exam'
                    ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
                title="Mở bảng Lưu bài thi để lưu đề gốc hoặc các mã đề vào kho đề"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu bài thi</span>
                {Object.keys(savedExamsMap).length > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] bg-emerald-800 text-white rounded-full font-bold ml-0.5">
                    ✓ {Object.keys(savedExamsMap).length}
                  </span>
                )}
              </button>

              {/* NÚT CHỨC NĂNG CHÍNH: TẢI WORD (.DOCX) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowWordDownloadMenu(!showWordDownloadMenu)}
                  className="px-4 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-700/25 transition-all transform hover:scale-105 flex items-center gap-2"
                  title="Tải các đề đã trộn dưới dạng file Word (.docx)"
                >
                  <FileText className="w-4 h-4 text-white" />
                  <span>Tải Word (.docx)</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showWordDownloadMenu ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu Tải Word */}
                {showWordDownloadMenu && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowWordDownloadMenu(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-2.5 animate-fadeIn text-left">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5 flex items-center justify-between">
                        <span>Tùy chọn tải file Word</span>
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">.docx</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleDownloadAllCombinedDocx}
                        disabled={isExporting}
                        className="w-full text-left p-3 hover:bg-blue-50 text-slate-800 hover:text-blue-900 rounded-xl transition flex items-start gap-3 text-xs font-semibold group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <Download className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-slate-900">Tải trọn bộ {variants.length} mã đề (1 file Word gộp)</div>
                          <div className="text-[11px] text-slate-500 font-normal mt-0.5">Tất cả mã đề tự ngắt trang A4 + Kèm Bảng ma trận đáp án ở cuối</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadAllSeparateDocx}
                        disabled={isExporting}
                        className="w-full text-left p-3 hover:bg-indigo-50 text-slate-800 hover:text-indigo-900 rounded-xl transition flex items-start gap-3 text-xs font-semibold group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-slate-900">Tải riêng từng file cho mỗi mã đề</div>
                          <div className="text-[11px] text-slate-500 font-normal mt-0.5">Tự động tải về {variants.length} file docx độc lập</div>
                        </div>
                      </button>

                      {currentVariant && (
                        <button
                          type="button"
                          onClick={() => handleExportVariantDocx(currentVariant, false)}
                          disabled={isExporting}
                          className="w-full text-left p-3 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 rounded-xl transition flex items-start gap-3 text-xs font-semibold border-t border-slate-100 group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <div className="font-bold text-slate-900">Tải file Word Mã đề {currentVariant.variantCode}</div>
                            <div className="text-[11px] text-slate-500 font-normal mt-0.5">Đề thi chuẩn A4 của mã đề đang xem</div>
                          </div>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleExportMatrixDocx}
                        disabled={isExporting}
                        className="w-full text-left p-3 hover:bg-purple-50 text-slate-800 hover:text-purple-900 rounded-xl transition flex items-start gap-3 text-xs font-semibold border-t border-slate-100 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-slate-900">Tải Bảng ma trận đáp án Word</div>
                          <div className="text-[11px] text-slate-500 font-normal mt-0.5">Bảng đối chiếu đáp án {variants.length} mã đề cho giáo viên</div>
                        </div>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* In trọn bộ */}
              <button
                onClick={() => printAllShuffledVariants(variants)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                title="In trọn bộ tất cả các mã đề (ngắt trang A4 tự động)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">In trọn bộ</span>
                <span>{variants.length} mã đề</span>
              </button>

              {/* In bảng đáp án */}
              <button
                onClick={() => printAnswerKeyMatrix(variants, test.title)}
                className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                title="In Bảng đáp án & Hướng dẫn chấm"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>In bảng đáp án</span>
              </button>
            </div>
          </div>

          {/* VIEW 1: MATRIX VIEW (Tất cả mã đề) */}
          {activeTab === 'matrix' && (
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <TableIcon className="w-5 h-5 text-purple-600" />
                    <span>Ma trận đối chiếu đáp án {variants.length} mã đề</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Thầy/cô sử dụng bảng này để chấm bài thi trên giấy nhanh chóng, chính xác tuyệt đối.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyMatrix}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 border border-slate-200"
                  >
                    {copiedMatrix ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMatrix ? 'Đã chép' : 'Sao chép bảng'}</span>
                  </button>

                  <button
                    onClick={() => printAnswerKeyMatrix(variants, test.title)}
                    className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In bản A4</span>
                  </button>

                  <button
                    onClick={handleExportMatrixDocx}
                    disabled={isExporting}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5 border border-blue-200"
                    title="Tải Bảng ma trận đáp án dưới dạng file Word (.docx)"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Tải Word Bảng đáp án</span>
                  </button>
                </div>
              </div>

              {/* Sub-view switcher: Master Question Consistency Mapping vs Grading Key */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-2 bg-slate-100 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setMatrixSubView('master_mapping')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      matrixSubView === 'master_mapping'
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Bảng đối chiếu câu hỏi theo ĐỀ GỐC (Kiểm tra tính nhất quán 100%)</span>
                    <span className="text-[10px] bg-purple-700 text-white px-2 py-0.5 rounded-full font-bold ml-1">Khuyên dùng</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMatrixSubView('grading_key')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      matrixSubView === 'grading_key'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Phiếu đáp án chấm thi nhanh (Theo thứ tự bài làm)</span>
                  </button>
                </div>

                <div className="text-[11px] text-slate-500 font-medium px-2">
                  {matrixSubView === 'master_mapping' 
                    ? 'Soi vị trí và đáp án của từng câu hỏi gốc trong các mã đề' 
                    : 'Tra cứu nhanh đáp án theo câu 1, 2, 3... để chấm bài'}
                </div>
              </div>

              {/* SUB-VIEW A: MASTER QUESTION MAPPING TABLE (CAM KẾT NHẤT QUÁN 100%) */}
              {matrixSubView === 'master_mapping' && (() => {
                const isAllVerified =
                  masterMappingRows.every(r => r.variantPlacements.every(p => p.isConsistent)) &&
                  masterTFMappingRows.every(r => r.variantPlacements.every(vp => vp.isConsistent));
                return (
                <div className="space-y-4">
                  <div className={`p-3 border rounded-xl text-xs flex items-center justify-between gap-3 ${
                    isAllVerified
                      ? 'bg-purple-50/70 border-purple-200 text-purple-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${isAllVerified ? 'text-emerald-600' : 'text-rose-600'}`} />
                      <span>
                        <strong>Bảo đảm nhất quán tuyệt đối:</strong> Mỗi hàng tương ứng với 1 câu hỏi gốc. Trong mọi mã đề, dù câu hỏi bị đảo vị trí (Câu X) và các phương án bị tráo thứ tự (A, B, C, D hoặc a, b, c, d), <strong>đáp án đúng luôn chỉ về cùng một nội dung chuẩn xác!</strong>
                      </span>
                    </div>
                    <span className={`shrink-0 px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                      isAllVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {isAllVerified ? '✓ 100% Đồng nhất' : '⚠ Cần kiểm tra'}
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-700 uppercase font-black text-[11px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-3.5 text-center w-20">Câu gốc</th>
                          <th className="py-3 px-4 min-w-[280px]">Nội dung câu hỏi gốc & Phương án đúng chuẩn</th>
                          {variants.map(v => (
                            <th key={v.variantCode} className="py-3 px-3 text-center bg-purple-50/80 border-x border-purple-100 font-black text-purple-950 min-w-[130px]">
                              Mã đề {v.variantCode}
                            </th>
                          ))}
                          <th className="py-3 px-3 text-center w-28">Xác thực</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {masterMappingRows.map(row => (
                          <tr key={row.originalIndex} className="hover:bg-purple-50/30 transition">
                            <td className="py-3 px-3.5 text-center font-bold text-slate-800 bg-slate-50/70">
                              Câu {row.originalQNum}
                            </td>
                            <td className="py-3 px-4 text-slate-700">
                              <div className="font-semibold text-slate-900 line-clamp-2"><MathText text={row.questionText} /></div>
                              <div className="text-[11px] text-emerald-700 font-bold mt-1 flex items-center gap-1.5 bg-emerald-50/80 px-2 py-0.5 rounded-md inline-flex border border-emerald-200/60">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Đáp án chuẩn: <strong><MathText text={cleanOptionText(row.correctOptionText)} /></strong></span>
                              </div>
                            </td>
                            {row.variantPlacements.map(p => {
                              let badgeClass = 'bg-blue-100 text-blue-900 border-blue-200';
                              if (p.answerLetter === 'B') badgeClass = 'bg-emerald-100 text-emerald-900 border-emerald-200';
                              if (p.answerLetter === 'C') badgeClass = 'bg-amber-100 text-amber-900 border-amber-200';
                              if (p.answerLetter === 'D') badgeClass = 'bg-purple-100 text-purple-900 border-purple-200';

                              return (
                                <td key={p.variantCode} className="py-3 px-3 text-center border-x border-purple-50/80 bg-white">
                                  <div className="flex flex-col items-center gap-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-semibold text-slate-600">Câu {p.newQNum}:</span>
                                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-black text-xs border ${badgeClass}`}>
                                        {p.answerLetter}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 line-clamp-1 max-w-[120px]" title={p.optionText}>
                                      {cleanOptionText(p.optionText)}
                                    </div>
                                  </div>
                                </td>
                              );
                            })}
                            <td className="py-3 px-3 text-center">
                              {row.variantPlacements.every(p => p.isConsistent) ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Khớp 100%</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                                  <span>Cần kiểm tra</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                );
              })()}

              {/* SUB-VIEW B: GRADING SHEET (PHIẾU ĐÁP ÁN CHẤM BÀI TRẮC NGHIỆM) */}
              {matrixSubView === 'grading_key' && (
                <div className="space-y-6">
                  <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs text-indigo-900 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>
                        <strong>Phiếu chấm trắc nghiệm theo bài làm:</strong> Cột "Câu số" là thứ tự câu hỏi in trên phiếu thi của học sinh (1, 2, 3... {mcCount}). Mỗi cột là chữ cái đáp án của mã đề tương ứng.
                      </span>
                    </div>
                    <button
                      onClick={handleCopyMatrix}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-xs shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Sao chép phiếu chấm</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-700 uppercase font-black text-[11px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-4 text-center w-24">Câu số</th>
                          {variants.map(v => (
                            <th key={v.variantCode} className="py-3 px-4 text-center bg-indigo-50/80 border-x border-indigo-100 font-black text-indigo-950">
                              Mã {v.variantCode}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {gradingSheetRows.map(row => (
                          <tr key={row.qNum} className="hover:bg-indigo-50/30 transition">
                            <td className="py-2.5 px-4 text-center font-bold text-slate-800 bg-slate-50/70">
                              Câu {row.qNum}
                            </td>
                            {row.variantAnswers.map(va => {
                              const ans = va.answer;
                              let badgeClass = 'bg-blue-100 text-blue-900 border-blue-200';
                              if (ans === 'B') badgeClass = 'bg-emerald-100 text-emerald-900 border-emerald-200';
                              if (ans === 'C') badgeClass = 'bg-amber-100 text-amber-900 border-amber-200';
                              if (ans === 'D') badgeClass = 'bg-purple-100 text-purple-900 border-purple-200';

                              return (
                                <td key={va.variantCode} className="py-2.5 px-4 text-center border-x border-indigo-50/80 bg-white">
                                  <div className="flex items-center justify-center gap-2">
                                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-black text-xs border ${badgeClass}`}>
                                      {ans}
                                    </span>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Compact Answer Strips for each variant */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {variants.map(v => (
                      <div key={v.variantCode} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-xs">Mã đề {v.variantCode} - Đáp án nhanh:</span>
                          <button
                            onClick={() => {
                              const mcStr = v.test.multipleChoiceQuestions.map((q, idx) => `${idx + 1}:${q.answer}`).join('  ');
                              const tfStr = (v.test.trueFalseQuestions || [])
                                .map((q, idx) => `Đ/S ${idx + 1}: ${(q.statements || []).map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join(',')}`)
                                .join(' | ');
                              const fullStr = [mcStr, tfStr].filter(Boolean).join('\n');
                              navigator.clipboard.writeText(fullStr);
                              showToast(`Đã sao chép đáp án nhanh Mã đề ${v.variantCode}`);
                            }}
                            className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Sao chép</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                          {v.test.multipleChoiceQuestions.map((q, qIdx) => (
                            <span key={qIdx} className="px-2 py-0.5 bg-white border border-slate-300 rounded text-slate-800 font-bold">
                              {qIdx + 1}:{q.answer}
                            </span>
                          ))}
                        </div>
                        {(v.test.trueFalseQuestions?.length || 0) > 0 && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono pt-1 border-t border-slate-200">
                            {v.test.trueFalseQuestions.map((q, qIdx) => (
                              <span key={qIdx} className="px-2 py-0.5 bg-sky-50 border border-sky-200 rounded text-sky-900 font-bold">
                                Đ/S {qIdx + 1}: {(q.statements || []).map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join(' ')}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* True/False Matrix Table if exists */}
              {tfCount > 0 && (
                <div className="mt-8 space-y-4">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-600" />
                    <span>Phần II: Đáp án & đối chiếu Đúng / Sai ({tfCount} câu)</span>
                  </h4>

                  {matrixSubView === 'master_mapping' && masterTFMappingRows.length > 0 && (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-100 text-slate-700 uppercase font-black text-[11px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-3.5 text-center w-20">Câu gốc</th>
                            <th className="py-3 px-4 min-w-[240px]">Tình huống & Đáp án chuẩn (gốc)</th>
                            {variants.map(v => (
                              <th key={v.variantCode} className="py-3 px-3 text-center bg-sky-50/70 border-x border-sky-100 font-black text-sky-900 min-w-[165px]">
                                Mã đề {v.variantCode}
                              </th>
                            ))}
                            <th className="py-3 px-3 text-center w-28">Xác thực</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {masterTFMappingRows.map(row => (
                            <tr key={row.originalIndex} className="hover:bg-sky-50/30 transition">
                              <td className="py-3 px-3.5 text-center font-bold text-slate-800 bg-slate-50/70">
                                Câu {row.originalQNum}
                              </td>
                              <td className="py-3 px-4 text-slate-700">
                                <div className="font-semibold text-slate-900 line-clamp-2"><MathText text={row.scenario} /></div>
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {row.originalStatements.map(os => (
                                    <span
                                      key={os.originalLetter}
                                      className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                        os.answer ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                      }`}
                                    >
                                      {os.originalLetter}:{os.answer ? 'Đ' : 'S'}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              {row.variantPlacements.map(vp => (
                                <td key={vp.variantCode} className="py-3 px-3 text-center border-x border-sky-50 bg-white">
                                  <div className="text-xs font-bold text-slate-700 mb-1">Câu {vp.newQNum}</div>
                                  <div className="flex flex-wrap items-center justify-center gap-1">
                                    {vp.statements.map(st => (
                                      <span
                                        key={st.char}
                                        className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold ${
                                          st.answer ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                        }`}
                                        title={`Ý ${st.char} (gốc: ý ${st.originalChar})`}
                                      >
                                        {st.char}({st.originalChar}):{st.answer ? 'Đ' : 'S'}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              ))}
                              <td className="py-3 px-3 text-center">
                                {row.variantPlacements.every(vp => vp.isConsistent) ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Khớp 100%</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                                    <span>Cần kiểm tra</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {matrixSubView === 'grading_key' && (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-100 text-slate-700 uppercase font-black text-[11px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-4 text-center w-24">Câu số</th>
                            {variants.map(v => (
                              <th key={v.variantCode} className="py-3 px-4 text-center bg-sky-50/70 border-x border-sky-100 font-black text-sky-900">
                                Mã đề {v.variantCode} (a - b - c - d)
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {Array.from({ length: tfCount }).map((_, tIdx) => (
                            <tr key={tIdx} className="hover:bg-slate-50">
                              <td className="py-3 px-4 text-center font-bold text-slate-800 bg-slate-50/50">
                                Câu {tIdx + 1}
                              </td>
                              {variants.map(v => {
                                const q = v.test.trueFalseQuestions[tIdx];
                                const statements = q?.statements || [];
                                return (
                                  <td key={v.variantCode} className="py-3 px-4 text-center border-x border-sky-50">
                                    <div className="flex items-center justify-center gap-1.5">
                                      {statements.map((s, sIdx) => (
                                        <span
                                          key={sIdx}
                                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                                            s.answer
                                              ? 'bg-emerald-100 text-emerald-800'
                                              : 'bg-rose-100 text-rose-800'
                                          }`}
                                        >
                                          {String.fromCharCode(97 + sIdx)}: {s.answer ? 'Đ' : 'S'}
                                        </span>
                                      ))}
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: THẺ LƯU BÀI THI VÀO KHO ĐỀ */}
          {activeTab === 'save_exam' && (
            <div className="p-6 sm:p-10 space-y-8 animate-fadeIn">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-tr from-emerald-600 to-teal-600 text-white rounded-2xl flex items-center justify-center font-black shadow-md shadow-emerald-600/30">
                    <Save className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      Lưu bài thi & Các mã đề vào kho đề
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lưu trữ an toàn vào hệ thống tài khoản để xem lại, tạo phòng thi online hoặc quản lý lâu dài.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('matrix')}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                    <span>Xem ma trận đáp án</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAllCombinedDocx}
                    disabled={isExporting}
                    className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Tải Word trọn bộ</span>
                  </button>
                </div>
              </div>

              {/* Title input & Exam summary card */}
              <div className="bg-gradient-to-br from-slate-50 to-emerald-50/40 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Tên bài thi khi lưu vào kho đề:
                  </label>
                  <input
                    type="text"
                    value={saveExamTitleInput}
                    onChange={e => setSaveExamTitleInput(e.target.value)}
                    placeholder="Nhập tên bài thi..."
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none shadow-2xs"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Tên này sẽ là tiêu đề chung cho đề gốc và các mã đề con (ví dụ: "{(saveExamTitleInput.trim() || test.title)} - Mã đề 101").
                  </p>
                </div>

                {/* Badges / Stats */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-xs">
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700">
                    Môn: <strong className="text-slate-900">{test.subject || 'Tin học'}</strong>
                  </span>
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700">
                    Thời gian: <strong className="text-slate-900">{test.duration} phút</strong>
                  </span>
                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700">
                    Cấu trúc: <strong className="text-slate-900">{mcCount} câu TN</strong>
                    {tfCount > 0 && <span className="text-slate-500"> • {tfCount} câu Đ/S</span>}
                    {essayCount > 0 && <span className="text-slate-500"> • {essayCount} câu TL</span>}
                  </span>
                  <span className="px-3 py-1 bg-purple-50 border border-purple-200 rounded-lg font-bold text-purple-800">
                    Đã trộn: {variants.length} mã đề ({variants.map(v => v.variantCode).join(', ')})
                  </span>
                </div>
              </div>

              {/* Action Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Option A: Lưu trọn bộ tất cả các mã đề */}
                <div className="p-6 rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3 shadow-md shadow-emerald-600/25">
                      <Layers className="w-5 h-5" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mb-1">
                      Lưu trọn bộ tất cả {variants.length} mã đề
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      Tự động lưu đề gốc cùng toàn bộ {variants.length} mã đề ({variants.map(v => v.variantCode).join(', ')}) thành các bài thi độc lập trong kho đề của Thầy/Cô.
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleSaveAllVariantsBatch}
                      disabled={effectiveIsSaving}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{effectiveIsSaving ? 'Đang lưu các mã đề...' : `Lưu tất cả ${variants.length} mã đề`}</span>
                    </button>
                    {variants.every(v => savedExamsMap[v.variantCode]) && (
                      <p className="text-[11px] text-emerald-700 font-bold mt-2 text-center flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã lưu hoàn tất tất cả {variants.length} mã đề!</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Option B: Lưu riêng đề thi gốc */}
                <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-md shadow-indigo-600/25">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mb-1">
                      Lưu đề thi gốc chuẩn
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      Lưu đề thi gốc ban đầu kèm toàn bộ đáp án chuẩn mực, lời giải thích và ma trận kiến thức vào kho đề.
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleSaveMasterExam}
                      disabled={effectiveIsSaving || Boolean(savedExamsMap.master)}
                      className={`w-full py-3 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 ${
                        savedExamsMap.master
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30'
                      }`}
                    >
                      {savedExamsMap.master ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Save className="w-4 h-4" />}
                      <span>{savedExamsMap.master ? 'Đã lưu đề gốc vào kho đề' : 'Lưu riêng đề thi gốc'}</span>
                    </button>
                    {savedExamsMap.master && (
                      <p className="text-[11px] text-slate-500 mt-2 text-center font-mono">
                        Mã ID: <strong>{savedExamsMap.master}</strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section: Danh sách từng mã đề để lưu độc lập */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center justify-between">
                  <span>Danh sách chi tiết từng mã đề:</span>
                  <span className="text-xs text-slate-500 font-normal">
                    Đã lưu: {Object.keys(savedExamsMap).filter(k => k !== 'master').length}/{variants.length} mã đề
                  </span>
                </h4>

                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="py-3 px-4">Mã đề</th>
                        <th className="py-3 px-4">Tên đề thi</th>
                        <th className="py-3 px-4 text-center">Số câu hỏi</th>
                        <th className="py-3 px-4 text-center">Trạng thái</th>
                        <th className="py-3 px-4 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {/* Dòng đề gốc */}
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-black text-indigo-700">ĐỀ GỐC</td>
                        <td className="py-3 px-4 font-bold text-slate-800">{saveExamTitleInput.trim() || test.title}</td>
                        <td className="py-3 px-4 text-center text-slate-600">{mcCount} câu TN</td>
                        <td className="py-3 px-4 text-center">
                          {savedExamsMap.master ? (
                            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[11px] inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Đã lưu ({savedExamsMap.master})</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 bg-slate-100 text-slate-500 font-semibold rounded-full text-[11px]">
                              Chưa lưu
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={handleSaveMasterExam}
                            disabled={effectiveIsSaving || Boolean(savedExamsMap.master)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg border border-indigo-200 transition text-xs disabled:opacity-50"
                          >
                            {savedExamsMap.master ? 'Đã lưu' : 'Lưu đề gốc'}
                          </button>
                        </td>
                      </tr>

                      {/* Các mã đề hoán vị */}
                      {variants.map(v => {
                        const isSaved = Boolean(savedExamsMap[v.variantCode]);
                        return (
                          <tr key={v.variantCode} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-black text-slate-900">
                              <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md font-mono font-black text-xs">
                                {v.variantCode}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-700 font-medium">
                              {(saveExamTitleInput.trim() || test.title)} - Mã đề {v.variantCode}
                            </td>
                            <td className="py-3 px-4 text-center text-slate-600">
                              {v.test.multipleChoiceQuestions.length} câu TN
                            </td>
                            <td className="py-3 px-4 text-center">
                              {isSaved ? (
                                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[11px] inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Đã lưu ({savedExamsMap[v.variantCode]})</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 bg-slate-100 text-slate-500 font-semibold rounded-full text-[11px]">
                                  Chưa lưu
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveVariantExam(v)}
                                  disabled={effectiveIsSaving || isSaved}
                                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-lg border border-emerald-200 transition text-xs disabled:opacity-50 flex items-center gap-1"
                                >
                                  {isSaved ? <Check className="w-3 h-3 text-emerald-600" /> : <Save className="w-3 h-3" />}
                                  <span>{isSaved ? 'Đã lưu' : 'Lưu mã này'}</span>
                                </button>
                                {onPublishExam && (
                                  <button
                                    type="button"
                                    onClick={() => onPublishExam(v.test)}
                                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition text-xs"
                                    title="Tạo phòng thi online riêng cho mã đề này"
                                  >
                                    <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: INDIVIDUAL VARIANT PREVIEW (Mã đề X) */}
          {activeTab !== 'matrix' && activeTab !== 'save_exam' && currentVariant && (
            <div className="p-6 sm:p-10">
              {/* Variant Header Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex flex-col items-center justify-center font-black">
                    <span className="text-[9px] uppercase tracking-wider opacity-80">MÃ ĐỀ</span>
                    <span className="text-base leading-none">{currentVariant.variantCode}</span>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      Đề thi chi tiết - Mã đề {currentVariant.variantCode}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {currentVariant.test.multipleChoiceQuestions.length} câu trắc nghiệm • Đã xáo ngẫu nhiên câu hỏi & phương án
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Save this variant */}
                  <button
                    onClick={() => handleSaveVariantExam(currentVariant)}
                    disabled={effectiveIsSaving || Boolean(savedExamsMap[currentVariant.variantCode])}
                    className={`px-3.5 py-2 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 border ${
                      savedExamsMap[currentVariant.variantCode]
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                    }`}
                    title={`Lưu Mã đề ${currentVariant.variantCode} vào kho đề của tài khoản`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savedExamsMap[currentVariant.variantCode] ? `Đã lưu Mã ${currentVariant.variantCode}` : `Lưu Mã ${currentVariant.variantCode}`}</span>
                  </button>

                  {/* Toggle Show Answers */}
                  <button
                    onClick={() => setShowAnswers(!showAnswers)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                      showAnswers
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {showAnswers ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{showAnswers ? 'Ẩn đáp án (Xem bản học sinh)' : 'Hiện đáp án & Giải thích'}</span>
                  </button>

                  {/* Print this variant */}
                  <button
                    onClick={() => printShuffledExamVariant(currentVariant)}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In mã đề này</span>
                  </button>

                  {/* Export Word */}
                  <button
                    onClick={() => handleExportVariantDocx(currentVariant, false)}
                    disabled={isExporting}
                    className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                    title={`Tải file Word (.docx) chuẩn A4 cho Mã đề ${currentVariant.variantCode}`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isExporting ? 'Đang tải...' : `Tải Word Mã đề ${currentVariant.variantCode}`}</span>
                  </button>

                  {/* Publish Online */}
                  {onPublishExam && (
                    <button
                      onClick={() => onPublishExam(currentVariant.test)}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                      title="Mở phòng thi online riêng cho mã đề này"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Tạo link online</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Standard Official 4-Page Exam Paper Header Simulation */}
              {(() => {
                const variantMeta = getExamOfficialMeta(currentVariant.test, {
                  variantCode: currentVariant.variantCode,
                });
                const essayCnt = currentVariant.test.essayQuestions?.length || 0;
                const variantPts = computeExamSectionPoints(mcCount, tfCount, essayCnt);

                return (
                  <div className="font-serif text-slate-900">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-5">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-center text-sm leading-snug">
                        <div className="sm:col-span-5">
                          <div className="uppercase">{variantMeta.departmentName}</div>
                          <div className="font-bold uppercase">{variantMeta.schoolName}</div>
                          <div className="inline-block border border-slate-900 px-3 py-0.5 font-bold uppercase my-0.5 text-xs">
                            {variantMeta.examTypeLabel}
                          </div>
                          <div className="text-xs">{variantMeta.pageCountLabel}</div>
                        </div>
                        <div className="sm:col-span-7">
                          <div className="font-bold uppercase">{variantMeta.examTitleLine}</div>
                          <div className="font-bold uppercase">{variantMeta.subjectGradeLine}</div>
                          <div className="italic text-xs sm:text-sm">{variantMeta.durationLine}</div>
                          <div className="font-bold uppercase">MÃ ĐỀ: {variantMeta.variantCode}</div>
                        </div>
                      </div>
                      <div className="mt-3 text-xs sm:text-sm text-left text-slate-700">
                        {variantMeta.studentInfoLine}
                      </div>
                    </div>

                    {/* Multiple Choice Section */}
                    {currentVariant.test.multipleChoiceQuestions.length > 0 && (
                      <div className="space-y-3 mb-6">
                        <div>
                          <h4 className="text-sm font-bold uppercase text-slate-900">
                            I. PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN ({formatPointsVi(variantPts.mc)} điểm)
                          </h4>
                          <p className="italic text-xs sm:text-sm text-slate-700">
                            Thí sinh trả lời từ Câu 1 đến Câu {mcCount}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {currentVariant.test.multipleChoiceQuestions.map((q, qIdx) => {
                            const mapping = currentVariant.mcMappings[qIdx];
                            const correctLetter = q.answer;
                            const optCols = getOptionLayoutColumns(q);
                            const optGridClass =
                              optCols === 4
                                ? 'grid-cols-2 sm:grid-cols-4'
                                : optCols === 2
                                ? 'grid-cols-1 sm:grid-cols-2'
                                : 'grid-cols-1';
                            const prevQ = qIdx > 0 ? currentVariant.test.multipleChoiceQuestions[qIdx - 1] : null;
                            const isNewGroup = qIdx === 0 ||
                              Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                              Boolean(q.groupId && q.groupId !== prevQ?.groupId);

                            let groupLen = 1;
                            const allMC = currentVariant.test.multipleChoiceQuestions;
                            while (
                              qIdx + groupLen < allMC.length &&
                              ((allMC[qIdx + groupLen].passageText && allMC[qIdx + groupLen].passageText === q.passageText) ||
                               (allMC[qIdx + groupLen].groupId && allMC[qIdx + groupLen].groupId === q.groupId))
                            ) {
                              groupLen++;
                            }
                            const startQ = qIdx + 1;
                            const endQ = qIdx + groupLen;

                            let displayInstruction = q.passageInstruction || '';
                            if (displayInstruction) {
                              displayInstruction = displayInstruction
                                .replace(/from\s+\d+\s+to\s+\d+/i, `from ${startQ} to ${endQ}`)
                                .replace(/questions?\s+\d+\s*(?:to|-)\s*\d+/i, `questions ${startQ} to ${endQ}`)
                                .replace(/từ\s+câu\s+\d+\s+đến\s+(?:câu\s+)?\d+/i, `từ câu ${startQ} đến câu ${endQ}`);
                            }

                            return (
                              <React.Fragment key={qIdx}>
                                {isNewGroup && (q.passageText || q.passageInstruction) && (
                                  <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 my-3 space-y-2">
                                    {displayInstruction && (
                                      <p className="text-xs sm:text-sm font-bold text-slate-800 italic text-justify">
                                        {displayInstruction}
                                      </p>
                                    )}
                                    {q.passageTitle && (
                                      <h5 className="text-center font-bold text-sm uppercase text-slate-900">
                                        {q.passageTitle}
                                      </h5>
                                    )}
                                    {q.passageText && (
                                      <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line text-justify">
                                        {q.passageText}
                                      </div>
                                    )}
                                  </div>
                                )}

                                <div className="px-3 py-2 rounded-xl border border-slate-100 bg-white question-print-block">
                                  <div className="flex items-start justify-between gap-3 mb-1">
                                    <div className="text-sm sm:text-[15px] leading-snug text-justify flex-1">
                                      <span className="font-bold text-slate-900 mr-1">Câu {qIdx + 1}:</span>
                                      <MathText text={q.question} />
                                    </div>
                                    {showAnswers && mapping && (
                                      <span className="shrink-0 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px] font-semibold font-sans" title="Vị trí trong đề gốc">
                                        (Đề gốc: Câu {mapping.originalIndex + 1} • {mapping.originalAnswerLetter} ➔ {mapping.newAnswerLetter})
                                      </span>
                                    )}
                                  </div>

                                  {q.imageUrl && (
                                    <div className="mb-2 pl-4 max-w-xl">
                                      <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                                    </div>
                                  )}

                                  <div className={`grid ${optGridClass} gap-x-4 gap-y-1 pl-4`}>
                                    {(['A', 'B', 'C', 'D'] as const).map(letter => {
                                      const isCorrect = showAnswers && letter === correctLetter;
                                      const optText = cleanOptionText(q.options[letter]);
                                      const optImg = q.optionImages?.[letter];

                                      return (
                                        <div
                                          key={letter}
                                          className={`px-2 py-0.5 rounded-md text-xs sm:text-[14px] flex flex-col gap-1 ${
                                            isCorrect
                                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 font-semibold'
                                              : 'text-slate-800'
                                          }`}
                                        >
                                          <div className="flex items-start gap-1.5 w-full">
                                            <span className={isCorrect ? 'font-bold text-emerald-700' : 'text-slate-900'}>{letter}.</span>
                                            <span className="flex-1 text-justify"><MathText text={optText} isOption /></span>
                                            {isCorrect && (
                                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                            )}
                                          </div>
                                          {optImg && (
                                            <div className="pl-5 max-w-xs">
                                              <QuestionImageViewer src={optImg} type="option" optionLetter={letter} />
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {showAnswers && (q.explanation || q.textbookPage) && (
                                    <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                                      {q.explanation && (
                                        <div className="text-slate-600 flex-1 text-justify">
                                          <span className="font-bold text-slate-800">Giải thích: </span>
                                          <MathText text={q.explanation} />
                                        </div>
                                      )}
                                      {q.textbookPage && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                                          <BookOpen className="w-3 h-3" />
                                          <span>{q.textbookPage}</span>
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* True/False Section */}
                    {currentVariant.test.trueFalseQuestions.length > 0 && (
                      <div className="mt-5 space-y-3 mb-6">
                        <div>
                          <h4 className="text-sm font-bold uppercase text-slate-900">
                            II. PHẦN TRẮC NGHIỆM ĐÚNG – SAI ({formatPointsVi(variantPts.tf)} điểm)
                          </h4>
                          <p className="italic text-xs sm:text-sm text-slate-700">
                            Thí sinh trả lời từ Câu 1 đến Câu {tfCount}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {currentVariant.test.trueFalseQuestions.map((q, tfIdx) => {
                            const tfMapping = currentVariant.tfMappings[tfIdx];
                            return (
                            <div key={tfIdx} className="px-3 py-2 rounded-xl border border-slate-200 bg-white question-print-block">
                              <div className="flex items-start justify-between gap-3 mb-1.5">
                                <div className="text-sm sm:text-[15px] leading-snug text-justify flex-1">
                                  <span className="font-bold text-slate-900 mr-1">Câu {tfIdx + 1}:</span>
                                  <MathText text={q.scenario} />
                                </div>
                                {showAnswers && tfMapping && (
                                  <span className="shrink-0 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px] font-semibold font-sans">
                                    (Đề gốc: Câu {tfMapping.originalIndex + 1})
                                  </span>
                                )}
                              </div>

                              {q.imageUrl && (
                                <div className="mb-2 pl-4 max-w-xl">
                                  <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                                </div>
                              )}

                              <div className="space-y-1 pl-4">
                                {(q.statements || []).map((s, sIdx) => {
                                  const char = String.fromCharCode(97 + sIdx);
                                  const stMapping = tfMapping?.statementMappings?.[sIdx];
                                  return (
                                    <div key={sIdx} className="flex items-start justify-between gap-3 text-xs sm:text-[14px]">
                                      <div className="flex items-start gap-1.5 flex-1">
                                        <span className="text-slate-900 shrink-0">{char})</span>
                                        <span className="text-slate-900 text-justify flex-1"><MathText text={s.statement} /></span>
                                      </div>
                                      {showAnswers && (
                                        <div className="flex items-center gap-1.5 shrink-0 font-sans">
                                          {stMapping && (
                                            <span className="text-[10.5px] text-slate-500">
                                              (ý gốc: {stMapping.originalLetter})
                                            </span>
                                          )}
                                          <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                            s.answer ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                          }`}>
                                            {s.answer ? 'ĐÚNG' : 'SAI'}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Essay Section */}
                    {currentVariant.test.essayQuestions && currentVariant.test.essayQuestions.length > 0 && (
                      <div className="mt-5 space-y-3 mb-6">
                        <div>
                          <h4 className="text-sm font-bold uppercase text-slate-900">
                            III. PHẦN TỰ LUẬN ({formatPointsVi(variantPts.essay)} điểm)
                          </h4>
                          <p className="italic text-xs sm:text-sm text-slate-700">
                            Thí sinh trả lời từ Câu 1 đến Câu {essayCnt}.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {currentVariant.test.essayQuestions.map((q, esIdx) => (
                            <div key={esIdx} className="px-3 py-2 rounded-xl border border-slate-200 bg-white question-print-block">
                              <div className="text-sm sm:text-[15px] leading-snug mb-1.5 text-justify">
                                <span className="font-bold text-slate-900 mr-1">Câu {esIdx + 1}:</span>
                                <MathText text={q.question} />
                              </div>

                              {q.imageUrl && (
                                <div className="mb-2 pl-4 max-w-xl">
                                  <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                                </div>
                              )}

                              {showAnswers && q.suggestedAnswer && (
                                <div className="mt-2 p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 font-sans">
                                  <span className="font-bold block mb-1">Đáp án gợi ý:</span>
                                  <MathText as="div" text={q.suggestedAnswer} className="whitespace-pre-wrap text-xs text-justify" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Official End & 2-Column Signature Block */}
                    <div className="mt-6 text-center text-sm text-slate-900">
                      <div className="font-bold">--- HẾT ---</div>
                      <div className="italic text-xs sm:text-sm mb-3">(Giám thị không giải thích gì thêm)</div>
                      <div className="grid grid-cols-2 gap-4 text-center max-w-xl mx-auto">
                        <div>
                          <div className="font-bold">{variantMeta.leadTitle}</div>
                          <div className="italic text-xs sm:text-sm">(Ký, ghi rõ họ tên)</div>
                          <div className="h-12"></div>
                          <div className="font-bold">{variantMeta.leadName}</div>
                        </div>
                        <div>
                          <div className="font-bold">{variantMeta.authorTitle}</div>
                          <div className="italic text-xs sm:text-sm">(Ký, ghi rõ họ tên)</div>
                          <div className="h-12"></div>
                          <div className="font-bold">{variantMeta.authorName}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Bottom Quick Answer Strip for this variant */}
              <div className="mt-8 p-4 bg-slate-100 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold text-slate-700">
                    Đáp án nhanh Mã đề {currentVariant.variantCode}:
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {currentVariant.test.multipleChoiceQuestions.map((q, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-white border border-slate-300 rounded font-bold text-indigo-900">
                        {idx + 1}:{q.answer}
                      </span>
                    ))}
                  </div>
                </div>
                {(currentVariant.test.trueFalseQuestions?.length || 0) > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                    <div className="text-xs font-bold text-sky-900">
                      Phần Đúng / Sai:
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {currentVariant.test.trueFalseQuestions.map((q, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-sky-50 border border-sky-200 rounded font-bold text-sky-900">
                          Câu {idx + 1}: {(q.statements || []).map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join(' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ExamShuffleManager;
