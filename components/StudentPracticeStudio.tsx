import React, { useState, useEffect, useRef } from 'react';
import {
  Test,
  TestGenerationOptions,
  ContentBlock,
  QuestionDifficulty,
  User,
} from '../types';
import { CURRICULUM_DATA } from '../constants';
import { generateTest } from '../services/geminiService';
import { MathText } from './MathText';
import { QuestionImageViewer } from './QuestionImageViewer';
import {
  BookOpen,
  Clock,
  Layers,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Send,
  GraduationCap,
  Target,
  Hash,
  FileQuestion,
  Award,
  X,
  HelpCircle,
} from 'lucide-react';

interface Props {
  currentUser?: User | null;
}

type QuestionTypeOption = 'multiple_choice' | 'true_false' | 'essay' | 'mixed';
type DifficultyOption = 'knowledge' | 'comprehension' | 'application' | 'mixed';

export const StudentPracticeStudio: React.FC<Props> = ({ currentUser }) => {
  const grades = Object.keys(CURRICULUM_DATA);

  // 1. Khối lớp
  const [grade, setGrade] = useState<string>(grades[0] || 'Lớp 10');

  // 2. Chủ đề
  const topicsForGrade = Object.keys(CURRICULUM_DATA[grade] || {});
  const [topic, setTopic] = useState<string>(topicsForGrade[0] || '');

  // 3. Bài học
  const chaptersForTopic = CURRICULUM_DATA[grade]?.[topic] || [];
  const [chapter, setChapter] = useState<string>(chaptersForTopic[0] || '');

  // 4. Dạng câu hỏi
  const [questionType, setQuestionType] = useState<QuestionTypeOption>('multiple_choice');

  // 5. Số câu hỏi
  const [questionCount, setQuestionCount] = useState<number>(10);

  // 6. Mức độ
  const [difficulty, setDifficulty] = useState<DifficultyOption>('mixed');

  // 7. Thời gian (phút)
  const [duration, setDuration] = useState<number>(15);

  // Practice test & interactive state
  const [practiceTest, setPracticeTest] = useState<Test | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Student answers during practice
  const [mcAnswers, setMcAnswers] = useState<Record<number, string>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<number, Record<number, boolean>>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Countdown timer state
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync topic when grade changes
  const handleGradeChange = (newGrade: string) => {
    setGrade(newGrade);
    const nextTopics = Object.keys(CURRICULUM_DATA[newGrade] || {});
    const firstTopic = nextTopics[0] || '';
    setTopic(firstTopic);
    const nextChapters = CURRICULUM_DATA[newGrade]?.[firstTopic] || [];
    setChapter(nextChapters[0] || '');
  };

  // Sync lesson when topic changes
  const handleTopicChange = (newTopic: string) => {
    setTopic(newTopic);
    const nextChapters = CURRICULUM_DATA[grade]?.[newTopic] || [];
    setChapter(nextChapters[0] || '');
  };

  // Manage countdown timer when practicing
  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (practiceTest && !isSubmitted && secondsLeft > 0) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setIsSubmitted(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [practiceTest, isSubmitted, secondsLeft > 0]);

  const distributeDifficulty = (count: number, diff: DifficultyOption): QuestionDifficulty => {
    if (count <= 0) return { knowledge: 0, comprehension: 0, application: 0 };
    if (diff === 'knowledge') {
      return { knowledge: count, comprehension: 0, application: 0 };
    }
    if (diff === 'comprehension') {
      return { knowledge: 0, comprehension: count, application: 0 };
    }
    if (diff === 'application') {
      return { knowledge: 0, comprehension: 0, application: count };
    }
    // mixed: 40% Biết, 40% Hiểu, 20% Vận dụng
    const k = Math.max(1, Math.round(count * 0.4));
    const c = Math.max(0, Math.round(count * 0.4));
    const a = Math.max(0, count - k - c);
    return { knowledge: k, comprehension: c, application: a };
  };

  const handleGeneratePractice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validCount = Math.max(1, Math.min(45, Number(questionCount) || 10));
    const validDuration = Math.max(1, Math.min(180, Number(duration) || 15));

    let numMultipleChoice: QuestionDifficulty = { knowledge: 0, comprehension: 0, application: 0 };
    let numTrueFalse = 0;
    let numEssay: QuestionDifficulty = { knowledge: 0, comprehension: 0, application: 0 };

    if (questionType === 'multiple_choice') {
      numMultipleChoice = distributeDifficulty(validCount, difficulty);
    } else if (questionType === 'true_false') {
      numTrueFalse = validCount;
    } else if (questionType === 'essay') {
      numEssay = distributeDifficulty(validCount, difficulty);
    } else {
      // Kết hợp: ~80% Trắc nghiệm 4 lựa chọn + ~20% Đúng/Sai
      const tfCount = Math.max(1, Math.round(validCount * 0.2));
      const mcCount = Math.max(1, validCount - tfCount);
      numMultipleChoice = distributeDifficulty(mcCount, difficulty);
      numTrueFalse = tfCount;
    }

    const block: ContentBlock = {
      id: Date.now().toString(),
      grade,
      topic,
      chapter,
      numMultipleChoice,
      numTrueFalse,
      numEssay,
    };

    const difficultyLabel =
      difficulty === 'knowledge'
        ? 'Mức độ: Nhận biết'
        : difficulty === 'comprehension'
        ? 'Mức độ: Thông hiểu'
        : difficulty === 'application'
        ? 'Mức độ: Vận dụng'
        : 'Mức độ: Tổng hợp';

    const options: TestGenerationOptions = {
      title: `Đề ôn luyện ${grade} - ${chapter} (${difficultyLabel})`,
      contentBlocks: [block],
      duration: validDuration,
    };

    setIsLoading(true);
    setError(null);
    setPracticeTest(null);
    setIsSubmitted(false);
    setMcAnswers({});
    setTfAnswers({});
    setEssayAnswers({});

    try {
      const generated = await generateTest(options);
      generated.title = options.title || generated.title;
      generated.duration = validDuration;
      setPracticeTest(generated);
      setSecondsLeft(validDuration * 60);
    } catch (err: any) {
      console.error('Student practice generation error:', err);
      setError(err?.message || 'Đã có lỗi xảy ra khi tạo câu hỏi ôn luyện. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetCurrentPractice = () => {
    if (!practiceTest) return;
    setMcAnswers({});
    setTfAnswers({});
    setEssayAnswers({});
    setIsSubmitted(false);
    setSecondsLeft((practiceTest.duration || duration || 15) * 60);
  };

  const handleClosePractice = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPracticeTest(null);
    setIsSubmitted(false);
    setMcAnswers({});
    setTfAnswers({});
    setEssayAnswers({});
    setError(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Compute score when submitted
  const computePracticeResult = () => {
    if (!practiceTest) {
      return {
        mcCorrect: 0,
        mcTotal: 0,
        tfCorrectStatements: 0,
        tfTotalStatements: 0,
        totalScore10: 0,
      };
    }

    const mcList = practiceTest.multipleChoiceQuestions || [];
    const tfList = practiceTest.trueFalseQuestions || [];

    let mcCorrect = 0;
    mcList.forEach((q, idx) => {
      const chosen = (mcAnswers[idx] || '').trim().toUpperCase();
      const correct = (q.answer || '').trim().toUpperCase();
      if (chosen && chosen === correct) {
        mcCorrect++;
      }
    });

    let tfCorrectStatements = 0;
    let tfTotalStatements = 0;
    tfList.forEach((q, qIdx) => {
      (q.statements || []).forEach((st, sIdx) => {
        tfTotalStatements++;
        const studentVal = tfAnswers[qIdx]?.[sIdx];
        if (studentVal !== undefined && studentVal === Boolean(st.answer)) {
          tfCorrectStatements++;
        }
      });
    });

    const totalObjectiveItems = mcList.length + tfTotalStatements;
    const correctObjectiveItems = mcCorrect + tfCorrectStatements;
    const totalScore10 =
      totalObjectiveItems > 0
        ? Number(((correctObjectiveItems / totalObjectiveItems) * 10).toFixed(2))
        : 0;

    return {
      mcCorrect,
      mcTotal: mcList.length,
      tfCorrectStatements,
      tfTotalStatements,
      totalScore10,
    };
  };

  const resultStats = computePracticeResult();

  const totalAnsweredCount =
    Object.keys(mcAnswers).length +
    Object.keys(tfAnswers).filter((k) => Object.keys(tfAnswers[Number(k)] || {}).length > 0).length +
    Object.keys(essayAnswers).filter((k) => (essayAnswers[Number(k)] || '').trim().length > 0).length;

  const totalQuestionsInTest = practiceTest
    ? (practiceTest.multipleChoiceQuestions?.length || 0) +
      (practiceTest.trueFalseQuestions?.length || 0) +
      (practiceTest.essayQuestions?.length || 0)
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT PANEL: 7 Allowed Configuration Fields for Student Practice */}
      <div className="lg:col-span-4 print:hidden">
        <div className="bg-white rounded-2xl shadow-md border border-indigo-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 via-sky-600 to-teal-600 p-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
                <GraduationCap className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="text-sm font-black uppercase tracking-wide">
                  Tự Ôn Luyện Kiến Thức Học Sinh
                </h2>
                <p className="text-[11px] text-sky-100 font-medium">
                  {currentUser?.role === 'student'
                    ? `Tài khoản Học sinh: ${currentUser.fullName}`
                    : 'Tạo câu hỏi ôn luyện theo bài học SGK Tin học 10, 11, 12'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleGeneratePractice} className="p-4 space-y-4 text-xs">
            {/* 1. Khối lớp */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                <span>1. Khối lớp:</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {grades.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGradeChange(g)}
                    className={`py-2 px-2 rounded-xl font-bold text-xs border transition ${
                      grade === g
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Chủ đề */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-600" />
                <span>2. Chủ đề:</span>
              </label>
              <select
                value={topic}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {topicsForGrade.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Bài học */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                <span>3. Bài học:</span>
              </label>
              <select
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {chaptersForTopic.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Dạng câu hỏi */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <FileQuestion className="w-3.5 h-3.5 text-amber-600" />
                <span>4. Dạng câu hỏi:</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'multiple_choice', label: 'Trắc nghiệm 4 lựa chọn' },
                  { id: 'true_false', label: 'Trắc nghiệm Đúng / Sai' },
                  { id: 'essay', label: 'Tự luận' },
                  { id: 'mixed', label: 'Kết hợp (TN + Đúng/Sai)' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQuestionType(item.id as QuestionTypeOption)}
                    className={`py-2 px-2.5 rounded-xl font-bold text-[11px] border text-left transition ${
                      questionType === item.id
                        ? 'bg-sky-50 text-sky-900 border-sky-500 ring-1 ring-sky-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Số câu hỏi */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-indigo-600" />
                  <span>5. Số câu hỏi:</span>
                </span>
                <span className="text-[11px] font-bold text-indigo-700">{questionCount} câu</span>
              </label>
              <div className="flex items-center gap-1.5 mb-2">
                {[5, 10, 15, 20, 25].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs border transition ${
                      questionCount === num
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={40}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 text-center focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* 6. Mức độ */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-rose-600" />
                <span>6. Mức độ câu hỏi:</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'knowledge', label: 'Nhận biết (Biết)' },
                  { id: 'comprehension', label: 'Thông hiểu (Hiểu)' },
                  { id: 'application', label: 'Vận dụng' },
                  { id: 'mixed', label: 'Tổng hợp các mức độ' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setDifficulty(lvl.id as DifficultyOption)}
                    className={`py-2 px-2.5 rounded-xl font-bold text-[11px] border text-left transition ${
                      difficulty === lvl.id
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-500 ring-1 ring-emerald-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 7. Thời gian */}
            <div>
              <label className="block font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-600" />
                  <span>7. Thời gian làm bài (phút):</span>
                </span>
                <span className="text-[11px] font-bold text-teal-700">{duration} phút</span>
              </label>
              <div className="flex items-center gap-1.5 mb-2">
                {[10, 15, 20, 30, 45].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDuration(min)}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs border transition ${
                      duration === min
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {min}p
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={180}
                value={duration}
                onChange={(e) => setDuration(Math.max(1, Math.min(180, Number(e.target.value) || 15)))}
                className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 text-center focus:border-teal-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 via-sky-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 text-white font-black rounded-xl shadow-md transition flex items-center justify-center gap-2 text-xs disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>
                {isLoading ? 'Đang tạo câu hỏi ôn luyện...' : 'Tạo Câu Hỏi Ôn Luyện Ngay'}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* RIGHT PANEL: Interactive Practice Area */}
      <div className="lg:col-span-8">
        {isLoading && (
          <div className="bg-white rounded-2xl p-10 shadow-md border border-indigo-200 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mx-auto animate-pulse">
              <Sparkles className="w-7 h-7 text-indigo-600" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              Đang khởi tạo bộ câu hỏi ôn luyện theo yêu cầu của em...
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Hệ thống đang trích xuất kiến thức từ <strong>SGK Tin học {grade}</strong> ({topic} •{' '}
              {chapter}) với <strong>{questionCount} câu hỏi</strong> và thời gian làm bài{' '}
              <strong>{duration} phút</strong>.
            </p>
          </div>
        )}

        {!isLoading && !practiceTest && (
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-indigo-200/80 text-center flex flex-col items-center justify-center min-h-[430px]">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4 border border-indigo-200">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Không Gian Tự Ôn Luyện Dành Cho Học Sinh
            </h2>
            <p className="text-slate-500 max-w-lg text-xs sm:text-sm leading-relaxed">
              Chọn <strong>Khối lớp, Chủ đề, Bài học, Dạng câu hỏi, Số câu hỏi, Mức độ</strong> và{' '}
              <strong>Thời gian</strong> ở khung bên trái, sau đó nhấn{' '}
              <strong>"Tạo Câu Hỏi Ôn Luyện Ngay"</strong> để bắt đầu làm bài trắc nghiệm, tự chấm
              điểm và xem lời giải chi tiết theo sách giáo khoa.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl text-left">
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <div className="text-xs font-extrabold text-indigo-800">1. Tự chọn bài học</div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Ôn tập đúng trọng tâm từng bài học hoặc chủ đề trong SGK Tin học 10, 11, 12.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                <div className="text-xs font-extrabold text-sky-800">2. Bấm giờ thực tế</div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Rèn kỹ năng phân bổ thời gian làm bài với đồng hồ đếm ngược theo số phút đã chọn.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-xs font-extrabold text-emerald-800">3. Giải thích chi tiết</div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Nộp bài để xem ngay điểm số, đáp án đúng/sai và lời giải trích dẫn từ SGK.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isLoading && practiceTest && (
          <div className="space-y-4">
            {/* Sticky Timer & Practice Toolbar */}
            <div className="sticky top-16 z-20 bg-white p-3.5 rounded-2xl border border-indigo-200 shadow-md flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`px-3 py-1.5 rounded-xl font-mono font-black text-sm flex items-center gap-1.5 border ${
                    isSubmitted
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : secondsLeft <= 60
                      ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>{isSubmitted ? 'Đã nộp bài' : formatTime(secondsLeft)}</span>
                </div>
                <div className="text-xs font-semibold text-slate-700">
                  Đã trả lời:{' '}
                  <span className="font-black text-indigo-700">
                    {totalAnsweredCount}/{totalQuestionsInTest}
                  </span>{' '}
                  câu
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isSubmitted ? (
                  <button
                    type="button"
                    onClick={() => setIsSubmitted(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Nộp bài &amp; Xem đáp án</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetCurrentPractice}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Làm lại đề này</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClosePractice}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs flex items-center gap-1 transition"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Đóng đề</span>
                </button>
              </div>
            </div>

            {/* Score Banner after Submission */}
            {isSubmitted && (
              <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-700 text-white p-5 rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                    <Award className="w-7 h-7 text-amber-300" />
                  </div>
                  <div>
                    <div className="text-xs uppercase font-bold text-emerald-100 tracking-wider">
                      Kết quả tự ôn luyện của em
                    </div>
                    <h3 className="text-lg font-black">{practiceTest.title}</h3>
                    <div className="text-xs text-emerald-100 mt-0.5 flex flex-wrap gap-3">
                      {resultStats.mcTotal > 0 && (
                        <span>
                          Trắc nghiệm 4 lựa chọn:{' '}
                          <strong>
                            {resultStats.mcCorrect}/{resultStats.mcTotal} câu đúng
                          </strong>
                        </span>
                      )}
                      {resultStats.tfTotalStatements > 0 && (
                        <span>
                          Đúng / Sai:{' '}
                          <strong>
                            {resultStats.tfCorrectStatements}/{resultStats.tfTotalStatements} ý đúng
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {(resultStats.mcTotal > 0 || resultStats.tfTotalStatements > 0) && (
                  <div className="bg-white text-slate-900 px-5 py-3 rounded-2xl text-center shrink-0 shadow-xs">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Điểm trắc nghiệm</div>
                    <div className="text-2xl font-black text-emerald-700">
                      {resultStats.totalScore10} <span className="text-xs font-bold text-slate-500">/ 10</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Practice Questions Content */}
            <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 sm:p-7 space-y-6">
              <div className="border-b border-slate-200 pb-4 text-center">
                <h1 className="text-base sm:text-lg font-black text-slate-900 uppercase">
                  {practiceTest.title}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {grade} • {topic} • Thời gian: {practiceTest.duration} phút
                </p>
              </div>

              {/* PHẦN I: TRẮC NGHIỆM 4 LỰA CHỌN */}
              {Array.isArray(practiceTest.multipleChoiceQuestions) &&
                practiceTest.multipleChoiceQuestions.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-black uppercase text-indigo-900 bg-indigo-50 px-3.5 py-2 rounded-xl border border-indigo-200">
                      PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn ({practiceTest.multipleChoiceQuestions.length} câu)
                    </h2>

                    {practiceTest.multipleChoiceQuestions.map((q, qIdx) => {
                      const selected = mcAnswers[qIdx];
                      const correct = (q.answer || '').trim().toUpperCase();
                      const isCorrect = isSubmitted && selected === correct;

                      return (
                        <div
                          key={qIdx}
                          className={`p-4 rounded-2xl border transition space-y-3 ${
                            !isSubmitted
                              ? selected
                                ? 'border-indigo-300 bg-indigo-50/20'
                                : 'border-slate-200 bg-white'
                              : isCorrect
                              ? 'border-emerald-300 bg-emerald-50/30'
                              : 'border-rose-300 bg-rose-50/20'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs sm:text-sm text-slate-900 leading-relaxed text-justify flex-1">
                              <span className="font-black text-indigo-700 mr-1.5">
                                Câu {qIdx + 1}:
                              </span>
                              <MathText text={q.question} />
                            </div>
                            {isSubmitted && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 flex items-center gap-1 ${
                                  isCorrect
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {isCorrect ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Đúng</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Đáp án: {correct}</span>
                                  </>
                                )}
                              </span>
                            )}
                          </div>

                          {q.imageUrl && (!q.imagePosition || q.imagePosition === 'question') && (
                            <div className="my-2">
                              <QuestionImageViewer
                                src={q.imageUrl}
                                alt={`Hình minh họa Câu ${qIdx + 1}`}
                                caption={q.imageCaption}
                              />
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                              const optText = q.options?.[letter] || '';
                              const isChosen = selected === letter;
                              const isRightOption = isSubmitted && correct === letter;
                              const isWrongChosen = isSubmitted && isChosen && correct !== letter;

                              return (
                                <button
                                  key={letter}
                                  type="button"
                                  disabled={isSubmitted}
                                  onClick={() =>
                                    setMcAnswers((prev) => ({ ...prev, [qIdx]: letter }))
                                  }
                                  className={`p-2.5 rounded-xl border text-left text-xs sm:text-sm transition flex items-start gap-2.5 ${
                                    isRightOption
                                      ? 'bg-emerald-100/90 border-emerald-500 text-emerald-950 font-bold'
                                      : isWrongChosen
                                      ? 'bg-rose-100/80 border-rose-400 text-rose-900'
                                      : isChosen
                                      ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-2xs'
                                      : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <span
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                                      isRightOption
                                        ? 'bg-emerald-600 text-white'
                                        : isWrongChosen
                                        ? 'bg-rose-600 text-white'
                                        : isChosen
                                        ? 'bg-white text-indigo-700'
                                        : 'bg-white border border-slate-300 text-slate-700'
                                    }`}
                                  >
                                    {letter}
                                  </span>
                                  <span className="leading-relaxed text-justify flex-1">
                                    <MathText
                                      text={optText.replace(/^[A-D][\.\)\:\-]\s*/i, '')}
                                    />
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {isSubmitted && (q.explanation || q.textbookPage) && (
                            <div className="mt-2 p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-slate-800 space-y-1 text-justify">
                              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                                <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                                <span>Giải thích &amp; Dẫn chứng SGK:</span>
                              </div>
                              {q.explanation && (
                                <p className="leading-relaxed">
                                  <MathText text={q.explanation} />
                                </p>
                              )}
                              {q.textbookPage && (
                                <p className="text-[11px] italic text-amber-800">
                                  Nguồn tham chiếu: {q.textbookPage}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

              {/* PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI */}
              {Array.isArray(practiceTest.trueFalseQuestions) &&
                practiceTest.trueFalseQuestions.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-black uppercase text-sky-900 bg-sky-50 px-3.5 py-2 rounded-xl border border-sky-200">
                      PHẦN II. Câu trắc nghiệm Đúng / Sai ({practiceTest.trueFalseQuestions.length} câu)
                    </h2>

                    {practiceTest.trueFalseQuestions.map((tf, qIdx) => (
                      <div
                        key={qIdx}
                        className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3"
                      >
                        <div className="text-xs sm:text-sm text-slate-900 leading-relaxed text-justify">
                          <span className="font-black text-sky-700 mr-1.5">Câu {qIdx + 1}:</span>
                          <MathText text={tf.scenario} />
                        </div>

                        {tf.imageUrl && (
                          <div className="my-2">
                            <QuestionImageViewer
                              src={tf.imageUrl}
                              alt={`Hình minh họa Đúng/Sai Câu ${qIdx + 1}`}
                              caption={tf.imageCaption}
                            />
                          </div>
                        )}

                        <div className="space-y-2 pt-1">
                          {(tf.statements || []).map((st, sIdx) => {
                            const letter = ['a', 'b', 'c', 'd'][sIdx] || String(sIdx + 1);
                            const chosenVal = tfAnswers[qIdx]?.[sIdx];
                            const correctVal = Boolean(st.answer);
                            const isStmtCorrect =
                              isSubmitted && chosenVal !== undefined && chosenVal === correctVal;

                            return (
                              <div
                                key={sIdx}
                                className={`p-3 rounded-xl border text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                                  !isSubmitted
                                    ? 'bg-slate-50/70 border-slate-200'
                                    : isStmtCorrect
                                    ? 'bg-emerald-50/70 border-emerald-300'
                                    : 'bg-rose-50/60 border-rose-300'
                                }`}
                              >
                                <div className="flex-1 text-justify leading-relaxed">
                                  <strong className="text-slate-900 mr-1">{letter})</strong>
                                  <MathText
                                    text={st.statement.replace(/^[a-d][\)\.]\s*/i, '')}
                                  />
                                  {isSubmitted && st.explanation && (
                                    <div className="mt-1 text-[11px] text-slate-600 italic">
                                      → <MathText text={st.explanation} />
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isSubmitted}
                                    onClick={() =>
                                      setTfAnswers((prev) => ({
                                        ...prev,
                                        [qIdx]: { ...(prev[qIdx] || {}), [sIdx]: true },
                                      }))
                                    }
                                    className={`px-3 py-1.5 rounded-lg font-bold text-xs border transition ${
                                      chosenVal === true
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    Đúng
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSubmitted}
                                    onClick={() =>
                                      setTfAnswers((prev) => ({
                                        ...prev,
                                        [qIdx]: { ...(prev[qIdx] || {}), [sIdx]: false },
                                      }))
                                    }
                                    className={`px-3 py-1.5 rounded-lg font-bold text-xs border transition ${
                                      chosenVal === false
                                        ? 'bg-rose-600 text-white border-rose-600'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    Sai
                                  </button>
                                  {isSubmitted && (
                                    <span
                                      className={`ml-1 px-2 py-1 rounded text-[11px] font-black ${
                                        isStmtCorrect
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-100 text-rose-800'
                                      }`}
                                    >
                                      Đ/A: {correctVal ? 'Đúng' : 'Sai'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {/* PHẦN III: TỰ LUẬN */}
              {Array.isArray(practiceTest.essayQuestions) &&
                practiceTest.essayQuestions.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-black uppercase text-teal-900 bg-teal-50 px-3.5 py-2 rounded-xl border border-teal-200">
                      PHẦN III. Câu hỏi Tự luận ({practiceTest.essayQuestions.length} câu)
                    </h2>

                    {practiceTest.essayQuestions.map((eq, qIdx) => (
                      <div
                        key={qIdx}
                        className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3"
                      >
                        <div className="text-xs sm:text-sm text-slate-900 leading-relaxed text-justify">
                          <span className="font-black text-teal-700 mr-1.5">Câu {qIdx + 1}:</span>
                          <MathText text={eq.question} />
                        </div>

                        <textarea
                          rows={3}
                          disabled={isSubmitted}
                          value={essayAnswers[qIdx] || ''}
                          onChange={(e) =>
                            setEssayAnswers((prev) => ({ ...prev, [qIdx]: e.target.value }))
                          }
                          placeholder="Nhập bài làm tự luận của em vào đây để đối chiếu với hướng dẫn chấm..."
                          className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-teal-500 focus:outline-none disabled:bg-slate-50"
                        />

                        {isSubmitted && eq.suggestedAnswer && (
                          <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs sm:text-sm space-y-1 text-justify">
                            <div className="font-bold text-emerald-900">
                              Hướng dẫn giải &amp; Đáp án gợi ý theo SGK:
                            </div>
                            <div className="whitespace-pre-line text-slate-800 leading-relaxed">
                              <MathText text={eq.suggestedAnswer} />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
