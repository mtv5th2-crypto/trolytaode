import React, { useState, useEffect } from 'react';
import { Test, MultipleChoiceQuestion } from '../types';
import AnswerKey from './AnswerKey';
import { randomizeTestAnswers, checkOptionsLengthBalance, shuffleFullExamQuestionsAndOptions } from '../data/textbookData';
import { cleanOptionText } from '../utils/examShuffle';
import { QuestionImageViewer } from './QuestionImageViewer';
import { MathText } from './MathText';
import { Shuffle, CheckCircle2, BookOpen, Sparkles, HelpCircle, Layers, Pencil, Check, X, Image as ImageIcon, Save, Smartphone } from 'lucide-react';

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

      <div id="print-area">
        <div className="text-center mb-8">
          {isEditingTitle ? (
            <div className="max-w-xl mx-auto flex items-center gap-2 mb-2 print:hidden">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') setIsEditingTitle(false);
                }}
                autoFocus
                className="w-full px-3 py-1.5 border-2 border-indigo-500 rounded-lg text-center font-bold text-slate-800 text-lg uppercase focus:outline-none"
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
          ) : (
            <div className="inline-flex items-center justify-center gap-2 group">
              <h2 className="text-xl md:text-2xl font-bold uppercase text-slate-800 tracking-wide">
                {test.title}
              </h2>
              {onUpdateTest && (
                <button
                  type="button"
                  onClick={() => setIsEditingTitle(true)}
                  className="print:hidden opacity-40 group-hover:opacity-100 p-1 hover:bg-slate-100 text-indigo-600 rounded-md transition"
                  title="Bấm để đổi tên đề kiểm tra"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
          <p className="text-slate-600 mt-1">Thời gian làm bài: {test.duration} phút</p>
        </div>

        {/* Section 1: Multiple Choice */}
        {hasMC && (
          <div className="mb-10">
            <div className="flex items-center justify-between border-b-2 border-slate-200 pb-2 mb-4">
              <h3 className="text-lg font-bold text-slate-800">{mcSectionNum}. PHẦN TRẮC NGHIỆM ({mcCount} CÂU)</h3>
              <span className="text-xs text-slate-500 italic print:hidden">
                {showAnswers ? 'Bấm vào phương án để thay đổi đáp án đúng nếu cần' : 'Mỗi câu hỏi có 4 phương án, 1 đáp án đúng'}
              </span>
            </div>

            <div className="space-y-6">
              {test.multipleChoiceQuestions.map((q, index) => {
                const balance = checkOptionsLengthBalance(q.options);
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
                      <div className="bg-gradient-to-br from-indigo-50/80 via-slate-50 to-white border-2 border-indigo-200 rounded-2xl p-5 sm:p-6 shadow-xs my-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-100">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-2xs">
                              <span>📌 CHÚ THÍCH: ĐOẠN VĂN ĐỀ BÀI</span>
                            </span>
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-lg text-xs font-extrabold">
                              Dùng cho Câu {startQ} đến Câu {endQ}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {q.groupType === 'cloze' && (
                              <span className="px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                                Bài điền từ (Cloze Test)
                              </span>
                            )}
                            {q.groupType === 'reading' && (
                              <span className="px-2.5 py-1 bg-blue-100 text-blue-900 border border-blue-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                                Bài đọc hiểu (Reading Comprehension)
                              </span>
                            )}
                            {q.groupType === 'flyer' && (
                              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-bold uppercase tracking-wider">
                                Tờ rơi / Thông báo (Flyer / Leaflet)
                              </span>
                            )}
                          </div>
                        </div>

                        {displayInstruction && (
                          <p className="text-xs sm:text-sm font-bold text-slate-800 italic text-justify">
                            {displayInstruction}
                          </p>
                        )}

                        {q.passageTitle && (
                          <h4 className="text-center font-black text-sm uppercase tracking-wide text-slate-900 border-b border-slate-200 pb-2">
                            {q.passageTitle}
                          </h4>
                        )}

                        {q.passageText && (
                          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed font-serif whitespace-pre-line text-justify bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                            {q.passageText}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="question-print-block text-base bg-slate-50/50 p-3.5 rounded-xl border border-slate-100">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="font-semibold text-slate-900 leading-relaxed text-justify flex-1">
                        Câu {index + 1}: <span className="font-normal text-slate-800"><MathText text={q.question} /></span>
                      </div>
                      {/* Badge if question has image */}
                      {(hasStemImage || hasOptionImgs) && (
                        <span className="print:hidden flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                          <ImageIcon className="w-3 h-3 text-indigo-600" />
                          <span>{hasStemImage ? 'Có ảnh đề' : 'Đáp án dạng ảnh'}</span>
                        </span>
                      )}
                    </div>

                    {/* Question Stem Image (Hình ảnh đề bài) */}
                    {hasStemImage && (
                      <div className="mb-3 pl-3">
                        <QuestionImageViewer
                          src={q.imageUrl}
                          caption={q.imageCaption}
                          type="question"
                        />
                      </div>
                    )}

                    {/* Answer Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pl-3">
                      {(['A', 'B', 'C', 'D'] as const).map(letter => {
                        const isCorrect = showAnswers && q.answer === letter;
                        const optImg = q.optionImages?.[letter];
                        const optText = cleanOptionText(q.options[letter]);

                        return (
                          <div
                            key={letter}
                            onClick={() => handleSelectCorrectAnswer(index, letter)}
                            className={`p-2.5 rounded-xl border text-sm flex flex-col justify-between cursor-pointer transition-all ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950 shadow-xs ring-1 ring-emerald-400'
                                : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                            title={onUpdateTest ? `Nhấp để đặt ${letter} làm đáp án đúng` : undefined}
                          >
                            <div className="flex items-start w-full">
                              <span className={`font-bold mr-2 w-5 h-5 rounded-md flex items-center justify-center text-xs flex-shrink-0 ${
                                isCorrect ? 'bg-emerald-600 text-white' : 'text-sky-700 bg-sky-50'
                              }`}>
                                {letter}.
                              </span>
                              <span className="flex-1 text-justify leading-relaxed">
                                {optText ? <MathText text={optText} isOption /> : (!optImg ? '(Trống)' : '')}
                              </span>
                              {isCorrect && (
                                <span className="print:hidden ml-2 text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5 flex-shrink-0">
                                  <CheckCircle2 className="w-3 h-3" /> Đúng
                                </span>
                              )}
                            </div>

                            {/* Option Diagram / Image if present */}
                            {optImg && (
                              <div className="mt-2 pl-7" onClick={e => e.stopPropagation()}>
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
                          {((q as any).textbookPage || q.explanation) && (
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
          <div className="mb-10">
            <h3 className="text-lg font-bold border-b-2 border-slate-200 pb-2 mb-4 text-slate-800">
              {tfSectionNum}. PHẦN ĐÚNG - SAI ({tfCount} TÌNH HUỐNG)
            </h3>
            <div className="space-y-6">
              {test.trueFalseQuestions.map((q, index) => (
                <div key={index} className="question-print-block text-base bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                  <div className="bg-white border border-slate-200 p-3.5 rounded-lg mb-3 shadow-xs">
                    <div className="font-normal text-slate-800 leading-relaxed text-justify">
                      <span className="font-bold text-slate-900 mr-1.5">Câu {index + 1 + mcCount}.</span>
                      <MathText text={q.scenario} />
                    </div>
                    {/* Scenario Diagram Image if present */}
                    {q.imageUrl && (
                      <div className="mt-2.5">
                        <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2.5 pl-2">
                    {q.statements.map((s, sIndex) => (
                      <div key={sIndex} className="flex items-start bg-white p-2.5 rounded-lg border border-slate-200 text-sm">
                        <span className="font-bold mr-2 text-sky-700">{String.fromCharCode(97 + sIndex)})</span>
                        <div className="flex-1">
                          <div className="text-slate-800 text-justify leading-relaxed"><MathText text={s.statement} /></div>
                          {showAnswers && (
                            <div className="mt-1.5 space-y-1.5">
                              <p className={`font-bold text-xs ${s.answer ? 'text-emerald-700' : 'text-rose-600'}`}>
                                Đáp án đúng: {s.answer ? 'Đúng' : 'Sai'}
                              </p>
                              {((s as any).textbookPage || s.explanation) && (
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
          <div>
            <h3 className="text-lg font-bold border-b-2 border-slate-200 pb-2 mb-4 text-slate-800">
              {essaySectionNum}. PHẦN TỰ LUẬN ({test.essayQuestions.length} CÂU)
            </h3>
            <div className="space-y-6">
              {test.essayQuestions.map((q, index) => (
                <div key={index} className="question-print-block text-base bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                  <div className="font-semibold mb-2 text-slate-900 text-justify leading-relaxed">
                    Câu {index + 1 + mcCount + tfCount}: <span className="font-normal text-slate-800"><MathText text={q.question} /></span>
                  </div>
                  {/* Essay Diagram Image if present */}
                  {q.imageUrl && (
                    <div className="my-2.5">
                      <QuestionImageViewer src={q.imageUrl} caption={q.imageCaption} type="question" />
                    </div>
                  )}
                  {showAnswers && (
                    <div className="mt-3 text-slate-700 bg-white p-3.5 rounded-lg border border-slate-200 text-sm shadow-xs">
                      <p className="font-bold text-sky-800 mb-1">Hướng dẫn chấm & Gợi ý đáp án SGK:</p>
                      <div className="leading-relaxed text-slate-700 text-justify"><MathText as="div" text={q.suggestedAnswer} /></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {showAnswers && (hasMC || hasTF || (test.essayQuestions && test.essayQuestions.length > 0)) && (
          <AnswerKey test={test} />
        )}
      </div>
    </div>
  );
};

export default GeneratedTest;
