import { Test, TestGenerationOptions, LessonPlan5512, LessonPlanGenerationOptions } from '../types';
import { randomizeTestAnswers } from '../data/textbookData';

async function postJsonWithRetry<T>(
  url: string,
  payload: unknown,
  fallbackError: string,
  maxRetries = 2
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trim();
      const looksLikeHtml =
        trimmed.startsWith('<') ||
        /^<!doctype/i.test(trimmed) ||
        contentType.includes('text/html');

      if (!res.ok) {
        let serverError = '';
        if (!looksLikeHtml && trimmed) {
          try {
            const parsedErr = JSON.parse(trimmed);
            serverError = parsedErr?.error || parsedErr?.message || '';
          } catch {
            if (/rate exceeded/i.test(trimmed)) {
              serverError = 'Hệ thống đang bận do có nhiều lượt truy cập cùng lúc (Rate exceeded). Vui lòng đợi 5-10 giây rồi thử lại.';
            }
          }
        }

        const isRateLimit = res.status === 429 || /rate exceeded/i.test(trimmed);
        const isRetryableStatus = [408, 429, 500, 502, 503, 504, 520, 522, 524].includes(
          res.status
        );
        if ((isRetryableStatus || looksLikeHtml) && attempt < maxRetries) {
          const retryAfterSec = Number(res.headers.get('retry-after'));
          const waitMs = isRateLimit
            ? Math.min(8000, Math.max(!Number.isNaN(retryAfterSec) && retryAfterSec > 0 ? retryAfterSec * 1000 : 0, 2500 * (attempt + 1)))
            : 1200 * (attempt + 1);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }

        if (isRateLimit) {
          throw new Error(
            serverError || 'Hệ thống đang bận do có nhiều lượt truy cập cùng lúc (Rate exceeded). Vui lòng đợi 5-10 giây rồi thử lại.'
          );
        }

        throw new Error(
          serverError || `${fallbackError} (HTTP ${res.status}). Vui lòng thử lại sau ít giây.`
        );
      }

      if (looksLikeHtml || !trimmed) {
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
        throw new Error(
          `${fallbackError}: Máy chủ đang khởi động lại hoặc tạm thời phản hồi không phải dữ liệu JSON. Vui lòng thử lại.`
        );
      }

      try {
        return JSON.parse(trimmed) as T;
      } catch {
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
        throw new Error(`${fallbackError}: Dữ liệu phản hồi không hợp lệ. Vui lòng thử lại.`);
      }
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err || fallbackError));
      const isNetworkOrTransient =
        err?.name === 'TypeError' ||
        /Failed to fetch|NetworkError|load failed|timeout|không phải dữ liệu JSON/i.test(
          lastError.message
        );
      if (isNetworkOrTransient && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error(fallbackError);
}

export const generateTest = async (options: TestGenerationOptions): Promise<Test> => {
  const data = await postJsonWithRetry<Test>(
    '/api/generate-test',
    options,
    'Không thể tạo đề kiểm tra từ AI'
  );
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
  return await postJsonWithRetry<Test>(
    '/api/generate-tn-thpt',
    options,
    'Không thể tạo đề thi TN THPT từ AI'
  );
};

export const generateLessonPlan5512 = async (
  options: LessonPlanGenerationOptions
): Promise<LessonPlan5512> => {
  return await postJsonWithRetry<LessonPlan5512>(
    '/api/generate-lesson-plan',
    options,
    'Không thể soạn Kế hoạch bài dạy từ AI'
  );
};

