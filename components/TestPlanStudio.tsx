import React, { useState, useMemo, useEffect, useRef } from 'react';
import FileSaver from 'file-saver';
import {
  ClipboardCheck,
  BookOpen,
  CheckSquare,
  Square,
  Sparkles,
  PlusCircle,
  Printer,
  FileDown,
  Layers,
  Clock,
  HelpCircle,
  Trash2,
  Edit3,
  Check,
  X,
  RotateCcw,
  Eye,
  EyeOff,
  ArrowRight,
  ListChecks,
  FolderPlus,
  Wrench,
  Code2,
  Wand2,
} from 'lucide-react';
import {
  Test,
  TestGenerationOptions,
  ContentBlock,
  QuestionDifficulty,
  User,
  PublishedExam,
} from '../types';
import { CURRICULUM_DATA } from '../constants';
import { TEXTBOOK_LESSONS_KNOWLEDGE, LESSON_PAGE_RANGES } from '../data/textbookData';
import { getLessonReviewEnrichment } from '../data/reviewContentGuide';
import { getEducationalPlanLessons } from '../utils/educationalPlanData';
import { generateTest } from '../services/geminiService';
import { examApi } from '../services/examApi';
import { cleanOptionText } from '../utils/examShuffle';
import {
  ExamPeriodType,
  CoreLessonReviewItem,
  LessonQuestionBreakdownItem,
  generateTestPlanDocx,
} from '../utils/testPlanDocxGenerator';
import { MathText } from './MathText';

interface Props {
  currentUser?: User | null;
  onUseGeneratedTestAsExam?: (test: Test) => void;
}

type OptionalQuestionType = 'multiple_choice' | 'true_false' | 'essay' | 'custom_mix';
type DifficultyMode = 'knowledge' | 'comprehension' | 'application' | 'mixed';

export const EXAM_PERIOD_CONFIGS: Record<
  ExamPeriodType,
  {
    label: string;
    shortLabel: string;
    defaultWeek: string;
    defaultDuration: number;
    defaultFormat: string;
    description: string;
    lessonRange: Record<string, [number, number]>; // [minLessonNumber, maxLessonNumber]
  }
> = {
  mid_term_1: {
    label: 'Kiểm tra giữa kì 1',
    shortLabel: 'Giữa kì 1',
    defaultWeek: 'Tuần 9 (Học kì I)',
    defaultDuration: 45,
    defaultFormat: 'Trắc nghiệm kết hợp Tự luận (hoặc Trắc nghiệm theo cấu trúc mới)',
    description: 'Phạm vi trọng tâm: Nửa đầu Học kì I (Tuần 1 – Tuần 8)',
    lessonRange: {
      'Lớp 10': [1, 11],
      'Lớp 11': [1, 8],
      'Lớp 12': [1, 8],
    },
  },
  final_term_1: {
    label: 'Kiểm tra cuối kì 1',
    shortLabel: 'Cuối kì 1',
    defaultWeek: 'Tuần 18 (Cuối Học kì I)',
    defaultDuration: 45,
    defaultFormat: 'Trắc nghiệm nhiều lựa chọn + Trắc nghiệm Đúng/Sai + Tự luận',
    description: 'Phạm vi trọng tâm: Toàn bộ kiến thức cốt lõi Học kì I (Tuần 1 – Tuần 17)',
    lessonRange: {
      'Lớp 10': [1, 17],
      'Lớp 11': [1, 16],
      'Lớp 12': [1, 16],
    },
  },
  mid_term_2: {
    label: 'Kiểm tra giữa kì 2',
    shortLabel: 'Giữa kì 2',
    defaultWeek: 'Tuần 27 (Học kì II)',
    defaultDuration: 45,
    defaultFormat: 'Trắc nghiệm kết hợp Tự luận / Thực hành',
    description: 'Phạm vi trọng tâm: Nửa đầu Học kì II (Tuần 19 – Tuần 26)',
    lessonRange: {
      'Lớp 10': [18, 25],
      'Lớp 11': [17, 24],
      'Lớp 12': [17, 22],
    },
  },
  final_term_2: {
    label: 'Kiểm tra cuối kì 2',
    shortLabel: 'Cuối kì 2',
    defaultWeek: 'Tuần 35 (Cuối năm học)',
    defaultDuration: 45,
    defaultFormat: 'Trắc nghiệm nhiều lựa chọn + Trắc nghiệm Đúng/Sai + Tự luận',
    description: 'Phạm vi trọng tâm: Kiến thức cốt lõi Học kì II & Tổng hợp cuối năm',
    lessonRange: {
      'Lớp 10': [18, 34],
      'Lớp 11': [17, 31],
      'Lớp 12': [17, 28],
    },
  },
};

function extractLessonNumber(lessonTitle: string): number {
  const m = lessonTitle.match(/Bài\s+(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
}

function getCoreKnowledgeForLesson(
  grade: string,
  topic: string,
  lessonTitle: string
): CoreLessonReviewItem {
  const lessonNum = extractLessonNumber(lessonTitle);

  // 1. Search in TEXTBOOK_LESSONS_KNOWLEDGE
  const gradeMap = TEXTBOOK_LESSONS_KNOWLEDGE[grade] || {};
  let matchedKnowledge: { coreConcepts: string[]; keyFacts: string } | null = null;

  if (gradeMap[topic]?.[lessonTitle]) {
    matchedKnowledge = gradeMap[topic][lessonTitle];
  } else {
    // Fallback search by lesson number across topics in gradeMap
    for (const tKey of Object.keys(gradeMap)) {
      const lessonsMap = gradeMap[tKey] || {};
      for (const lKey of Object.keys(lessonsMap)) {
        if (
          lKey.toLowerCase() === lessonTitle.toLowerCase() ||
          (lessonNum > 0 && extractLessonNumber(lKey) === lessonNum)
        ) {
          matchedKnowledge = lessonsMap[lKey];
          break;
        }
      }
      if (matchedKnowledge) break;
    }
  }

  // 2. Also look up YCCĐ from EducationalPlanLessons
  const eduLessons = getEducationalPlanLessons(
    (grade as 'Lớp 10' | 'Lớp 11' | 'Lớp 12') || 'Lớp 10',
    'ICT'
  );
  const matchedEdu = eduLessons.find((el) => extractLessonNumber(el.lessonTitle) === lessonNum);

  const pageRange = LESSON_PAGE_RANGES[grade]?.[lessonTitle] || undefined;

  const coreConcepts =
    matchedKnowledge?.coreConcepts && matchedKnowledge.coreConcepts.length > 0
      ? matchedKnowledge.coreConcepts
      : matchedEdu
      ? [
          ...matchedEdu.nlsCodes.map((c) => `NLS ${c}`),
          ...matchedEdu.atmGroups.map((a) => `An toàn mạng ${a}`),
        ]
      : ['Kiến thức trọng tâm SGK Kết nối tri thức với cuộc sống'];

  const coreSummary =
    matchedKnowledge?.keyFacts ||
    (matchedEdu
      ? `1. Trọng tâm bài học: ${matchedEdu.subjectRequirement}\n2. Kỹ năng & Ứng dụng thực hành: ${matchedEdu.aiIntegration2422}${
          matchedEdu.atmRequirement ? `\n3. An toàn mạng toàn diện: ${matchedEdu.atmRequirement}` : ''
        }`
      : `Nắm vững khái niệm cơ bản, quy trình thao tác và vận dụng giải quyết bài tập thực hành của ${lessonTitle}.`);

  const requirementSummary = matchedEdu?.subjectRequirement || undefined;
  const enrichment = getLessonReviewEnrichment(grade, lessonNum);

  return {
    id: `${grade}_${lessonTitle}`,
    grade,
    topic,
    lessonTitle,
    pageRange,
    coreConcepts,
    coreSummary,
    requirementSummary,
    practicalSteps: enrichment.practicalSteps,
    commandsAndExamples: enrichment.commandsAndExamples,
  };
}

function isCodeOrFormulaLine(rawLine: string): boolean {
  const trimmed = rawLine.trim();
  if (!trimmed) return false;
  if (/^(<[a-zA-Z!/]|\/\*|<!--|--\s|#\s*(Chương|Code|Sửa|Trong))/.test(trimmed)) return true;
  if (/^(def |for |while |if |elif |else:|print\(|return |global |SELECT |INSERT |UPDATE |DELETE |CREATE |FROM |INNER JOIN |WHERE |ORDER BY |FOREIGN KEY )/.test(trimmed)) return true;
  if (/^\.[a-zA-Z0-9_-]+\s*\{|^#[a-zA-Z0-9_-]+\s*\{|^[a-z0-9_]+\s*=\s*[^=]/.test(trimmed)) return true;
  return false;
}

function stripTeacherHonorific(name?: string): string {
  return String(name || '')
    .trim()
    .replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '')
    .trim();
}

export const TestPlanStudio: React.FC<Props> = ({ currentUser, onUseGeneratedTestAsExam }) => {
  const grades = Object.keys(CURRICULUM_DATA);
  const [grade, setGrade] = useState<string>(grades[0] || 'Lớp 10');
  const [examPeriod, setExamPeriod] = useState<ExamPeriodType>('mid_term_1');

  // Administrative Metadata
  const [schoolName, setSchoolName] = useState<string>('TRƯỜNG THPT ........................');
  const [departmentName, setDepartmentName] = useState<string>('TỔ: TIN HỌC - CÔNG NGHỆ');
  const [teacherName, setTeacherName] = useState<string>(() => stripTeacherHonorific(currentUser?.fullName) || 'Mai Thanh Vũ');
  const [schoolYear, setSchoolYear] = useState<string>('2026 - 2027');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [examFormat, setExamFormat] = useState<string>(
    EXAM_PERIOD_CONFIGS.mid_term_1.defaultFormat
  );
  const [executionTime, setExecutionTime] = useState<string>(
    EXAM_PERIOD_CONFIGS.mid_term_1.defaultWeek
  );

  // Selected lessons state
  const [selectedLessonKeys, setSelectedLessonKeys] = useState<string[]>([]);
  // Custom edits & AI-enriched content per lesson key
  const [customCoreOverrides, setCustomCoreOverrides] = useState<
    Record<
      string,
      {
        coreConcepts?: string[];
        coreSummary?: string;
        requirementSummary?: string;
        practicalSteps?: string;
        commandsAndExamples?: string;
      }
    >
  >({});
  const [editingLessonKey, setEditingLessonKey] = useState<string | null>(null);
  const [editCoreDraft, setEditCoreDraft] = useState<{
    coreConceptsText: string;
    coreSummary: string;
    requirementSummary: string;
    practicalSteps: string;
    commandsAndExamples: string;
  } | null>(null);
  const [isEnrichingReviewContent, setIsEnrichingReviewContent] = useState<boolean>(false);
  const [reviewEnrichNotice, setReviewEnrichNotice] = useState<string | null>(null);
  const [reviewEnrichError, setReviewEnrichError] = useState<string | null>(null);

  // Per-lesson multi-type question configuration
  // Allows selecting more than one question type (TN 4 lựa chọn, Đúng/Sai, Tự luận) for each lesson
  interface LessonQuestionConfig {
    mcEnabled: boolean;
    mcCount: number;
    tfEnabled: boolean;
    tfCount: number;
    essayEnabled: boolean;
    essayCount: number;
  }

  const [lessonQuestionConfigs, setLessonQuestionConfigs] = useState<
    Record<string, LessonQuestionConfig>
  >({});

  // Quick-apply template state (also supports multi-select of question types)
  const [quickMcEnabled, setQuickMcEnabled] = useState<boolean>(true);
  const [quickMcCount, setQuickMcCount] = useState<number>(2);
  const [quickTfEnabled, setQuickTfEnabled] = useState<boolean>(true);
  const [quickTfCount, setQuickTfCount] = useState<number>(1);
  const [quickEssayEnabled, setQuickEssayEnabled] = useState<boolean>(false);
  const [quickEssayCount, setQuickEssayCount] = useState<number>(1);
  const [difficultyMode, setDifficultyMode] = useState<DifficultyMode>('mixed');

  const getLessonConfig = (lessonTitle: string): LessonQuestionConfig => {
    return (
      lessonQuestionConfigs[lessonTitle] || {
        mcEnabled: quickMcEnabled,
        mcCount: quickMcCount,
        tfEnabled: quickTfEnabled,
        tfCount: quickTfCount,
        essayEnabled: quickEssayEnabled,
        essayCount: quickEssayCount,
      }
    );
  };

  const updateLessonConfig = (
    lessonTitle: string,
    patch: Partial<LessonQuestionConfig>
  ) => {
    setLessonQuestionConfigs((prev) => {
      const current = prev[lessonTitle] || {
        mcEnabled: quickMcEnabled,
        mcCount: quickMcCount,
        tfEnabled: quickTfEnabled,
        tfCount: quickTfCount,
        essayEnabled: quickEssayEnabled,
        essayCount: quickEssayCount,
      };
      return {
        ...prev,
        [lessonTitle]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const applyQuickConfigToAllSelectedLessons = (
    mcOn = quickMcEnabled,
    mcVal = quickMcCount,
    tfOn = quickTfEnabled,
    tfVal = quickTfCount,
    esOn = quickEssayEnabled,
    esVal = quickEssayCount
  ) => {
    setLessonQuestionConfigs((prev) => {
      const next = { ...prev };
      selectedLessonKeys.forEach((lessonTitle) => {
        next[lessonTitle] = {
          mcEnabled: mcOn,
          mcCount: mcVal,
          tfEnabled: tfOn,
          tfCount: tfVal,
          essayEnabled: esOn,
          essayCount: esVal,
        };
      });
      return next;
    });
  };

  // Generated & imported optional questions state (all added into Section III)
  const [optionalTest, setOptionalTest] = useState<Test | null>(null);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState<boolean>(false);
  const [generationProgressText, setGenerationProgressText] = useState<string>('');
  const [questionGenError, setQuestionGenError] = useState<string | null>(null);
  const [section3Notice, setSection3Notice] = useState<string | null>(null);
  const [showAnswerKey, setShowAnswerKey] = useState<boolean>(true);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);

  // Saved question sets from Kho đề (can be imported directly into Section III)
  const [savedExams, setSavedExams] = useState<PublishedExam[]>([]);
  const [isLoadingSavedExams, setIsLoadingSavedExams] = useState<boolean>(false);
  const [showSavedExamPicker, setShowSavedExamPicker] = useState<boolean>(false);
  const [selectedSavedExamIds, setSelectedSavedExamIds] = useState<string[]>([]);

  const section3Ref = useRef<HTMLDivElement | null>(null);

  const loadSavedExamsForSection3 = async () => {
    setIsLoadingSavedExams(true);
    try {
      const list = await examApi.getPublishedExams(true, currentUser);
      const valid = (list || []).filter((ex) => {
        const t = ex?.test;
        if (!t) return false;
        const count =
          (t.multipleChoiceQuestions?.length || 0) +
          (t.trueFalseQuestions?.length || 0) +
          (t.essayQuestions?.length || 0);
        return count > 0;
      });
      setSavedExams(valid);
    } catch (e) {
      console.warn('Could not load saved exams for TestPlanStudio:', e);
    } finally {
      setIsLoadingSavedExams(false);
    }
  };

  useEffect(() => {
    loadSavedExamsForSection3();
  }, [currentUser?.id]);

  // All lessons of the active grade flattened with topic
  const allLessonsForGrade = useMemo(() => {
    const topicMap = CURRICULUM_DATA[grade] || {};
    const list: { topic: string; lessonTitle: string; lessonNum: number }[] = [];
    for (const [topic, lessons] of Object.entries(topicMap)) {
      for (const lessonTitle of lessons) {
        if (lessonTitle.toLowerCase().includes('tất cả các bài')) continue;
        list.push({
          topic,
          lessonTitle,
          lessonNum: extractLessonNumber(lessonTitle),
        });
      }
    }
    return list;
  }, [grade]);

  // Auto-select suggested lessons when grade or examPeriod changes
  const applyRecommendedLessonsForPeriod = (
    targetGrade: string,
    targetPeriod: ExamPeriodType
  ) => {
    const config = EXAM_PERIOD_CONFIGS[targetPeriod];
    const [minNum, maxNum] = config.lessonRange[targetGrade] || [1, 10];
    const topicMap = CURRICULUM_DATA[targetGrade] || {};
    const recommended: string[] = [];
    for (const [, lessons] of Object.entries(topicMap)) {
      for (const lessonTitle of lessons) {
        if (lessonTitle.toLowerCase().includes('tất cả các bài')) continue;
        const num = extractLessonNumber(lessonTitle);
        if (num >= minNum && num <= maxNum) {
          recommended.push(lessonTitle);
        }
      }
    }
    setSelectedLessonKeys(recommended);
    setDurationMinutes(config.defaultDuration);
    setExamFormat(config.defaultFormat);
    setExecutionTime(config.defaultWeek);
  };

  useEffect(() => {
    applyRecommendedLessonsForPeriod(grade, examPeriod);
  }, [grade, examPeriod]);

  const handleToggleLesson = (lessonTitle: string) => {
    setSelectedLessonKeys((prev) =>
      prev.includes(lessonTitle)
        ? prev.filter((item) => item !== lessonTitle)
        : [...prev, lessonTitle]
    );
  };

  const handleToggleTopicAll = (topic: string) => {
    const topicLessons = (CURRICULUM_DATA[grade]?.[topic] || []).filter(
      (l) => !l.toLowerCase().includes('tất cả các bài')
    );
    const allSelected = topicLessons.every((l) => selectedLessonKeys.includes(l));
    if (allSelected) {
      setSelectedLessonKeys((prev) => prev.filter((l) => !topicLessons.includes(l)));
    } else {
      setSelectedLessonKeys((prev) => Array.from(new Set([...prev, ...topicLessons])));
    }
  };

  // Build core review items for selected lessons in curriculum order
  const selectedCoreLessonItems: CoreLessonReviewItem[] = useMemo(() => {
    return allLessonsForGrade
      .filter((item) => selectedLessonKeys.includes(item.lessonTitle))
      .map((item) => {
        const base = getCoreKnowledgeForLesson(grade, item.topic, item.lessonTitle);
        const override = customCoreOverrides[base.id];
        if (!override) return base;
        return {
          ...base,
          coreConcepts: override.coreConcepts || base.coreConcepts,
          coreSummary: override.coreSummary ?? base.coreSummary,
          requirementSummary: override.requirementSummary ?? base.requirementSummary,
          practicalSteps: override.practicalSteps !== undefined ? override.practicalSteps : base.practicalSteps,
          commandsAndExamples:
            override.commandsAndExamples !== undefined
              ? override.commandsAndExamples
              : base.commandsAndExamples,
        };
      });
  }, [allLessonsForGrade, selectedLessonKeys, grade, customCoreOverrides]);

  // Optional AI synthesis/refinement strictly aligned to YCCĐ + practical steps + commands/examples
  const handleAiEnrichReviewContent = async () => {
    if (selectedCoreLessonItems.length === 0) return;
    setIsEnrichingReviewContent(true);
    setReviewEnrichError(null);
    setReviewEnrichNotice(null);

    try {
      const BATCH_SIZE = 5;
      let updatedCount = 0;

      for (let i = 0; i < selectedCoreLessonItems.length; i += BATCH_SIZE) {
        const batch = selectedCoreLessonItems.slice(i, i + BATCH_SIZE);
        const res = await fetch('/api/generate-review-content', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grade,
            lessons: batch.map((l) => ({
              id: l.id,
              lessonTitle: l.lessonTitle,
              topic: l.topic,
              requirementSummary: l.requirementSummary,
              coreSummary: l.coreSummary,
              coreConcepts: l.coreConcepts,
            })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Không thể biên soạn nội dung ôn tập bằng AI.');
        }

        const items = Array.isArray(data?.items) ? data.items : [];
        if (items.length > 0) {
          setCustomCoreOverrides((prev) => {
            const next = { ...prev };
            for (const aiItem of items) {
              if (!aiItem?.id) continue;
              next[aiItem.id] = {
                ...next[aiItem.id],
                coreSummary: String(aiItem.coreSummary || '').trim() || next[aiItem.id]?.coreSummary,
                practicalSteps:
                  typeof aiItem.practicalSteps === 'string'
                    ? aiItem.practicalSteps.trim()
                    : next[aiItem.id]?.practicalSteps,
                commandsAndExamples:
                  typeof aiItem.commandsAndExamples === 'string'
                    ? aiItem.commandsAndExamples.trim()
                    : next[aiItem.id]?.commandsAndExamples,
              };
              updatedCount++;
            }
            return next;
          });
        }
      }

      if (updatedCount > 0) {
        setReviewEnrichNotice(
          `AI đã biên soạn chi tiết ${updatedCount} bài học theo đúng Yêu cầu cần đạt (YCCĐ), bước thực hành và ví dụ minh hoạ.`
        );
      }
    } catch (err: any) {
      setReviewEnrichError(
        err?.message || 'Không thể gọi AI biên soạn lúc này. Nội dung chuẩn SGK vẫn hiển thị đầy đủ bên dưới.'
      );
    } finally {
      setIsEnrichingReviewContent(false);
    }
  };

  const distributeDifficulty = (count: number, mode: DifficultyMode): QuestionDifficulty => {
    if (count <= 0) return { knowledge: 0, comprehension: 0, application: 0 };
    if (mode === 'knowledge') return { knowledge: count, comprehension: 0, application: 0 };
    if (mode === 'comprehension') return { knowledge: 0, comprehension: count, application: 0 };
    if (mode === 'application') return { knowledge: 0, comprehension: 0, application: count };
    const k = Math.max(1, Math.round(count * 0.4));
    const c = Math.max(0, Math.round(count * 0.4));
    const a = Math.max(0, count - k - c);
    return { knowledge: k, comprehension: c, application: a };
  };

  // Summary of planned questions across all selected lessons
  const plannedQuestionTotals = useMemo(() => {
    let mc = 0;
    let tf = 0;
    let essay = 0;
    let activeLessons = 0;
    selectedCoreLessonItems.forEach((item) => {
      const cfg = lessonQuestionConfigs[item.lessonTitle] || {
        mcEnabled: quickMcEnabled,
        mcCount: quickMcCount,
        tfEnabled: quickTfEnabled,
        tfCount: quickTfCount,
        essayEnabled: quickEssayEnabled,
        essayCount: quickEssayCount,
      };
      const lMc = cfg.mcEnabled ? Math.max(0, Number(cfg.mcCount) || 0) : 0;
      const lTf = cfg.tfEnabled ? Math.max(0, Number(cfg.tfCount) || 0) : 0;
      const lEs = cfg.essayEnabled ? Math.max(0, Number(cfg.essayCount) || 0) : 0;
      if (lMc + lTf + lEs > 0) activeLessons++;
      mc += lMc;
      tf += lTf;
      essay += lEs;
    });
    return { mc, tf, essay, total: mc + tf + essay, activeLessons };
  }, [
    selectedCoreLessonItems,
    lessonQuestionConfigs,
    quickMcEnabled,
    quickMcCount,
    quickTfEnabled,
    quickTfCount,
    quickEssayEnabled,
    quickEssayCount,
  ]);

  const lessonQuestionBreakdown: LessonQuestionBreakdownItem[] = useMemo(() => {
    return selectedCoreLessonItems.map((item) => {
      const cfg = lessonQuestionConfigs[item.lessonTitle] || {
        mcEnabled: quickMcEnabled,
        mcCount: quickMcCount,
        tfEnabled: quickTfEnabled,
        tfCount: quickTfCount,
        essayEnabled: quickEssayEnabled,
        essayCount: quickEssayCount,
      };
      const mcCount = cfg.mcEnabled ? Math.max(0, Number(cfg.mcCount) || 0) : 0;
      const tfCount = cfg.tfEnabled ? Math.max(0, Number(cfg.tfCount) || 0) : 0;
      const essayCount = cfg.essayEnabled ? Math.max(0, Number(cfg.essayCount) || 0) : 0;
      return {
        lessonTitle: item.lessonTitle,
        topic: item.topic,
        mcCount,
        tfCount,
        essayCount,
        totalCount: mcCount + tfCount + essayCount,
      };
    });
  }, [
    selectedCoreLessonItems,
    lessonQuestionConfigs,
    quickMcEnabled,
    quickMcCount,
    quickTfEnabled,
    quickTfCount,
    quickEssayEnabled,
    quickEssayCount,
  ]);

  // Helper: merge a Test's questions into existing Test with deduplication
  const mergeTestQuestions = (base: Test | null, incoming: Test, fallbackTitle: string): Test => {
    const existingMc = base?.multipleChoiceQuestions || [];
    const existingTf = base?.trueFalseQuestions || [];
    const existingEssay = base?.essayQuestions || [];

    const seenMc = new Set(existingMc.map((q) => String(q.question || '').trim().toLowerCase()));
    const seenTf = new Set(existingTf.map((q) => String(q.scenario || '').trim().toLowerCase()));
    const seenEssay = new Set(existingEssay.map((q) => String(q.question || '').trim().toLowerCase()));

    const newMc = (incoming.multipleChoiceQuestions || []).filter((q) => {
      const key = String(q.question || '').trim().toLowerCase();
      if (!key || seenMc.has(key)) return false;
      seenMc.add(key);
      return true;
    });
    const newTf = (incoming.trueFalseQuestions || []).filter((q) => {
      const key = String(q.scenario || '').trim().toLowerCase();
      if (!key || seenTf.has(key)) return false;
      seenTf.add(key);
      return true;
    });
    const newEssay = (incoming.essayQuestions || []).filter((q) => {
      const key = String(q.question || '').trim().toLowerCase();
      if (!key || seenEssay.has(key)) return false;
      seenEssay.add(key);
      return true;
    });

    return {
      ...(base || incoming),
      title: base?.title || incoming.title || fallbackTitle,
      duration: base?.duration || incoming.duration || durationMinutes,
      multipleChoiceQuestions: [...existingMc, ...newMc],
      trueFalseQuestions: [...existingTf, ...newTf],
      essayQuestions: [...existingEssay, ...newEssay],
    };
  };

  // Import one or all saved question sets from Kho đề directly into Section III
  const handleImportSavedExamsIntoSection3 = (examsToImport: PublishedExam[]) => {
    if (!examsToImport || examsToImport.length === 0) return;
    const periodLabel = EXAM_PERIOD_CONFIGS[examPeriod].label;
    const fallbackTitle = `Nội dung ôn tập ${periodLabel} - Tin học ${grade}`;

    let merged: Test | null = optionalTest;
    let addedSets = 0;

    examsToImport.forEach((ex) => {
      if (ex?.test) {
        merged = mergeTestQuestions(merged, ex.test as Test, fallbackTitle);
        addedSets++;
      }
    });

    if (merged) {
      const newTotal =
        (merged.multipleChoiceQuestions?.length || 0) +
        (merged.trueFalseQuestions?.length || 0) +
        (merged.essayQuestions?.length || 0);
      setOptionalTest(merged);
      setSection3Notice(
        `Đã đem ${addedSets} bộ câu hỏi từ Kho đề thêm vào Phần III (hiện có ${newTotal} câu hỏi).`
      );
      setTimeout(() => {
        section3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  // Generate or append ALL configured questions from selected lessons in reliable batches directly into Section III
  const handleGenerateOptionalQuestions = async (
    appendMode: boolean,
    onlyLessonTitle?: string
  ) => {
    const targetLessons = onlyLessonTitle
      ? selectedCoreLessonItems.filter((l) => l.lessonTitle === onlyLessonTitle)
      : selectedCoreLessonItems;

    if (targetLessons.length === 0) {
      setQuestionGenError('Vui lòng chọn ít nhất 1 bài học để tạo câu hỏi ôn tập.');
      return;
    }

    const blocks: ContentBlock[] = [];
    targetLessons.forEach((lesson, idx) => {
      const cfg = getLessonConfig(lesson.lessonTitle);
      const mcForLesson = cfg.mcEnabled ? Math.max(0, Math.min(30, Number(cfg.mcCount) || 0)) : 0;
      const tfForLesson = cfg.tfEnabled ? Math.max(0, Math.min(15, Number(cfg.tfCount) || 0)) : 0;
      const essayForLesson = cfg.essayEnabled
        ? Math.max(0, Math.min(10, Number(cfg.essayCount) || 0))
        : 0;

      if (mcForLesson > 0 || tfForLesson > 0 || essayForLesson > 0) {
        blocks.push({
          id: `${Date.now()}_${idx}`,
          grade,
          topic: lesson.topic,
          chapter: lesson.lessonTitle,
          numMultipleChoice: distributeDifficulty(mcForLesson, difficultyMode),
          numTrueFalse: tfForLesson,
          numEssay: distributeDifficulty(essayForLesson, difficultyMode),
          coreConcepts: lesson.coreConcepts,
          coreSummary: lesson.coreSummary,
          requirementSummary: lesson.requirementSummary,
        });
      }
    });

    if (blocks.length === 0) {
      setQuestionGenError(
        'Vui lòng tích chọn ít nhất 1 loại câu hỏi (TN 4 lựa chọn, Đúng/Sai hoặc Tự luận) với số câu > 0 cho bài học.'
      );
      return;
    }

    setIsGeneratingQuestions(true);
    setQuestionGenError(null);
    setSection3Notice(null);

    const periodLabel = EXAM_PERIOD_CONFIGS[examPeriod].label;
    const fallbackTitle = `Nội dung ôn tập ${periodLabel} - Tin học ${grade}`;

    // Smart batching: combine up to 4 lessons (or max ~12 questions) per AI request
    // to dramatically reduce API quota usage while keeping responses fast and reliable.
    const MAX_LESSONS_PER_BATCH = 4;
    const MAX_QUESTIONS_PER_BATCH = 12;
    const countBlockQuestions = (b: ContentBlock) =>
      (b.numMultipleChoice.knowledge +
        b.numMultipleChoice.comprehension +
        b.numMultipleChoice.application) +
      b.numTrueFalse +
      (b.numEssay.knowledge + b.numEssay.comprehension + b.numEssay.application);

    const batches: ContentBlock[][] = [];
    let currentBatch: ContentBlock[] = [];
    let currentBatchQuestions = 0;
    for (const block of blocks) {
      const qCount = countBlockQuestions(block);
      if (
        currentBatch.length > 0 &&
        (currentBatch.length >= MAX_LESSONS_PER_BATCH ||
          currentBatchQuestions + qCount > MAX_QUESTIONS_PER_BATCH)
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentBatchQuestions = 0;
      }
      currentBatch.push(block);
      currentBatchQuestions += qCount;
    }
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    let runningTest: Test | null = appendMode ? optionalTest : null;
    let completedLessons = 0;
    let failedBatches = 0;
    let lastBatchErrorMsg = '';

    try {
      for (let bIdx = 0; bIdx < batches.length; bIdx++) {
        const batch = batches[bIdx];
        const batchLessonNames = batch.map((b) => b.chapter).join(', ');
        setGenerationProgressText(
          `Đang tạo & thêm vào Phần III (${completedLessons}/${blocks.length} bài): ${batchLessonNames}...`
        );

        try {
          const options: TestGenerationOptions = {
            title: fallbackTitle,
            contentBlocks: batch,
            duration: durationMinutes,
          };
          const generated = await generateTest(options);
          runningTest = mergeTestQuestions(runningTest, generated, fallbackTitle);
          setOptionalTest(runningTest);
          completedLessons += batch.length;
        } catch (batchErr: any) {
          lastBatchErrorMsg = batchErr?.message || 'Lỗi kết nối máy chủ AI';
          console.warn('Batch generation warning:', lastBatchErrorMsg);
          failedBatches++;
          if (/429|giới hạn lượt gọi|RESOURCE_EXHAUSTED|quota/i.test(lastBatchErrorMsg)) {
            break;
          }
        }
      }

      if (runningTest) {
        const finalCount =
          (runningTest.multipleChoiceQuestions?.length || 0) +
          (runningTest.trueFalseQuestions?.length || 0) +
          (runningTest.essayQuestions?.length || 0);
        setSection3Notice(
          failedBatches > 0
            ? `Đã thêm ${finalCount} câu hỏi ôn tập vào Phần III (${failedBatches} nhóm bài tạm dừng do: ${lastBatchErrorMsg}).`
            : `Đã tạo và đưa toàn bộ bộ câu hỏi ôn tập (${finalCount} câu từ ${completedLessons} bài) vào Phần III.`
        );
        setTimeout(() => {
          section3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        setQuestionGenError(
          lastBatchErrorMsg || 'Không thể tạo bộ câu hỏi ôn tập. Vui lòng thử lại.'
        );
      }
    } catch (err: any) {
      console.error('Error generating test plan questions:', err);
      setQuestionGenError(
        err?.message || 'Đã có lỗi khi tạo câu hỏi ôn tập. Vui lòng thử lại.'
      );
    } finally {
      setIsGeneratingQuestions(false);
      setGenerationProgressText('');
    }
  };

  const handleRemoveMcQuestion = (idx: number) => {
    if (!optionalTest) return;
    setOptionalTest({
      ...optionalTest,
      multipleChoiceQuestions: (optionalTest.multipleChoiceQuestions || []).filter(
        (_, i) => i !== idx
      ),
    });
  };

  const handleRemoveTfQuestion = (idx: number) => {
    if (!optionalTest) return;
    setOptionalTest({
      ...optionalTest,
      trueFalseQuestions: (optionalTest.trueFalseQuestions || []).filter((_, i) => i !== idx),
    });
  };

  const handleRemoveEssayQuestion = (idx: number) => {
    if (!optionalTest) return;
    setOptionalTest({
      ...optionalTest,
      essayQuestions: (optionalTest.essayQuestions || []).filter((_, i) => i !== idx),
    });
  };

  const handleExportWord = async () => {
    setIsExportingDocx(true);
    try {
      const periodConfig = EXAM_PERIOD_CONFIGS[examPeriod];
      const blob = await generateTestPlanDocx({
        schoolName,
        departmentName,
        teacherName,
        schoolYear,
        grade,
        examPeriodType: examPeriod,
        examPeriodLabel: periodConfig.label,
        durationMinutes,
        examFormat,
        executionTime,
        selectedLessons: selectedCoreLessonItems,
        lessonQuestionBreakdown,
        optionalTest,
        includeAnswerKey: showAnswerKey,
      });
      const fileName = `Noi_Dung_On_Tap_${periodConfig.shortLabel.replace(/\s+/g, '_')}_Tin_${grade.replace(/\s+/g, '')}.docx`;
      FileSaver.saveAs(blob, fileName);
    } catch (err) {
      console.error('Export Test Plan docx failed:', err);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const totalGeneratedQuestions =
    (optionalTest?.multipleChoiceQuestions?.length || 0) +
    (optionalTest?.trueFalseQuestions?.length || 0) +
    (optionalTest?.essayQuestions?.length || 0);

  return (
    <div className="space-y-6">
      {/* Configuration Panel (Hidden when printing) */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 print:hidden space-y-6">
        {/* Top Title & Export Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shrink-0">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  NỘI DUNG ÔN TẬP CỐT LÕI & CÂU HỎI LUYỆN TẬP
                </h2>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
                  Giữa kì 1 • Cuối kì 1 • Giữa kì 2 • Cuối kì 2
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 text-justify">
                Chọn kì kiểm tra định kì và các bài học trong phạm vi kiểm tra để hệ thống tự động tổng hợp
                <strong> nội dung chính bám sát Yêu cầu cần đạt (YCCĐ)</strong>, trình bày rõ
                <strong> các bước thao tác thực hành</strong> (với bài thực hành) và
                <strong> ý nghĩa câu lệnh (HTML, CSS, Python, SQL) / công thức tính toán kèm ví dụ minh hoạ dễ hiểu</strong>,
                sẵn sàng in ấn (A4) hoặc tải file Word (.docx).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportWord}
              disabled={isExportingDocx || selectedCoreLessonItems.length === 0}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExportingDocx ? 'Đang xuất Word...' : 'Tải xuống Word (.docx)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={selectedCoreLessonItems.length === 0}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center gap-2 disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>In Nội dung ôn tập (A4)</span>
            </button>
          </div>
        </div>

        {/* Step 1: Chọn Khối lớp & Chọn 1 trong 4 loại kì kiểm tra */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Chọn Khối lớp */}
          <div className="lg:col-span-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-2">
              1. Chọn Khối lớp:
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {grades.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={`py-2.5 px-2 rounded-xl font-bold text-xs transition ${
                    grade === g
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Chọn 1 trong 4 loại kì kiểm tra */}
          <div className="lg:col-span-9 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-2">
              2. Chọn 1 trong các loại kì kiểm tra định kì:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(EXAM_PERIOD_CONFIGS) as ExamPeriodType[]).map((key) => {
                const cfg = EXAM_PERIOD_CONFIGS[key];
                const isSelected = examPeriod === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setExamPeriod(key)}
                    className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-700 shadow-sm'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <div className="font-extrabold text-xs sm:text-sm">{cfg.label}</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        isSelected ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {cfg.defaultWeek}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Administrative Metadata Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Trường THPT:</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Tổ chuyên môn:</label>
            <input
              type="text"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Giáo viên lập KH:</label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Thời điểm & Thời gian (phút):
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={executionTime}
                onChange={(e) => setExecutionTime(e.target.value)}
                className="w-2/3 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
              />
              <input
                type="number"
                min={15}
                max={180}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 45)}
                className="w-1/3 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-center text-slate-900"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Hình thức KT:</label>
            <input
              type="text"
              value={examFormat}
              onChange={(e) => setExamFormat(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            />
          </div>
        </div>

        {/* Step 3: Chọn bài học & Step 4: Chọn nhiều loại câu hỏi cho mỗi bài */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 6 cols: Chọn bài học trong phạm vi ôn tập */}
          <div className="lg:col-span-6 border border-slate-200 rounded-2xl p-4 bg-slate-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <span>3. Chọn bài học đưa vào Nội dung ôn tập</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Đã chọn <strong className="text-blue-700">{selectedLessonKeys.length} bài học</strong> — hệ thống tự động
                  trích xuất phần kiến thức cốt lõi nhất của từng bài được chọn.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyRecommendedLessonsForPeriod(grade, examPeriod)}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-[11px] transition"
                >
                  Gợi ý theo {EXAM_PERIOD_CONFIGS[examPeriod].shortLabel}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedLessonKeys(allLessonsForGrade.map((item) => item.lessonTitle))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-[11px] transition"
                >
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLessonKeys([])}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px] transition"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            <div className="max-h-[420px] overflow-y-auto pr-1 space-y-3">
              {Object.entries(CURRICULUM_DATA[grade] || {}).map(([topic, lessons]) => {
                const realLessons = lessons.filter(
                  (l) => !l.toLowerCase().includes('tất cả các bài')
                );
                const selectedInTopicCount = realLessons.filter((l) =>
                  selectedLessonKeys.includes(l)
                ).length;
                const allInTopicSelected =
                  realLessons.length > 0 && selectedInTopicCount === realLessons.length;

                return (
                  <div
                    key={topic}
                    className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleToggleTopicAll(topic)}
                        className="flex items-center gap-2 text-left font-bold text-xs text-slate-900 hover:text-blue-700"
                      >
                        {allInTopicSelected ? (
                          <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{topic}</span>
                      </button>
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 shrink-0">
                        {selectedInTopicCount}/{realLessons.length} bài
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {realLessons.map((lessonTitle) => {
                        const checked = selectedLessonKeys.includes(lessonTitle);
                        const cfg = getLessonConfig(lessonTitle);
                        const activeBadges: string[] = [];
                        if (checked) {
                          if (cfg.mcEnabled && cfg.mcCount > 0) activeBadges.push(`TN: ${cfg.mcCount}`);
                          if (cfg.tfEnabled && cfg.tfCount > 0) activeBadges.push(`Đ/S: ${cfg.tfCount}`);
                          if (cfg.essayEnabled && cfg.essayCount > 0)
                            activeBadges.push(`TL: ${cfg.essayCount}`);
                        }
                        return (
                          <button
                            key={lessonTitle}
                            type="button"
                            onClick={() => handleToggleLesson(lessonTitle)}
                            className={`p-2 rounded-lg border text-left text-xs transition flex items-start gap-2 ${
                              checked
                                ? 'bg-blue-50/90 border-blue-300 text-blue-950 font-semibold'
                                : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="leading-snug">{lessonTitle}</div>
                              {checked && activeBadges.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {activeBadges.map((b) => (
                                    <span
                                      key={b}
                                      className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]"
                                    >
                                      {b}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 6 cols: Chọn nhiều loại câu hỏi & số câu hỏi cho mỗi bài học */}
          <div className="lg:col-span-6 border border-indigo-200 rounded-2xl p-4 bg-indigo-50/40 flex flex-col justify-between space-y-3.5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/80 pb-2.5">
                <div>
                  <h3 className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>4. Chọn các loại câu hỏi & số câu cho mỗi bài học</span>
                  </h3>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Mỗi bài học có thể <strong>tích chọn đồng thời 1, 2 hoặc cả 3 loại câu hỏi</strong> (TN 4 lựa chọn,
                    Đúng/Sai, Tự luận) với số lượng riêng.
                  </p>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-indigo-100 border border-indigo-300 text-indigo-950 text-[11px] font-extrabold">
                  Tổng: {plannedQuestionTotals.total} câu (TN: {plannedQuestionTotals.mc} • Đ/S:{' '}
                  {plannedQuestionTotals.tf} • TL: {plannedQuestionTotals.essay})
                </div>
              </div>

              {/* Thiết lập nhanh nhiều loại câu hỏi áp dụng chung cho các bài đã chọn */}
              <div className="bg-white rounded-xl border border-indigo-200 p-3 space-y-2.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">
                    Thiết lập nhanh cho tất cả bài đang chọn (tích chọn nhiều loại):
                  </span>
                  <button
                    type="button"
                    onClick={() => applyQuickConfigToAllSelectedLessons()}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] transition shadow-2xs"
                  >
                    Áp dụng đồng loạt cho {selectedCoreLessonItems.length} bài
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* Loại 1: TN 4 lựa chọn */}
                  <div
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                      quickMcEnabled
                        ? 'bg-blue-50/80 border-blue-300'
                        : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const next = !quickMcEnabled;
                        setQuickMcEnabled(next);
                        applyQuickConfigToAllSelectedLessons(
                          next,
                          quickMcCount,
                          quickTfEnabled,
                          quickTfCount,
                          quickEssayEnabled,
                          quickEssayCount
                        );
                      }}
                      className="flex items-center gap-1.5 text-left text-xs font-bold text-slate-900"
                    >
                      {quickMcEnabled ? (
                        <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>TN 4 lựa chọn</span>
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      disabled={!quickMcEnabled}
                      value={quickMcCount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setQuickMcCount(val);
                      }}
                      className="w-12 px-1.5 py-1 rounded border border-slate-300 bg-white text-xs font-extrabold text-center text-blue-900 disabled:bg-slate-100"
                      title="Số câu TN 4 lựa chọn mỗi bài"
                    />
                  </div>

                  {/* Loại 2: Đúng / Sai */}
                  <div
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                      quickTfEnabled
                        ? 'bg-indigo-50/80 border-indigo-300'
                        : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const next = !quickTfEnabled;
                        setQuickTfEnabled(next);
                        applyQuickConfigToAllSelectedLessons(
                          quickMcEnabled,
                          quickMcCount,
                          next,
                          quickTfCount,
                          quickEssayEnabled,
                          quickEssayCount
                        );
                      }}
                      className="flex items-center gap-1.5 text-left text-xs font-bold text-slate-900"
                    >
                      {quickTfEnabled ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>Đúng / Sai</span>
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      disabled={!quickTfEnabled}
                      value={quickTfCount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setQuickTfCount(val);
                      }}
                      className="w-12 px-1.5 py-1 rounded border border-slate-300 bg-white text-xs font-extrabold text-center text-indigo-900 disabled:bg-slate-100"
                      title="Số câu Đúng/Sai mỗi bài"
                    />
                  </div>

                  {/* Loại 3: Tự luận */}
                  <div
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                      quickEssayEnabled
                        ? 'bg-teal-50/80 border-teal-300'
                        : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const next = !quickEssayEnabled;
                        setQuickEssayEnabled(next);
                        applyQuickConfigToAllSelectedLessons(
                          quickMcEnabled,
                          quickMcCount,
                          quickTfEnabled,
                          quickTfCount,
                          next,
                          quickEssayCount
                        );
                      }}
                      className="flex items-center gap-1.5 text-left text-xs font-bold text-slate-900"
                    >
                      {quickEssayEnabled ? (
                        <CheckSquare className="w-4 h-4 text-teal-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>Tự luận</span>
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      disabled={!quickEssayEnabled}
                      value={quickEssayCount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setQuickEssayCount(val);
                      }}
                      className="w-12 px-1.5 py-1 rounded border border-slate-300 bg-white text-xs font-extrabold text-center text-teal-900 disabled:bg-slate-100"
                      title="Số câu Tự luận mỗi bài"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-700">Mức độ nhận thức:</span>
                  <select
                    value={difficultyMode}
                    onChange={(e) => setDifficultyMode(e.target.value as DifficultyMode)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="mixed">Tổng hợp (Nhận biết + Thông hiểu + Vận dụng)</option>
                    <option value="knowledge">Mức Nhận biết</option>
                    <option value="comprehension">Mức Thông hiểu</option>
                    <option value="application">Mức Vận dụng</option>
                  </select>
                </div>
              </div>

              {/* Danh sách chọn nhiều loại câu hỏi riêng cho từng bài học đã chọn */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-indigo-950 flex items-center justify-between">
                  <span>Tuỳ chỉnh các loại câu hỏi cho từng bài đã chọn:</span>
                  <span className="text-[11px] font-normal text-slate-600">
                    (Tích chọn 1, 2 hoặc cả 3 loại câu hỏi ở mỗi bài)
                  </span>
                </div>

                {selectedCoreLessonItems.length === 0 ? (
                  <div className="p-4 rounded-xl bg-white border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    Hãy chọn bài học ở cột bên trái để thiết lập các loại câu hỏi cho từng bài.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto pr-1 space-y-2">
                    {selectedCoreLessonItems.map((lesson, idx) => {
                      const cfg = getLessonConfig(lesson.lessonTitle);
                      return (
                        <div
                          key={lesson.id}
                          className="bg-white rounded-xl border border-slate-200 p-2.5 shadow-2xs space-y-2"
                        >
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between gap-2">
                            <span className="truncate">
                              {idx + 1}. {lesson.lessonTitle}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                              {(cfg.mcEnabled ? cfg.mcCount : 0) +
                                (cfg.tfEnabled ? cfg.tfCount : 0) +
                                (cfg.essayEnabled ? cfg.essayCount : 0)}{' '}
                              câu
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            {/* Per-lesson TN 4 lựa chọn */}
                            <div
                              className={`p-1.5 rounded-lg border flex items-center justify-between gap-1 ${
                                cfg.mcEnabled
                                  ? 'bg-blue-50/90 border-blue-300'
                                  : 'bg-slate-50 border-slate-200 opacity-70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    mcEnabled: !cfg.mcEnabled,
                                    mcCount: !cfg.mcEnabled && cfg.mcCount === 0 ? 2 : cfg.mcCount,
                                  })
                                }
                                className="flex items-center gap-1 text-[11px] font-bold text-slate-800"
                              >
                                {cfg.mcEnabled ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                                <span>TN 4 LC</span>
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={30}
                                disabled={!cfg.mcEnabled}
                                value={cfg.mcCount}
                                onChange={(e) =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    mcCount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-11 px-1 py-0.5 rounded border border-slate-300 bg-white text-[11px] font-extrabold text-center text-blue-900 disabled:bg-slate-100"
                              />
                            </div>

                            {/* Per-lesson Đúng / Sai */}
                            <div
                              className={`p-1.5 rounded-lg border flex items-center justify-between gap-1 ${
                                cfg.tfEnabled
                                  ? 'bg-indigo-50/90 border-indigo-300'
                                  : 'bg-slate-50 border-slate-200 opacity-70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    tfEnabled: !cfg.tfEnabled,
                                    tfCount: !cfg.tfEnabled && cfg.tfCount === 0 ? 1 : cfg.tfCount,
                                  })
                                }
                                className="flex items-center gap-1 text-[11px] font-bold text-slate-800"
                              >
                                {cfg.tfEnabled ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                                <span>Đúng/Sai</span>
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={15}
                                disabled={!cfg.tfEnabled}
                                value={cfg.tfCount}
                                onChange={(e) =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    tfCount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-11 px-1 py-0.5 rounded border border-slate-300 bg-white text-[11px] font-extrabold text-center text-indigo-900 disabled:bg-slate-100"
                              />
                            </div>

                            {/* Per-lesson Tự luận */}
                            <div
                              className={`p-1.5 rounded-lg border flex items-center justify-between gap-1 ${
                                cfg.essayEnabled
                                  ? 'bg-teal-50/90 border-teal-300'
                                  : 'bg-slate-50 border-slate-200 opacity-70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    essayEnabled: !cfg.essayEnabled,
                                    essayCount:
                                      !cfg.essayEnabled && cfg.essayCount === 0 ? 1 : cfg.essayCount,
                                  })
                                }
                                className="flex items-center gap-1 text-[11px] font-bold text-slate-800"
                              >
                                {cfg.essayEnabled ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                                <span>Tự luận</span>
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={10}
                                disabled={!cfg.essayEnabled}
                                value={cfg.essayCount}
                                onChange={(e) =>
                                  updateLessonConfig(lesson.lessonTitle, {
                                    essayCount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-11 px-1 py-0.5 rounded border border-slate-300 bg-white text-[11px] font-extrabold text-center text-teal-900 disabled:bg-slate-100"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {questionGenError && (
                <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold">
                  {questionGenError}
                </div>
              )}
            </div>

            {/* Action Buttons for Optional Question Generation & Importing All Sets into Section III */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => handleGenerateOptionalQuestions(false)}
                disabled={
                  isGeneratingQuestions ||
                  selectedCoreLessonItems.length === 0 ||
                  plannedQuestionTotals.total === 0
                }
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {isGeneratingQuestions
                    ? generationProgressText || 'Đang tạo và thêm vào Phần III...'
                    : `Tạo & đem tất cả bộ câu hỏi vào Phần III (${plannedQuestionTotals.total} câu từ ${plannedQuestionTotals.activeLessons} bài)`}
                </span>
              </button>

              {savedExams.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleImportSavedExamsIntoSection3(savedExams)}
                    disabled={isGeneratingQuestions}
                    className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <FolderPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>Đem tất cả Kho đề vào Phần III ({savedExams.length} bộ)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSavedExamPicker(true);
                      setTimeout(() => {
                        section3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 80);
                    }}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <ListChecks className="w-3.5 h-3.5 shrink-0" />
                    <span>Chọn từng bộ từ Kho đề...</span>
                  </button>
                </div>
              )}

              {totalGeneratedQuestions > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateOptionalQuestions(true)}
                    disabled={isGeneratingQuestions}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-300 font-bold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Thêm nối tiếp vào Phần III</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOptionalTest(null);
                      setSection3Notice(null);
                    }}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xoá toàn bộ ({totalGeneratedQuestions} câu)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Printable Preview Document Area: KẾ HOẠCH KIỂM TRA & NỘI DUNG ÔN TẬP CỐT LÕI */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 sm:p-8 print:shadow-none print:border-none print:p-0 text-slate-900">
        {/* Document Header */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b-2 border-slate-800 mb-6 text-center">
          <div className="space-y-1">
            <div className="font-bold text-xs sm:text-sm uppercase">{schoolName}</div>
            <div className="font-bold text-xs sm:text-sm uppercase underline underline-offset-4">
              {departmentName}
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-xs sm:text-sm uppercase">
              CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="font-bold text-xs sm:text-sm underline underline-offset-4">
              Độc lập - Tự do - Hạnh phúc
            </div>
          </div>
        </div>

        {/* Document Title */}
        <div className="text-center space-y-1.5 mb-6">
          <h1 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-slate-900">
            NỘI DUNG ÔN TẬP {EXAM_PERIOD_CONFIGS[examPeriod].label.toUpperCase()}
          </h1>
          <div className="text-sm sm:text-base font-bold uppercase text-slate-800">
            MÔN: TIN HỌC – {grade.toUpperCase()} • NĂM HỌC: {schoolYear}
          </div>
          <div className="text-xs sm:text-sm font-semibold text-slate-700">
            Thời gian làm bài: <span className="font-bold">{durationMinutes} phút</span> • Hình thức:{' '}
            <span className="font-bold">{examFormat}</span> • Thời điểm:{' '}
            <span className="font-bold">{executionTime}</span>
          </div>
        </div>

        {/* I. THÔNG TIN CHUNG & PHẠM VI BÀI HỌC */}
        <div className="space-y-2 mb-6 text-xs sm:text-sm text-justify">
          <h2 className="text-sm sm:text-base font-black uppercase text-slate-900">
            I. THÔNG TIN CHUNG VÀ PHẠM VI KIỂM TRA
          </h2>
          <p>
            <strong>1. Kỳ kiểm tra định kì:</strong> {EXAM_PERIOD_CONFIGS[examPeriod].label} – Môn Tin học{' '}
            {grade} (Bộ sách Kết nối tri thức với cuộc sống).
          </p>
          <p>
            <strong>2. Thời lượng và hình thức kiểm tra:</strong> Thời gian làm bài {durationMinutes} phút;
            Hình thức: {examFormat}.
          </p>
          <p>
            <strong>3. Phạm vi bài học trọng tâm:</strong> Gồm{' '}
            <strong>{selectedCoreLessonItems.length} bài học</strong> đã được lựa chọn dưới đây. Học sinh tập
            trung ôn tập các khái niệm và kiến thức cốt lõi nhất của từng bài.
          </p>
        </div>

        {/* II. NỘI DUNG ÔN TẬP CỐT LÕI CỦA TỪNG BÀI ĐƯỢC CHỌN */}
        <div className="space-y-3 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black uppercase text-slate-900">
                II. NỘI DUNG ÔN TẬP CỐT LÕI THEO TỪNG BÀI HỌC (BÁM SÁT YCCĐ)
              </h2>
              <span className="text-xs text-slate-500 italic print:hidden">
                Tự động tổng hợp nội dung chính theo YCCĐ, các bước thao tác thực hành, ý nghĩa câu lệnh/công thức & ví dụ minh hoạ (bấm "Sửa" để tùy chỉnh).
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleAiEnrichReviewContent}
                disabled={isEnrichingReviewContent || selectedCoreLessonItems.length === 0}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition inline-flex items-center gap-1.5 disabled:opacity-50"
                title="Dùng AI tổng hợp & làm giàu thêm nội dung ôn tập bám sát YCCĐ, bước thực hành và ví dụ minh hoạ"
              >
                <Wand2 className={`w-3.5 h-3.5 ${isEnrichingReviewContent ? 'animate-spin' : ''}`} />
                <span>
                  {isEnrichingReviewContent ? 'AI đang biên soạn...' : 'AI biên soạn chi tiết theo YCCĐ'}
                </span>
              </button>
              {Object.keys(customCoreOverrides).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomCoreOverrides({});
                    setReviewEnrichNotice(null);
                    setReviewEnrichError(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục chuẩn SGK</span>
                </button>
              )}
            </div>
          </div>

          {reviewEnrichNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium print:hidden">
              {reviewEnrichNotice}
            </div>
          )}
          {reviewEnrichError && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium print:hidden">
              {reviewEnrichError}
            </div>
          )}

          {selectedCoreLessonItems.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-sm">
              Chưa có bài học nào được chọn. Vui lòng tích chọn ít nhất 1 bài học ở mục 3 phía trên.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-400 rounded-xl print:overflow-visible print:rounded-none">
              <table className="w-full border-collapse text-xs sm:text-[13px] leading-relaxed">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 border-b border-slate-400">
                    <th className="border-r border-slate-400 px-2.5 py-2.5 text-center font-bold w-12">
                      STT
                    </th>
                    <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold w-[26%]">
                      Bài học / Chủ đề & Khái niệm trọng tâm
                    </th>
                    <th className="border-r border-slate-400 px-3 py-2.5 text-left font-bold">
                      Nội dung chính theo YCCĐ • Thao tác thực hành • Câu lệnh / Tính toán & Ví dụ minh hoạ
                    </th>
                    <th className="px-2 py-2.5 text-center font-bold w-20 print:hidden">
                      Tuỳ chỉnh
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {selectedCoreLessonItems.map((item, idx) => {
                    const isEditing = editingLessonKey === item.id && editCoreDraft !== null;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="border-r border-slate-300 px-2.5 py-3 text-center font-bold align-top">
                          {idx + 1}
                        </td>
                        <td className="border-r border-slate-300 px-3 py-3 align-top space-y-1.5">
                          <div className="font-bold text-slate-900 text-sm">{item.lessonTitle}</div>
                          <div className="text-[11px] text-slate-600 italic">
                            {item.topic}
                            {item.pageRange ? ` • SGK ${item.pageRange}` : ''}
                          </div>
                          {(item.practicalSteps || item.commandsAndExamples) && (
                            <div className="flex flex-wrap gap-1 pt-0.5 print:hidden">
                              {item.practicalSteps && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[10px]">
                                  <Wrench className="w-2.5 h-2.5" />
                                  Có thao tác thực hành
                                </span>
                              )}
                              {item.commandsAndExamples && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold text-[10px]">
                                  <Code2 className="w-2.5 h-2.5" />
                                  Lệnh / Tính toán & Ví dụ
                                </span>
                              )}
                            </div>
                          )}
                          {item.coreConcepts.length > 0 && (
                            <div className="pt-1">
                              <div className="text-[11px] font-bold text-slate-700 mb-1">
                                Từ khoá cốt lõi:
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {item.coreConcepts.map((kw) => (
                                  <span
                                    key={kw}
                                    className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-900 font-semibold text-[11px]"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="border-r border-slate-300 px-3.5 py-3 align-top text-justify space-y-2.5">
                          {isEditing && editCoreDraft ? (
                            <div className="space-y-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Từ khoá cốt lõi (cách nhau dấu phẩy):
                                </label>
                                <input
                                  type="text"
                                  value={editCoreDraft.coreConceptsText}
                                  onChange={(e) =>
                                    setEditCoreDraft({
                                      ...editCoreDraft,
                                      coreConceptsText: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-blue-800 mb-1">
                                  Yêu cầu cần đạt trọng tâm (YCCĐ):
                                </label>
                                <textarea
                                  rows={2}
                                  value={editCoreDraft.requirementSummary}
                                  onChange={(e) =>
                                    setEditCoreDraft({
                                      ...editCoreDraft,
                                      requirementSummary: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-blue-300 text-xs bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Nội dung chính trọng tâm (bám sát YCCĐ):
                                </label>
                                <textarea
                                  rows={4}
                                  value={editCoreDraft.coreSummary}
                                  onChange={(e) =>
                                    setEditCoreDraft({
                                      ...editCoreDraft,
                                      coreSummary: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white leading-relaxed"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-emerald-800 mb-1">
                                  Các bước thao tác thực hành (để trống nếu bài không có thực hành):
                                </label>
                                <textarea
                                  rows={4}
                                  value={editCoreDraft.practicalSteps}
                                  onChange={(e) =>
                                    setEditCoreDraft({
                                      ...editCoreDraft,
                                      practicalSteps: e.target.value,
                                    })
                                  }
                                  placeholder="Bước 1: ...&#10;Bước 2: ..."
                                  className="w-full px-2.5 py-1.5 rounded border border-emerald-300 text-xs bg-white leading-relaxed"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-indigo-800 mb-1">
                                  Ý nghĩa câu lệnh (HTML/CSS/Python/SQL) / Công thức tính toán & Ví dụ minh hoạ:
                                </label>
                                <textarea
                                  rows={5}
                                  value={editCoreDraft.commandsAndExamples}
                                  onChange={(e) =>
                                    setEditCoreDraft({
                                      ...editCoreDraft,
                                      commandsAndExamples: e.target.value,
                                    })
                                  }
                                  placeholder="• Ý nghĩa câu lệnh / công thức: ...&#10;• Ví dụ minh hoạ: ..."
                                  className="w-full px-2.5 py-1.5 rounded border border-indigo-300 text-xs bg-white font-mono leading-relaxed"
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              {/* 1. Yêu cầu cần đạt (YCCĐ) */}
                              {item.requirementSummary && (
                                <div className="px-2.5 py-2 rounded-lg bg-blue-50/70 border border-blue-200/80 text-xs text-blue-950 text-justify print:bg-transparent print:border-slate-300">
                                  <strong className="text-blue-900">Yêu cầu cần đạt: </strong>
                                  <span className="italic">{item.requirementSummary}</span>
                                </div>
                              )}

                              {/* 2. Nội dung chính trọng tâm bám sát YCCĐ */}
                              <div className="space-y-1 text-slate-800">
                                <div className="text-xs font-bold text-slate-900">
                                  Nội dung chính trọng tâm:
                                </div>
                                {item.coreSummary
                                  .split(/\r?\n/)
                                  .map((line) => line.trim())
                                  .filter(Boolean)
                                  .map((line, lIdx) => (
                                    <p key={lIdx} className="text-justify leading-relaxed">
                                      {line}
                                    </p>
                                  ))}
                              </div>

                              {/* 3. Các bước thao tác thực hành (nếu bài có thực hành) */}
                              {item.practicalSteps && item.practicalSteps.trim() && (
                                <div className="px-3 py-2 rounded-lg bg-emerald-50/60 border-l-4 border-emerald-500 space-y-1 print:bg-transparent print:border-emerald-700">
                                  <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                                    <Wrench className="w-3.5 h-3.5 text-emerald-700 print:hidden" />
                                    <span>Các bước thao tác thực hành:</span>
                                  </div>
                                  <div className="space-y-1 text-slate-800">
                                    {item.practicalSteps
                                      .split(/\r?\n/)
                                      .map((line) => line.trim())
                                      .filter(Boolean)
                                      .map((line, pIdx) => (
                                        <p key={pIdx} className="text-justify leading-relaxed">
                                          {line}
                                        </p>
                                      ))}
                                  </div>
                                </div>
                              )}

                              {/* 4. Ý nghĩa câu lệnh / Công thức tính toán & Ví dụ minh hoạ */}
                              {item.commandsAndExamples && item.commandsAndExamples.trim() && (
                                <div className="px-3 py-2 rounded-lg bg-indigo-50/50 border-l-4 border-indigo-500 space-y-1 print:bg-transparent print:border-indigo-700">
                                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                                    <Code2 className="w-3.5 h-3.5 text-indigo-700 print:hidden" />
                                    <span>Ý nghĩa câu lệnh / Công thức tính toán & Ví dụ minh hoạ:</span>
                                  </div>
                                  <div className="space-y-0.5 text-slate-800">
                                    {item.commandsAndExamples
                                      .split(/\r?\n/)
                                      .filter((raw) => raw.trim().length > 0)
                                      .map((rawLine, cIdx) => {
                                        const isCode = isCodeOrFormulaLine(rawLine);
                                        return isCode ? (
                                          <pre
                                            key={cIdx}
                                            className="font-mono text-[11.5px] bg-slate-900/[0.04] text-slate-900 px-2 py-0.5 rounded whitespace-pre-wrap break-words leading-snug text-left"
                                          >
                                            {rawLine}
                                          </pre>
                                        ) : (
                                          <p key={cIdx} className="text-justify leading-relaxed">
                                            {rawLine.trim()}
                                          </p>
                                        );
                                      })}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="px-2 py-3 text-center align-top print:hidden">
                          {isEditing && editCoreDraft ? (
                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCoreOverrides((prev) => ({
                                    ...prev,
                                    [item.id]: {
                                      coreConcepts: editCoreDraft.coreConceptsText
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                      coreSummary: editCoreDraft.coreSummary,
                                      requirementSummary: editCoreDraft.requirementSummary,
                                      practicalSteps: editCoreDraft.practicalSteps.trim(),
                                      commandsAndExamples: editCoreDraft.commandsAndExamples.trim(),
                                    },
                                  }));
                                  setEditingLessonKey(null);
                                  setEditCoreDraft(null);
                                }}
                                className="w-full px-2 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Lưu</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLessonKey(null);
                                  setEditCoreDraft(null);
                                }}
                                className="w-full px-2 py-1 rounded bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1"
                              >
                                <X className="w-3 h-3" />
                                <span>Huỷ</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLessonKey(item.id);
                                setEditCoreDraft({
                                  coreConceptsText: item.coreConcepts.join(', '),
                                  coreSummary: item.coreSummary,
                                  requirementSummary: item.requirementSummary || '',
                                  practicalSteps: item.practicalSteps || '',
                                  commandsAndExamples: item.commandsAndExamples || '',
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Sửa</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* III. HỆ THỐNG CÂU HỎI (Phân bổ số câu hỏi của từng bài + Toàn bộ bộ câu hỏi ôn tập) */}
        {(plannedQuestionTotals.total > 0 ||
          (optionalTest && totalGeneratedQuestions > 0) ||
          savedExams.length > 0) && (
          <div
            ref={section3Ref}
            className="space-y-6 mb-8 pt-4 border-t-2 border-slate-200 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-black uppercase text-slate-900">
                III. HỆ THỐNG CÂU HỎI (
                {totalGeneratedQuestions > 0
                  ? `${totalGeneratedQuestions} CÂU`
                  : `${plannedQuestionTotals.total} CÂU`}
                )
              </h2>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                {savedExams.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleImportSavedExamsIntoSection3(savedExams)}
                      disabled={isGeneratingQuestions}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                      title="Gộp toàn bộ câu hỏi của tất cả các bộ đề trong Kho đề thêm vào Phần III"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>Đem tất cả Kho đề vào Phần III ({savedExams.length} bộ)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSavedExamPicker((prev) => !prev)}
                      className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>{showSavedExamPicker ? 'Đóng Kho đề' : 'Chọn bộ từ Kho đề'}</span>
                    </button>
                  </>
                )}

                {optionalTest && totalGeneratedQuestions > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowAnswerKey((prev) => !prev)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition"
                    >
                      {showAnswerKey ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                          <span>Ẩn đáp án khi in/xuất</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>Hiện đáp án & lời giải</span>
                        </>
                      )}
                    </button>
                    {onUseGeneratedTestAsExam && (
                      <button
                        type="button"
                        onClick={() => onUseGeneratedTestAsExam(optionalTest)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                        title="Chuyển bộ câu hỏi này sang giao diện Đề thi chính thức để lưu kho đề hoặc gửi học sinh làm bài online"
                      >
                        <span>Dùng làm Đề thi Online</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Live progress / confirmation banner (hidden when printing) */}
            {isGeneratingQuestions && generationProgressText && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold flex items-center gap-2 print:hidden">
                <Sparkles className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                <span>{generationProgressText}</span>
              </div>
            )}
            {section3Notice && !isGeneratingQuestions && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 print:hidden">
                <span>{section3Notice}</span>
                <button
                  type="button"
                  onClick={() => setSection3Notice(null)}
                  className="text-emerald-700 hover:text-emerald-950 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Inline Kho đề picker inside Section III (hidden when printing) */}
            {showSavedExamPicker && (
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-950">
                      Kho bộ câu hỏi ôn tập / đề đã soạn ({savedExams.length} bộ)
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Tích chọn các bộ câu hỏi muốn thêm vào Phần III hoặc bấm "Đem tất cả" để gộp
                      toàn bộ (tự động lọc trùng câu hỏi).
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleImportSavedExamsIntoSection3(savedExams)}
                      disabled={savedExams.length === 0}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition disabled:opacity-50"
                    >
                      Đem tất cả ({savedExams.length} bộ) thêm vào Phần III
                    </button>
                    {selectedSavedExamIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const picked = savedExams.filter((e) =>
                            selectedSavedExamIds.includes(e.id)
                          );
                          handleImportSavedExamsIntoSection3(picked);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
                      >
                        Thêm {selectedSavedExamIds.length} bộ đã chọn vào Phần III
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={loadSavedExamsForSection3}
                      disabled={isLoadingSavedExams}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Tải lại</span>
                    </button>
                  </div>
                </div>

                {savedExams.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-4">
                    Chưa có bộ đề/câu hỏi nào được lưu trong Kho đề.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto pr-1 space-y-1.5">
                    {savedExams.map((ex) => {
                      const mc = ex.test?.multipleChoiceQuestions?.length || 0;
                      const tf = ex.test?.trueFalseQuestions?.length || 0;
                      const es = ex.test?.essayQuestions?.length || 0;
                      const isChecked = selectedSavedExamIds.includes(ex.id);
                      return (
                        <div
                          key={ex.id}
                          className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSavedExamIds((prev) =>
                                prev.includes(ex.id)
                                  ? prev.filter((id) => id !== ex.id)
                                  : [...prev, ex.id]
                              )
                            }
                            className="flex items-center gap-2 text-left flex-1 min-w-[200px]"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {ex.title || ex.test?.title || 'Bộ câu hỏi ôn tập'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Tổng {mc + tf + es} câu (TN: {mc} • Đúng/Sai: {tf} • Tự luận: {es})
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleImportSavedExamsIntoSection3([ex])}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] transition shrink-0"
                          >
                            + Thêm vào Phần III
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Nút nhắc tạo câu hỏi nhanh khi Phần III chưa có câu hỏi nào (chỉ hiển thị trên màn hình, không in) */}
            {plannedQuestionTotals.total > 0 && (!optionalTest || totalGeneratedQuestions === 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 print:hidden">
                <span className="text-xs text-indigo-950 font-medium">
                  Chưa có câu hỏi chi tiết trong Phần III. Bấm để tạo toàn bộ{' '}
                  <strong>{plannedQuestionTotals.total} câu hỏi</strong> của các bài đã chọn
                  hoặc lấy từ Kho đề đưa thẳng vào Phần III:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateOptionalQuestions(false)}
                    disabled={isGeneratingQuestions}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {isGeneratingQuestions
                        ? 'Đang tạo và thêm vào Phần III...'
                        : `Tạo & đưa tất cả ${plannedQuestionTotals.total} câu vào Phần III`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Toàn bộ bộ câu hỏi ôn tập (tất cả câu hỏi đã tạo & thêm vào Phần III) */}
            {optionalTest && totalGeneratedQuestions > 0 && (
              <>

                {/* PHẦN 1: Trắc nghiệm nhiều lựa chọn */}
                {(optionalTest.multipleChoiceQuestions || []).length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase text-blue-950 bg-slate-100 px-3 py-2 rounded-lg border-l-4 border-blue-600">
                      PHẦN 1. Câu hỏi trắc nghiệm nhiều phương án lựa chọn (
                      {optionalTest.multipleChoiceQuestions.length} câu)
                    </h3>
                    <div className="space-y-4">
                      {optionalTest.multipleChoiceQuestions.map((q, idx) => {
                        const letters = ['A', 'B', 'C', 'D'] as const;
                        return (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl border border-slate-200 bg-white print:border-none print:p-0 print:mb-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-xs sm:text-sm text-justify leading-relaxed font-medium text-slate-900">
                                <span className="font-bold text-blue-900 mr-1.5">Câu {idx + 1}:</span>
                                <MathText text={q.question} />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveMcQuestion(idx)}
                                className="text-slate-400 hover:text-rose-600 p-1 print:hidden shrink-0"
                                title="Xoá câu hỏi này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5 pl-2">
                              {letters.map((letter) => {
                                const opt = q.options?.[letter] || '';
                                const cleanOpt = cleanOptionText(opt);
                                return (
                                  <div
                                    key={letter}
                                    className="text-xs sm:text-sm text-slate-800 text-justify"
                                  >
                                    <span className="font-bold mr-1.5">{letter}.</span>
                                    <MathText text={cleanOpt} />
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

                {/* PHẦN 2: Trắc nghiệm Đúng / Sai */}
                {(optionalTest.trueFalseQuestions || []).length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase text-indigo-950 bg-slate-100 px-3 py-2 rounded-lg border-l-4 border-indigo-600">
                      PHẦN 2. Câu hỏi trắc nghiệm Đúng / Sai ({optionalTest.trueFalseQuestions!.length}{' '}
                      câu)
                    </h3>
                    <div className="space-y-4">
                      {optionalTest.trueFalseQuestions!.map((q, idx) => {
                        const subLetters = ['a', 'b', 'c', 'd'];
                        return (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl border border-slate-200 bg-white print:border-none print:p-0 print:mb-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-xs sm:text-sm text-justify leading-relaxed font-medium text-slate-900">
                                <span className="font-bold text-indigo-900 mr-1.5">
                                  Câu {idx + 1}:
                                </span>
                                <MathText text={q.scenario} />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveTfQuestion(idx)}
                                className="text-slate-400 hover:text-rose-600 p-1 print:hidden shrink-0"
                                title="Xoá câu hỏi này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="space-y-1.5 mt-2.5 pl-3">
                              {(q.statements || []).map((st, sIdx) => {
                                const cleanSt = String(st.statement || '').replace(
                                  /^[a-dA-D][.)]\s*/,
                                  ''
                                );
                                return (
                                  <div
                                    key={sIdx}
                                    className="text-xs sm:text-sm text-slate-800 text-justify"
                                  >
                                    <span className="font-bold mr-1.5">{subLetters[sIdx]})</span>
                                    <MathText text={cleanSt} />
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

                {/* PHẦN 3: Tự luận */}
                {(optionalTest.essayQuestions || []).length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase text-teal-950 bg-slate-100 px-3 py-2 rounded-lg border-l-4 border-teal-600">
                      PHẦN 3. Câu hỏi Tự luận ({optionalTest.essayQuestions.length} câu)
                    </h3>
                    <div className="space-y-4">
                      {optionalTest.essayQuestions.map((q, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white print:border-none print:p-0 print:mb-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs sm:text-sm text-justify leading-relaxed font-medium text-slate-900">
                              <span className="font-bold text-teal-900 mr-1.5">Câu {idx + 1}:</span>
                              <MathText text={q.question} />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveEssayQuestion(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1 print:hidden shrink-0"
                              title="Xoá câu hỏi này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* IV. ĐÁP ÁN & HƯỚNG DẪN GIẢI (Nếu bật showAnswerKey) */}
                {showAnswerKey && (
                  <div className="pt-4 border-t border-slate-300 space-y-3">
                    <h3 className="text-sm font-black uppercase text-slate-900">
                      IV. ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI CHI TIẾT
                    </h3>

                    {(optionalTest.multipleChoiceQuestions || []).length > 0 && (
                      <div className="text-xs sm:text-sm">
                        <div className="font-bold text-slate-800 mb-1.5">
                          1. Bảng đáp án Trắc nghiệm nhiều lựa chọn:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {optionalTest.multipleChoiceQuestions.map((q, idx) => {
                            const ans =
                              String(q.answer || '')
                                .trim()
                                .charAt(0)
                                .toUpperCase() || 'A';
                            return (
                              <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 font-bold text-xs"
                              >
                                Câu {idx + 1}: <strong className="text-blue-700">{ans}</strong>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(optionalTest.trueFalseQuestions || []).length > 0 && (
                      <div className="text-xs sm:text-sm space-y-1.5">
                        <div className="font-bold text-slate-800">
                          2. Đáp án Trắc nghiệm Đúng / Sai:
                        </div>
                        {optionalTest.trueFalseQuestions!.map((q, idx) => {
                          const subLetters = ['a', 'b', 'c', 'd'];
                          return (
                            <div key={idx} className="pl-3">
                              <strong>Câu {idx + 1}: </strong>
                              {(q.statements || []).map((st, sIdx) => (
                                <span key={sIdx} className="mr-3">
                                  {subLetters[sIdx]}){' '}
                                  <strong className={st.answer ? 'text-emerald-700' : 'text-rose-700'}>
                                    {st.answer ? 'Đúng' : 'Sai'}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {(optionalTest.essayQuestions || []).length > 0 && (
                      <div className="text-xs sm:text-sm space-y-2">
                        <div className="font-bold text-slate-800">3. Hướng dẫn chấm Tự luận:</div>
                        {optionalTest.essayQuestions.map((q, idx) => (
                          <div key={idx} className="pl-3 text-justify">
                            <strong>Câu {idx + 1}: </strong>
                            <span>
                              {q.suggestedAnswer ||
                                'Học sinh trình bày đúng kiến thức cốt lõi theo SGK.'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Signature Footer */}
        <div className="grid grid-cols-2 gap-6 pt-6 text-center text-xs sm:text-sm">
          <div className="space-y-14">
            <div>
              <div className="font-bold uppercase">DUYỆT CỦA TỔ CHUYÊN MÔN</div>
              <div className="text-xs italic text-slate-600">(Ký và ghi rõ họ tên)</div>
            </div>
            <div className="font-bold text-slate-400">........................................</div>
          </div>
          <div className="space-y-14">
            <div>
              <div className="font-bold uppercase">GIÁO VIÊN LẬP KẾ HOẠCH</div>
              <div className="text-xs italic text-slate-600">(Ký và ghi rõ họ tên)</div>
            </div>
            <div className="font-bold text-slate-900">{stripTeacherHonorific(teacherName)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
