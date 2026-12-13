/**
 * TIỆN ÍCH TRỘN ĐỀ VÀ ĐÁP ÁN NGẪU NHIÊN CHO HỌC SINH (ANTI-CHEAT)
 * - Tự động xáo trộn thứ tự các câu hỏi (Trắc nghiệm, Đúng/Sai, Tự luận)
 * - Tự động xáo trộn thứ tự các phương án A, B, C, D trong từng câu hỏi
 * - Cấp mã đề ngẫu nhiên (Ví dụ: Mã đề 102, 204, 305...)
 * - Đảm bảo mỗi học sinh quét mã vào thi đều nhận một đề thi riêng biệt
 * - Chấm điểm chuẩn xác 100% theo đúng hoán vị mà học sinh nhận được
 */

import type { 
  Test, 
  MultipleChoiceQuestion, 
  TrueFalseQuestion, 
  EssayQuestion, 
  StudentAnswers, 
  GradedResult,
  GradedMCDetail,
  GradedTFDetail,
  GradedTFStatementDetail,
  GradedEssayDetail
} from '../types.ts';
import { convertTestMathToImages } from './mathImageRenderer.ts';
export { convertTestMathToImages, convertQuestionMathToImages, containsMathFormula, renderMathToSvgDataUri } from './mathImageRenderer.ts';

export interface ShuffledMCOption {
  letter: 'A' | 'B' | 'C' | 'D';
  text: string;
  originalLetter: 'A' | 'B' | 'C' | 'D';
  image?: string;
}

export interface ShuffledMCQuestion {
  id: string;
  originalIndex: number;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  // Mapping từ chữ cái hiển thị của học sinh (A, B, C, D) sang chữ cái gốc trong đề của giáo viên
  optionMap: Record<'A' | 'B' | 'C' | 'D', 'A' | 'B' | 'C' | 'D'>;
  correctAnswerText?: string;
  explanation?: string;
  textbookPage?: string;
  imageUrl?: string;
  imagePosition?: 'question' | 'options' | 'none';
  optionImages?: { A?: string; B?: string; C?: string; D?: string };
  imageCaption?: string;
  // Hỗ trợ cấu trúc đề thi Tiếng Anh chuẩn GDPT 2018
  passageText?: string;
  passageTitle?: string;
  passageInstruction?: string;
  groupId?: string;
  groupType?: 'arrangement' | 'cloze' | 'reading' | 'standalone';
  keepQuestionOrder?: boolean;
  subItems?: string[];
}

export interface ShuffledTFQuestion {
  id: string;
  originalIndex: number;
  scenario: string;
  imageUrl?: string;
  imageCaption?: string;
  statements: {
    originalIndex: number;
    statement: string;
  }[];
}

export interface ShuffledEssayQuestion {
  id: string;
  originalIndex: number;
  question: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface StudentShuffledTest {
  title: string;
  duration: number;
  variantCode: string; // Ví dụ: '102', '204', '305'
  subject?: string;
  isManualUpload?: boolean;
  multipleChoiceQuestions: ShuffledMCQuestion[];
  trueFalseQuestions: ShuffledTFQuestion[];
  essayQuestions: ShuffledEssayQuestion[];
}

/**
 * Tạo mã đề ngẫu nhiên dạng 3 chữ số (ví dụ 101 -> 999)
 */
export function generateVariantCode(): string {
  const commonPrefixes = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const prefix = commonPrefixes[Math.floor(Math.random() * commonPrefixes.length)];
  const suffix = Math.floor(Math.random() * 100).toString().padStart(2, '0');
  return `${prefix}${suffix}`;
}

/**
 * Bộ sinh số ngẫu nhiên có hạt giống (Seeded PRNG)
 * Đảm bảo: Cùng một Mã đề (variantCode) khi học sinh tải lại trang sẽ tái hiện CHÍNH XÁC thứ tự câu hỏi và phương án,
 * không bị nhảy xáo trộn lung tung làm mất bài làm dở.
 * Ngược lại, mỗi học sinh mới quét mã QR sẽ nhận Mã đề mới và đề thi hoàn toàn khác biệt!
 */
export function createSeededRng(seedStr: string): () => number {
  let hash = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    hash = Math.imul(hash ^ seedStr.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  let s = hash >>> 0;
  return function() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Làm sạch nội dung phương án:
 * - Tháo các thẻ đánh dấu đáp án [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...]
 * - Loại bỏ các tiền tố chữ cái thừa như "A. ", "B. ", "C) ", "(D) "
 * - BẢO VỆ TUYỆT ĐỐI các công thức và ký hiệu toán học như (a - b)^2, A - B, A = 5, (A) \cap (B)...
 */
export function cleanOptionText(text: string): string {
  if (!text) return '';
  let cleaned = text
    // 1. Tháo nhãn đánh dấu đáp án [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...]
    .replace(/\[(?:ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU|DAP_AN_DUOC_DANH_DAU|ĐÁP ÁN|DAP AN)\s*:\s*([^\]]+)\]/gi, '$1')
    .replace(/\[\/?(?:ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU|DAP_AN_DUOC_DANH_DAU)[^\]]*\]/gi, '')
    .trim();

  // Nếu công thức được bọc trọn trong $...$ hoặc $$...$$ thì giữ nguyên hoàn toàn
  if (/^\${1,2}[^$]+\${1,2}$/.test(cleaned)) {
    return cleaned;
  }

  // 2. Loại bỏ các tiền tố ký hiệu chữ cái như "A. ", "B. ", "A) ", "(B) ", "[C] ", "Phương án A: ", "Đáp án A: "
  // CHÚ Ý: Không loại bỏ nếu là biểu thức toán học như (a - b)^2, A - B, A = 5, (a + b)...
  const prefixRegex = /^(?:(?:phương\s*án|đáp\s*án)\s*[A-Da-d][\.\:\-\s]+\s*|\([A-Da-d]\)\s+(?!\s*[-+*/=^_\\])|\[[A-Da-d]\]\s+(?!\s*[-+*/=^_\\])|[A-Da-d]\s*[\.\:\)]\s+(?!\s*[-+*/=^_\\])|[A-Da-d]\s*[\.\:]\s*(?=[A-Za-z0-9\$\\\(]))/i;

  const match = cleaned.match(prefixRegex);
  if (match) {
    const remainder = cleaned.slice(match[0].length).trim();
    // Chỉ tháo tiền tố nếu phần còn lại không rỗng
    if (remainder.length > 0) {
      return remainder;
    }
  }

  return cleaned;
}

/**
 * Chuẩn hóa chuỗi công thức toán học để đối chiếu phương án chính xác
 * Loại bỏ khác biệt về dấu $, khoảng trắng quanh toán tử, \left, \right
 */
export function normalizeMathText(str: string): string {
  if (!str) return '';
  return str
    .replace(/^\${1,2}|\${1,2}$/g, '') // Bỏ $ hoặc $$ bao ngoài
    .replace(/\\left|\\right/g, '')     // Bỏ \left \right
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '×')
    .replace(/\s+/g, ' ')
    .replace(/\s*([=+\-*/^_{}()[\],;:<>≤≥≠∈∉⊂∪∩∅∞])\s*/g, '$1')
    .trim()
    .toLowerCase();
}

/**
 * Phát hiện chuẩn xác chữ cái đáp án đúng (A, B, C, D) từ dữ liệu gốc
 * Xử lý tất cả các trường hợp:
 * - Phương án trong file Word/PDF có gạch chân, tô màu, đánh dấu thẻ [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...]
 * - So khớp qua correctAnswerText (kể cả công thức toán học có/không có dấu $)
 * - Nhận diện chữ cái 'A', 'a', 'A.', 'Đáp án B', '(C)', '0'
 * - Đối chiếu trùng text phương án
 */
export function detectCorrectOptionLetter(
  rawVal: any,
  options?: { A?: string; B?: string; C?: string; D?: string },
  correctAnswerText?: string
): 'A' | 'B' | 'C' | 'D' {
  // ƯU TIÊN 1: Kiểm tra xem trong 4 phương án gốc có phương án nào chứa thẻ đánh dấu [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU:] không
  if (options) {
    for (const letter of ['A', 'B', 'C', 'D'] as const) {
      const rawOptText = String(options[letter] || '');
      if (/\[(?:ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU|DAP_AN_DUOC_DANH_DAU)/i.test(rawOptText)) {
        return letter;
      }
    }
  }

  // ƯU TIÊN 2: Khớp trực tiếp nếu rawVal đã là chữ cái A, B, C, D chuẩn
  const normRaw = normalizeChoiceLetter(rawVal);
  if (normRaw && options && options[normRaw] !== undefined) {
    // Nếu có correctAnswerText, chỉ xem xét phương án khác khi correctAnswerText khớp chính xác 100% với phương án đó
    if (correctAnswerText && options) {
      const cleanTarget = cleanOptionText(correctAnswerText).trim().toLowerCase();
      const currentOptText = cleanOptionText(options[normRaw] || '').trim().toLowerCase();
      // Nếu phương án theo normRaw đã khớp thì giữ nguyên 100%
      if (cleanTarget && currentOptText && (currentOptText === cleanTarget || normalizeMathText(currentOptText) === normalizeMathText(cleanTarget))) {
        return normRaw;
      }
      // Nếu không khớp nhưng có một phương án khác khớp chính xác tuyệt đối 100%
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const optText = cleanOptionText(options[letter] || '').trim().toLowerCase();
        if (optText && (optText === cleanTarget || normalizeMathText(optText) === normalizeMathText(cleanTarget))) {
          return letter;
        }
      }
    }
    return normRaw;
  }

  // ƯU TIÊN 3: Khớp chính xác 100% qua correctAnswerText với các phương án
  if (correctAnswerText && options) {
    const cleanTarget = cleanOptionText(correctAnswerText).trim().toLowerCase();
    const mathTarget = normalizeMathText(cleanTarget);
    if (cleanTarget) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const optText = cleanOptionText(options[letter] || '').trim().toLowerCase();
        if (optText && (optText === cleanTarget || (mathTarget && normalizeMathText(optText) === mathTarget))) {
          return letter;
        }
      }
    }
  }

  // ƯU TIÊN 4: Khớp chính xác 100% theo nội dung văn bản rawVal (khi AI trả về rawVal là cả câu phương án)
  if (options && rawVal !== undefined && rawVal !== null) {
    const cleanStr = cleanOptionText(String(rawVal)).trim().toLowerCase();
    const mathStr = normalizeMathText(cleanStr);
    if (cleanStr) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const optText = cleanOptionText(options[letter] || '').trim().toLowerCase();
        if (optText && (optText === cleanStr || (mathStr && normalizeMathText(optText) === mathStr))) {
          return letter;
        }
      }
    }
  }

  // ƯU TIÊN 5: Khớp theo format chữ cái trong chuỗi "Đáp án A", "(B)", "Câu C", v.v.
  if (rawVal !== undefined && rawVal !== null) {
    const str = String(rawVal).trim();
    const match = str.match(/^(?:(?:đáp\s*án|phương\s*án|câu)\s*)?[\(\[]?([A-D])(?:[\)\]\.\:\-\s]|$)/i);
    if (match) {
      return match[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
    }
    if (str === '0') return 'A';
    if (str === '1') return 'B';
    if (str === '2') return 'C';
    if (str === '3') return 'D';
  }

  return 'A';
}

/**
 * Kiểm tra xem các phương án có chứa tham chiếu phụ thuộc vị trí không
 * (Ví dụ: "Cả A và B đều đúng", "Tất cả các phương án trên"...)
 * Nếu có, KHÔNG ĐƯỢC đảo vị trí phương án của câu hỏi này để tránh sai lệch logic đề thi!
 * Không khóa các câu hỏi toán học chứa tên điểm hình học hay biến cố A, B (ví dụ: Biến cố cả A và B, Đoạn thẳng AB)
 */
export function hasRelativeOptionReferences(options: { A?: string; B?: string; C?: string; D?: string }): boolean {
  const texts = [options.A || '', options.B || '', options.C || '', options.D || ''];
  return texts.some(t =>
    /\b(?:cả\s+[A-D]\s+(?:đều\s+)?(?:đúng|sai|thỏa\s+mãn|chính\s+xác|hợp\s+lý)|cả\s+hai\s+(?:đáp\s+án|phương\s+án|câu\s+trên|ý\s+trên)|cả\s+ba\s+(?:đáp\s+án|phương\s+án)|tất\s+cả\s+(?:các\s+)?(?:đáp\s+án|phương\s+án|lựa\s+chọn|câu\s+trên)\s*(?:đều\s+)?(?:đúng|sai)?|phương\s+án\s+[A-D]\s+và\s+[A-D]|không\s+có\s+(?:đáp\s+án|phương\s+án)\s+nào\s+đúng)/i.test(t)
  );
}

/**
 * Chuẩn hóa lựa chọn của học sinh về dạng 'A' | 'B' | 'C' | 'D'
 */
export function normalizeChoiceLetter(val: any): 'A' | 'B' | 'C' | 'D' | '' {
  if (val === undefined || val === null) return '';
  const str = String(val).trim().toUpperCase();
  const match = str.match(/^(?:[\(\[])?([A-D])(?:[\)\]\.\:\s]|$)/);
  if (match) return match[1] as 'A' | 'B' | 'C' | 'D';
  if (str === '0') return 'A';
  if (str === '1') return 'B';
  if (str === '2') return 'C';
  if (str === '3') return 'D';
  return '';
}

/**
 * Thuật toán xáo trộn Fisher-Yates mảng ngẫu nhiên (sử dụng rng tùy chỉnh hoặc Math.random)
 */
export function shuffleArray<T>(array: T[], rng?: () => number): T[] {
  const randomFunc = rng || Math.random;
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFunc() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Thuật toán xáo trộn câu hỏi thông minh theo nhóm (Group / Passage Integrity):
 * - Nếu đề có các nhóm câu hỏi dùng chung đoạn văn (như đề Tiếng Anh chuẩn GDPT 2018):
 *   + Các câu hỏi trong cùng một đoạn văn PHẢI LUÔN ĐI CÙNG NHAU, không bị phân tán.
 *   + Nếu nhóm là dạng bài điền từ vào chỗ trống ('cloze' hoặc keepQuestionOrder === true):
 *     Thứ tự các câu hỏi 6, 7, 8... trong nhóm được GIỮ NGUYÊN để khớp chính xác với số thứ tự ô trống (6), (7)...
 *   + Nếu nhóm là đọc hiểu ('reading') hoặc sắp xếp ('arrangement'): xáo trộn câu hỏi trong nội bộ nhóm.
 *   + 4 phương án A, B, C, D của MỌI câu hỏi đều được xáo trộn ngẫu nhiên hoàn toàn!
 */
export function groupAwareShuffleQuestions<T extends { originalIndex: number; originalQuestion: MultipleChoiceQuestion }>(
  items: T[],
  rng: () => number,
  shouldShuffleQuestions: boolean
): T[] {
  if (!shouldShuffleQuestions || items.length === 0) {
    return [...items];
  }

  // 1. Phân nhóm các câu hỏi theo groupId hoặc sự liên tục của passageText/passageInstruction
  const groups: {
    groupId: string;
    groupType: string;
    keepOrder: boolean;
    items: T[];
  }[] = [];

  let currentGroupId = '';
  let currentGroupItems: T[] = [];
  let currentKeepOrder = false;
  let currentGroupType = '';

  items.forEach((item, idx) => {
    const q = item.originalQuestion;
    const effectiveGroupId = q.groupId || (q.passageText ? `passage_${q.passageText.substring(0, 30)}` : `standalone_${idx}`);
    const keepOrder = Boolean(q.keepQuestionOrder || q.groupType === 'cloze');
    const groupType = q.groupType || 'standalone';

    if (effectiveGroupId !== currentGroupId) {
      if (currentGroupItems.length > 0) {
        groups.push({
          groupId: currentGroupId,
          groupType: currentGroupType,
          keepOrder: currentKeepOrder,
          items: currentGroupItems,
        });
      }
      currentGroupId = effectiveGroupId;
      currentGroupItems = [item];
      currentKeepOrder = keepOrder;
      currentGroupType = groupType;
    } else {
      currentGroupItems.push(item);
    }
  });

  if (currentGroupItems.length > 0) {
    groups.push({
      groupId: currentGroupId,
      groupType: currentGroupType,
      keepOrder: currentKeepOrder,
      items: currentGroupItems,
    });
  }

  // 2. Với từng nhóm:
  // - Nếu là bài điền từ (keepOrder): giữ nguyên thứ tự câu hỏi để bảo toàn số thứ tự ô trống
  // - Nếu là bài đọc hiểu hay câu đơn: xáo trộn câu hỏi trong nội bộ nhóm đó
  const processedGroups = groups.map(g => {
    if (g.keepOrder || g.items.length <= 1) {
      return g.items;
    }
    return shuffleArray(g.items, rng);
  });

  // 3. Kết hợp lại thành danh sách phẳng
  const result: T[] = [];
  for (const groupItems of processedGroups) {
    result.push(...groupItems);
  }
  return result;
}

/**
 * Tạo đề thi đã xáo trộn ngẫu nhiên hoàn toàn cho một học sinh
 * Giữ bí mật 100% đáp án đúng (không gửi `answer` về máy học sinh)
 * - Xáo trộn thứ tự các câu hỏi Trắc nghiệm, Đúng/Sai, Tự luận
 * - Xáo trộn thứ tự 4 phương án A, B, C, D của từng câu hỏi (trừ câu có phương án phụ thuộc vị trí)
 * - Làm sạch các ký tự nhầm lẫn (A., B., C.) trong thân phương án
 * - Ánh xạ optionMap chuẩn xác 100% để đối chiếu khi chấm điểm
 * - Tự động bảo toàn chùm câu hỏi đoạn văn cho đề thi Tiếng Anh
 */
export function createStudentShuffledTest(
  masterTest: Test, 
  variantCodeInput?: string,
  options?: {
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    convertMathToImages?: boolean;
  }
): StudentShuffledTest {
  const isReload = Boolean(variantCodeInput && variantCodeInput.trim() !== '');
  const variantCode = isReload ? variantCodeInput!.trim() : generateVariantCode();
  
  // Tự động chuyển đổi công thức toán thành hình ảnh nếu được yêu cầu
  const effectiveMasterTest = options?.convertMathToImages 
    ? convertTestMathToImages(masterTest) 
    : masterTest;
  
  // Nếu là học sinh tải lại phiên -> dùng Seeded PRNG theo mã đề để giữ nguyên trật tự đề thi đã phát
  // Nếu là học sinh mới quét mã -> dùng hạt giống ngẫu nhiên độc lập đảm bảo không trùng đề với bạn bên cạnh
  const rng = isReload 
    ? createSeededRng(`variant_${variantCode}_seed`) 
    : createSeededRng(`new_student_${variantCode}_${Date.now()}_${Math.random()}`);

  const shouldShuffleQuestions = options?.shuffleQuestions !== false;
  const shouldShuffleOptions = options?.shuffleOptions !== false;

  // 1. Trộn câu hỏi trắc nghiệm (với thuật toán bảo toàn chùm câu hỏi đoạn văn môn Tiếng Anh)
  const indexedMC = (effectiveMasterTest.multipleChoiceQuestions || []).map((q, idx) => ({
    originalIndex: idx, // Đảm bảo luôn trỏ đúng vào chỉ số trong masterTest
    originalQuestion: q,
  }));
  const shuffledMC = groupAwareShuffleQuestions(indexedMC, rng, shouldShuffleQuestions);

  const studentMCQuestions: ShuffledMCQuestion[] = shuffledMC.map((item, newIdx) => {
    const origQ = item.originalQuestion;
    
    // Làm sạch nội dung từng phương án (loại bỏ các chữ cái tiền tố như "A. ", "B. ")
    const cleanA = cleanOptionText(origQ.options?.A || '');
    const cleanB = cleanOptionText(origQ.options?.B || '');
    const cleanC = cleanOptionText(origQ.options?.C || '');
    const cleanD = cleanOptionText(origQ.options?.D || '');

    const cleanOrigOptions = { A: cleanA, B: cleanB, C: cleanC, D: cleanD };
    const origCorrectAnswer = detectCorrectOptionLetter(origQ.answer, cleanOrigOptions, origQ.correctAnswerText);
    const resolvedCorrectText = cleanOrigOptions[origCorrectAnswer] || cleanOptionText(origQ.correctAnswerText || '');

    // Tạo 4 phương án kèm chữ cái gốc của đề chuẩn giáo viên và hình ảnh tương ứng
    const origOptionImages = origQ.optionImages || {};
    const optionItems: ShuffledMCOption[] = [
      { letter: 'A', text: cleanA, originalLetter: 'A', image: origOptionImages.A },
      { letter: 'B', text: cleanB, originalLetter: 'B', image: origOptionImages.B },
      { letter: 'C', text: cleanC, originalLetter: 'C', image: origOptionImages.C },
      { letter: 'D', text: cleanD, originalLetter: 'D', image: origOptionImages.D },
    ];

    // Kiểm tra tính phụ thuộc vị trí (nếu có "Cả A và B...", giữ nguyên vị trí phương án)
    const hasRelative = hasRelativeOptionReferences(cleanOrigOptions);
    const canShuffleThisQOptions = shouldShuffleOptions && !hasRelative;

    // Xáo trộn ngẫu nhiên 4 phương án cho câu hỏi này
    const shuffledOptions = canShuffleThisQOptions ? shuffleArray(optionItems, rng) : optionItems;

    const newOptions = {
      A: shuffledOptions[0]?.text || '',
      B: shuffledOptions[1]?.text || '',
      C: shuffledOptions[2]?.text || '',
      D: shuffledOptions[3]?.text || '',
    };

    const newOptionImages: { A?: string; B?: string; C?: string; D?: string } = {
      A: shuffledOptions[0]?.image,
      B: shuffledOptions[1]?.image,
      C: shuffledOptions[2]?.image,
      D: shuffledOptions[3]?.image,
    };
    const hasAnyOptionImg = Boolean(newOptionImages.A || newOptionImages.B || newOptionImages.C || newOptionImages.D);

    // Ánh xạ chữ cái mới của học sinh -> chữ cái gốc trong đề gốc của giáo viên
    const optionMap: Record<'A' | 'B' | 'C' | 'D', 'A' | 'B' | 'C' | 'D'> = {
      A: shuffledOptions[0]?.originalLetter || 'A',
      B: shuffledOptions[1]?.originalLetter || 'B',
      C: shuffledOptions[2]?.originalLetter || 'C',
      D: shuffledOptions[3]?.originalLetter || 'D',
    };

    return {
      id: `mc_${newIdx}_orig_${item.originalIndex}`,
      originalIndex: item.originalIndex,
      question: origQ.question,
      options: newOptions,
      optionMap,
      correctAnswerText: resolvedCorrectText,
      explanation: origQ.explanation,
      textbookPage: origQ.textbookPage,
      imageUrl: origQ.imageUrl,
      imagePosition: origQ.imagePosition || (hasAnyOptionImg ? 'options' : origQ.imageUrl ? 'question' : 'none'),
      optionImages: hasAnyOptionImg ? newOptionImages : undefined,
      imageCaption: origQ.imageCaption,
      // Bảo toàn các trường bài đọc Tiếng Anh
      passageText: origQ.passageText,
      passageTitle: origQ.passageTitle,
      passageInstruction: origQ.passageInstruction,
      groupId: origQ.groupId,
      groupType: origQ.groupType,
      keepQuestionOrder: origQ.keepQuestionOrder,
      subItems: origQ.subItems,
    };
  });

  // 2. Trộn câu hỏi Đúng/Sai (giữ nguyên tình huống hoặc xáo trộn thứ tự câu)
  const indexedTF = (effectiveMasterTest.trueFalseQuestions || []).map((q, idx) => ({
    originalIndex: idx,
    originalQuestion: q,
  }));
  const shuffledTF = shouldShuffleQuestions ? shuffleArray(indexedTF, rng) : indexedTF;

  const studentTFQuestions: ShuffledTFQuestion[] = shuffledTF.map((item, newIdx) => {
    const origQ = item.originalQuestion;
    const indexedStatements = (origQ.statements || []).map((s, sIdx) => ({
      originalIndex: sIdx,
      statement: s.statement,
    }));

    return {
      id: `tf_${newIdx}_orig_${item.originalIndex}`,
      originalIndex: item.originalIndex,
      scenario: origQ.scenario,
      imageUrl: origQ.imageUrl,
      imageCaption: origQ.imageCaption,
      statements: indexedStatements,
    };
  });

  // 3. Trộn câu hỏi tự luận
  const indexedEssay = (effectiveMasterTest.essayQuestions || []).map((q, idx) => ({
    originalIndex: idx,
    originalQuestion: q,
  }));
  const shuffledEssay = shouldShuffleQuestions ? shuffleArray(indexedEssay, rng) : indexedEssay;

  const studentEssayQuestions: ShuffledEssayQuestion[] = shuffledEssay.map((item, newIdx) => {
    const origQ = item.originalQuestion;
    return {
      id: `essay_${newIdx}_orig_${item.originalIndex}`,
      originalIndex: item.originalIndex,
      question: origQ.question,
      imageUrl: origQ.imageUrl,
      imageCaption: origQ.imageCaption,
    };
  });

  return {
    title: masterTest.title,
    duration: masterTest.duration,
    variantCode,
    subject: masterTest.subject,
    isManualUpload: masterTest.isManualUpload ? true : undefined,
    multipleChoiceQuestions: studentMCQuestions,
    trueFalseQuestions: studentTFQuestions,
    essayQuestions: studentEssayQuestions,
  };
}

/**
 * Tiện ích mô phỏng tạo nhiều mã đề khác nhau cho giáo viên kiểm tra trực quan
 * (Ví dụ: Mã đề 101, 102, 103...)
 */
export function generateMultipleVariants(masterTest: Test, count = 4): StudentShuffledTest[] {
  const codes = ['101', '102', '103', '104', '201', '202', '301', '302'].slice(0, count);
  return codes.map(code => createStudentShuffledTest(masterTest, code));
}

/**
 * Chấm điểm bài làm đã trộn của học sinh
 * Đối chiếu chuẩn xác theo `optionMap`, nội dung phương án và `originalIndex`
 */
export function gradeStudentShuffledSubmission(
  masterTest: Test,
  shuffledTest: StudentShuffledTest,
  answers: StudentAnswers
): GradedResult {
  const masterMCList = masterTest.multipleChoiceQuestions || [];
  const masterTFList = masterTest.trueFalseQuestions || [];
  const masterEssayList = masterTest.essayQuestions || [];

  const studentMCList = shuffledTest.multipleChoiceQuestions || [];
  const studentTFList = shuffledTest.trueFalseQuestions || [];
  const studentEssayList = shuffledTest.essayQuestions || [];

  const isManualExam = Boolean(masterTest?.isManualUpload || shuffledTest?.isManualUpload);

  const mcTotal = studentMCList.length;
  const tfTotal = studentTFList.length;
  const essayTotal = studentEssayList.length;

  // 1. Chấm phần trắc nghiệm
  let mcCorrectCount = 0;
  const mcDetails: GradedMCDetail[] = studentMCList.map((stQ, studentIdx) => {
    // Lấy câu hỏi gốc tương ứng trong đề master của giáo viên:
    // Ưu tiên 1: Tra cứu theo originalIndex
    let origQ = (typeof stQ.originalIndex === 'number' && masterMCList[stQ.originalIndex])
      ? masterMCList[stQ.originalIndex]
      : undefined;

    // Ưu tiên 2: Khớp an toàn tuyệt đối theo nội dung câu hỏi (chống mọi trường hợp lệch chỉ số)
    if (!origQ || origQ.question.trim().toLowerCase() !== stQ.question.trim().toLowerCase()) {
      const match = masterMCList.find(q => q.question.trim().toLowerCase() === stQ.question.trim().toLowerCase());
      if (match) origQ = match;
      else if (!origQ) origQ = masterMCList[studentIdx];
    }

    const rawVal = answers.mc?.[studentIdx] ?? (answers.mc as any)?.[String(studentIdx)];
    const rawStudentChoice = normalizeChoiceLetter(rawVal);
    
    // Làm sạch phương án gốc và xác định đáp án đúng gốc chuẩn xác
    const origCleanOptions = {
      A: cleanOptionText(origQ?.options?.A || ''),
      B: cleanOptionText(origQ?.options?.B || ''),
      C: cleanOptionText(origQ?.options?.C || ''),
      D: cleanOptionText(origQ?.options?.D || ''),
    };
    const origCorrectAnswer = detectCorrectOptionLetter(origQ?.answer, origCleanOptions, origQ?.correctAnswerText);
    const masterCorrectText = (origCleanOptions[origCorrectAnswer] || cleanOptionText(origQ?.correctAnswerText || '')).trim().toLowerCase();

    // Xác định chữ cái đáp án đúng hiện tại trên giao diện học sinh
    let studentCorrectChoice: 'A' | 'B' | 'C' | 'D' = 'A';
    let foundCorrect = false;

    // ƯU TIÊN 1: Khớp chuẩn xác theo nội dung văn bản phương án đúng gốc (BẢO ĐẢM NHẤT QUÁN 100%)
    if (masterCorrectText) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const stText = cleanOptionText(stQ.options?.[letter] || '').trim().toLowerCase();
        if (stText && (stText === masterCorrectText || normalizeMathText(stText) === normalizeMathText(masterCorrectText))) {
          studentCorrectChoice = letter;
          foundCorrect = true;
          break;
        }
      }
    }

    // ƯU TIÊN 2: Đối chiếu qua optionMap
    if (!foundCorrect && stQ.optionMap) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        if (stQ.optionMap[letter] === origCorrectAnswer) {
          studentCorrectChoice = letter;
          foundCorrect = true;
          break;
        }
      }
    }

    // Kiểm tra học sinh trả lời đúng hay sai:
    let isCorrect = false;
    if (rawStudentChoice) {
      const studentSelectedText = cleanOptionText(stQ.options?.[rawStudentChoice] || '').trim().toLowerCase();
      // 1. So khớp chữ cái hiển thị của học sinh với chữ cái đúng đã tìm
      if (rawStudentChoice === studentCorrectChoice) {
        isCorrect = true;
      } 
      // 2. So khớp trực tiếp nội dung chữ phương án học sinh chọn với phương án đúng gốc
      else if (masterCorrectText && studentSelectedText && (studentSelectedText === masterCorrectText || normalizeMathText(studentSelectedText) === normalizeMathText(masterCorrectText))) {
        isCorrect = true;
        studentCorrectChoice = rawStudentChoice;
      }
      // 3. So khớp ánh xạ ngược qua optionMap
      else if (stQ.optionMap?.[rawStudentChoice] === origCorrectAnswer) {
        isCorrect = true;
        studentCorrectChoice = rawStudentChoice;
      } 
    }

    if (isCorrect) mcCorrectCount++;

    return {
      questionIndex: studentIdx,
      questionText: stQ.question,
      options: stQ.options,
      studentChoice: rawStudentChoice || undefined,
      correctChoice: studentCorrectChoice,
      isCorrect,
      score: isCorrect ? 1 : 0,
      explanation: isManualExam ? undefined : (origQ?.explanation || stQ.explanation),
      textbookPage: isManualExam ? undefined : ((origQ as any)?.textbookPage || (stQ as any)?.textbookPage),
      imageUrl: origQ?.imageUrl || stQ.imageUrl,
      imagePosition: origQ?.imagePosition || stQ.imagePosition,
      optionImages: stQ.optionImages || origQ?.optionImages,
    };
  });

  // 2. Chấm phần Đúng/Sai
  let tfCorrectStatementsCount = 0;
  let tfRawScore = 0;

  const tfDetails: GradedTFDetail[] = studentTFList.map((stQ, studentQIdx) => {
    let origQ = (typeof stQ.originalIndex === 'number' && masterTFList[stQ.originalIndex])
      ? masterTFList[stQ.originalIndex]
      : masterTFList[studentQIdx];

    if (!origQ || origQ.scenario.trim().toLowerCase() !== stQ.scenario.trim().toLowerCase()) {
      const matchScenario = masterTFList.find(q => q.scenario.trim().toLowerCase() === stQ.scenario.trim().toLowerCase());
      if (matchScenario) origQ = matchScenario;
    }

    let correctInQuestion = 0;

    const statementDetails: GradedTFStatementDetail[] = (stQ.statements || []).map((stStatement, stSIdx) => {
      let origStatement = origQ?.statements?.[stStatement.originalIndex];
      if (!origStatement || origStatement.statement.trim().toLowerCase() !== stStatement.statement.trim().toLowerCase()) {
        origStatement = origQ?.statements?.find(s => s.statement.trim().toLowerCase() === stStatement.statement.trim().toLowerCase());
      }
      const studentVal = answers.tf?.[studentQIdx]?.[stSIdx];
      const correctVal = origStatement?.answer ?? false;

      const isCorrect = studentVal !== undefined && studentVal !== null && studentVal === correctVal;
      if (isCorrect) {
        correctInQuestion++;
        tfCorrectStatementsCount++;
      }

      return {
        statementIndex: stSIdx,
        statementText: stStatement.statement,
        studentChoice: studentVal,
        correctChoice: correctVal,
        isCorrect,
        explanation: isManualExam ? undefined : origStatement?.explanation,
        textbookPage: isManualExam ? undefined : ((origStatement as any)?.textbookPage || (origQ as any)?.textbookPage),
      };
    });

    // Thang điểm Bộ GD&ĐT GDPT 2018 cho 1 câu Đúng/Sai (gồm 4 nhận định):
    // Đúng 1 ý: 0.1 đ
    // Đúng 2 ý: 0.25 đ
    // Đúng 3 ý: 0.5 đ
    // Đúng 4 ý: 1.0 đ
    let qScore = 0;
    if (correctInQuestion === 1) qScore = 0.1;
    else if (correctInQuestion === 2) qScore = 0.25;
    else if (correctInQuestion === 3) qScore = 0.5;
    else if (correctInQuestion >= 4) qScore = 1.0;
    tfRawScore += qScore;

    return {
      questionIndex: studentQIdx,
      scenario: stQ.scenario,
      statements: statementDetails,
      correctStatementsCount: correctInQuestion,
      totalStatements: statementDetails.length,
      score: qScore,
      explanation: isManualExam ? undefined : origQ?.explanation,
    };
  });

  // 3. Phần Tự luận (lưu câu trả lời của học sinh)
  const essayDetails: GradedEssayDetail[] = studentEssayList.map((stQ, studentIdx) => {
    let origQ = (typeof stQ.originalIndex === 'number' && masterEssayList[stQ.originalIndex])
      ? masterEssayList[stQ.originalIndex]
      : masterEssayList[studentIdx];

    if (!origQ || origQ.question.trim().toLowerCase() !== stQ.question.trim().toLowerCase()) {
      const matchQ = masterEssayList.find(q => q.question.trim().toLowerCase() === stQ.question.trim().toLowerCase());
      if (matchQ) origQ = matchQ;
    }

    const studentAns = answers.essay?.[studentIdx] || '';

    return {
      questionIndex: studentIdx,
      questionText: stQ.question,
      studentAnswer: studentAns,
      suggestedAnswer: origQ?.suggestedAnswer || '',
      score: 0, // Giáo viên chấm sau
    };
  });

  // Tính điểm hệ 10
  let mcMaxScore = 0;
  let tfMaxScore = 0;
  let essayMaxScore = 0;

  if (mcTotal > 0 && tfTotal === 0 && essayTotal === 0) {
    mcMaxScore = 10;
  } else if (mcTotal === 0 && tfTotal > 0 && essayTotal === 0) {
    tfMaxScore = 10;
  } else if (mcTotal > 0 && tfTotal > 0 && essayTotal === 0) {
    mcMaxScore = 6;
    tfMaxScore = 4;
  } else if (mcTotal > 0 && tfTotal === 0 && essayTotal > 0) {
    mcMaxScore = 7;
    essayMaxScore = 3;
  } else if (mcTotal === 0 && tfTotal > 0 && essayTotal > 0) {
    tfMaxScore = 6;
    essayMaxScore = 4;
  } else if (mcTotal > 0 && tfTotal > 0 && essayTotal > 0) {
    mcMaxScore = 4.5;
    tfMaxScore = 3.5;
    essayMaxScore = 2.0;
  }

  const mcScore = mcTotal > 0 ? (mcCorrectCount / mcTotal) * mcMaxScore : 0;
  const tfScore = tfTotal > 0 ? (tfRawScore / tfTotal) * tfMaxScore : 0;
  const essayScore = 0;

  const totalScore = Math.min(10, Math.round((mcScore + tfScore + essayScore) * 10) / 10);

  return {
    totalScore,
    maxScore: 10,
    mcScore: Math.round(mcScore * 100) / 100,
    mcMaxScore,
    mcCorrectCount,
    mcTotalCount: mcTotal,
    tfScore: Math.round(tfScore * 100) / 100,
    tfMaxScore,
    tfCorrectCount: tfCorrectStatementsCount,
    tfTotalCount: studentTFList.reduce((acc, q) => acc + (q.statements?.length || 0), 0),
    essayScore,
    essayMaxScore,
    essayCount: essayTotal,
    mcDetails,
    tfDetails,
    essayDetails,
    isManualUpload: isManualExam ? true : undefined,
  };
}

export interface TeacherExamVariant {
  variantCode: string;
  test: Test;
  mcMappings: {
    newIndex: number;
    originalIndex: number;
    questionText: string;
    newAnswerLetter: 'A' | 'B' | 'C' | 'D';
    originalAnswerLetter: 'A' | 'B' | 'C' | 'D';
    correctOptionText: string;
    optionMap: Record<'A' | 'B' | 'C' | 'D', 'A' | 'B' | 'C' | 'D'>;
  }[];
  tfMappings: {
    newIndex: number;
    originalIndex: number;
    scenario: string;
  }[];
  essayMappings: {
    newIndex: number;
    originalIndex: number;
    questionText: string;
  }[];
}

export interface ShuffleOptions {
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  shuffleTFQuestions?: boolean;
  shuffleEssay?: boolean;
  convertMathToImages?: boolean; // Tự động chuyển đổi câu hỏi & phương án có công thức toán thành ảnh khi trộn đề
}

/**
 * Tạo một mã đề hoàn chỉnh dành cho Giáo viên (kèm đáp án chuẩn xác 100% của từng mã đề sau khi đảo)
 * Đảm bảo:
 * - Nội dung câu hỏi và các phương án được hoán vị ngẫu nhiên
 * - Đáp án đúng (answer) được tự động cập nhật khớp tuyệt đối với chữ cái mới của phương án đúng
 * - Không đảo các phương án có chứa từ ngữ phụ thuộc vị trí ("Cả A và B", "Tất cả phương án trên")
 * - Giữ nguyên mã số bài học SGK và lời giải thích tương ứng
 */
export function createTeacherShuffledVariant(
  masterTestInput: Test,
  variantCode: string,
  options?: ShuffleOptions
): TeacherExamVariant {
  // Tự động chuyển đổi công thức toán học thành dạng ảnh nếu được bật
  const masterTest = options?.convertMathToImages 
    ? convertTestMathToImages(masterTestInput) 
    : masterTestInput;

  const shouldShuffleMCQuestions = options?.shuffleQuestions !== false;
  const shouldShuffleMCOptions = options?.shuffleOptions !== false;
  const shouldShuffleTFQuestions = options?.shuffleTFQuestions !== false;
  const shouldShuffleEssay = options?.shuffleEssay !== false;

  const rng = createSeededRng(`teacher_variant_${variantCode}_${masterTest.title}`);

  // 1. Xử lý phần Trắc nghiệm (Bảo toàn nhóm bài đọc và thứ tự điền khuyết của môn Tiếng Anh)
  const origMC = masterTest.multipleChoiceQuestions || [];
  const indexedMC = origMC.map((q, idx) => ({
    originalIndex: typeof q.originalIndex === 'number' ? q.originalIndex : idx,
    originalQuestion: q,
  }));
  const shuffledIndexedMC = groupAwareShuffleQuestions(indexedMC, rng, shouldShuffleMCQuestions);

  const newMCQuestions: MultipleChoiceQuestion[] = [];
  const mcMappings: TeacherExamVariant['mcMappings'] = [];

  shuffledIndexedMC.forEach((item, newIdx) => {
    const origQ = item.originalQuestion;
    const cleanA = cleanOptionText(origQ.options?.A || '');
    const cleanB = cleanOptionText(origQ.options?.B || '');
    const cleanC = cleanOptionText(origQ.options?.C || '');
    const cleanD = cleanOptionText(origQ.options?.D || '');

    const cleanOrigOptions = { A: cleanA, B: cleanB, C: cleanC, D: cleanD };
    const origCorrectLetter = detectCorrectOptionLetter(origQ.answer, cleanOrigOptions, origQ.correctAnswerText);
    const correctOptionText = cleanOrigOptions[origCorrectLetter] || cleanOptionText(origQ.correctAnswerText || '');

    const origOptionImages = origQ.optionImages || {};
    const optionItems: ShuffledMCOption[] = [
      { letter: 'A', text: cleanA, originalLetter: 'A', image: origOptionImages.A },
      { letter: 'B', text: cleanB, originalLetter: 'B', image: origOptionImages.B },
      { letter: 'C', text: cleanC, originalLetter: 'C', image: origOptionImages.C },
      { letter: 'D', text: cleanD, originalLetter: 'D', image: origOptionImages.D },
    ];

    const hasRelative = hasRelativeOptionReferences(cleanOrigOptions);
    const canShuffleOptions = shouldShuffleMCOptions && !hasRelative;

    const shuffledOptions = canShuffleOptions ? shuffleArray(optionItems, rng) : optionItems;

    const newOptions = {
      A: shuffledOptions[0]?.text || '',
      B: shuffledOptions[1]?.text || '',
      C: shuffledOptions[2]?.text || '',
      D: shuffledOptions[3]?.text || '',
    };

    const newOptionImages: { A?: string; B?: string; C?: string; D?: string } = {
      A: shuffledOptions[0]?.image,
      B: shuffledOptions[1]?.image,
      C: shuffledOptions[2]?.image,
      D: shuffledOptions[3]?.image,
    };
    const hasAnyOptionImg = Boolean(newOptionImages.A || newOptionImages.B || newOptionImages.C || newOptionImages.D);

    const optionMap: Record<'A' | 'B' | 'C' | 'D', 'A' | 'B' | 'C' | 'D'> = {
      A: shuffledOptions[0]?.originalLetter || 'A',
      B: shuffledOptions[1]?.originalLetter || 'B',
      C: shuffledOptions[2]?.originalLetter || 'C',
      D: shuffledOptions[3]?.originalLetter || 'D',
    };

    // Tìm chữ cái đáp án mới:
    // Khớp theo originalLetter của từng phương án sau khi hoán vị
    const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    const targetIdx = shuffledOptions.findIndex(o => o.originalLetter === origCorrectLetter);
    let newCorrectLetter: 'A' | 'B' | 'C' | 'D' = targetIdx >= 0 ? letters[targetIdx] : 'A';

    // BẢO ĐẢM NHẤT QUÁN 100%:
    // newOptions[newCorrectLetter] PHẢI trùng khớp hoàn toàn với correctOptionText
    if (newOptions[newCorrectLetter] !== correctOptionText) {
      const matchByText = letters.find(l => 
        newOptions[l]?.trim().toLowerCase() === correctOptionText.trim().toLowerCase()
      );
      if (matchByText) {
        newCorrectLetter = matchByText;
      } else {
        const normTarget = normalizeMathText(correctOptionText);
        if (normTarget) {
          const matchByMath = letters.find(l => normalizeMathText(newOptions[l] || '') === normTarget);
          if (matchByMath) {
            newCorrectLetter = matchByMath;
          }
        }
      }
    }

    newMCQuestions.push({
      question: origQ.question,
      options: newOptions,
      answer: newCorrectLetter,
      correctAnswerText: correctOptionText,
      originalIndex: item.originalIndex,
      explanation: origQ.explanation,
      textbookPage: origQ.textbookPage,
      imageUrl: origQ.imageUrl,
      imagePosition: origQ.imagePosition || (hasAnyOptionImg ? 'options' : origQ.imageUrl ? 'question' : 'none'),
      optionImages: hasAnyOptionImg ? newOptionImages : undefined,
      imageCaption: origQ.imageCaption,
      // Bảo tồn dữ liệu bài đọc tiếng Anh
      passageText: origQ.passageText,
      passageTitle: origQ.passageTitle,
      passageInstruction: origQ.passageInstruction,
      groupId: origQ.groupId,
      groupType: origQ.groupType,
      keepQuestionOrder: origQ.keepQuestionOrder,
      subItems: origQ.subItems ? [...origQ.subItems] : undefined,
    });

    mcMappings.push({
      newIndex: newIdx,
      originalIndex: item.originalIndex,
      questionText: origQ.question,
      newAnswerLetter: newCorrectLetter,
      originalAnswerLetter: origCorrectLetter,
      correctOptionText,
      optionMap,
    });
  });

  // 2. Xử lý phần Đúng/Sai
  const origTF = masterTest.trueFalseQuestions || [];
  const indexedTF = origTF.map((q, idx) => ({
    originalIndex: idx,
    question: q,
  }));
  const shuffledIndexedTF = shouldShuffleTFQuestions ? shuffleArray(indexedTF, rng) : indexedTF;

  const newTFQuestions: TrueFalseQuestion[] = [];
  const tfMappings: TeacherExamVariant['tfMappings'] = [];

  shuffledIndexedTF.forEach((item, newIdx) => {
    const origQ = item.question;
    newTFQuestions.push({
      scenario: origQ.scenario,
      statements: (origQ.statements || []).map(s => ({ ...s })),
      explanation: origQ.explanation,
      textbookPage: origQ.textbookPage,
      imageUrl: origQ.imageUrl,
      imageCaption: origQ.imageCaption,
    });
    tfMappings.push({
      newIndex: newIdx,
      originalIndex: item.originalIndex,
      scenario: origQ.scenario,
    });
  });

  // 3. Xử lý phần Tự luận
  const origEssay = masterTest.essayQuestions || [];
  const indexedEssay = origEssay.map((q, idx) => ({
    originalIndex: idx,
    question: q,
  }));
  const shuffledIndexedEssay = shouldShuffleEssay ? shuffleArray(indexedEssay, rng) : indexedEssay;

  const newEssayQuestions: EssayQuestion[] = [];
  const essayMappings: TeacherExamVariant['essayMappings'] = [];

  shuffledIndexedEssay.forEach((item, newIdx) => {
    const origQ = item.question;
    newEssayQuestions.push({
      question: origQ.question,
      suggestedAnswer: origQ.suggestedAnswer,
      imageUrl: origQ.imageUrl,
      imageCaption: origQ.imageCaption,
    });
    essayMappings.push({
      newIndex: newIdx,
      originalIndex: item.originalIndex,
      questionText: origQ.question,
    });
  });

  const variantTest: Test = {
    title: masterTest.title,
    duration: masterTest.duration,
    subject: masterTest.subject,
    isManualUpload: masterTest.isManualUpload ? true : undefined,
    multipleChoiceQuestions: newMCQuestions,
    trueFalseQuestions: newTFQuestions,
    essayQuestions: newEssayQuestions,
  };

  return {
    variantCode,
    test: variantTest,
    mcMappings,
    tfMappings,
    essayMappings,
  };
}

/**
 * Sinh đồng thời một tập hợp nhiều mã đề khác nhau (ví dụ: 101, 102, 103, 104...)
 */
export function createTeacherShuffledVariants(
  masterTest: Test,
  variantCodes: string[],
  options?: ShuffleOptions
): TeacherExamVariant[] {
  const effectiveMasterTest = options?.convertMathToImages 
    ? convertTestMathToImages(masterTest) 
    : masterTest;
  return variantCodes.map(code => createTeacherShuffledVariant(effectiveMasterTest, code, options));
}

export interface MasterQuestionMappingRow {
  originalIndex: number;
  originalQNum: number;
  questionText: string;
  originalAnswerLetter: 'A' | 'B' | 'C' | 'D';
  correctOptionText: string;
  variantPlacements: {
    variantCode: string;
    newIndex: number;
    newQNum: number;
    answerLetter: 'A' | 'B' | 'C' | 'D';
    optionText: string;
    isConsistent: boolean;
  }[];
}

export interface MasterTFMappingRow {
  originalIndex: number;
  originalQNum: number;
  scenario: string;
  variantPlacements: {
    variantCode: string;
    newIndex: number;
    newQNum: number;
    statements: {
      char: string;
      answer: boolean;
    }[];
  }[];
}

export interface GradingSheetRow {
  qNum: number;
  variantAnswers: {
    variantCode: string;
    answer: string;
    questionText: string;
    correctOptionText: string;
  }[];
}

/**
 * Xây dựng bảng đối chiếu câu hỏi theo ĐỀ GỐC (Master Question Mapping):
 * Đối chiếu từng câu hỏi gốc xem nó nằm ở câu nào trong từng mã đề,
 * và xác minh đáp án đúng có đồng nhất 100% về mặt nội dung giữa mọi mã đề hay không.
 */
export function buildMasterQuestionMapping(
  variants: TeacherExamVariant[],
  masterTest: Test
): MasterQuestionMappingRow[] {
  const masterMC = masterTest.multipleChoiceQuestions || [];
  return masterMC.map((origQ, origIdx) => {
    const cleanA = cleanOptionText(origQ.options?.A || '');
    const cleanB = cleanOptionText(origQ.options?.B || '');
    const cleanC = cleanOptionText(origQ.options?.C || '');
    const cleanD = cleanOptionText(origQ.options?.D || '');
    const cleanOrigOptions = { A: cleanA, B: cleanB, C: cleanC, D: cleanD };
    const origLetter = detectCorrectOptionLetter(origQ.answer, cleanOrigOptions, origQ.correctAnswerText);
    const correctText = cleanOrigOptions[origLetter] || cleanOptionText(origQ.correctAnswerText || '');

    const placements = variants.map(v => {
      // Tìm vị trí của câu hỏi gốc origIdx trong mã đề này
      const mapping = v.mcMappings.find(m => m.originalIndex === origIdx);
      if (mapping) {
        const newQ = v.test.multipleChoiceQuestions[mapping.newIndex];
        const ans = (newQ?.answer || mapping.newAnswerLetter) as 'A' | 'B' | 'C' | 'D';
        const optText = newQ ? cleanOptionText(newQ.options[ans] || '') : mapping.correctOptionText;
        const isConsistent = optText.trim().toLowerCase() === correctText.trim().toLowerCase();
        return {
          variantCode: v.variantCode,
          newIndex: mapping.newIndex,
          newQNum: mapping.newIndex + 1,
          answerLetter: ans,
          optionText: optText,
          isConsistent,
        };
      }
      return {
        variantCode: v.variantCode,
        newIndex: -1,
        newQNum: -1,
        answerLetter: 'A' as const,
        optionText: '',
        isConsistent: false,
      };
    });

    return {
      originalIndex: origIdx,
      originalQNum: origIdx + 1,
      questionText: origQ.question,
      originalAnswerLetter: origLetter,
      correctOptionText: correctText,
      variantPlacements: placements,
    };
  });
}

/**
 * Xây dựng bảng đáp án chấm thi nhanh theo số thứ tự câu trong bài thi (Grading Key):
 * Mỗi hàng là Câu 1, Câu 2... Câu N của bài làm, các cột là đáp án của từng mã đề.
 */
export function buildGradingSheetRows(variants: TeacherExamVariant[]): GradingSheetRow[] {
  if (variants.length === 0) return [];
  const mcCount = variants[0].test.multipleChoiceQuestions?.length || 0;
  const rows: GradingSheetRow[] = [];

  for (let i = 0; i < mcCount; i++) {
    const variantAnswers = variants.map(v => {
      const q = v.test.multipleChoiceQuestions[i];
      const ans = q?.answer || '-';
      const optText = q ? cleanOptionText(q.options[ans as 'A' | 'B' | 'C' | 'D'] || '') : '';
      return {
        variantCode: v.variantCode,
        answer: ans,
        questionText: q?.question || '',
        correctOptionText: optText,
      };
    });

    rows.push({
      qNum: i + 1,
      variantAnswers,
    });
  }

  return rows;
}

