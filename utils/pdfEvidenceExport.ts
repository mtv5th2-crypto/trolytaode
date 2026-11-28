import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { ExamSubmission, PublishedExam, GradedMCDetail, GradedTFDetail, GradedEssayDetail } from '../types';
import { cleanOptionText } from './examShuffle';
import { classifyScore, formatDuration } from './excelExport';
import { authService } from '../services/authService';

// Khởi tạo Virtual File System (Roboto Unicode hỗ trợ đầy đủ 100% tiếng Việt)
const initPdfMakeFonts = () => {
  const vfsData =
    (pdfFonts as any)?.pdfMake?.vfs ||
    (pdfFonts as any)?.default?.pdfMake?.vfs ||
    (pdfFonts as any)?.vfs ||
    (pdfFonts as any)?.default ||
    pdfFonts;

  if (vfsData && typeof vfsData === 'object') {
    if (typeof (pdfMake as any).addVirtualFileSystem === 'function') {
      (pdfMake as any).addVirtualFileSystem(vfsData);
    } else {
      (pdfMake as any).vfs = vfsData;
    }
  }
};

initPdfMakeFonts();

export interface CombinedPdfExportOptions {
  exam?: PublishedExam | null;
  examsList?: PublishedExam[];
  fileName?: string;
  className?: string;
  teacherName?: string;
  teacherSubject?: string;
  schoolName?: string;
}

/**
 * Trích xuất tên môn học của giáo viên theo tài khoản (hoặc người tạo đề)
 * để đưa vào phía sau "TỔ BỘ MÔN: " (Ví dụ: "TIN HỌC", "CNCN", "CNNN", "ĐỊA LÍ", "LỊCH SỬ")
 */
export const formatTeacherSubjectName = (
  teacherSubject?: string,
  exam?: PublishedExam | null
): string => {
  const currentUser = authService.getCurrentUser();
  const persistedUsers = authService.getPersistedUsers();

  // Tìm tài khoản giáo viên đã tạo đề thi (nếu có)
  const examCreator = exam
    ? persistedUsers.find(
        (u) =>
          (exam.createdBy && u.id === exam.createdBy) ||
          (exam.createdByUsername && u.username.toLowerCase() === exam.createdByUsername.toLowerCase())
      )
    : undefined;

  // Ưu tiên môn học theo tài khoản giáo viên tạo đề hoặc tài khoản giáo viên đang đăng nhập
  let rawSubject = '';
  if (examCreator?.subject && (!examCreator.isRoot || !exam?.test?.subject)) {
    rawSubject = examCreator.subject;
  } else if (exam?.createdBySubject) {
    rawSubject = exam.createdBySubject;
  } else if (teacherSubject) {
    rawSubject = teacherSubject;
  } else if (currentUser?.subject) {
    rawSubject = currentUser.subject;
  } else if (exam?.test?.subject) {
    rawSubject = exam.test.subject;
  }

  if (
    (!rawSubject || /tin\s*học\s*thpt\s*\(gdpt\s*2018\)/i.test(rawSubject)) &&
    exam?.test?.subject
  ) {
    rawSubject = exam.test.subject;
  }

  let cleaned = (rawSubject || 'TIN HỌC')
    .replace(/^tổ\s*(bộ\s*môn|chuyên\s*môn)\s*[:\-]?\s*/i, '')
    .replace(/^bộ\s*môn\s*[:\-]?\s*/i, '')
    .replace(/^môn\s*[:\-]?\s*/i, '')
    .replace(/\(gdpt\s*2018\)/gi, '')
    .replace(/\b(THPT|THCS|GDPT\s*2018)\b/gi, '')
    .replace(/\b(khối|lớp)\s*(10|11|12)(\s*[,/-]\s*(10|11|12))*\b/gi, '')
    .replace(/\b(10|11|12)(\s*[,/-]\s*(10|11|12))+\b/g, '')
    .replace(/[-–—,:;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    cleaned = 'TIN HỌC';
  }

  return cleaned.toUpperCase();
};

/**
 * Chuẩn hóa chuỗi văn bản hiển thị trong PDF
 */
const safeText = (val: any, fallback = ''): string => {
  if (val === null || val === undefined) return fallback;
  return String(val).replace(/\r\n/g, '\n').trim();
};

/**
 * Tạo đường gạch ngang vector nằm căn giữa chính xác phía dưới chân tiêu đề
 * (Không dùng ký tự Unicode đặc biệt để tránh lỗi hiển thị ô vuông/hình chữ nhật trên PDF)
 */
const createCenteredHorizontalRule = (lineWidthPt = 110, lineColor = '#334155') => ({
  table: {
    widths: ['*', lineWidthPt, '*'],
    body: [
      [
        { text: '', border: [false, false, false, false] },
        { text: '', border: [false, true, false, false] },
        { text: '', border: [false, false, false, false] },
      ],
    ],
  },
  layout: {
    hLineWidth: () => 0.85,
    vLineWidth: () => 0,
    hLineColor: () => lineColor,
    paddingLeft: () => 0,
    paddingRight: () => 0,
    paddingTop: () => 0,
    paddingBottom: () => 0,
  },
  margin: [0, 3, 0, 0],
});

/**
 * Khôi phục danh sách chi tiết câu hỏi Trắc nghiệm cho bài nộp (kể cả khi dữ liệu cũ thiếu mcDetails)
 */
const resolveMCDetails = (sub: ExamSubmission, matchedExam?: PublishedExam | null): GradedMCDetail[] => {
  const rawDetails = sub.result?.mcDetails || [];
  if (rawDetails.length > 0) return rawDetails;

  const fallbackQuestions = matchedExam?.test?.multipleChoiceQuestions || [];
  if (fallbackQuestions.length === 0) return [];

  const totalQ = fallbackQuestions.length;
  const mcMax = sub.result?.mcMaxScore || (matchedExam?.test?.trueFalseQuestions?.length ? 6 : 10);
  const pointPerQ = totalQ > 0 ? Number((mcMax / totalQ).toFixed(2)) : 0.25;

  return fallbackQuestions.map((q: any, idx: number) => {
    const studentChoice = sub.answers?.mc?.[idx];
    const correctChoice = q.answer || 'A';
    const isCorrect = Boolean(studentChoice && studentChoice.toUpperCase() === correctChoice.toUpperCase());
    return {
      questionIndex: idx,
      questionText: q.question || `Câu ${idx + 1}`,
      options: q.options || { A: '', B: '', C: '', D: '' },
      studentChoice,
      correctChoice,
      isCorrect,
      score: isCorrect ? pointPerQ : 0,
      explanation: q.explanation,
      textbookPage: q.textbookPage,
    };
  });
};

/**
 * Khôi phục danh sách chi tiết câu hỏi Đúng/Sai cho bài nộp
 */
const resolveTFDetails = (sub: ExamSubmission, matchedExam?: PublishedExam | null): GradedTFDetail[] => {
  const rawDetails = sub.result?.tfDetails || [];
  if (rawDetails.length > 0) return rawDetails;

  const fallbackTF = matchedExam?.test?.trueFalseQuestions || [];
  if (fallbackTF.length === 0) return [];

  return fallbackTF.map((tfQ: any, qIdx: number) => {
    const stmts = (tfQ.statements || []).map((st: any, sIdx: number) => {
      const studentChoice = sub.answers?.tf?.[qIdx]?.[sIdx];
      const correctChoice = Boolean(st.answer);
      const isCorrect = studentChoice === correctChoice;
      return {
        statementIndex: sIdx,
        statementText: st.statement || '',
        studentChoice,
        correctChoice,
        isCorrect,
        explanation: st.explanation,
        textbookPage: st.textbookPage,
      };
    });
    const correctCount = stmts.filter((s: any) => s.isCorrect).length;
    const scoreMap: Record<number, number> = { 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 };
    return {
      questionIndex: qIdx,
      scenario: tfQ.scenario || `Câu ${qIdx + 1}`,
      statements: stmts,
      correctStatementsCount: correctCount,
      totalStatements: stmts.length,
      score: scoreMap[correctCount] ?? 0,
      explanation: tfQ.explanation,
      textbookPage: tfQ.textbookPage,
    };
  });
};

/**
 * Khôi phục danh sách chi tiết câu hỏi Tự luận cho bài nộp
 */
const resolveEssayDetails = (sub: ExamSubmission, matchedExam?: PublishedExam | null): GradedEssayDetail[] => {
  const rawDetails = sub.result?.essayDetails || [];
  if (rawDetails.length > 0) return rawDetails;

  const fallbackEssay = matchedExam?.test?.essayQuestions || [];
  if (fallbackEssay.length === 0) return [];

  return fallbackEssay.map((eq: any, idx: number) => ({
    questionIndex: idx,
    questionText: eq.question || `Câu ${idx + 1}`,
    studentAnswer: sub.answers?.essay?.[idx] || '',
    suggestedAnswer: eq.suggestedAnswer || '',
    score: 0,
    teacherFeedback: '',
  }));
};

/**
 * Gộp toàn bộ các bài thi của học sinh thành 1 file .PDF duy nhất để tải xuống làm hồ sơ minh chứng sư phạm.
 * Bao gồm:
 *  - Phần I: Bìa hồ sơ minh chứng, thống kê phổ điểm & Bảng điểm tổng hợp toàn bộ học sinh.
 *  - Phần II: Chi tiết bài làm từng học sinh (nối tiếp nhau trong cùng 1 file .pdf, mỗi học sinh bắt đầu ở trang mới).
 */
export const exportCombinedStudentExamsToPDF = async (
  submissions: ExamSubmission[],
  options?: CombinedPdfExportOptions
): Promise<void> => {
  if (!submissions || submissions.length === 0) {
    throw new Error('Không có bài thi nào của học sinh để xuất file PDF minh chứng.');
  }

  initPdfMakeFonts();

  const examsMap = new Map<string, PublishedExam>();
  if (options?.exam?.id) {
    examsMap.set(options.exam.id.trim().toUpperCase(), options.exam);
  }
  if (options?.examsList) {
    for (const e of options.examsList) {
      if (e?.id) examsMap.set(e.id.trim().toUpperCase(), e);
    }
  }

  const primaryExam =
    options?.exam ||
    (submissions[0]?.examId ? examsMap.get(submissions[0].examId.trim().toUpperCase()) : undefined);

  const examTitle =
    primaryExam?.title ||
    submissions[0]?.examTitle ||
    'BÀI KIỂM TRA ĐÁNH GIÁ ĐỊNH KỲ & THƯỜNG XUYÊN';

  const examCodeDisplay = primaryExam?.id || submissions[0]?.examId || 'TỔNG HỢP';
  const classNameDisplay =
    options?.className && options.className !== 'ALL'
      ? `Lớp ${options.className}`
      : 'Tất cả các lớp tham gia';
  const teacherNameDisplay =
    options?.teacherName || primaryExam?.createdByName || 'Thầy Mai Thanh Vũ';
  const subjectNameDisplay = formatTeacherSubjectName(options?.teacherSubject, primaryExam);
  const departmentHeaderDisplay = `TỔ BỘ MÔN: ${subjectNameDisplay}`;
  const exportDateStr = new Date().toLocaleString('vi-VN');

  // Tính toán thống kê tổng hợp
  const total = submissions.length;
  const scores = submissions.map((s) => Number(s.result?.totalScore || 0));
  const avgScore = total > 0 ? (scores.reduce((a, b) => a + b, 0) / total).toFixed(2) : '0.00';
  const maxScore = total > 0 ? Math.max(...scores).toFixed(2) : '0.00';
  const minScore = total > 0 ? Math.min(...scores).toFixed(2) : '0.00';

  const countXuatSac = scores.filter((s) => s >= 9.0).length;
  const countGioi = scores.filter((s) => s >= 8.0 && s < 9.0).length;
  const countKha = scores.filter((s) => s >= 6.5 && s < 8.0).length;
  const countDat = scores.filter((s) => s >= 5.0 && s < 6.5).length;
  const countChuaDat = scores.filter((s) => s < 5.0).length;
  const passCount = total - countChuaDat;
  const passRate = total > 0 ? ((passCount / total) * 100).toFixed(1) : '0.0';

  const content: any[] = [];

  // ============================================================================
  // PHẦN MỞ ĐẦU: TRANG TỔNG HỢP HỒ SƠ MINH CHỨNG & BẢNG ĐIỂM HỌC SINH
  // ============================================================================
  content.push(
    {
      columns: [
        {
          width: '48%',
          stack: [
            { text: 'TRƯỜNG TRUNG HỌC PHỔ THÔNG', style: 'orgHeader', alignment: 'center' },
            { text: departmentHeaderDisplay, style: 'orgSubHeader', alignment: 'center', margin: [0, 1, 0, 0] },
            createCenteredHorizontalRule(105, '#334155'),
          ],
        },
        {
          width: '52%',
          stack: [
            { text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', style: 'orgHeader', alignment: 'center' },
            { text: 'Độc lập - Tự do - Hạnh phúc', style: 'orgSubHeaderItalic', alignment: 'center', margin: [0, 1, 0, 0] },
            createCenteredHorizontalRule(125, '#334155'),
          ],
        },
      ],
      margin: [0, 0, 0, 14],
    },
    {
      text: 'HỒ SƠ MINH CHỨNG BÀI THI CỦA HỌC SINH (BẢN GỘP ĐẦY ĐỦ)',
      style: 'mainTitle',
      alignment: 'center',
    },
    {
      text: examTitle.toUpperCase(),
      style: 'examMainSubtitle',
      alignment: 'center',
      margin: [0, 2, 0, 10],
    },
    // Khung thông tin kỳ kiểm tra
    {
      table: {
        widths: ['25%', '25%', '25%', '25%'],
        body: [
          [
            {
              stack: [
                { text: 'MÃ ĐỀ / PHÒNG THI', style: 'metaLabel' },
                { text: examCodeDisplay, style: 'metaValueBold' },
              ],
              fillColor: '#f8fafc',
            },
            {
              stack: [
                { text: 'ĐỐI TƯỢNG LỚP', style: 'metaLabel' },
                { text: classNameDisplay, style: 'metaValueBold' },
              ],
              fillColor: '#f8fafc',
            },
            {
              stack: [
                { text: 'TỔNG SỐ BÀI THI GỘP', style: 'metaLabel' },
                { text: `${total} bài làm học sinh`, style: 'metaValueBold' },
              ],
              fillColor: '#f8fafc',
            },
            {
              stack: [
                { text: 'NGÀY XUẤT HỒ SƠ', style: 'metaLabel' },
                { text: exportDateStr, style: 'metaValue' },
              ],
              fillColor: '#f8fafc',
            },
          ],
        ],
      },
      layout: {
        hLineWidth: () => 0.75,
        vLineWidth: () => 0.75,
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        paddingLeft: () => 8,
        paddingRight: () => 8,
        paddingTop: () => 6,
        paddingBottom: () => 6,
      },
      margin: [0, 0, 0, 10],
    },
    // Khung thống kê chất lượng & Phổ điểm
    {
      text: 'I. THỐNG KÊ TỔNG HỢP KẾT QUẢ & PHÂN LOẠI HỌC LỰC',
      style: 'sectionHeading',
      margin: [0, 4, 0, 6],
    },
    {
      table: {
        widths: ['16%', '14%', '14%', '14%', '14%', '14%', '14%'],
        body: [
          [
            { text: 'Điểm TB chung', style: 'tableHeader', fillColor: '#0f172a', color: '#ffffff' },
            { text: 'Cao nhất / Thấp', style: 'tableHeader', fillColor: '#0f172a', color: '#ffffff' },
            { text: 'Tỉ lệ Đạt (>=5)', style: 'tableHeader', fillColor: '#0f172a', color: '#ffffff' },
            { text: 'Xuất sắc (9-10)', style: 'tableHeader', fillColor: '#065f46', color: '#ffffff' },
            { text: 'Giỏi (8.0-8.9)', style: 'tableHeader', fillColor: '#0369a1', color: '#ffffff' },
            { text: 'Khá (6.5-7.9)', style: 'tableHeader', fillColor: '#1d4ed8', color: '#ffffff' },
            { text: 'Đạt / Chưa đạt', style: 'tableHeader', fillColor: '#b45309', color: '#ffffff' },
          ],
          [
            { text: `${avgScore} / 10`, alignment: 'center', bold: true, fontSize: 11, color: '#0284c7' },
            { text: `${maxScore} / ${minScore}`, alignment: 'center', bold: true, fontSize: 10 },
            { text: `${passRate}% (${passCount}/${total})`, alignment: 'center', bold: true, fontSize: 10, color: '#059669' },
            { text: `${countXuatSac} bài (${total > 0 ? ((countXuatSac / total) * 100).toFixed(0) : 0}%)`, alignment: 'center', fontSize: 9.5 },
            { text: `${countGioi} bài (${total > 0 ? ((countGioi / total) * 100).toFixed(0) : 0}%)`, alignment: 'center', fontSize: 9.5 },
            { text: `${countKha} bài (${total > 0 ? ((countKha / total) * 100).toFixed(0) : 0}%)`, alignment: 'center', fontSize: 9.5 },
            { text: `${countDat} Đạt | ${countChuaDat} CĐ`, alignment: 'center', fontSize: 9.5, bold: true },
          ],
        ],
      },
      layout: {
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        paddingLeft: () => 5,
        paddingRight: () => 5,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
      margin: [0, 0, 0, 12],
    },
    // Bảng danh sách điểm tổng hợp của toàn bộ học sinh
    {
      text: `II. BẢNG TỔNG HỢP KẾT QUẢ LÀM BÀI CỦA HỌC SINH (${total} BÀI THI)`,
      style: 'sectionHeading',
      margin: [0, 2, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        widths: [22, '*', 42, 46, 38, 36, 36, 36, 44, 52, 46],
        body: [
          [
            { text: 'STT', style: 'tableHeader' },
            { text: 'Họ và tên học sinh', style: 'tableHeader', alignment: 'left' },
            { text: 'Lớp', style: 'tableHeader' },
            { text: 'Mã HS', style: 'tableHeader' },
            { text: 'Mã đề', style: 'tableHeader' },
            { text: 'Đ.TN', style: 'tableHeader' },
            { text: 'Đ.Đ/S', style: 'tableHeader' },
            { text: 'Đ.TL', style: 'tableHeader' },
            { text: 'TỔNG', style: 'tableHeader' },
            { text: 'Xếp loại', style: 'tableHeader' },
            { text: 'Thời gian', style: 'tableHeader' },
          ],
          ...submissions.map((sub, idx) => {
            const sc = Number(sub.result?.totalScore || 0);
            const rank = classifyScore(sc);
            return [
              { text: String(idx + 1), alignment: 'center', fontSize: 8.5 },
              {
                text: `${safeText(sub.studentName, 'Học sinh')}${sub.attempt && sub.attempt > 1 ? ` (Lần ${sub.attempt})` : ''}`,
                fontSize: 9,
                bold: true,
              },
              { text: safeText(sub.studentClass, '-'), alignment: 'center', fontSize: 8.5 },
              { text: safeText(sub.studentIdCode, '-'), alignment: 'center', fontSize: 8.5 },
              { text: safeText(sub.variantCode || sub.examId, '101'), alignment: 'center', fontSize: 8.5, bold: true },
              { text: Number(sub.result?.mcScore || 0).toFixed(2), alignment: 'center', fontSize: 8.5 },
              { text: Number(sub.result?.tfScore || 0).toFixed(2), alignment: 'center', fontSize: 8.5 },
              { text: Number(sub.result?.essayScore || 0).toFixed(2), alignment: 'center', fontSize: 8.5 },
              {
                text: sc.toFixed(2),
                alignment: 'center',
                fontSize: 9.5,
                bold: true,
                color: sc >= 8 ? '#047857' : sc >= 5 ? '#0369a1' : '#be123c',
              },
              { text: rank, alignment: 'center', fontSize: 8.5, bold: true },
              { text: formatDuration(sub.timeSpentSeconds || 0), alignment: 'center', fontSize: 8 },
            ];
          }),
        ],
      },
      layout: {
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 4,
        paddingBottom: () => 4,
      },
      margin: [0, 0, 0, 14],
    },
    // Chữ ký xác nhận cuối trang tổng hợp
    {
      columns: [
        {
          width: '50%',
          stack: [
            { text: 'XÁC NHẬN CỦA TỔ CHUYÊN MÔN / BGH', bold: true, fontSize: 9.5, alignment: 'center' },
            { text: '(Ký tên và đóng dấu)', italics: true, fontSize: 8.5, alignment: 'center', color: '#475569', margin: [0, 2, 0, 36] },
          ],
        },
        {
          width: '50%',
          stack: [
            { text: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, italics: true, fontSize: 8.5, alignment: 'center' },
            { text: 'GIÁO VIÊN PHỤ TRÁCH LẬP HỒ SƠ', bold: true, fontSize: 9.5, alignment: 'center', margin: [0, 2, 0, 36] },
            { text: teacherNameDisplay, bold: true, fontSize: 10, alignment: 'center' },
          ],
        },
      ],
      margin: [0, 6, 0, 0],
    }
  );

  // ============================================================================
  // PHẦN II: CHI TIẾT TỪNG BÀI THI CỦA HỌC SINH (MỖI HỌC SINH BẮT ĐẦU 1 TRANG MỚI)
  // ============================================================================
  submissions.forEach((sub, sIdx) => {
    const matchedExam =
      (sub.examId ? examsMap.get(sub.examId.trim().toUpperCase()) : undefined) || primaryExam;

    const subExamTitle = matchedExam?.title || sub.examTitle || examTitle;
    const totalScore = Number(sub.result?.totalScore || 0);
    const maxScoreVal = Number(sub.result?.maxScore || 10);
    const rankLabel = classifyScore(totalScore);
    const submittedTimeStr = sub.submittedAt ? new Date(sub.submittedAt).toLocaleString('vi-VN') : '—';
    const durationStr = formatDuration(sub.timeSpentSeconds || 0);

    const mcDetails = resolveMCDetails(sub, matchedExam);
    const tfDetails = resolveTFDetails(sub, matchedExam);
    const essayDetails = resolveEssayDetails(sub, matchedExam);
    const rawMCQuestions = matchedExam?.test?.multipleChoiceQuestions || [];
    const subSubjectDisplay = formatTeacherSubjectName(options?.teacherSubject, matchedExam);

    // Header trang bài thi của từng học sinh (ngắt trang mới)
    content.push(
      {
        columns: [
          {
            width: '48%',
            stack: [
              { text: 'TRƯỜNG TRUNG HỌC PHỔ THÔNG', style: 'orgHeader', alignment: 'center' },
              { text: `TỔ BỘ MÔN: ${subSubjectDisplay}`, style: 'orgSubHeader', alignment: 'center', margin: [0, 1, 0, 0] },
              createCenteredHorizontalRule(105, '#334155'),
            ],
          },
          {
            width: '52%',
            stack: [
              { text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', style: 'orgHeader', alignment: 'center' },
              { text: 'Độc lập - Tự do - Hạnh phúc', style: 'orgSubHeaderItalic', alignment: 'center', margin: [0, 1, 0, 0] },
              createCenteredHorizontalRule(125, '#334155'),
            ],
          },
        ],
        pageBreak: 'before',
        margin: [0, 0, 0, 10],
      },
      {
        text: `PHIẾU MINH CHỨNG BÀI THI HỌC SINH #${sIdx + 1}/${total}`,
        style: 'studentPaperBanner',
        alignment: 'center',
      },
      {
        text: subExamTitle.toUpperCase(),
        style: 'studentPaperExamTitle',
        alignment: 'center',
        margin: [0, 2, 0, 8],
      },
      // Bảng thông tin thí sinh & Điểm số
      {
        table: {
          widths: ['26%', '24%', '25%', '25%'],
          body: [
            [
              {
                stack: [
                  { text: 'HỌ VÀ TÊN HỌC SINH', style: 'metaLabel' },
                  { text: safeText(sub.studentName, 'Học sinh'), style: 'studentNameValue' },
                ],
                fillColor: '#f0f9ff',
              },
              {
                stack: [
                  { text: 'LỚP / MÃ SỐ HS', style: 'metaLabel' },
                  {
                    text: `Lớp ${safeText(sub.studentClass, '-')} • MSHS: ${safeText(sub.studentIdCode, 'Không có')}`,
                    style: 'metaValueBold',
                  },
                ],
                fillColor: '#f0f9ff',
              },
              {
                stack: [
                  { text: 'MÃ ĐỀ THI & LẦN THI', style: 'metaLabel' },
                  {
                    text: `Mã đề: ${safeText(sub.variantCode || sub.examId, '101')} (Phòng: ${safeText(sub.examId, '-')}) • Lần ${sub.attempt || 1}`,
                    style: 'metaValueBold',
                  },
                ],
                fillColor: '#f0f9ff',
              },
              {
                stack: [
                  { text: 'TỔNG ĐIỂM ĐẠT ĐƯỢC', style: 'metaLabel' },
                  {
                    text: `${totalScore.toFixed(2)} / ${maxScoreVal} điểm (${rankLabel})`,
                    fontSize: 11,
                    bold: true,
                    color: totalScore >= 8 ? '#047857' : totalScore >= 5 ? '#0369a1' : '#be123c',
                  },
                ],
                fillColor: '#ecfdf5',
              },
            ],
            [
              {
                text: `Điểm Phần I (TN): ${Number(sub.result?.mcScore || 0).toFixed(2)}đ (${sub.result?.mcCorrectCount || 0}/${sub.result?.mcTotalCount || mcDetails.length} câu)`,
                fontSize: 8.5,
                bold: true,
              },
              {
                text: `Điểm Phần II (Đ/S): ${Number(sub.result?.tfScore || 0).toFixed(2)}đ (${sub.result?.tfCorrectCount || 0}/${sub.result?.tfTotalCount || 0} ý)`,
                fontSize: 8.5,
                bold: true,
              },
              {
                text: `Điểm Phần III (Tự luận): ${Number(sub.result?.essayScore || 0).toFixed(2)}đ`,
                fontSize: 8.5,
                bold: true,
              },
              {
                text: `Thời gian làm: ${durationStr} • Nộp: ${submittedTimeStr}`,
                fontSize: 8,
                color: '#334155',
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0.6,
          vLineWidth: () => 0.6,
          hLineColor: () => '#94a3b8',
          vLineColor: () => '#94a3b8',
          paddingLeft: () => 6,
          paddingRight: () => 6,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
        margin: [0, 0, 0, 10],
      }
    );

    // ------------------------------------------------------------------------
    // 1. CHI TIẾT PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN
    // ------------------------------------------------------------------------
    if (mcDetails.length > 0) {
      content.push({
        text: `PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (${mcDetails.length} câu — Đạt ${Number(sub.result?.mcScore || 0).toFixed(2)} điểm)`,
        style: 'partTitle',
        margin: [0, 4, 0, 6],
      });

      const renderedPassages = new Set<string>();

      mcDetails.forEach((mc, idx) => {
        const rawQ = rawMCQuestions[idx];
        const passageKey = rawQ?.groupId || (rawQ?.passageText ? rawQ.passageText.slice(0, 80) : '');

        // Nếu câu hỏi có đoạn văn đọc hiểu / điền từ chung (môn Tiếng Anh), in đoạn văn làm chú thích phía trước
        if (rawQ?.passageText && passageKey && !renderedPassages.has(passageKey)) {
          renderedPassages.add(passageKey);
          content.push({
            table: {
              widths: ['*'],
              body: [
                [
                  {
                    stack: [
                      ...(rawQ.passageInstruction
                        ? [{ text: safeText(rawQ.passageInstruction), bold: true, italics: true, fontSize: 8.5, color: '#1e3a8a', margin: [0, 0, 0, 3] }]
                        : []),
                      ...(rawQ.passageTitle
                        ? [{ text: safeText(rawQ.passageTitle), bold: true, fontSize: 9.5, alignment: 'center', margin: [0, 0, 0, 3] }]
                        : []),
                      { text: safeText(rawQ.passageText), fontSize: 8.5, lineHeight: 1.25, color: '#1e293b' },
                    ],
                    fillColor: '#f8fafc',
                  },
                ],
              ],
            },
            layout: {
              hLineWidth: () => 0.5,
              vLineWidth: () => 0.5,
              hLineColor: () => '#cbd5e1',
              vLineColor: () => '#cbd5e1',
              paddingLeft: () => 6,
              paddingRight: () => 6,
              paddingTop: () => 5,
              paddingBottom: () => 5,
            },
            margin: [0, 2, 0, 5],
          });
        }

        const qCleanText = safeText(mc.questionText).replace(/^\s*(Câu|Question)\s*\d+\s*[:.]?\s*/i, '');
        const studentCh = safeText(mc.studentChoice).toUpperCase();
        const correctCh = safeText(mc.correctChoice, 'A').toUpperCase();
        const isCorrect = Boolean(mc.isCorrect);

        const optKeys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
        const optionLines = optKeys.map((letter) => {
          const optContent = cleanOptionText(mc.options?.[letter] || '');
          const isPicked = studentCh === letter;
          const isRightAns = correctCh === letter;

          let prefix = `${letter}. `;
          let textColor = '#334155';
          let isBold = false;

          if (isPicked && isRightAns) {
            prefix = `[HS chọn ĐÚNG] ${letter}. `;
            textColor = '#047857';
            isBold = true;
          } else if (isPicked && !isRightAns) {
            prefix = `[HS chọn SAI] ${letter}. `;
            textColor = '#be123c';
            isBold = true;
          } else if (!isPicked && isRightAns) {
            prefix = `[Đáp án đúng] ${letter}. `;
            textColor = '#0369a1';
            isBold = true;
          }

          return {
            text: `${prefix}${optContent}`,
            fontSize: 8.5,
            bold: isBold,
            color: textColor,
            margin: [6, 1.5, 0, 1.5],
          };
        });

        content.push({
          stack: [
            {
              columns: [
                {
                  width: '*',
                  text: [
                    { text: `Câu ${idx + 1}: `, bold: true, fontSize: 9, color: '#0f172a' },
                    { text: qCleanText, fontSize: 9, color: '#0f172a' },
                  ],
                },
                {
                  width: 145,
                  alignment: 'right',
                  text: studentCh
                    ? isCorrect
                      ? `HS chọn: ${studentCh} (Đúng +${Number(mc.score || 0).toFixed(2)}đ)`
                      : `HS chọn: ${studentCh} (Sai | ĐA: ${correctCh})`
                    : `Bỏ trống (0đ | ĐA: ${correctCh})`,
                  fontSize: 8.5,
                  bold: true,
                  color: isCorrect ? '#047857' : '#be123c',
                },
              ],
              margin: [0, 0, 0, 2],
            },
            ...optionLines,
          ],
          margin: [0, 2, 0, 5],
          unbreakable: true,
        });
      });
    }

    // ------------------------------------------------------------------------
    // 2. CHI TIẾT PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI
    // ------------------------------------------------------------------------
    if (tfDetails.length > 0) {
      content.push({
        text: `PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI (${tfDetails.length} câu — Đạt ${Number(sub.result?.tfScore || 0).toFixed(2)} điểm)`,
        style: 'partTitle',
        margin: [0, 8, 0, 6],
      });

      tfDetails.forEach((tf, qIdx) => {
        const scenarioText = safeText(tf.scenario).replace(/^\s*Câu\s*\d+\s*[:.]?\s*/i, '');
        const stmtLetters = ['a', 'b', 'c', 'd'];

        content.push({
          stack: [
            {
              columns: [
                {
                  width: '*',
                  text: [
                    { text: `Câu ${qIdx + 1}: `, bold: true, fontSize: 9 },
                    { text: scenarioText, fontSize: 9 },
                  ],
                },
                {
                  width: 130,
                  alignment: 'right',
                  text: `Đúng ${tf.correctStatementsCount}/${tf.totalStatements} ý (+${Number(tf.score || 0).toFixed(2)}đ)`,
                  fontSize: 8.5,
                  bold: true,
                  color: '#0369a1',
                },
              ],
              margin: [0, 0, 0, 4],
            },
            {
              table: {
                headerRows: 1,
                widths: [20, '*', 55, 55, 55],
                body: [
                  [
                    { text: 'Ý', style: 'tableHeader' },
                    { text: 'Nội dung mệnh đề', style: 'tableHeader', alignment: 'left' },
                    { text: 'HS chọn', style: 'tableHeader' },
                    { text: 'Đáp án', style: 'tableHeader' },
                    { text: 'Kết quả', style: 'tableHeader' },
                  ],
                  ...(tf.statements || []).map((st, sIdx) => {
                    const hasPicked = st.studentChoice === true || st.studentChoice === false;
                    const studentLabel = hasPicked ? (st.studentChoice ? 'Đúng' : 'Sai') : 'Chưa chọn';
                    const correctLabel = st.correctChoice ? 'Đúng' : 'Sai';
                    return [
                      { text: `${stmtLetters[sIdx] || sIdx + 1})`, alignment: 'center', fontSize: 8.5, bold: true },
                      { text: safeText(st.statementText), fontSize: 8.5 },
                      { text: studentLabel, alignment: 'center', fontSize: 8.5, bold: true },
                      { text: correctLabel, alignment: 'center', fontSize: 8.5, bold: true, color: '#0369a1' },
                      {
                        text: st.isCorrect ? 'Đúng' : 'Sai',
                        alignment: 'center',
                        fontSize: 8.5,
                        bold: true,
                        color: st.isCorrect ? '#047857' : '#be123c',
                      },
                    ];
                  }),
                ],
              },
              layout: {
                hLineWidth: () => 0.4,
                vLineWidth: () => 0.4,
                hLineColor: () => '#cbd5e1',
                vLineColor: () => '#cbd5e1',
                paddingLeft: () => 4,
                paddingRight: () => 4,
                paddingTop: () => 3,
                paddingBottom: () => 3,
              },
            },
          ],
          margin: [0, 3, 0, 7],
          unbreakable: true,
        });
      });
    }

    // ------------------------------------------------------------------------
    // 3. CHI TIẾT PHẦN III: TỰ LUẬN
    // ------------------------------------------------------------------------
    if (essayDetails.length > 0) {
      content.push({
        text: `PHẦN III. TỰ LUẬN (${essayDetails.length} câu — Đạt ${Number(sub.result?.essayScore || 0).toFixed(2)} điểm)`,
        style: 'partTitle',
        margin: [0, 8, 0, 6],
      });

      essayDetails.forEach((es, eIdx) => {
        const qText = safeText(es.questionText).replace(/^\s*Câu\s*\d+\s*[:.]?\s*/i, '');
        content.push({
          table: {
            widths: ['*'],
            body: [
              [
                {
                  stack: [
                    {
                      columns: [
                        {
                          width: '*',
                          text: [
                            { text: `Câu ${eIdx + 1}: `, bold: true, fontSize: 9 },
                            { text: qText, fontSize: 9, bold: true },
                          ],
                        },
                        {
                          width: 90,
                          alignment: 'right',
                          text: `Điểm: ${Number(es.score || 0).toFixed(2)}đ`,
                          bold: true,
                          fontSize: 9,
                          color: '#6d28d9',
                        },
                      ],
                      margin: [0, 0, 0, 4],
                    },
                    {
                      text: [
                        { text: 'Bài làm của học sinh: ', bold: true, fontSize: 8.5, color: '#0f172a' },
                        {
                          text: safeText(es.studentAnswer, '(Học sinh bỏ trống, không nhập câu trả lời)'),
                          fontSize: 8.5,
                          italics: !es.studentAnswer,
                          color: es.studentAnswer ? '#1e293b' : '#94a3b8',
                        },
                      ],
                      margin: [0, 2, 0, 3],
                    },
                    ...(es.suggestedAnswer
                      ? [
                          {
                            text: [
                              { text: 'Hướng dẫn chấm / Đáp án chuẩn: ', bold: true, fontSize: 8, color: '#047857' },
                              { text: safeText(es.suggestedAnswer), fontSize: 8, color: '#334155' },
                            ],
                            margin: [0, 2, 0, 2],
                          },
                        ]
                      : []),
                    ...(es.teacherFeedback
                      ? [
                          {
                            text: [
                              { text: 'Nhận xét của giáo viên: ', bold: true, fontSize: 8, color: '#b45309' },
                              { text: safeText(es.teacherFeedback), fontSize: 8, color: '#334155' },
                            ],
                          },
                        ]
                      : []),
                  ],
                  fillColor: '#fafaf9',
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => '#cbd5e1',
            vLineColor: () => '#cbd5e1',
            paddingLeft: () => 6,
            paddingRight: () => 6,
            paddingTop: () => 5,
            paddingBottom: () => 5,
          },
          margin: [0, 2, 0, 6],
          unbreakable: true,
        });
      });
    }
  });

  // Cấu hình tài liệu PDF chuẩn A4
  const docDefinition: any = {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [28, 32, 28, 36],
    info: {
      title: `Hồ sơ minh chứng bài thi học sinh - ${examTitle}`,
      author: teacherNameDisplay,
      subject: 'Hồ sơ minh chứng bài thi học sinh (.pdf)',
      keywords: 'minh chung, bai thi hoc sinh, pdf, khao thi',
    },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        {
          text: `Hồ sơ minh chứng bài thi học sinh • Mã đề: ${examCodeDisplay} (${total} bài thi)`,
          fontSize: 7.5,
          color: '#64748b',
          margin: [28, 8, 0, 0],
        },
        {
          text: `Trang ${currentPage} / ${pageCount}`,
          alignment: 'right',
          fontSize: 7.5,
          bold: true,
          color: '#475569',
          margin: [0, 8, 28, 0],
        },
      ],
    }),
    content,
    styles: {
      orgHeader: {
        fontSize: 9.5,
        bold: true,
        color: '#0f172a',
      },
      orgSubHeader: {
        fontSize: 8.5,
        bold: true,
        color: '#334155',
      },
      orgSubHeaderItalic: {
        fontSize: 9,
        italics: true,
        color: '#1e293b',
      },
      mainTitle: {
        fontSize: 13.5,
        bold: true,
        color: '#0f172a',
      },
      examMainSubtitle: {
        fontSize: 11,
        bold: true,
        color: '#0369a1',
      },
      sectionHeading: {
        fontSize: 10,
        bold: true,
        color: '#0f172a',
      },
      metaLabel: {
        fontSize: 7.5,
        bold: true,
        color: '#64748b',
        margin: [0, 0, 0, 2],
      },
      metaValue: {
        fontSize: 9,
        color: '#0f172a',
      },
      metaValueBold: {
        fontSize: 9.5,
        bold: true,
        color: '#0f172a',
      },
      studentNameValue: {
        fontSize: 10.5,
        bold: true,
        color: '#0f172a',
      },
      tableHeader: {
        fontSize: 8.5,
        bold: true,
        alignment: 'center',
        fillColor: '#e2e8f0',
        color: '#0f172a',
      },
      studentPaperBanner: {
        fontSize: 11.5,
        bold: true,
        color: '#0369a1',
      },
      studentPaperExamTitle: {
        fontSize: 10,
        bold: true,
        color: '#0f172a',
      },
      partTitle: {
        fontSize: 9.5,
        bold: true,
        color: '#0f172a',
      },
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
      lineHeight: 1.2,
    },
  };

  // Tạo tên file .pdf sạch sẽ
  const dateTag = new Date().toISOString().substring(0, 10);
  const rawName =
    options?.fileName ||
    `Minh_Chung_Bai_Thi_Hoc_Sinh_${examCodeDisplay}_${dateTag}`;
  const cleanFileName = rawName.endsWith('.pdf') ? rawName : `${rawName}.pdf`;

  return new Promise<void>((resolve, reject) => {
    try {
      const pdfDocGenerator = (pdfMake as any).createPdf(docDefinition);
      pdfDocGenerator.download(cleanFileName, () => {
        resolve();
      });
      // Fallback resolve in case callback doesn't fire in some pdfmake versions
      setTimeout(() => resolve(), 800);
    } catch (err) {
      reject(err);
    }
  });
};
