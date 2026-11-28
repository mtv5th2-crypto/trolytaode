import * as XLSX from 'xlsx';
import FileSaver from 'file-saver';
import { ExamSubmission } from '../types';

export interface ExcelExportOptions {
  fileName?: string;
  examTitle?: string;
  className?: string;
  attemptMode?: 'all' | 'latest' | 'highest' | string;
  examCode?: string;
}

export function classifyScore(score: number): string {
  if (score >= 9.0) return 'Xuất sắc';
  if (score >= 8.0) return 'Giỏi';
  if (score >= 6.5) return 'Khá';
  if (score >= 5.0) return 'Trung bình';
  return 'Chưa đạt';
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} phút ${secs} giây`;
}

/**
 * Xuất bảng điểm chi tiết của học sinh ra file Microsoft Excel (.xlsx) chuẩn
 */
export function exportStudentSubmissionsToXLSX(
  submissions: ExamSubmission[],
  options: ExcelExportOptions = {}
): void {
  if (!submissions || submissions.length === 0) {
    alert('Không có dữ liệu bài nộp để xuất bảng điểm.');
    return;
  }

  const examTitle = options.examTitle || submissions[0]?.examTitle || 'BẢNG ĐIỂM KIỂM TRA MÔN TIN HỌC';
  const examCode = options.examCode || submissions[0]?.examId || '';
  const className = options.className && options.className !== 'ALL' ? `Lớp: ${options.className}` : 'Tất cả các lớp';
  
  let attemptModeText = 'Tất cả lượt thi';
  if (options.attemptMode === 'latest') attemptModeText = 'Lượt nộp mới nhất';
  if (options.attemptMode === 'highest') attemptModeText = 'Lấy điểm cao nhất';

  const exportDate = new Date().toLocaleString('vi-VN');

  // 1. Tiêu đề và thông tin chung đầu trang (Metadata)
  const metaRows: any[][] = [
    ['SỞ GIÁO DỤC VÀ ĐÀO TẠO - TRƯỜNG THPT'],
    ['BẢNG ĐIỂM KẾT QUẢ KIỂM TRA TRỰC TUYẾN MÔN TIN HỌC (GDPT 2018)'],
    [`Tên bài thi: ${examTitle.toUpperCase()}${examCode ? ` (Mã phòng: ${examCode})` : ''}`],
    [`Đối tượng: ${className} | Chế độ lọc: ${attemptModeText} | Thời điểm xuất: ${exportDate}`],
    [], // Dòng trống ngăn cách
  ];

  // 2. Dòng tiêu đề cột (Headers)
  const headers = [
    'STT',
    'Họ và tên học sinh',
    'Lớp',
    'Mã học sinh',
    'Lần thi',
    'Mã đề thi',
    'Tên bài kiểm tra',
    'Điểm TN (Khách quan)',
    'Số câu TN đúng',
    'Điểm Đúng/Sai',
    'Số ý Đ/S đúng',
    'Điểm Tự luận',
    'TỔNG ĐIỂM (Thang 10)',
    'Xếp loại',
    'Thời gian làm',
    'Thời điểm nộp',
    'Số lần rời màn hình',
    'Đánh giá trung thực',
  ];

  // 3. Dữ liệu từng học sinh (Data Rows)
  const dataRows: any[][] = submissions.map((sub, idx) => {
    const totalScore = Number(sub.result.totalScore.toFixed(2));
    const mcScore = Number(sub.result.mcScore.toFixed(2));
    const tfScore = Number(sub.result.tfScore.toFixed(2));
    const essayScore = Number(sub.result.essayScore.toFixed(2));
    const exitCount = sub.screenExitCount || 0;

    return [
      idx + 1,
      sub.studentName,
      sub.studentClass,
      sub.studentIdCode || '',
      sub.attempt || 1,
      sub.variantCode ? `Mã ${sub.variantCode}` : (sub.examId || 'Gốc'),
      sub.examTitle || examTitle,
      mcScore,
      `${sub.result.mcCorrectCount || 0}/${sub.result.mcTotalCount || 0}`,
      tfScore,
      `${sub.result.tfCorrectCount || 0}/${sub.result.tfTotalCount || 0}`,
      essayScore,
      totalScore,
      classifyScore(totalScore),
      formatDuration(sub.timeSpentSeconds || 0),
      new Date(sub.submittedAt).toLocaleString('vi-VN'),
      exitCount,
      exitCount === 0 ? 'Trung thực 100%' : `Cảnh báo (${exitCount} lần rời màn hình)`,
    ];
  });

  // 4. Thống kê tổng hợp ở cuối bảng (Summary Statistics)
  const totalCount = submissions.length;
  const scores = submissions.map(s => s.result.totalScore);
  const avgScore = Number((scores.reduce((a, b) => a + b, 0) / totalCount).toFixed(2));
  const maxScore = Number(Math.max(...scores).toFixed(2));
  const minScore = Number(Math.min(...scores).toFixed(2));

  const countGioi = submissions.filter(s => s.result.totalScore >= 8.0).length;
  const countKha = submissions.filter(s => s.result.totalScore >= 6.5 && s.result.totalScore < 8.0).length;
  const countTB = submissions.filter(s => s.result.totalScore >= 5.0 && s.result.totalScore < 6.5).length;
  const countYeu = submissions.filter(s => s.result.totalScore < 5.0).length;

  const summaryRows: any[][] = [
    [],
    ['--- THỐNG KÊ KẾT QUẢ CHUNG ---'],
    ['Tổng số bài kiểm tra:', totalCount],
    ['Điểm trung bình cả lớp/khối:', avgScore],
    ['Điểm cao nhất:', maxScore],
    ['Điểm thấp nhất:', minScore],
    ['Số học sinh Giỏi & Xuất sắc (>= 8.0):', `${countGioi} (${((countGioi / totalCount) * 100).toFixed(1)}%)`],
    ['Số học sinh Khá (6.5 - 7.9):', `${countKha} (${((countKha / totalCount) * 100).toFixed(1)}%)`],
    ['Số học sinh Trung bình (5.0 - 6.4):', `${countTB} (${((countTB / totalCount) * 100).toFixed(1)}%)`],
    ['Số học sinh Chưa đạt (< 5.0):', `${countYeu} (${((countYeu / totalCount) * 100).toFixed(1)}%)`],
  ];

  // Ghép toàn bộ nội dung
  const sheetData = [...metaRows, headers, ...dataRows, ...summaryRows];

  // Khởi tạo Worksheet
  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Đặt độ rộng các cột tối ưu và đẹp mắt trong Excel
  ws['!cols'] = [
    { wch: 6 },  // STT
    { wch: 26 }, // Họ và tên học sinh
    { wch: 10 }, // Lớp
    { wch: 14 }, // Mã học sinh
    { wch: 10 }, // Lần thi
    { wch: 14 }, // Mã đề thi
    { wch: 32 }, // Tên bài kiểm tra
    { wch: 16 }, // Điểm TN
    { wch: 14 }, // Số câu TN đúng
    { wch: 14 }, // Điểm Đúng/Sai
    { wch: 14 }, // Số ý Đ/S đúng
    { wch: 14 }, // Điểm Tự luận
    { wch: 18 }, // TỔNG ĐIỂM (Thang 10)
    { wch: 14 }, // Xếp loại
    { wch: 18 }, // Thời gian làm
    { wch: 22 }, // Thời điểm nộp
    { wch: 18 }, // Số lần rời màn hình
    { wch: 24 }, // Đánh giá trung thực
  ];

  // Merge tiêu đề metadata
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 8 } },
  ];

  // Khởi tạo Workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bang_Diem');

  // Xuất file
  const safeTitle = (options.fileName || examTitle)
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .substring(0, 60);
  const nowStr = new Date().toISOString().substring(0, 10);
  const finalFileName = `${safeTitle}_${nowStr}.xlsx`;

  try {
    // Generate binary array buffer with openxml spreadsheet type
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' 
    });
    FileSaver.saveAs(blob, finalFileName);
  } catch (err) {
    console.warn('FileSaver error, falling back to XLSX.writeFile:', err);
    XLSX.writeFile(wb, finalFileName);
  }
}

export interface ClassMatrixExportStudent {
  name: string;
  className: string;
  studentIdCode?: string;
  scores: Record<string, number | null>;
  averageScore: number;
  trend: 'improving' | 'declining' | 'stable';
  rank: string;
}

export interface ClassMatrixExportExam {
  id: string;
  title: string;
  createdAt?: string;
}

/**
 * Xuất Sổ theo dõi tiến trình học tập của lớp qua các bài kiểm tra ra Excel (.xlsx)
 */
export function exportClassProgressMatrixToXLSX(
  className: string,
  exams: ClassMatrixExportExam[],
  students: ClassMatrixExportStudent[],
  options: { fileName?: string; schoolName?: string } = {}
): void {
  if (!students || students.length === 0) {
    alert('Không có dữ liệu học sinh để xuất sổ theo dõi học tập.');
    return;
  }

  const school = options.schoolName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO - TRƯỜNG THPT';
  const exportDate = new Date().toLocaleString('vi-VN');

  // Metadata rows
  const metaRows: any[][] = [
    [school],
    ['SỔ THEO DÕI TIẾN TRÌNH HỌC TẬP QUA CÁC BÀI KIỂM TRA'],
    [`Lớp học: ${className.toUpperCase()} | Sĩ số theo dõi: ${students.length} học sinh | Số bài kiểm tra: ${exams.length} bài`],
    [`Thời điểm xuất báo cáo: ${exportDate}`],
    [], // Blank line
  ];

  // Headers: STT, Họ và tên, Lớp, Mã HS, [Từng bài kiểm tra], Điểm TB, Xu hướng, Xếp loại
  const headers = [
    'STT',
    'Họ và tên học sinh',
    'Lớp',
    'Mã học sinh',
    ...exams.map((e, idx) => `Bài ${idx + 1}: ${e.title} (${e.id})`),
    'ĐIỂM TRUNG BÌNH',
    'XU HƯỚNG',
    'XẾP LOẠI HỌC LỰC',
  ];

  // Data rows
  const dataRows: any[][] = students.map((st, idx) => {
    const examScoreCols = exams.map(e => {
      const sc = st.scores[e.id];
      return sc !== undefined && sc !== null ? sc : '—';
    });

    const trendText = 
      st.trend === 'improving' ? 'Tiến bộ (↗)' :
      st.trend === 'declining' ? 'Cần lưu ý (↘)' : 'Ổn định (→)';

    return [
      idx + 1,
      st.name,
      st.className,
      st.studentIdCode || '—',
      ...examScoreCols,
      Number(st.averageScore.toFixed(2)),
      trendText,
      st.rank,
    ];
  });

  // Calculate summary rows
  const avgClassScore = (students.reduce((acc, s) => acc + s.averageScore, 0) / students.length).toFixed(2);
  const countGioi = students.filter(s => s.averageScore >= 8.0).length;
  const countKha = students.filter(s => s.averageScore >= 6.5 && s.averageScore < 8.0).length;
  const countTB = students.filter(s => s.averageScore >= 5.0 && s.averageScore < 6.5).length;
  const countYeu = students.filter(s => s.averageScore < 5.0).length;

  const examAvgCols = exams.map(e => {
    const validScores = students
      .map(s => s.scores[e.id])
      .filter((sc): sc is number => sc !== undefined && sc !== null);
    if (validScores.length === 0) return '—';
    return Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2));
  });

  const summaryRows: any[][] = [
    [],
    ['--- THỐNG KÊ TIẾN TRÌNH LỚP HỌC ---'],
    ['Điểm TB từng bài kiểm tra:', '', '', '', ...examAvgCols, avgClassScore, '', ''],
    ['Điểm trung bình toàn lớp:', avgClassScore],
    ['Số học sinh Giỏi & Xuất sắc (>= 8.0):', `${countGioi} (${((countGioi / students.length) * 100).toFixed(1)}%)`],
    ['Số học sinh Khá (6.5 - 7.9):', `${countKha} (${((countKha / students.length) * 100).toFixed(1)}%)`],
    ['Số học sinh Trung bình (5.0 - 6.4):', `${countTB} (${((countTB / students.length) * 100).toFixed(1)}%)`],
    ['Số học sinh Cần phụ đạo (< 5.0):', `${countYeu} (${((countYeu / students.length) * 100).toFixed(1)}%)`],
  ];

  const sheetData = [...metaRows, headers, ...dataRows, ...summaryRows];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Column widths
  ws['!cols'] = [
    { wch: 6 },  // STT
    { wch: 26 }, // Họ tên
    { wch: 10 }, // Lớp
    { wch: 14 }, // Mã HS
    ...exams.map(() => ({ wch: 22 })), // Exam columns
    { wch: 18 }, // Điểm TB
    { wch: 16 }, // Xu hướng
    { wch: 18 }, // Xếp loại
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Lop_${className.replace(/\s+/g, '_')}`);

  const safeTitle = (options.fileName || `So_Theo_Doi_Hoc_Tap_Lop_${className}`)
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .substring(0, 60);
  const nowStr = new Date().toISOString().substring(0, 10);
  const finalFileName = `${safeTitle}_${nowStr}.xlsx`;

  try {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
    });
    FileSaver.saveAs(blob, finalFileName);
  } catch (err) {
    console.warn('FileSaver error, falling back to XLSX.writeFile:', err);
    XLSX.writeFile(wb, finalFileName);
  }
}

