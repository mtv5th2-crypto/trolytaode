import React, { useState, useEffect, useMemo } from 'react';
import { TestGenerationOptions, QuestionDifficulty, ContentBlock } from '../types';
import { CURRICULUM_DATA } from '../constants';
import { ATTACHED_TEXTBOOK_FILES, getLessonTextbookReference } from '../data/textbookData';
import {
  BookOpen,
  CheckCircle2,
  Shuffle,
  AlignLeft,
  Upload,
  FileText,
  ChevronDown,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Clock,
  Plus,
  Minus,
  X,
  Layers,
  CheckSquare,
  Square,
} from 'lucide-react';

interface Props {
  onGenerate: (options: TestGenerationOptions) => void;
  isLoading: boolean;
  contentBlocks: ContentBlock[];
  onAddContentBlock: (block: Omit<ContentBlock, 'id'>) => void;
  onRemoveContentBlock: (id: string) => void;
  onSetContentBlocks?: React.Dispatch<React.SetStateAction<ContentBlock[]>>;
  isFullWidth?: boolean;
}

const makeBlockKey = (grade: string, topic: string, chapter: string) =>
  `${grade}|||${topic}|||${chapter}`;

const sumDifficulty = (d: QuestionDifficulty) =>
  (d.knowledge || 0) + (d.comprehension || 0) + (d.application || 0);

const getBlockTotalQuestions = (b: Pick<ContentBlock, 'numMultipleChoice' | 'numTrueFalse' | 'numEssay'>) =>
  sumDifficulty(b.numMultipleChoice) + (b.numTrueFalse || 0) + sumDifficulty(b.numEssay);

const distributeByDifficulty = (
  total: number,
  ratio: [number, number, number] = [0.5, 0.3, 0.2]
): QuestionDifficulty => {
  const safeTotal = Math.max(0, Math.round(total));
  if (safeTotal === 0) return { knowledge: 0, comprehension: 0, application: 0 };
  if (safeTotal === 1) return { knowledge: 1, comprehension: 0, application: 0 };
  if (safeTotal === 2) return { knowledge: 1, comprehension: 1, application: 0 };
  const knowledge = Math.max(1, Math.round(safeTotal * ratio[0]));
  let comprehension = Math.round(safeTotal * ratio[1]);
  let application = safeTotal - knowledge - comprehension;
  if (application < 0) {
    comprehension = Math.max(0, safeTotal - knowledge);
    application = 0;
  }
  return { knowledge, comprehension, application };
};

const EMPTY_DIFFICULTY: QuestionDifficulty = { knowledge: 0, comprehension: 0, application: 0 };

const TestGeneratorForm: React.FC<Props> = ({
  onGenerate,
  isLoading,
  contentBlocks,
  onAddContentBlock,
  onRemoveContentBlock,
  onSetContentBlocks,
  isFullWidth = false,
}) => {
  const grades = Object.keys(CURRICULUM_DATA);
  const [grade, setGrade] = useState<string>(grades[grades.length - 1] || grades[0]);
  const [duration, setDuration] = useState<number>(45);
  const [examTitle, setExamTitle] = useState<string>('Đề kiểm tra Tin học 12');
  const [isCustomTitle, setIsCustomTitle] = useState<boolean>(false);

  // Search, filter & display controls
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlySelectedFilter, setOnlySelectedFilter] = useState<boolean>(false);
  const [showDifficultyDetail, setShowDifficultyDetail] = useState<boolean>(false);
  const [expandedRowKeys, setExpandedRowKeys] = useState<Record<string, boolean>>({});
  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>({});
  const [showTextbookDrawer, setShowTextbookDrawer] = useState<boolean>(false);

  // Custom uploaded textbooks
  const [customFiles, setCustomFiles] = useState<{ name: string; size: string; grade: string }[]>([]);
  const [showUploadInput, setShowUploadInput] = useState<boolean>(false);

  // Sync active grade tab if incoming contentBlocks (e.g. from LessonPlanStudio) belong to another grade
  useEffect(() => {
    if (contentBlocks.length > 0) {
      const hasCurrentGrade = contentBlocks.some((b) => b.grade === grade);
      if (!hasCurrentGrade && CURRICULUM_DATA[contentBlocks[0].grade]) {
        setGrade(contentBlocks[0].grade);
      }
    }
    // Only auto-switch when contentBlocks first populates from external source
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentBlocks.length]);

  useEffect(() => {
    if (!isCustomTitle) {
      setExamTitle(`Đề kiểm tra Tin học ${grade.replace('Lớp ', '')}`);
    }
  }, [grade, isCustomTitle]);

  // Index contentBlocks by (grade, topic, chapter) for O(1) lookup
  const blockMap = useMemo(() => {
    const map = new Map<string, ContentBlock>();
    for (const block of contentBlocks) {
      map.set(makeBlockKey(block.grade, block.topic, block.chapter), block);
    }
    return map;
  }, [contentBlocks]);

  const updateBlocks = (updater: (prev: ContentBlock[]) => ContentBlock[]) => {
    if (onSetContentBlocks) {
      onSetContentBlocks(updater);
      return;
    }
    // Fallback if parent did not pass onSetContentBlocks
    const next = updater(contentBlocks);
    contentBlocks.forEach((b) => onRemoveContentBlock(b.id));
    next.forEach(({ id: _id, ...rest }) => onAddContentBlock(rest));
  };

  const upsertLessonBlock = (
    targetGrade: string,
    targetTopic: string,
    targetChapter: string,
    mutate: (current: ContentBlock) => ContentBlock
  ) => {
    const key = makeBlockKey(targetGrade, targetTopic, targetChapter);
    updateBlocks((prev) => {
      const idx = prev.findIndex(
        (b) => makeBlockKey(b.grade, b.topic, b.chapter) === key
      );
      const existing: ContentBlock =
        idx >= 0
          ? prev[idx]
          : {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              grade: targetGrade,
              topic: targetTopic,
              chapter: targetChapter,
              numMultipleChoice: { ...EMPTY_DIFFICULTY },
              numTrueFalse: 0,
              numEssay: { ...EMPTY_DIFFICULTY },
            };

      const updated = mutate(existing);
      const total = getBlockTotalQuestions(updated);

      if (total <= 0) {
        if (idx >= 0) {
          return prev.filter((_, i) => i !== idx);
        }
        return prev;
      }

      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = updated;
        return clone;
      }
      return [...prev, updated];
    });
  };

  const setLessonQuickCounts = (
    targetGrade: string,
    targetTopic: string,
    targetChapter: string,
    field: 'mc' | 'tf' | 'essay',
    value: number
  ) => {
    const safeVal = Math.max(0, Math.min(60, Number.isFinite(value) ? value : 0));
    upsertLessonBlock(targetGrade, targetTopic, targetChapter, (cur) => {
      if (field === 'mc') {
        return { ...cur, numMultipleChoice: distributeByDifficulty(safeVal, [0.5, 0.3, 0.2]) };
      }
      if (field === 'tf') {
        return { ...cur, numTrueFalse: safeVal };
      }
      return { ...cur, numEssay: distributeByDifficulty(safeVal, [0.3, 0.4, 0.3]) };
    });
  };

  const setLessonDifficultyCount = (
    targetGrade: string,
    targetTopic: string,
    targetChapter: string,
    type: 'numMultipleChoice' | 'numEssay',
    level: keyof QuestionDifficulty,
    value: number
  ) => {
    const safeVal = Math.max(0, Math.min(40, Number.isFinite(value) ? value : 0));
    upsertLessonBlock(targetGrade, targetTopic, targetChapter, (cur) => ({
      ...cur,
      [type]: {
        ...cur[type],
        [level]: safeVal,
      },
    }));
  };

  const toggleLessonSelection = (
    targetGrade: string,
    targetTopic: string,
    targetChapter: string
  ) => {
    const existing = blockMap.get(makeBlockKey(targetGrade, targetTopic, targetChapter));
    if (existing && getBlockTotalQuestions(existing) > 0) {
      updateBlocks((prev) => prev.filter((b) => b.id !== existing.id));
    } else {
      setLessonQuickCounts(targetGrade, targetTopic, targetChapter, 'mc', 2);
    }
  };

  const addOneMCToTopic = (targetTopic: string) => {
    const lessons = (CURRICULUM_DATA[grade]?.[targetTopic] || []).filter(
      (c) => !/tất cả các bài/i.test(c)
    );
    if (lessons.length === 0) return;
    updateBlocks((prev) => {
      const next = [...prev];
      for (const lesson of lessons) {
        const key = makeBlockKey(grade, targetTopic, lesson);
        const idx = next.findIndex((b) => makeBlockKey(b.grade, b.topic, b.chapter) === key);
        if (idx >= 0) {
          const curMC = sumDifficulty(next[idx].numMultipleChoice);
          next[idx] = {
            ...next[idx],
            numMultipleChoice: distributeByDifficulty(curMC + 1),
          };
        } else {
          next.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            grade,
            topic: targetTopic,
            chapter: lesson,
            numMultipleChoice: distributeByDifficulty(1),
            numTrueFalse: 0,
            numEssay: { ...EMPTY_DIFFICULTY },
          });
        }
      }
      return next;
    });
  };

  const clearTopicBlocks = (targetTopic: string) => {
    updateBlocks((prev) =>
      prev.filter((b) => !(b.grade === grade && b.topic === targetTopic))
    );
  };

  const clearGradeBlocks = (targetGrade: string) => {
    updateBlocks((prev) => prev.filter((b) => b.grade !== targetGrade));
  };

  // Apply quick exam preset across currently selected lessons in this grade (or first 4-6 lessons of current grade if none selected)
  const applyPreset = (preset: 'standard_45' | 'midterm_essay' | 'quiz_15') => {
    const currentGradeBlocks = contentBlocks.filter((b) => b.grade === grade);
    let targetItems: Array<{ topic: string; chapter: string }> = [];

    if (currentGradeBlocks.length > 0) {
      targetItems = currentGradeBlocks.map((b) => ({ topic: b.topic, chapter: b.chapter }));
    } else {
      const gradeTopics = CURRICULUM_DATA[grade] || {};
      const maxDefault = preset === 'quiz_15' ? 3 : 6;
      for (const [tName, chapters] of Object.entries(gradeTopics)) {
        for (const ch of chapters) {
          if (/tất cả các bài/i.test(ch)) continue;
          targetItems.push({ topic: tName, chapter: ch });
          if (targetItems.length >= maxDefault) break;
        }
        if (targetItems.length >= maxDefault) break;
      }
    }

    if (targetItems.length === 0) return;

    const totalMC = preset === 'standard_45' ? 24 : preset === 'midterm_essay' ? 12 : 10;
    const totalTF = preset === 'standard_45' ? 4 : preset === 'midterm_essay' ? 4 : 0;
    const totalEssay = preset === 'midterm_essay' ? 2 : 0;
    if (preset === 'quiz_15') {
      setDuration(15);
    } else {
      setDuration(45);
    }

    const n = targetItems.length;
    const newGradeBlocks: ContentBlock[] = targetItems.map((item, idx) => {
      const mcCount = Math.floor(totalMC / n) + (idx < totalMC % n ? 1 : 0);
      const tfCount = Math.floor(totalTF / n) + (idx < totalTF % n ? 1 : 0);
      const essayCount = Math.floor(totalEssay / n) + (idx < totalEssay % n ? 1 : 0);
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        grade,
        topic: item.topic,
        chapter: item.chapter,
        numMultipleChoice: distributeByDifficulty(mcCount, [0.5, 0.3, 0.2]),
        numTrueFalse: tfCount,
        numEssay: distributeByDifficulty(essayCount, [0.3, 0.4, 0.3]),
      };
    }).filter((b) => getBlockTotalQuestions(b) > 0);

    updateBlocks((prev) => [
      ...prev.filter((b) => b.grade !== grade),
      ...newGradeBlocks,
    ]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newUploads = Array.from(files).map((f: File) => ({
        name: f.name,
        size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        grade: grade,
      }));
      setCustomFiles((prev) => [...prev, ...newUploads]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contentBlocks.length === 0) return;
    onGenerate({
      title: examTitle.trim() || `Đề kiểm tra Tin học ${grade.replace('Lớp ', '')}`,
      contentBlocks,
      duration,
    });
  };

  // Totals across all selected blocks
  const summaryStats = useMemo(() => {
    let mcKnow = 0;
    let mcComp = 0;
    let mcApp = 0;
    let tf = 0;
    let essayKnow = 0;
    let essayComp = 0;
    let essayApp = 0;

    const perGradeCount: Record<string, number> = {};
    for (const g of grades) perGradeCount[g] = 0;

    for (const b of contentBlocks) {
      mcKnow += b.numMultipleChoice.knowledge || 0;
      mcComp += b.numMultipleChoice.comprehension || 0;
      mcApp += b.numMultipleChoice.application || 0;
      tf += b.numTrueFalse || 0;
      essayKnow += b.numEssay.knowledge || 0;
      essayComp += b.numEssay.comprehension || 0;
      essayApp += b.numEssay.application || 0;
      const bTotal = getBlockTotalQuestions(b);
      perGradeCount[b.grade] = (perGradeCount[b.grade] || 0) + bTotal;
    }

    const totalMC = mcKnow + mcComp + mcApp;
    const totalEssay = essayKnow + essayComp + essayApp;
    const totalQuestions = totalMC + tf + totalEssay;

    return {
      mcKnow,
      mcComp,
      mcApp,
      totalMC,
      tf,
      essayKnow,
      essayComp,
      essayApp,
      totalEssay,
      totalQuestions,
      perGradeCount,
    };
  }, [contentBlocks, grades]);

  const topicsForGrade = useMemo(() => Object.keys(CURRICULUM_DATA[grade] || {}), [grade]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topicsForGrade
      .map((topicName) => {
        const chapters = CURRICULUM_DATA[grade]?.[topicName] || [];
        const topicMatches = q ? topicName.toLowerCase().includes(q) : false;

        const matchingChapters = chapters.filter((chapterName) => {
          const key = makeBlockKey(grade, topicName, chapterName);
          const block = blockMap.get(key);
          const isSelected = Boolean(block && getBlockTotalQuestions(block) > 0);
          if (onlySelectedFilter && !isSelected) return false;
          if (!q) return true;
          return topicMatches || chapterName.toLowerCase().includes(q);
        });

        return {
          topicName,
          chapters: matchingChapters,
        };
      })
      .filter((group) => group.chapters.length > 0);
  }, [topicsForGrade, grade, searchQuery, onlySelectedFilter, blockMap]);

  const allCollapsed =
    filteredTopics.length > 0 &&
    filteredTopics.every((t) => collapsedTopics[`${grade}|||${t.topicName}`]);

  const toggleAllTopics = () => {
    const nextState = !allCollapsed;
    const nextMap: Record<string, boolean> = { ...collapsedTopics };
    for (const t of filteredTopics) {
      nextMap[`${grade}|||${t.topicName}`] = nextState;
    }
    setCollapsedTopics(nextMap);
  };

  const selectedLessonsInCurrentGrade = contentBlocks.filter((b) => b.grade === grade).length;

  return (
    <div className="bg-white p-4 sm:p-6 md:p-7 rounded-2xl shadow-lg border border-slate-200">
      {/* Header + Compact Textbook Drawer Trigger */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 shrink-0" />
            <span>Soạn đề kiểm tra Tin học THPT</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Liệt kê trực tiếp chủ đề &amp; tên bài để chọn nhanh số câu hỏi theo từng dạng bám sát SGK Kết nối tri thức (GDPT 2018)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTextbookDrawer((prev) => !prev)}
          className="self-start md:self-auto text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-2 rounded-xl flex items-center gap-1.5 transition shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          <span>3 file SGK đính kèm</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${showTextbookDrawer ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Collapsible 3 Attached Textbooks & Rules Drawer */}
      {showTextbookDrawer && (
        <div className="mb-5 p-4 bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 rounded-xl animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <BookOpen className="w-5 h-5 text-sky-700" />
              <h3 className="font-bold text-slate-800 text-sm">
                3 File sách giáo khoa đính kèm (Nguồn kiến thức chính thức):
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadInput(!showUploadInput)}
              className="text-xs text-sky-700 hover:text-sky-900 font-semibold flex items-center space-x-1 bg-white px-2.5 py-1 rounded-md border border-sky-300 shadow-xs transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{showUploadInput ? 'Đóng tải lên' : 'Đính kèm thêm tệp SGK'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {ATTACHED_TEXTBOOK_FILES.map((book) => {
              const isSelectedGrade = book.grade === grade;
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => setGrade(book.grade)}
                  className={`text-left p-3 rounded-lg border transition ${
                    isSelectedGrade
                      ? 'bg-white border-sky-500 shadow-xs ring-2 ring-sky-300/40'
                      : 'bg-white/70 border-slate-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded ${
                        isSelectedGrade ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {book.grade}
                    </span>
                    {isSelectedGrade && (
                      <span className="text-[10px] text-emerald-700 font-semibold flex items-center">
                        <CheckCircle2 className="w-3 h-3 mr-0.5" /> Đang chọn
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                    {book.filename}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {book.totalTopics} chủ đề • {book.totalChapters} bài học
                  </p>
                </button>
              );
            })}
          </div>

          {showUploadInput && (
            <div className="mt-3 p-3 bg-white rounded-lg border border-sky-200">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tải lên tệp tài liệu / sách giáo khoa bổ sung (PDF, DOCX, TXT):
              </label>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                multiple
                onChange={handleFileUpload}
                className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-sky-100 file:text-sky-700 hover:file:bg-sky-200 cursor-pointer"
              />
            </div>
          )}

          {customFiles.length > 0 && (
            <div className="mt-2.5 space-y-1">
              <p className="text-xs font-semibold text-slate-700">Tệp bổ sung đã thêm:</p>
              {customFiles.map((cf, idx) => (
                <div
                  key={idx}
                  className="text-xs bg-white px-2.5 py-1 rounded border border-slate-200 flex items-center justify-between"
                >
                  <span className="truncate flex items-center">
                    <FileText className="w-3.5 h-3.5 text-slate-500 mr-1.5 inline" />
                    {cf.name} ({cf.size})
                  </span>
                  <span className="text-[10px] text-slate-400">Đã tích hợp</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-sky-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            <div className="flex items-center space-x-1.5 text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span className="truncate">1. Lấy từ 3 file SGK đính kèm</span>
            </div>
            <div className="flex items-center space-x-1.5 text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span className="truncate">2. Đúng khối lớp, chủ đề, bài</span>
            </div>
            <div className="flex items-center space-x-1.5 text-indigo-800 bg-indigo-50/80 px-2 py-1 rounded border border-indigo-200">
              <AlignLeft className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">3. 4 phương án độ dài đồng đều</span>
            </div>
            <div className="flex items-center space-x-1.5 text-indigo-800 bg-indigo-50/80 px-2 py-1 rounded border border-indigo-200">
              <Shuffle className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">4. Đáp án ngẫu nhiên, cân bằng</span>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div
          className={
            isFullWidth
              ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start'
              : 'space-y-5'
          }
        >
          {/* MAIN COLUMN: Topic & Lesson Quick Picker Matrix */}
          <div className={isFullWidth ? 'xl:col-span-8 space-y-4' : 'space-y-4'}>
            {/* Grade Segmented Tabs */}
            <div className="bg-slate-100 p-1.5 rounded-xl grid grid-cols-3 gap-1.5 border border-slate-200">
              {grades.map((g) => {
                const isActive = g === grade;
                const count = summaryStats.perGradeCount[g] || 0;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`py-2 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
                      isActive
                        ? 'bg-white text-sky-700 shadow-sm ring-1 ring-sky-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <span>Tin học {g.replace('Lớp ', '')}</span>
                    {count > 0 && (
                      <span
                        className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-sky-600 text-white'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {count} câu
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search + Mode + Quick Presets Toolbar */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {/* Search input */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Tìm nhanh chủ đề hoặc tên bài (${grade})...`}
                    className="w-full pl-9 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label="Xóa tìm kiếm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter only selected */}
                <button
                  type="button"
                  onClick={() => setOnlySelectedFilter((prev) => !prev)}
                  disabled={selectedLessonsInCurrentGrade === 0 && !onlySelectedFilter}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 disabled:opacity-45 ${
                    onlySelectedFilter
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Đã chọn ({selectedLessonsInCurrentGrade})</span>
                </button>

                {/* Toggle Quick vs Detailed NB/TH/VD */}
                <button
                  type="button"
                  onClick={() => setShowDifficultyDetail((prev) => !prev)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    showDifficultyDetail
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                  }`}
                  title="Chuyển giữa chọn nhanh theo dạng câu hỏi và chọn chi tiết mức độ Nhận biết / Thông hiểu / Vận dụng"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{showDifficultyDetail ? 'Đang hiện NB/TH/VD' : 'Chi tiết NB/TH/VD'}</span>
                </button>

                {/* Expand / Collapse all */}
                <button
                  type="button"
                  onClick={toggleAllTopics}
                  className="px-2.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 transition flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  <span>{allCollapsed ? 'Mở tất cả' : 'Thu gọn'}</span>
                </button>
              </div>

              {/* Quick Fill Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                  Điền nhanh theo mẫu:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset('standard_45')}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-sky-200 text-sky-700 hover:bg-sky-50 hover:border-sky-400 transition active:scale-95"
                  title="Phân bổ đều 24 câu Trắc nghiệm + 4 câu Đúng/Sai (chuẩn 4 trang A4)"
                >
                  + 24 TN + 4 Đ/S (45p chuẩn)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('midterm_essay')}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:border-indigo-400 transition active:scale-95"
                  title="Phân bổ đều 12 câu Trắc nghiệm + 4 câu Đúng/Sai + 2 câu Tự luận"
                >
                  + 12 TN + 4 Đ/S + 2 TL
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('quiz_15')}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400 transition active:scale-95"
                  title="Phân bổ đều 10 câu Trắc nghiệm (15 phút)"
                >
                  + 10 TN (15 phút)
                </button>
                {selectedLessonsInCurrentGrade > 0 && (
                  <button
                    type="button"
                    onClick={() => clearGradeBlocks(grade)}
                    className="ml-auto text-[11px] font-semibold px-2 py-1 rounded-md text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa chọn {grade}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Grouped Topic & Lesson List */}
            <div
              className={`space-y-3 ${
                isFullWidth ? 'max-h-[70vh] overflow-y-auto pr-1' : 'max-h-[460px] overflow-y-auto pr-1'
              }`}
            >
              {filteredTopics.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                  <p className="text-sm font-semibold text-slate-600">
                    Không tìm thấy chủ đề hoặc bài học phù hợp.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setOnlySelectedFilter(false);
                    }}
                    className="mt-2 text-xs font-bold text-sky-600 hover:underline"
                  >
                    Hiển thị lại tất cả bài học
                  </button>
                </div>
              ) : (
                filteredTopics.map(({ topicName, chapters }) => {
                  const topicKey = `${grade}|||${topicName}`;
                  const isCollapsed = Boolean(collapsedTopics[topicKey]);

                  // Calculate topic totals from contentBlocks
                  const topicBlocks = contentBlocks.filter(
                    (b) => b.grade === grade && b.topic === topicName
                  );
                  const topicMC = topicBlocks.reduce((s, b) => s + sumDifficulty(b.numMultipleChoice), 0);
                  const topicTF = topicBlocks.reduce((s, b) => s + (b.numTrueFalse || 0), 0);
                  const topicEssay = topicBlocks.reduce((s, b) => s + sumDifficulty(b.numEssay), 0);
                  const topicTotal = topicMC + topicTF + topicEssay;
                  const numberedLessonCount = chapters.filter((c) => !/tất cả các bài/i.test(c)).length;

                  return (
                    <div
                      key={topicKey}
                      className={`rounded-xl border transition-all overflow-hidden ${
                        topicTotal > 0
                          ? 'border-sky-300 bg-white shadow-xs'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      {/* Topic Header */}
                      <div
                        className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none transition ${
                          topicTotal > 0
                            ? 'bg-gradient-to-r from-sky-50 to-indigo-50/60 border-b border-sky-200/80'
                            : 'bg-slate-50 hover:bg-slate-100/80 border-b border-slate-200/80'
                        }`}
                        onClick={() =>
                          setCollapsedTopics((prev) => ({
                            ...prev,
                            [topicKey]: !prev[topicKey],
                          }))
                        }
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">
                              {topicName}
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              {numberedLessonCount} bài học SGK
                              {topicTotal > 0 && (
                                <span className="ml-2 font-semibold text-sky-700">
                                  • Đang chọn: {topicMC > 0 ? `${topicMC} TN` : ''}
                                  {topicTF > 0 ? `${topicMC > 0 ? ' • ' : ''}${topicTF} Đ/S` : ''}
                                  {topicEssay > 0 ? `${topicMC + topicTF > 0 ? ' • ' : ''}${topicEssay} TL` : ''}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Quick Topic Actions */}
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => addOneMCToTopic(topicName)}
                            className="text-[11px] font-bold px-2 py-1 rounded-md bg-white border border-sky-200 text-sky-700 hover:bg-sky-600 hover:text-white transition shadow-2xs"
                            title="Cộng thêm 1 câu Trắc nghiệm cho mỗi bài trong chủ đề này"
                          >
                            +1 TN/bài
                          </button>
                          {topicTotal > 0 && (
                            <button
                              type="button"
                              onClick={() => clearTopicBlocks(topicName)}
                              className="text-[11px] font-semibold px-2 py-1 rounded-md bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                              title="Xóa hết câu hỏi đã chọn trong chủ đề này"
                            >
                              Bỏ chọn
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Lessons List inside Topic */}
                      {!isCollapsed && (
                        <div className="divide-y divide-slate-100">
                          {chapters.map((chapterName) => {
                            const rowKey = makeBlockKey(grade, topicName, chapterName);
                            const block = blockMap.get(rowKey);
                            const mcCount = block ? sumDifficulty(block.numMultipleChoice) : 0;
                            const tfCount = block ? block.numTrueFalse : 0;
                            const essayCount = block ? sumDifficulty(block.numEssay) : 0;
                            const totalRow = mcCount + tfCount + essayCount;
                            const isChecked = totalRow > 0;
                            const isAllTopicOption = /tất cả các bài/i.test(chapterName);
                            const isRowExpanded = showDifficultyDetail || Boolean(expandedRowKeys[rowKey]);
                            const ref = getLessonTextbookReference(grade, topicName, chapterName);

                            return (
                              <div
                                key={rowKey}
                                className={`px-3.5 py-2.5 transition ${
                                  isChecked
                                    ? 'bg-sky-50/45'
                                    : isAllTopicOption
                                    ? 'bg-slate-50/60 hover:bg-slate-50'
                                    : 'hover:bg-slate-50/80'
                                }`}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  {/* Checkbox + Lesson Title */}
                                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => toggleLessonSelection(grade, topicName, chapterName)}
                                      className={`mt-0.5 shrink-0 transition ${
                                        isChecked
                                          ? 'text-sky-600 hover:text-sky-700'
                                          : 'text-slate-300 hover:text-sky-500'
                                      }`}
                                      aria-label={isChecked ? `Bỏ chọn ${chapterName}` : `Chọn ${chapterName}`}
                                      title={isChecked ? 'Nhấn để bỏ chọn bài này' : 'Nhấn để chọn nhanh +2 câu TN'}
                                    >
                                      {isChecked ? (
                                        <CheckSquare className="w-4 h-4" />
                                      ) : (
                                        <Square className="w-4 h-4" />
                                      )}
                                    </button>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                          onClick={() => toggleLessonSelection(grade, topicName, chapterName)}
                                          className={`text-xs sm:text-[13px] cursor-pointer leading-snug ${
                                            isAllTopicOption
                                              ? 'font-bold text-indigo-700'
                                              : isChecked
                                              ? 'font-bold text-slate-900'
                                              : 'font-medium text-slate-700'
                                          }`}
                                        >
                                          {isAllTopicOption
                                            ? 'Cả chủ đề (Tổng hợp tất cả các bài trong chủ đề)'
                                            : chapterName}
                                        </span>
                                        {!isAllTopicOption && ref.pageRange && (
                                          <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                            {ref.pageRange}
                                          </span>
                                        )}
                                      </div>
                                      {isChecked && !isRowExpanded && (
                                        <p className="text-[10px] text-slate-500 mt-0.5">
                                          {mcCount > 0 && (
                                            <span className="mr-2">
                                              TN: {block!.numMultipleChoice.knowledge}B ·{' '}
                                              {block!.numMultipleChoice.comprehension}H ·{' '}
                                              {block!.numMultipleChoice.application}V
                                            </span>
                                          )}
                                          {tfCount > 0 && (
                                            <span className="mr-2 text-indigo-600 font-medium">
                                              Đ/S: {tfCount} câu ({tfCount * 4} ý)
                                            </span>
                                          )}
                                          {essayCount > 0 && (
                                            <span className="text-emerald-700 font-medium">
                                              TL: {block!.numEssay.knowledge}B ·{' '}
                                              {block!.numEssay.comprehension}H ·{' '}
                                              {block!.numEssay.application}V
                                            </span>
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {/* Inline Question Type & Count Pickers */}
                                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 pl-6 sm:pl-0">
                                    {/* Trắc nghiệm (TN) */}
                                    <div
                                      className={`flex items-center rounded-lg border px-2 py-1 gap-1.5 ${
                                        mcCount > 0
                                          ? 'bg-sky-50 border-sky-300'
                                          : 'bg-white border-slate-200'
                                      }`}
                                      title="Số câu Trắc nghiệm 4 lựa chọn (A, B, C, D)"
                                    >
                                      <span
                                        className={`text-[11px] font-extrabold whitespace-nowrap ${
                                          mcCount > 0 ? 'text-sky-700' : 'text-slate-500'
                                        }`}
                                      >
                                        TN
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'mc',
                                            mcCount - 1
                                          )
                                        }
                                        disabled={mcCount === 0}
                                        className="w-6 h-6 rounded flex items-center justify-center text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 shrink-0"
                                        aria-label="Giảm TN"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <input
                                        type="number"
                                        min={0}
                                        max={60}
                                        value={mcCount}
                                        onChange={(e) =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'mc',
                                            parseInt(e.target.value, 10) || 0
                                          )
                                        }
                                        className={`w-12 min-w-[48px] px-1.5 py-0.5 text-center text-sm font-extrabold tabular-nums bg-white/90 border border-slate-200/90 rounded focus:outline-none focus:ring-2 focus:ring-sky-400 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                          mcCount > 0 ? 'text-sky-800 border-sky-200' : 'text-slate-600'
                                        }`}
                                        aria-label={`Số câu trắc nghiệm cho ${chapterName}`}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'mc',
                                            mcCount + 1
                                          )
                                        }
                                        className="w-6 h-6 rounded flex items-center justify-center text-sky-700 hover:bg-sky-200/60 shrink-0"
                                        aria-label="Tăng TN"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Đúng/Sai (Đ/S) */}
                                    <div
                                      className={`flex items-center rounded-lg border px-2 py-1 gap-1.5 ${
                                        tfCount > 0
                                          ? 'bg-indigo-50 border-indigo-300'
                                          : 'bg-white border-slate-200'
                                      }`}
                                      title="Số câu Đúng/Sai (mỗi câu 1 tình huống + 4 ý)"
                                    >
                                      <span
                                        className={`text-[11px] font-extrabold whitespace-nowrap ${
                                          tfCount > 0 ? 'text-indigo-700' : 'text-slate-500'
                                        }`}
                                      >
                                        Đ/S
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'tf',
                                            tfCount - 1
                                          )
                                        }
                                        disabled={tfCount === 0}
                                        className="w-6 h-6 rounded flex items-center justify-center text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 shrink-0"
                                        aria-label="Giảm Đúng/Sai"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <input
                                        type="number"
                                        min={0}
                                        max={20}
                                        value={tfCount}
                                        onChange={(e) =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'tf',
                                            parseInt(e.target.value, 10) || 0
                                          )
                                        }
                                        className={`w-12 min-w-[48px] px-1.5 py-0.5 text-center text-sm font-extrabold tabular-nums bg-white/90 border border-slate-200/90 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                          tfCount > 0 ? 'text-indigo-800 border-indigo-200' : 'text-slate-600'
                                        }`}
                                        aria-label={`Số câu đúng sai cho ${chapterName}`}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'tf',
                                            tfCount + 1
                                          )
                                        }
                                        className="w-6 h-6 rounded flex items-center justify-center text-indigo-700 hover:bg-indigo-200/60 shrink-0"
                                        aria-label="Tăng Đúng/Sai"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Tự luận (TL) */}
                                    <div
                                      className={`flex items-center rounded-lg border px-2 py-1 gap-1.5 ${
                                        essayCount > 0
                                          ? 'bg-emerald-50 border-emerald-300'
                                          : 'bg-white border-slate-200'
                                      }`}
                                      title="Số câu Tự luận"
                                    >
                                      <span
                                        className={`text-[11px] font-extrabold whitespace-nowrap ${
                                          essayCount > 0 ? 'text-emerald-700' : 'text-slate-500'
                                        }`}
                                      >
                                        TL
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'essay',
                                            essayCount - 1
                                          )
                                        }
                                        disabled={essayCount === 0}
                                        className="w-6 h-6 rounded flex items-center justify-center text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 shrink-0"
                                        aria-label="Giảm Tự luận"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <input
                                        type="number"
                                        min={0}
                                        max={20}
                                        value={essayCount}
                                        onChange={(e) =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'essay',
                                            parseInt(e.target.value, 10) || 0
                                          )
                                        }
                                        className={`w-12 min-w-[48px] px-1.5 py-0.5 text-center text-sm font-extrabold tabular-nums bg-white/90 border border-slate-200/90 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                          essayCount > 0 ? 'text-emerald-800 border-emerald-200' : 'text-slate-600'
                                        }`}
                                        aria-label={`Số câu tự luận cho ${chapterName}`}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLessonQuickCounts(
                                            grade,
                                            topicName,
                                            chapterName,
                                            'essay',
                                            essayCount + 1
                                          )
                                        }
                                        className="w-6 h-6 rounded flex items-center justify-center text-emerald-700 hover:bg-emerald-200/60 shrink-0"
                                        aria-label="Tăng Tự luận"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Per-row Difficulty Detail Toggle */}
                                    {!showDifficultyDetail && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedRowKeys((prev) => ({
                                            ...prev,
                                            [rowKey]: !prev[rowKey],
                                          }))
                                        }
                                        className={`p-1.5 rounded-lg border transition ${
                                          expandedRowKeys[rowKey]
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-400 border-slate-200 hover:text-indigo-600 hover:border-indigo-300'
                                        }`}
                                        title="Chỉnh chi tiết mức độ Nhận biết / Thông hiểu / Vận dụng cho bài này"
                                      >
                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Detailed Difficulty Breakdown Panel (when toggled) */}
                                {isRowExpanded && (
                                  <div className="mt-2.5 ml-6 p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                    <div>
                                      <p className="text-[11px] font-bold text-sky-800 mb-1.5">
                                        Trắc nghiệm 4 lựa chọn (theo mức độ):
                                      </p>
                                      <div className="grid grid-cols-3 gap-2">
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Nhận biết
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={40}
                                            value={block?.numMultipleChoice.knowledge || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numMultipleChoice',
                                                'knowledge',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Thông hiểu
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={40}
                                            value={block?.numMultipleChoice.comprehension || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numMultipleChoice',
                                                'comprehension',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Vận dụng
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={40}
                                            value={block?.numMultipleChoice.application || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numMultipleChoice',
                                                'application',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-emerald-800 mb-1.5">
                                        Tự luận (theo mức độ):
                                      </p>
                                      <div className="grid grid-cols-3 gap-2">
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Nhận biết
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={20}
                                            value={block?.numEssay.knowledge || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numEssay',
                                                'knowledge',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Thông hiểu
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={20}
                                            value={block?.numEssay.comprehension || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numEssay',
                                                'comprehension',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 font-medium mb-0.5">
                                            Vận dụng
                                          </span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={20}
                                            value={block?.numEssay.application || 0}
                                            onChange={(e) =>
                                              setLessonDifficultyCount(
                                                grade,
                                                topicName,
                                                chapterName,
                                                'numEssay',
                                                'application',
                                                parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="w-full min-w-[54px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-center text-sm font-bold tabular-nums text-slate-800"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT / SUMMARY COLUMN: Exam Title, Duration, Live Matrix Summary & Submit */}
          <div className={isFullWidth ? 'xl:col-span-4 space-y-4 xl:sticky xl:top-20' : 'space-y-4 pt-2 border-t border-slate-200'}>
            {/* Exam Title */}
            <div className="bg-gradient-to-r from-sky-50/80 via-white to-indigo-50/50 border border-sky-200 rounded-xl p-4 shadow-2xs">
              <label
                htmlFor="exam-title-input"
                className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5 mb-2"
              >
                <FileText className="w-4 h-4 text-sky-600" />
                <span>Tên đề kiểm tra:</span>
              </label>
              <input
                id="exam-title-input"
                type="text"
                value={examTitle}
                onChange={(e) => {
                  setExamTitle(e.target.value);
                  setIsCustomTitle(true);
                }}
                placeholder={`Ví dụ: ĐỀ KIỂM TRA ĐỊNH KỲ TIN HỌC ${grade.replace('Lớp ', '')}`}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {[
                  `Kiểm tra 15 phút Tin học ${grade.replace('Lớp ', '')}`,
                  `Kiểm tra giữa kì 1 Tin học ${grade.replace('Lớp ', '')}`,
                  `Kiểm tra giữa kì 2 Tin học ${grade.replace('Lớp ', '')}`,
                  `Kiểm tra cuối kì 1 Tin học ${grade.replace('Lớp ', '')}`,
                  `Kiểm tra cuối kì 2 Tin học ${grade.replace('Lớp ', '')}`,
                  `Đề ôn tập Tin học ${grade.replace('Lớp ', '')}`,
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setExamTitle(suggestion);
                      setIsCustomTitle(true);
                    }}
                    className={`text-[11px] px-2 py-0.5 rounded-md border transition font-medium active:scale-95 ${
                      examTitle === suggestion
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white border-slate-200 hover:border-sky-400 hover:text-sky-600 text-slate-600'
                    }`}
                  >
                    {suggestion.replace(` Tin học ${grade.replace('Lớp ', '')}`, '')}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="duration"
                  className="text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-1.5"
                >
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span>Thời gian làm bài (phút):</span>
                </label>
                <input
                  type="number"
                  id="duration"
                  value={duration}
                  onChange={(e) => setDuration(Math.max(15, parseInt(e.target.value, 10) || 15))}
                  className="w-24 px-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 font-extrabold text-center text-sm tabular-nums"
                  min="15"
                  step="5"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[15, 45, 50, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border transition ${
                      duration === mins
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {mins} phút
                  </button>
                ))}
              </div>
            </div>

            {/* Live Selected Structure Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                  Tổng hợp đề đang chọn ({contentBlocks.length} bài)
                </h3>
                {contentBlocks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateBlocks(() => [])}
                    className="text-[11px] font-semibold text-rose-600 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa tất cả</span>
                  </button>
                )}
              </div>

              {/* 3 KPI boxes */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-sky-50 border border-sky-200">
                  <div className="text-lg font-extrabold text-sky-700 leading-none">
                    {summaryStats.totalMC}
                  </div>
                  <div className="text-[11px] font-bold text-sky-900 mt-1">Trắc nghiệm</div>
                  <div className="text-[10px] text-sky-700 mt-0.5">
                    {summaryStats.mcKnow}B·{summaryStats.mcComp}H·{summaryStats.mcApp}V
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-200">
                  <div className="text-lg font-extrabold text-indigo-700 leading-none">
                    {summaryStats.tf}
                  </div>
                  <div className="text-[11px] font-bold text-indigo-900 mt-1">Đúng / Sai</div>
                  <div className="text-[10px] text-indigo-700 mt-0.5">
                    {summaryStats.tf * 4} nhận định
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="text-lg font-extrabold text-emerald-700 leading-none">
                    {summaryStats.totalEssay}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-900 mt-1">Tự luận</div>
                  <div className="text-[10px] text-emerald-700 mt-0.5">
                    {summaryStats.essayKnow}B·{summaryStats.essayComp}H·{summaryStats.essayApp}V
                  </div>
                </div>
              </div>

              {/* Selected Lessons List */}
              {contentBlocks.length === 0 ? (
                <div className="p-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
                  Chọn số câu hỏi trực tiếp ở danh sách Chủ đề &amp; Tên bài bên cạnh để thêm vào đề.
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {contentBlocks.map((block) => {
                    const totalMC = sumDifficulty(block.numMultipleChoice);
                    const totalEssay = sumDifficulty(block.numEssay);
                    return (
                      <li
                        key={block.id}
                        className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded shrink-0">
                              {block.grade}
                            </span>
                            <span className="font-semibold text-slate-800 truncate">
                              {block.chapter}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {[
                              totalMC > 0 ? `${totalMC} TN` : '',
                              block.numTrueFalse > 0 ? `${block.numTrueFalse} Đ/S` : '',
                              totalEssay > 0 ? `${totalEssay} TL` : '',
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveContentBlock(block.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition shrink-0"
                          title="Xóa bài này khỏi đề"
                          aria-label={`Xóa ${block.chapter}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Submit Generate Button */}
            <button
              type="submit"
              disabled={isLoading || contentBlocks.length === 0}
              className="w-full bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-sky-600/25 disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-opacity-75 transition-all flex items-center justify-center text-sm sm:text-base"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Đang lấy nội dung từ SGK &amp; tạo đề thi...</span>
                </>
              ) : (
                <span>
                  🚀 Tạo đề kiểm tra ({summaryStats.totalQuestions} câu)
                </span>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TestGeneratorForm;
