export interface MultipleChoiceQuestion {
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  answer: string;
  correctAnswerText?: string;
  originalIndex?: number;
  explanation?: string;
  textbookPage?: string;
  imageUrl?: string; // Hình ảnh của đề bài/câu hỏi/tình huống
  imagePosition?: 'question' | 'options' | 'none'; // Phân định chính xác: ảnh thuộc đề bài hay các phương án
  optionImages?: { A?: string; B?: string; C?: string; D?: string }; // Hình ảnh tương ứng của 4 phương án A, B, C, D
  imageCaption?: string; // Chú thích hình ảnh (ví dụ: Hình 1. Sơ đồ cấu trúc mạng LAN)
  // Hỗ trợ chuẩn đề Tiếng Anh & Chùm câu hỏi gắn liền đoạn văn (GDPT 2018)
  passageText?: string; // Nội dung bài đọc / bài điền từ
  passageTitle?: string; // Tiêu đề bài đọc / tờ rơi / thông báo (ví dụ: "LET'S WARM THEIR HEARTS!")
  passageInstruction?: string; // Câu lệnh chỉ dẫn nhóm (ví dụ: "Read the following passage and mark...")
  groupId?: string; // ID nhóm câu hỏi dùng chung một đoạn văn
  groupType?: 'arrangement' | 'cloze' | 'reading' | 'standalone'; // Dạng bài
  keepQuestionOrder?: boolean; // Giữ nguyên thứ tự câu hỏi trong nhóm (bài điền từ), chỉ xáo trộn 4 phương án
  subItems?: string[]; // Danh sách các ý a, b, c, d, e... cho bài sắp xếp thứ tự
}

export interface TrueFalseStatement {
  statement: string;
  answer: boolean; // true for Đúng, false for Sai
  explanation?: string;
  textbookPage?: string;
}

export interface TrueFalseQuestion {
  scenario: string;
  statements: TrueFalseStatement[];
  explanation?: string;
  textbookPage?: string;
  imageUrl?: string; // Hình ảnh sơ đồ, biểu đồ minh họa tình huống
  imageCaption?: string;
}

export interface EssayQuestion {
  question: string;
  suggestedAnswer: string;
  imageUrl?: string; // Hình ảnh minh họa đề bài tự luận
  imageCaption?: string;
}

export interface Test {
  title: string;
  duration: number;
  multipleChoiceQuestions: MultipleChoiceQuestion[];
  trueFalseQuestions: TrueFalseQuestion[];
  essayQuestions: EssayQuestion[];
  subject?: string; // Môn thi (ví dụ: 'Tin học')
  isManualUpload?: boolean; // Đánh dấu đề thi do giáo viên tải lên thủ công (không kèm giải thích/vị trí SGK)
}

export interface QuestionDifficulty {
  knowledge: number; // Mức độ Biết
  comprehension: number; // Mức độ Hiểu
  application: number; // Mức độ Vận dụng
}

export interface ContentBlock {
  id: string;
  grade: string;
  topic: string;
  chapter: string;
  numMultipleChoice: QuestionDifficulty;
  numTrueFalse: number;
  numEssay: QuestionDifficulty;
  coreConcepts?: string[];
  coreSummary?: string;
  requirementSummary?: string;
}

export interface TestGenerationOptions {
  title?: string;
  contentBlocks: ContentBlock[];
  duration: number;
}

export interface StudentAnswers {
  mc: Record<number, string>; // question index -> 'A' | 'B' | 'C' | 'D'
  tf: Record<number, Record<number, boolean>>; // question index -> statement index -> boolean
  essay: Record<number, string>; // question index -> answer text
}

export interface GradedMCDetail {
  questionIndex: number;
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  studentChoice?: string;
  correctChoice: string;
  isCorrect: boolean;
  score: number;
  explanation?: string;
  textbookPage?: string;
  imageUrl?: string;
  imagePosition?: 'question' | 'options' | 'none';
  optionImages?: { A?: string; B?: string; C?: string; D?: string };
}

export interface GradedTFStatementDetail {
  statementIndex: number;
  statementText: string;
  studentChoice?: boolean;
  correctChoice: boolean;
  isCorrect: boolean;
  explanation?: string;
  textbookPage?: string;
}

export interface GradedTFDetail {
  questionIndex: number;
  scenario: string;
  statements: GradedTFStatementDetail[];
  correctStatementsCount: number;
  totalStatements: number;
  score: number;
  explanation?: string;
  textbookPage?: string;
}

export interface GradedEssayDetail {
  questionIndex: number;
  questionText: string;
  studentAnswer: string;
  suggestedAnswer: string;
  score: number;
  teacherFeedback?: string;
}

export interface GradedResult {
  totalScore: number;
  maxScore: number;
  mcScore: number;
  mcMaxScore: number;
  mcCorrectCount: number;
  mcTotalCount: number;
  tfScore: number;
  tfMaxScore: number;
  tfCorrectCount: number;
  tfTotalCount: number;
  essayScore: number;
  essayMaxScore: number;
  essayCount: number;
  mcDetails: GradedMCDetail[];
  tfDetails: GradedTFDetail[];
  essayDetails: GradedEssayDetail[];
  isManualUpload?: boolean;
}

export interface ViolationLog {
  timestamp: string;
  type: string;
  message: string;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  variantCode?: string; // Mã đề hoán vị ngẫu nhiên của học sinh (ví dụ: '102', '204', '305')
  studentName: string;
  studentClass: string;
  studentIdCode?: string;
  attempt?: number; // Lần làm bài: 1, 2, 3...
  startedAt: string;
  submittedAt: string;
  timeSpentSeconds: number;
  answers: StudentAnswers;
  result: GradedResult;
  screenExitCount?: number; // Số lần học sinh thoát khỏi màn hình hoặc chuyển tab
  violationLogs?: ViolationLog[]; // Lịch sử các lần vi phạm thoát màn hình
  isTimeoutSubmission?: boolean; // Tự động nộp bài khi hết giờ làm bài
}

export interface PublishedExam {
  id: string;
  title: string;
  duration: number;
  createdAt: string;
  updatedAt?: string;
  test: Test | any;
  status: 'active' | 'closed';
  allowReview: boolean;
  submissionsCount?: number;
  variantCode?: string;
  shuffleQuestions?: boolean; // Tự động xáo trộn câu hỏi cho học sinh
  shuffleOptions?: boolean;   // Tự động xáo trộn 4 phương án A, B, C, D cho từng câu hỏi
  preventScreenExit?: boolean; // Khóa màn hình, chống chuyển tab/thoát màn hình
  maxScreenExitsAllowed?: number; // Số lần thoát tối đa trước khi tự động nộp bài (mặc định: 3)
  isArchived?: boolean; // Đã lưu trữ vĩnh viễn làm hồ sơ minh chứng sư phạm
  archivedAt?: string;  // Thời điểm lưu trữ minh chứng
  createdBy?: string;          // User ID của người tạo đề (ví dụ: 'USR-ADMIN-01')
  createdByName?: string;      // Họ tên người tạo đề (ví dụ: 'Thầy Mai Thanh Vũ')
  createdByUsername?: string;  // Tên đăng nhập người tạo đề (ví dụ: 'admin')
  createdBySubject?: string;   // Tên môn học theo tài khoản giáo viên tạo đề (ví dụ: 'TIN HỌC', 'TIẾNG ANH', 'CNCN'...)
}

export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  email?: string;
  role: UserRole;
  subject?: string;
  phone?: string;
  createdAt: string;
  lastLogin?: string;
  isActive: boolean;
  isRoot?: boolean;
  passwordLastChanged?: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
}

export interface DigitalCompetency3456Item {
  code: string; // Ví dụ: "4.1.NC1a", "4.1.NC1b", "4.1.NC1c", "4.1.NC1d", "4.2.NC1a", "2.6.NC1b"
  domain: string; // Miền năng lực số theo CV 3456
  indicator: string; // Chỉ báo biểu hiện cụ thể của học sinh
  applicationInLesson: string; // Địa chỉ và cách thức tổ chức tích hợp trong bài dạy (VD: Hoạt động 1, 2.1, 2.2, 3, 4)
}

export interface CyberSecurityAtmItem {
  atmGroup: string; // Ví dụ: "Nhóm ATM4 – mức [B]" hoặc "Nhóm ATM2, ATM6 – mức [B]"
  level: string; // "[B] Bắt buộc" hoặc "[KK] Khuyến khích"
  requirement: string; // [Yêu cầu An toàn mạng toàn diện] theo Phụ lục 6 & 7
  processAndSkills: string; // Quy trình vận dụng (VD: Nhận biết – Suy xét – Hành động / Quy trình SIFT / Bảo mật 3-2-1...)
  expectedProduct: string; // Sản phẩm minh chứng học tập (VD: Phiếu học tập số 1 "Phân tích Nhận biết – Suy xét – Hành động", Bảng kiểm tự rà soát, Sơ đồ ứng phó...)
}

export interface AiCompetency2422Item {
  competencyArea: string; // Mạch năng lực / Định hướng theo CV 2422
  learningObjective: string; // Mục tiêu năng lực AI dành cho học sinh trong bài
  aiToolAndMethod: string; // Công cụ AI và cách thức GV - HS khai thác trong hoạt động học
  ethicalAndSafetyNote: string; // Yêu cầu đạo đức AI, kiểm chứng thông tin và an toàn dữ liệu
}

export interface LessonActivity5512 {
  id: string;
  title: string; // Ví dụ: "1. Hoạt động 1: Mở đầu – Xác định vấn đề"
  durationMinutes: number;
  objective: string; // a) Mục tiêu
  integrationCode?: string; // Mã chỉ báo tích hợp: Ví dụ "NLS 4.1.NC1b (Nhận biết), 4.1.NC1d (Suy xét), 4.1.NC1c (Hành động); Yêu cầu An toàn mạng toàn diện – Nhóm ATM4 [B]"
  psychologicalSafetyNote?: string; // Lưu ý an toàn tâm lí (theo mẫu KHBD Phụ lục 7)
  content: string; // b) Nội dung (bám sát nội dung file SGK đính kèm & tình huống ATM)
  product: string; // c) Sản phẩm (Phiếu học tập số 1, Bảng kiểm tự rà soát, Sơ đồ ứng phó...)
  implementation: {
    step1TransferTask: string; // Bước 1: Chuyển giao nhiệm vụ
    step2PerformTask: string; // Bước 2: Thực hiện nhiệm vụ
    step3ReportDiscuss: string; // Bước 3: Báo cáo, thảo luận
    step4ConcludeJudge: string; // Bước 4: Kết luận, nhận định (lấy minh chứng)
  };
  digitalCompetencyIntegration3456: string; // Tích hợp Năng lực số CV 3456 tại hoạt động này
  cyberSecurityIntegrationAtm?: string; // Tích hợp An toàn mạng toàn diện (ATM - Phụ lục 6 & 7) tại hoạt động này
  aiIntegration2422: string; // Tích hợp AI CV 2422 tại hoạt động này
}

export interface LessonAssessmentRubricItem {
  criteria: string; // Tiêu chí (chỉ báo), ví dụ: "1. NHẬN BIẾT – Nhận diện dấu hiệu (4.1.NC1b; ATM4)"
  levelGood: string; // Tốt
  levelFair?: string; // Khá (Chuẩn Thông tư 22/2021/TT-BGDĐT theo mẫu Phụ lục 7)
  levelPass: string; // Đạt
  levelNeedEffort: string; // Chưa đạt
}

export interface LessonWorksheetSampleAnswerItem {
  sampleAndConclusion: string; // Ví dụ: "Mẫu 1: ❌ Lừa đảo" hoặc "Tình huống 1: ❌ Rủi ro mất an toàn"
  recognizeSigns: string; // NHẬN BIẾT – Dấu hiệu bất thường
  considerTacticsAndVerify: string; // SUY XÉT – Thủ đoạn, nguy cơ, cách kiểm chứng
  safeActionSequence: string; // HÀNH ĐỘNG – Hành động an toàn (theo thứ tự)
  adviceForRelatives: string; // Lời khuyên gửi người thân (biểu hiện Bậc 5)
}

export interface LessonPlan5512 {
  id: string;
  schoolName: string;
  departmentName: string;
  teacherName: string;
  subject: string;
  grade: string; // 'Lớp 10' | 'Lớp 11' | 'Lớp 12'
  topic: string;
  lessonTitle: string;
  integrationSubtitle?: string; // Ví dụ: "(Tích hợp Năng lực số – Mã 4.1.NC1a... & An toàn mạng toàn diện – Nhóm ATM4 [B])"
  ppctInfo?: string; // Ví dụ: "02 tiết (tiết 9, 10 theo PPCT – Phụ lục 6)"
  periods: number;
  textbookName: string;
  sourceFileName?: string;
  createdAt: string;
  objectives: {
    knowledge: string[];
    generalCompetencies: { name: string; description: string }[];
    informaticsCompetencies: { code: string; name: string; description: string }[];
    digitalCompetencies3456: DigitalCompetency3456Item[];
    cyberSecurityCompetenciesAtm?: CyberSecurityAtmItem[]; // c) [Yêu cầu An toàn mạng toàn diện] (Nhóm ATM... - mức [B]/[KK])
    aiCompetencies2422: AiCompetency2422Item[];
    qualities: { name: string; description: string }[];
    integratedObjective?: string; // 4. Mục tiêu tích hợp (YCCĐ Tin học + NLS + ATM theo mẫu Phụ lục 7)
  };
  equipmentAndMaterials: {
    teacherPreparation: string[];
    studentPreparation: string[];
  };
  activities: LessonActivity5512[];
  assessmentRubric: LessonAssessmentRubricItem[];
  rubricConclusionRule?: string; // Quy ước kết luận đánh giá thường xuyên theo TT 22/2021/TT-BGDĐT
  worksheetSampleAnswers?: LessonWorksheetSampleAnswerItem[]; // V. GHI CHÚ CHO GIÁO VIÊN: GỢI Ý ĐÁP ÁN PHIẾU HỌC TẬP SỐ 1
  teacherNotes?: string;
}

export interface LessonPlanGenerationOptions {
  schoolName?: string;
  departmentName?: string;
  teacherName?: string;
  grade: string;
  topic: string;
  lessonTitle: string;
  periods: number;
  textbookName?: string;
  selectedDigitalDomains3456?: string[];
  selectedCyberSecurityAtmGroups?: string[];
  selectedAiModes2422?: string[];
  additionalInstructions?: string;
  fileBase64?: string;
  fileName?: string;
  mimeType?: string;
}

export interface StemIntegrationPillars {
  science: string;
  technology: string;
  engineering: string;
  mathematics: string;
}

export interface StemStep9Item {
  stepNumber: number;
  stepName: string;
  durationMinutes: number;
  objective: string;
  teacherActivity: string;
  studentActivity: string;
  expectedProduct: string;
}

export interface StemMaterialCostItem {
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface StemProductIllustration {
  id: string;
  title: string;
  caption: string;
  viewType: 'prototype_photo' | 'technical_diagram' | 'uploaded_photo';
  imageUrl: string;
  materialsCallouts?: string[];
}

export interface StemPresentationSection {
  label: string;
  title: string;
  prompt: string;
}

export interface StemStudentWorksheet {
  step1Problem: {
    problemStatement: string;
    backgroundQuestions: string[];
    providedMaterials: string[];
  };
  step2Ideas: {
    instruction: string;
    guidingPrompts: string[];
  };
  step3Plan: {
    sketchInstruction: string;
    requiredMaterialsHint: string[];
    teamRoles: string[];
  };
  step4Create: {
    buildSteps: string[];
    safetyNotes: string[];
  };
  step5Test: {
    testQuestions: string[];
    goodBadHint: string;
  };
  step6Improve: {
    guidingQuestions: string[];
  };
  step7Share: {
    estimatedCosts: StemMaterialCostItem[];
    presentationOutline: StemPresentationSection[];
    peerEvaluationCriteria: string[];
  };
}

export interface StemAssessmentRubricItem {
  criteria: string;
  maxScore: number;
  excellent: string;
  good: string;
  pass: string;
  needImprovement: string;
}

export interface StemLessonPlan {
  id: string;
  schoolName: string;
  departmentName: string;
  teacherName: string;
  subject: string;
  grade: string;
  lessonTitle: string;
  stemTheme: string;
  productName: string;
  periods: number;
  createdAt: string;
  createdBy?: string;
  requirementsMet: {
    stemIntegration: StemIntegrationPillars;
    practicalValue: string;
    creativeThinking: string;
    realWorldApplication: string;
  };
  objectives: {
    knowledge: string[];
    stemCompetencies: string[];
    qualities: string[];
  };
  productCriteria: string[];
  designNotes: {
    problemSelection: string;
    detailedPlanNote: string;
    materialsPrep: string[];
    positiveEnvironment: string;
  };
  steps9: StemStep9Item[];
  assessmentRubric: StemAssessmentRubricItem[];
  studentWorksheet: StemStudentWorksheet;
  illustrations: StemProductIllustration[];
  productBlueprintDescription?: string;
}

export interface StemGenerationOptions {
  schoolName?: string;
  departmentName?: string;
  teacherName?: string;
  subject: string;
  grade: string;
  stemTheme: string;
  lessonTitle: string;
  productName: string;
  periods: number;
  additionalInstructions?: string;
  presetCategory?: 'handmade_geometry' | 'iot_watering' | 'lan_network' | 'solar_house' | 'custom';
}

export type BilingualTermCategory = 'abbreviation' | 'textbook_english' | 'key_vocabulary';

export interface BilingualGlossaryTerm {
  id: string;
  term: string;
  fullForm?: string;
  category: BilingualTermCategory;
  vietnameseMeaning: string;
  ipaPronunciation: string;
  vietnamesePhonetic: string;
  simpleExampleEn: string;
  simpleExampleVi: string;
}

export interface BilingualGlossarySheet {
  id: string;
  grade: string;
  topic: string;
  lessonTitle: string;
  textbookPages: string;
  createdAt: string;
  createdBy?: string;
  terms: BilingualGlossaryTerm[];
}

export interface BilingualGenerationOptions {
  grade: string;
  topic: string;
  lessonTitle: string;
  includeAbbreviations?: boolean;
  includeTextbookEnglish?: boolean;
  includeKeyVocabulary?: boolean;
  additionalInstructions?: string;
}


