import React, { useState, useEffect } from 'react';
import { Test, MultipleChoiceQuestion } from '../types';
import AnswerKey from './AnswerKey';
import { randomizeTestAnswers, checkOptionsLengthBalance, shuffleFullExamQuestionsAndOptions } from '../data/textbookData';
import { cleanOptionText } from '../utils/examShuffle';
import {
  getExamOfficialMeta,
  computeExamSectionPoints,
  formatPointsVi,
  getOptionLayoutColumns,
} from '../utils/examFormatHelpers';
import { printOfficialMasterExam } from '../utils/shuffledExamPrint';
import { QuestionImageViewer } from './QuestionImageViewer';
import { MathText } from './MathText';
import { Shuffle, CheckCircle2, BookOpen, Sparkles, HelpCircle, Layers, Pencil, Check, X, Image as ImageIcon, Save, Smartphone, Printer } from 'lucide-react';

interface Props {
  test: Test;
  onUpdateTest?: (updated: Test) => void;
  onOpenShuffleStudio?: () => void;
  onSaveExam?: () => void;
  isSavingExam?: boolean;
  onPublishExam?: () => void;
  isPublishing?: boolean;
  onCloseTest?: () => void;
}

const GeneratedTest: React.FC<Props> = ({ 
  test, 
  onUpdateTest, 
  onOpenShuffleStudio,
  onSaveExam,
  isSavingExam = false,
  onPublishExam,
  isPublishing = false,
  onCloseTest
}) => {
  const [showAnswers, setShowAnswers] = useState<boolean>(false);
  const [shuffleToast, setShuffleToast] = useState<string | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [titleDraft, setTitleDraft] = useState<string>(test.title);

  useEffect(() => {
    setTitleDraft(test.title);
    setShowAnswers(false);
  }, [test.title]);

  const handleSaveTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== test.title && onUpdateTest) {
      onUpdateTest({
        ...test,
        title: trimmed,
      });
    }
    setIsEditingTitle(false);
  };

  const hasMC = test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0;
  const hasTF = test.trueFalseQuestions && test.trueFalseQuestions.length > 0;
  const hasEssay = test.essayQuestions && test.essayQuestions.length > 0;

  let sectionCounter = 0;
  const romanNumerals = ['I', 'II', 'III', 'IV', 'V'];
  
  const mcSectionNum = hasMC ? romanNumerals[sectionCounter++] : '';
  const tfSectionNum = hasTF ? romanNumerals[sectionCounter++] : '';
  const essaySectionNum = hasEssay ? romanNumerals[sectionCounter++] : '';

  const mcCount = test.multipleChoiceQuestions?.length || 0;
  const tfCount = test.trueFalseQuestions?.length || 0;
  const essayCount = test.essayQuestions?.length || 0;
  const meta = getExamOfficialMeta(test);
  const sectionPts = computeExamSectionPoints(mcCount, tfCount, essayCount);

  // Cho phép giáo viên nhấp chọn trực tiếp để đổi đáp án đúng nếu muốn
  const handleSelectCorrectAnswer = (qIndex: number, letter: 'A' | 'B' | 'C' | 'D') => {
    if (!onUpdateTest || !test.multipleChoiceQuestions) return;
    const updatedMC = [...test.multipleChoiceQuestions];
    const targetQ = updatedMC[qIndex];
    if (!targetQ) return;
    const cleanOpt = cleanOptionText(targetQ.options[letter]);
    updatedMC[qIndex] = {
      ...targetQ,
      answer: letter,
      correctAnswerText: cleanOpt,
    };
    onUpdateTest({
      ...test,
      multipleChoiceQuestions: updatedMC,
    });
  };

  // 1. Xáo trộn vị trí các phương án A, B, C, D (giữ nguyên câu hỏi)
  const handleShuffleAnswers = () => {
    if (!test.multipleChoiceQuestions || test.multipleChoiceQuestions.length === 0) return;
    
    const randomizedMC = randomizeTestAnswers(test.multipleChoiceQuestions);
    const updatedTest: Test = {
      ...test,
      multipleChoiceQuestions: randomizedMC,
    };

    if (onUpdateTest) {
      onUpdateTest(updatedTest);
    }
    
    setShuffleToast('Đã đảo ngẫu nhiên vị trí các lựa chọn (A, B, C, D). Đáp án đúng và lời giải thích đồng nhất tuyệt đối!');
    setTimeout(() => setShuffleToast(null), 3500);
  };

  // 2. Trộn ngẫu nhiên toàn bộ đề thi (cả thứ tự câu hỏi và phương án A, B, C, D)
  const handleShuffleFullExam = () => {
    const updatedTest = shuffleFullExamQuestionsAndOptions(test);
    if (onUpdateTest) {
      onUpdateTest(updatedTest);
    }

    setShuffleToast('Đã trộn ngẫu nhiên toàn bộ đề thi (cả thứ tự câu hỏi và phương án). Đáp án & giải thích luôn đồng nhất 100%!');
    setTimeout(() => setShuffleToast(null), 4000);
  };

  return (
    <div className="bg-white p-6 md:p-10 rounded-2xl shadow-lg border border-slate-200">
      {/* Top Banner: Verification of 4 User Requirements */}
      <div className="print:hidden mb-6 p-3 bg-gradient-to-r from-sky-50 via-indigo-50 to-emerald-50 border border-sky-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-700 font-medium">
          <BookOpen className="w-4 h-4 text-sky-600" />
          <span>Nội dung chuẩn 3 SGK Tin học GDPT 2018</span>
          <span className="text-slate-300">•</span>
          <span className="text-emerald-700 font-semibold flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
            Đáp án đồng nhất 100% khi trộn đề
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-purple-700 font-semibold flex items-center bg-purple-100/80 px-2 py-0.5 rounded-full">
            <Shuffle className="w-3 h-3 mr-1" />
            Mã QR: Tự động trộn đề cho mỗi HS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Button to Re-Shuffle Answer Options */}
          {hasMC && (
            <button
              type="button"
              onClick={handleShuffleAnswers}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs"
              title="Đảo ngẫu nhiên vị trí các lựa chọn A, B, C, D và cập nhật đáp án đúng"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Đảo lựa chọn A, B, C, D</span>
            </button>
          )}

          {/* Quick Save Exam Button */}
          {onSaveExam && (
            <button
              type="button"
              onClick={onSaveExam}
              disabled={isSavingExam}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs disabled:opacity-50"
              title="Lưu bài thi này vào kho đề của tài khoản"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingExam ? 'Đang lưu...' : 'Lưu bài thi'}</span>
            </button>
          )}

          {/* Quick Send to Students Button */}
          {onPublishExam && (
            <button
              type="button"
              onClick={onPublishExam}
              disabled={isPublishing}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs disabled:opacity-50"
              title="Gửi đề để học sinh làm bài online qua mã QR hoặc đường link"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isPublishing ? 'Đang tạo phòng...' : 'Gửi thi online'}</span>
            </button>
          )}

          {/* Button to Open Multi-Variant Shuffle Studio */}
          {onOpenShuffleStudio && (
            <button
              type="button"
              onClick={onOpenShuffleStudio}
              className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs"
              title="Mở thẻ Trộn đề: Đảo thứ tự câu hỏi và phương án thành nhiều mã đề (101, 102, 103...)"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Trộn thành nhiều mã đề</span>
            </button>
          )}

          {/* Button to Re-Shuffle Full Exam */}
          {(hasMC || hasTF) && (
            <button
              type="button"
              onClick={handleShuffleFullExam}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs border border-slate-300"
              title="Trộn nhanh một lượt cả thứ tự câu hỏi và phương án A, B, C, D"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Trộn nhanh đề này</span>
            </button>
          )}

          {/* Quick Print 4-page A4 Exam */}
          <button
            type="button"
            onClick={() => printOfficialMasterExam(test)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg shadow-xs transition flex items-center space-x-1.5 active:scale-95 text-xs"
            title="In / Lưu PDF đề thi chuẩn 4 trang A4 theo mẫu"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In đề A4</span>
          </button>

          {/* Toggle Show Answers */}
          <label className="inline-flex items-center cursor-pointer select-none ml-1">
            <span className="mr-2 text-xs font-semibold text-gray-700">Xem đáp án & giải thích</span>
            <input 
              type="checkbox" 
              checked={showAnswers} 
              onChange={() => setShowAnswers(!showAnswers)} 
              className="sr-only peer" 
            />
            <div className="relative w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-600"></div>
          </label>

          {/* Close Exam Button */}
          {onCloseTest && (
            <button
              type="button"
              onClick={onCloseTest}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-lg shadow-xs transition flex items-center space-x-1 active:scale-95 text-xs ml-1"
              title="Đóng đề hiện tại sau khi đã kiểm tra và lưu đề xong"
            >
              <X className="w-3.5 h-3.5" />
              <span>Đóng đề</span>
            </button>
          )}
        </div>
      </div>

      {/* Toast Notification when shuffled */}
      {shuffleToast && (
        <div className="print:hidden mb-4 p-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow-md flex items-center justify-center animate-fade-in">
          <CheckCircle2 className="w-4 h-4 mr-2" />
          <span>{shuffleToast}</span>
        </div>
      )}

      <div id="print-area" className="font-serif text-slate-900">
        {/* Official 2-column Exam Header matching attached 4-page PDF */}
        <div className="mb-3">
          {isEditingTitle && (
            <div className="max-w-xl mx-auto flex items-center gap-2 mb-3 print:hidden">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') setIsEditingTitle(false);
                }}
                autoFocus
                className="w-full px-3 py-1.5 border-2 border-indigo-500 rounded-lg text-center font-bold text-slate-800 text-sm uppercase focus:outline-none"
                placeholder="Nhập tên đề kiểm tra..."
              />
              <button
                type="button"
                onClick={handleSaveTitle}
                className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition"
                title="Lưu tên đề"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(test.title);
                  setIsEditingTitle(false);
                }}
                className="p-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition"
                title="Hủy"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start text-center text-sm leading-snug">
            <div className="md:col-span-5 text-center">
              <div className="uppercase">{meta.departmentName}</div>
              <div className="font-bold uppercase">{meta.schoolName}</div>
              <div className="inline-block border border-slate-900 px-3 py-0.5 font-bold uppercase my-0.5 text-xs">
                {meta.examTypeLabel}
              </div>
              <div className="text-xs">{meta.pageCountLabel}</div>
            </div>

            <div className="md:col-span-7 text-center">
              <div className="inline-flex items-center justify-center gap-1.5 group">
                <h2 className="font-bold uppercase text-sm md:text-[15px] text-slate-900">
                  {meta.examTitleLine}
                </h2>
                {onUpdateTest && !isEditingTitle && (
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(true)}
                    className="print:hidden opacity-40 group-hover:opacity-100 p-1 hover:bg-slate-100 text-indigo-600 rounded-md transition"
                    title="Bấm để đổi tên đề kiểm tra"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="font-bold uppercase text-sm">{meta.subjectGradeLine}</div>
              <div className="italic text-xs md:text-sm">{meta.durationLine}</div>
              <div className="font-bold uppercase text-sm">MÃ ĐỀ: {meta.variantCode}</div>
            </div>
          </div>

          <div className="mt-3 text-xs md:text-sm text-left text-slate-800">
            {meta.studentInfoLine}
          </div>
        </div>

        {/* Section 1: Multiple Choice */}
        {hasMC && (
          <div className="mb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm md:text-[15px] font-bold text-slate-900 uppercase">
                {mcSectionNum}. PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN ({formatPointsVi(sectionPts.mc)} điểm)
              </h3>
              <span className="text-xs text-slate-500 italic print:hidden">
                {showAnswers ? 'Bấm vào phương án để thay đổi đáp án đúng nếu cần' : ''}
              </span>
            </div>
            <p className="italic text-xs md:text-sm text-slate-800 mb-2">
              Thí sinh trả lời từ Câu 1 đến Câu {mcCount}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.
            </p>

            <div className="space-y-3 print:space-y-1">
              {test.multipleChoiceQuestions.map((q, index) => {
                const balance = checkOptionsLengthBalance(q.options);
                const optCols = getOptionLayoutColumns(q);
                const optGridClass =
                  optCols === 4
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : optCols === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1';
                const hasStemImage = Boolean(q.imageUrl);
                const hasOptionImgs = Boolean(
                  q.optionImages && (q.optionImages.A || q.optionImages.B || q.optionImages.C || q.optionImages.D)
                );

                const prevQ = index > 0 ? test.multipleChoiceQuestions[index - 1] : null;
                const isNewGroup = index === 0 ||
                  Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                  Boolean(q.groupId && q.groupId !== prevQ?.groupId);

                let groupLen = 1;
                const allMC = test.multipleChoiceQuestions;
                while (
                  index + groupLen < allMC.length &&
                  ((allMC[index + groupLen].passageText && allMC[index + groupLen].passageText === q.passageText) ||
                   (allMC[index + groupLen].groupId && allMC[index + groupLen].groupId === q.groupId))
                ) {
                  groupLen++;
                }
                const startQ = index + 1;
                const endQ = index + groupLen;

                let displayInstruction = q.passageInstruction || '';
                if (displayInstruction) {
                  displayInstruction = displayInstruction
                    .replace(/from\s+\d+\s+to\s+\d+/i, `from ${startQ} to ${endQ}`)
                    .replace(/questions?\s+\d+\s*(?:to|-)\s*\d+/i, `questions ${startQ} to ${endQ}`)
                    .replace(/từ\s+câu\s+\d+\s+đến\s+(?:câu\s+)?\d+/i, `từ câu ${startQ} đến câu ${endQ}`);
                }

                return (
                  <React.Fragment key={index}>
                    {isNewGroup && (q.passageText || q.passageInstruction) && (
                      <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 my-3 space-y-2 print:rounded-none print:bg-white print:p-2">
                        {displayInstruction && (
                          <p className="text-xs sm:text-sm font-bold text-slate-800 italic text-justify">
                            {displayInstruction}
                          </p>
                        )}
                        {q.passageTitle && (
                          <h4 className="text-center font-bold text-sm uppercase text-slate-900">
                            {q.passageTitle}
                          </h4>
                        )}
                        {q.passageText && (
                          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed font-serif whitespace-pre-line text-justify">
                            {q.passageText}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="question-print-block text-[15px] leading-snug bg-slate-50/40 px-3 py-2 rounded-lg border border-slate-100 print:bg-transparent print:border-0 print:p-0 print:mb-1">
                    <div className="flex items-start justify-between gap-2 mb-1 print:mb-0.5">
                      <div className="font-bold text-slate-900 text-justify flex-1">
                        Câu {index + 1}: <span className="font-normal text-slate-900"><MathText text={q.question} /></span>
                      </div>
                      {(hasStemImage || hasOptionImgs) && (
                        <span className="print:hidden flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                          <ImageIcon className="w-3 h-3 text-indigo-600" />
                          <span>{hasStemImage ? 'Có ảnh đề' : 'Đáp án dạng ảnh'}</span>
                        </span>
                      )}
                    </div>

                    {hasStemImage && (
                      <div className="mb-2 pl-4">
                        <QuestionImageViewer
                          src={q.imageUrl}
                          caption={q.imageCaption}
                          type="question"
                        />
                      </div>
                    )}

                    {/* Adaptive 4 / 2 / 1 Column Options Grid */}
                    <div className={`grid ${optGridClass} gap-x-4 gap-y-1 pl-4 print:gap-y-0`}>
                      {(['A', 'B', 'C', 'D'] as const).map(letter => {
                        const isCorrect = showAnswers && q.answer === letter;
                        const optImg = q.optionImages?.[letter];
                        const optText = cleanOptionText(q.options[letter]);

                        return (
                          <div
                            key={letter}
                            onClick={() => handleSelectCorrectAnswer(index, letter)}
                            className={`px-2 py-1 rounded-md border text-[14.5px] flex flex-col justify-between cursor-pointer transition-all print:border-0 print:p-0 print:bg-transparent ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950'
                                : 'bg-white/70 border-transparent text-slate-900 hover:border-slate-300 hover:bg-white'
                            }`}
                            title={onUpdateTest ? `Nhấp để đặt ${letter} làm đáp án đúng` : undefined}
                          >
                            <div className="flex items-start w-full">
                              <span className={`mr-1.5 flex-shrink-0 ${
                                isCorrect ? 'font-bold text-emerald-700' : 'text-slate-900'
                              }`}>
                                {letter}.
                              </span>
                              <span className="flex-1 text-justify leading-snug">
                                {optText ? <MathText text={optText} isOption /> : (!optImg ? '(Trống)' : '')}
                              </span>
                              {isCorrect && (
                                <span className="print:hidden ml-2 text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5 flex-shrink-0">
                                  <CheckCircle2 className="w-3 h-3" /> Đúng
                                </span>
                              )}
                            </div>

                            {optImg && (
                              <div className="mt-1.5 pl-5" onClick={e => e.stopPropagation()}>
                                <QuestionImageViewer
                                  src={optImg}
                                  type="option"
                                  optionLetter={letter}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer for Question: Length Balance status and Answer */}
                    <div className="mt-2.5 pl-3 flex items-center justify-between text-xs">
                      {showAnswers ? (
                        <div className="w-full space-y-1.5">
                          <div className="text-emerald-800 font-bold bg-emerald-100/80 border border-emerald-300 px-3 py-1.5 rounded-xl flex items-center gap-2 flex-wrap">
                            <span>Đáp án đúng:</span>
                            <span className="text-white bg-emerald-700 px-2 py-0.5 rounded text-xs font-bold">{q.answer}</span>
                            <span className="font-bold text-emerald-950 text-xs">
                              <MathText text={cleanOptionText(q.options[q.answer as 'A'|'B'|'C'|'D'] || q.correctAnswerText || '')} isOption />
                            </span>
                            {/* Preview image of correct option if option is image */}
                            {q.optionImages?.[q.answer as 'A'|'B'|'C'|'D'] && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-900 bg-white/70 px-2 py-0.5 rounded border border-emerald-300">
                                <ImageIcon className="w-3 h-3 text-emerald-700" />
                                <span>Ảnh phương án {q.answer}</span>
                              </span>
                            )}
                          </div>
                          {!test.isManualUpload && ((q as any).textbookPage || q.explanation) && (
                            <div className="text-slate-800 bg-amber-50/90 p-2.5 rounded-xl border border-amber-200 text-xs space-y-1.5 leading-relaxed">
                              {(q as any).textbookPage && (
                                <p className="font-semibold text-amber-950 flex items-center gap-1.5">
                                  <BookOpen className="h-3.5 w-3.5 text-amber-700 flex-shrink-0" />
                                  <span>Vị trí trong SGK: <strong className="font-bold underline decoration-amber-400">{(q as any).textbookPage}</strong></span>
                                </p>
                              )}
                              {q.explanation && (
                                <div className="flex items-start gap-1.5 text-slate-800 text-justify">
                                  <span className="font-bold text-amber-900 flex-shrink-0">💡 Giải thích:</span>
                                  <span><MathText text={q.explanation} /></span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] print:hidden">
                          4 phương án có độ dài tương đương ({balance.minLen} - {balance.maxLen} ký tự)
                        </span>
                      )}
                    </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Section 2: True/False */}
        {hasTF && (
          <div className="mb-5">
            <h3 className="text-sm md:text-[15px] font-bold text-slate-900 uppercase">
              {tfSectionNum}. PHẦN TRẮC NGHIỆM ĐÚNG – SAI ({formatPointsVi(sectionPts.tf)} điểm)
            </h3>
            <p className="italic text-xs md:text-sm text-slate-800 mb-2">
              Thí sinh trả lời từ Câu 1 đến Câu {tfCount}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.
            </p>
            <div className="space-y-3 print:space-y-1.5">
              {test.trueFalseQuestions.map((q, index) => (
                <div key={index} className="question-print-block text-[15px] leading-snug bg-slate-50/40 px-3 py-2 rounded-lg border border-slate-200 print:bg-transparent print:border-0 print:p-0 print:mb-1">
                  <div className="mb-1">
                    <div className="font-normal text-slate-900 leading-snug text-justify">
                      <span className="font-bold text-slate-900 mr-1">Câu {index + 1}:</span>
                      <MathText text={q.scenario} />
                    </div>
                    {q.imageUrl && (
                      <div className="mt-2 pl-4">
                        <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 pl-4 print:space-y-0">
                    {q.statements.map((s, sIndex) => (
                      <div key={sIndex} className="flex items-start text-[14.5px]">
                        <span className="mr-1.5 text-slate-900 flex-shrink-0">{String.fromCharCode(97 + sIndex)})</span>
                        <div className="flex-1">
                          <div className="text-slate-900 text-justify leading-snug"><MathText text={s.statement} /></div>
                          {showAnswers && (
                            <div className="mt-1 space-y-1">
                              <p className={`font-bold text-xs ${s.answer ? 'text-emerald-700' : 'text-rose-600'}`}>
                                Đáp án đúng: {s.answer ? 'Đúng' : 'Sai'}
                              </p>
                              {!test.isManualUpload && ((s as any).textbookPage || s.explanation) && (
                                <div className="text-slate-800 bg-amber-50/90 p-2 rounded-lg border border-amber-200 text-xs space-y-1 leading-relaxed">
                                  {(s as any).textbookPage && (
                                    <p className="font-semibold text-amber-950 flex items-center gap-1">
                                      <BookOpen className="h-3 w-3 text-amber-700 flex-shrink-0" />
                                      <span>Vị trí trong SGK: <strong className="font-bold underline decoration-amber-400">{(s as any).textbookPage}</strong></span>
                                    </p>
                                  )}
                                  {s.explanation && (
                                    <div className="flex items-start gap-1 text-slate-800 text-justify">
                                      <span className="font-bold text-amber-900 flex-shrink-0">💡 Căn cứ SGK:</span>
                                      <span><MathText text={s.explanation} /></span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 3: Essay */}
        {hasEssay && (
          <div className="mb-5">
            <h3 className="text-sm md:text-[15px] font-bold text-slate-900 uppercase">
              {essaySectionNum}. PHẦN TỰ LUẬN ({formatPointsVi(sectionPts.essay)} điểm)
            </h3>
            <p className="italic text-xs md:text-sm text-slate-800 mb-2">
              Thí sinh trả lời từ Câu 1 đến Câu {essayCount}.
            </p>
            <div className="space-y-3 print:space-y-1.5">
              {test.essayQuestions.map((q, index) => (
                <div key={index} className="question-print-block text-[15px] leading-snug bg-slate-50/40 px-3 py-2 rounded-lg border border-slate-200 print:bg-transparent print:border-0 print:p-0 print:mb-1">
                  <div className="font-semibold mb-1 text-slate-900 text-justify leading-snug">
                    Câu {index + 1}: <span className="font-normal text-slate-900"><MathText text={q.question} /></span>
                  </div>
                  {q.imageUrl && (
                    <div className="my-2 pl-4">
                      <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                    </div>
                  )}
                  {showAnswers && (
                    <div className="mt-2 text-slate-700 bg-white p-3 rounded-lg border border-slate-200 text-sm shadow-xs">
                      <p className="font-bold text-sky-800 mb-1">Hướng dẫn chấm & Gợi ý đáp án SGK:</p>
                      <div className="leading-relaxed text-slate-700 text-justify"><MathText as="div" text={q.suggestedAnswer} /></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Official End & 2-Column Signature Footer */}
        <div className="question-print-block mt-6 text-center text-sm text-slate-900">
          <div className="font-bold">--- HẾT ---</div>
          <div className="italic text-xs md:text-sm mb-3">(Giám thị không giải thích gì thêm)</div>
          <div className="grid grid-cols-2 gap-4 text-center max-w-2xl mx-auto">
            <div>
              <div className="font-bold">{meta.leadTitle}</div>
              <div className="italic text-xs md:text-sm">(Ký, ghi rõ họ tên)</div>
              <div className="h-14"></div>
              <div className="font-bold">{meta.leadName}</div>
            </div>
            <div>
              <div className="font-bold">{meta.authorTitle}</div>
              <div className="italic text-xs md:text-sm">(Ký, ghi rõ họ tên)</div>
              <div className="h-14"></div>
              <div className="font-bold">{meta.authorName}</div>
            </div>
          </div>
        </div>

        {showAnswers && (hasMC || hasTF || (test.essayQuestions && test.essayQuestions.length > 0)) && (
          <AnswerKey test={test} />
        )}
      </div>
    </div>
  );
};

export default GeneratedTest;
