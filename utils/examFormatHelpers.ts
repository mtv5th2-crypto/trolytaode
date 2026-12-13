import { MultipleChoiceQuestion, Test } from '../types';
import { cleanOptionText } from './examShuffle';

export interface ExamOfficialMetaOptions {
  departmentName?: string;
  schoolName?: string;
  examTypeLabel?: string;
  schoolYear?: string;
  variantCode?: string;
  leadTitle?: string;
  leadName?: string;
  authorTitle?: string;
  authorName?: string;
  pageCountOverride?: number;
}

export interface ExamOfficialMeta {
  departmentName: string;
  schoolName: string;
  examTypeLabel: string;
  examTitleLine: string;
  subjectGradeLine: string;
  durationLine: string;
  variantCode: string;
  pageCount: number;
  pageCountLabel: string;
  studentInfoLine: string;
  leadTitle: string;
  leadName: string;
  authorTitle: string;
  authorName: string;
  grade: string;
}

export function stripTeacherHonorific(name?: string): string {
  const cleaned = (name || 'Mai Thanh Vũ')
    .replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '')
    .trim();
  return cleaned || 'Mai Thanh Vũ';
}

export function detectGradeFromTest(test: Test): string {
  const title = test.title || '';
  if (/(?:lớp|khối|tin(?:\s*học)?)\s*10\b/i.test(title)) return '10';
  if (/(?:lớp|khối|tin(?:\s*học)?)\s*11\b/i.test(title)) return '11';
  if (/(?:lớp|khối|tin(?:\s*học)?)\s*12\b/i.test(title)) return '12';

  const sampleText = [
    ...(test.multipleChoiceQuestions || []).slice(0, 6).map(q => q.question),
    ...(test.trueFalseQuestions || []).slice(0, 2).map(q => q.scenario),
  ]
    .join(' ')
    .toLowerCase();

  if (/\bhtml\b|<!doctype|<body|deepfake|\bai\b|trí tuệ nhân tạo|access point|\bswitch\b|\brouter\b/i.test(sampleText)) {
    return '12';
  }
  if (/hệ điều hành|cơ sở dữ liệu|\bsql\b|select\s+\*|khóa chính/i.test(sampleText)) {
    return '11';
  }
  if (/mệnh đề|bảng chân trị|python|photoshop|gimp|inkscape|đạo đức số/i.test(sampleText)) {
    return '10';
  }
  return '12';
}

export function computeExamSectionPoints(
  mcCount: number,
  tfCount: number,
  essayCount: number
): { mc: number; tf: number; essay: number } {
  if (mcCount > 0 && tfCount === 0 && essayCount === 0) {
    return { mc: 10.0, tf: 0, essay: 0 };
  }
  if (mcCount === 0 && tfCount > 0 && essayCount === 0) {
    return { mc: 0, tf: 10.0, essay: 0 };
  }
  if (mcCount === 0 && tfCount === 0 && essayCount > 0) {
    return { mc: 0, tf: 0, essay: 10.0 };
  }
  if (mcCount > 0 && tfCount > 0 && essayCount === 0) {
    if (tfCount === 4) {
      return { mc: 6.0, tf: 4.0, essay: 0 };
    }
    const tfPts = Math.min(6.0, Number((tfCount * 1.0).toFixed(1)));
    const mcPts = Number(Math.max(1.0, 10 - tfPts).toFixed(1));
    return { mc: mcPts, tf: tfPts, essay: 0 };
  }
  if (mcCount > 0 && tfCount === 0 && essayCount > 0) {
    const essayPts = Math.min(5.0, Math.max(2.0, Number((essayCount * 1.0).toFixed(1))));
    const mcPts = Number(Math.max(1.0, 10 - essayPts).toFixed(1));
    return { mc: mcPts, tf: 0, essay: essayPts };
  }
  if (mcCount === 0 && tfCount > 0 && essayCount > 0) {
    const tfPts = Math.min(6.0, Number((tfCount * 1.0).toFixed(1)));
    const essayPts = Number(Math.max(1.0, 10 - tfPts).toFixed(1));
    return { mc: 0, tf: tfPts, essay: essayPts };
  }

  // Cả 3 phần (MC + TF + Essay)
  const mcPts = mcCount === 12 ? 3.0 : Math.min(5.0, Math.max(2.0, Number((mcCount * 0.25).toFixed(1))));
  const tfPts = Math.min(4.0, Number((tfCount * 1.0).toFixed(1)));
  const essayPts = Number(Math.max(1.0, 10 - mcPts - tfPts).toFixed(1));
  return { mc: mcPts, tf: tfPts, essay: essayPts };
}

export function formatPointsVi(points: number): string {
  return points.toFixed(1).replace('.', ',');
}

function stripFormattingOverhead(raw: string): string {
  return (raw || '')
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
    .replace(/\*(?!\s)([^*\n]+?)(?<!\s)\*/g, '$1')
    .replace(/`([^`\n]+?)`/g, '$1')
    .replace(/\$/g, '')
    .trim();
}

export function getOptionLayoutColumns(q: MultipleChoiceQuestion): 1 | 2 | 4 {
  if (
    q.optionImages &&
    (q.optionImages.A || q.optionImages.B || q.optionImages.C || q.optionImages.D)
  ) {
    return 1;
  }

  const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  let maxLen = 0;

  for (const letter of letters) {
    const raw = cleanOptionText(q.options?.[letter] || '');
    if (raw.includes('\n') || raw.includes('```')) {
      return 1;
    }
    const displayLen = `${letter}. ${stripFormattingOverhead(raw)}`.length;
    if (displayLen > maxLen) {
      maxLen = displayLen;
    }
  }

  if (maxLen <= 19) return 4;
  if (maxLen <= 40) return 2;
  return 1;
}

export function estimateExamPageCount(test: Test): number {
  let totalLines = 8; // Header (5 lines) + student info + Section I title & instruction

  const mcList = test.multipleChoiceQuestions || [];
  for (const q of mcList) {
    const stemLen = stripFormattingOverhead(`Câu 10: ${q.question || ''}`).length;
    totalLines += Math.max(1, Math.ceil(stemLen / 88));
    if (q.imageUrl) totalLines += 6;
    if (q.passageText) {
      totalLines += Math.ceil(q.passageText.length / 86) + 2;
    }
    const cols = getOptionLayoutColumns(q);
    if (cols === 4) {
      totalLines += 1;
    } else if (cols === 2) {
      totalLines += 2;
    } else {
      const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      for (const l of letters) {
        const len = stripFormattingOverhead(`${l}. ${cleanOptionText(q.options?.[l] || '')}`).length;
        totalLines += Math.max(1, Math.ceil(len / 84));
      }
    }
    totalLines += 0.25;
  }

  const tfList = test.trueFalseQuestions || [];
  if (tfList.length > 0) {
    totalLines += 2.5; // Section II heading + instruction
    for (const q of tfList) {
      const scLen = stripFormattingOverhead(`Câu 1: ${q.scenario || ''}`).length;
      totalLines += Math.max(1, Math.ceil(scLen / 88));
      if (q.imageUrl) totalLines += 6;
      for (const st of q.statements || []) {
        const stLen = stripFormattingOverhead(`a) ${st.statement || ''}`).length;
        totalLines += Math.max(1, Math.ceil(stLen / 84));
      }
      totalLines += 0.4;
    }
  }

  const essayList = test.essayQuestions || [];
  if (essayList.length > 0) {
    totalLines += 2.5;
    for (const q of essayList) {
      const esLen = stripFormattingOverhead(`Câu 1: ${q.question || ''}`).length;
      totalLines += Math.max(1, Math.ceil(esLen / 88)) + 3;
      if (q.imageUrl) totalLines += 6;
    }
  }

  totalLines += 7; // "--- HẾT ---" + note + 2-column signature block
  return Math.max(1, Math.ceil(totalLines / 52));
}

export function formatPageCountTwoDigits(pages: number): string {
  const n = Math.max(1, Math.round(pages));
  return n < 10 ? `0${n}` : String(n);
}

function buildOfficialTitleLine(rawTitle: string, schoolYear: string): string {
  let clean = (rawTitle || 'ĐỀ KIỂM TRA ĐỊNH KỲ')
    .replace(/\s*[-–]\s*Mã\s*đề\s*[:\-]?\s*[A-Za-z0-9]+/gi, '')
    .trim();

  // Loại bỏ phần môn/lớp dư thừa ở cuối nếu tiêu đề đã mang dạng "Đề kiểm tra ... - Tin học 12"
  clean = clean
    .replace(/\s*[-–|]\s*(?:Môn\s*)?Tin\s*học\s*(?:Khối|Lớp)?\s*\d{2}\s*$/i, '')
    .trim();

  if (!clean) {
    clean = 'ĐỀ KIỂM TRA ĐỊNH KỲ';
  }

  const upper = clean.toUpperCase();
  if (/NĂM\s*HỌC/i.test(upper)) {
    return upper;
  }
  return `${upper} – NĂM HỌC ${schoolYear}`;
}

export function getExamOfficialMeta(
  test: Test,
  options?: ExamOfficialMetaOptions
): ExamOfficialMeta {
  const grade = detectGradeFromTest(test);
  const schoolYear = (options?.schoolYear || '2026 - 2027').trim();
  const pageCount = options?.pageCountOverride ?? estimateExamPageCount(test);

  const detectedCodeMatch = (test.title || '').match(/(?:mã\s*đề)\s*[:\-]?\s*([A-Za-z0-9]+)/i);
  const variantCode = (options?.variantCode || detectedCodeMatch?.[1] || 'GỐC').toUpperCase();

  // Tránh trường hợp schoolName truyền vào là "SỞ GIÁO DỤC VÀ ĐÀO TẠO" làm mất tên trường
  const incomingSchool = options?.schoolName?.trim();
  const isGenericDept = incomingSchool && /^SỞ\s+GIÁO\s+DỤC/i.test(incomingSchool);

  const departmentName = (
    options?.departmentName ||
    (isGenericDept ? 'SỞ GD&ĐT AN GIANG' : 'SỞ GD&ĐT AN GIANG')
  ).toUpperCase();

  const schoolName = (
    !incomingSchool || isGenericDept ? 'TRƯỜNG THPT TỊNH BIÊN' : incomingSchool
  ).toUpperCase();

  return {
    departmentName,
    schoolName,
    examTypeLabel: (options?.examTypeLabel || 'ĐỀ CHÍNH THỨC').toUpperCase(),
    examTitleLine: buildOfficialTitleLine(test.title, schoolYear),
    subjectGradeLine: `MÔN: TIN HỌC – KHỐI: ${grade}`,
    durationLine: `Thời gian làm bài: ${test.duration || 45} phút (không kể thời gian phát đề)`,
    variantCode,
    pageCount,
    pageCountLabel: `(Đề kiểm tra có ${formatPageCountTwoDigits(pageCount)} trang)`,
    studentInfoLine:
      'Họ và tên thí sinh: ..................................................................... Số báo danh: ............................',
    leadTitle: options?.leadTitle || 'Tổ phó chuyên môn',
    leadName: stripTeacherHonorific(options?.leadName || 'Mai Thanh Vũ'),
    authorTitle: options?.authorTitle || 'Người ra đề',
    authorName: stripTeacherHonorific(options?.authorName || 'Mai Thanh Vũ'),
    grade,
  };
}
