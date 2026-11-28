import { Test, TestGenerationOptions, LessonPlan5512, LessonPlanGenerationOptions } from '../types';
import { randomizeTestAnswers } from '../data/textbookData';

export const generateTest = async (options: TestGenerationOptions): Promise<Test> => {
  const res = await fetch('/api/generate-test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Không thể tạo đề kiểm tra từ AI (HTTP ${res.status}). Vui lòng thử lại.`);
  }

  const data = await res.json();
  if (options.title && options.title.trim()) {
    data.title = options.title.trim();
  }
  if (data && data.multipleChoiceQuestions) {
    data.multipleChoiceQuestions = randomizeTestAnswers(data.multipleChoiceQuestions);
  }
  data.trueFalseQuestions = data.trueFalseQuestions || [];
  data.essayQuestions = data.essayQuestions || [];
  return data as Test;
};

export interface TnThptTopicQuota {
  topic: string;
  mcCount: number;
  tfCount: number;
}

export interface TnThptGenerationOptions {
  subject: string;
  title?: string;
  duration: number;
  track?: string;
  difficulty: 'basic' | 'standard' | 'advanced';
  numMC: number;
  numTF: number;
  numShortAnswer: number;
  selectedTopics?: string[];
  topicDistribution?: TnThptTopicQuota[];
  topicsFocus?: string;
}

export const generateTnThptExam = async (options: TnThptGenerationOptions): Promise<Test> => {
  const res = await fetch('/api/generate-tn-thpt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Không thể tạo đề thi TN THPT từ AI.');
  }
  return (await res.json()) as Test;
};

export const generateLessonPlan5512 = async (options: LessonPlanGenerationOptions): Promise<LessonPlan5512> => {
  const res = await fetch('/api/generate-lesson-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Không thể soạn Kế hoạch bài dạy từ AI. Vui lòng thử lại.');
  }
  return (await res.json()) as LessonPlan5512;
};

