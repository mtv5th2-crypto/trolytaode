import { PublishedExam, ExamSubmission } from '../types';
import { formatTeacherSubjectName } from './pdfEvidenceExport';

function escapeHtml(str: string | number | boolean | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function classifyScoreText(score: number): string {
  if (score >= 9.0) return 'Xuất sắc';
  if (score >= 8.0) return 'Giỏi';
  if (score >= 6.5) return 'Khá';
  if (score >= 5.0) return 'Đạt yêu cầu';
  return 'Chưa đạt';
}

/**
 * Tạo mã HTML hoàn chỉnh cho Biên bản lưu trữ hồ sơ minh chứng bài kiểm tra kèm danh sách học sinh
 */
export function generateEvidenceDossierHtml(
  exam: PublishedExam,
  submissions: ExamSubmission[],
  options?: {
    schoolName?: string;
    departmentName?: string;
    academicYear?: string;
  }
): string {
  const schoolName = options?.schoolName || 'TRƯỜNG TRUNG HỌC PHỔ THÔNG';
  const subjectName = formatTeacherSubjectName(undefined, exam);
  const departmentName = options?.departmentName || `TỔ BỘ MÔN: ${subjectName}`;
  const academicYear = options?.academicYear || `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`;
  
  const createdDate = new Date(exam.createdAt).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const printDate = new Date().toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const totalSubs = submissions.length;
  const uniqueStudents = new Set(
    submissions.map(s => `${(s.studentName || '').trim().toLowerCase()}_${(s.studentClass || '').trim().toLowerCase()}`)
  ).size;

  const avgScore = totalSubs > 0 
    ? (submissions.reduce((acc, s) => acc + s.result.totalScore, 0) / totalSubs).toFixed(2) 
    : '0';
  const highestScore = totalSubs > 0 ? Math.max(...submissions.map(s => s.result.totalScore)).toFixed(1) : '0';
  const lowestScore = totalSubs > 0 ? Math.min(...submissions.map(s => s.result.totalScore)).toFixed(1) : '0';

  // Thống kê phân loại học lực
  let countXuatSac = 0;
  let countGioi = 0;
  let countKha = 0;
  let countDat = 0;
  let countChuaDat = 0;
  let countHonest = 0;

  for (const s of submissions) {
    const sc = s.result.totalScore;
    if (sc >= 9.0) countXuatSac++;
    else if (sc >= 8.0) countGioi++;
    else if (sc >= 6.5) countKha++;
    else if (sc >= 5.0) countDat++;
    else countChuaDat++;

    if ((s.screenExitCount || 0) === 0) {
      countHonest++;
    }
  }

  const passRate = totalSubs > 0 ? (((totalSubs - countChuaDat) / totalSubs) * 100).toFixed(1) : '0';
  const honestRate = totalSubs > 0 ? ((countHonest / totalSubs) * 100).toFixed(1) : '0';

  const mcCount = exam.test?.multipleChoiceQuestions?.length || 0;
  const tfCount = exam.test?.trueFalseQuestions?.length || 0;
  const essayCount = exam.test?.essayQuestions?.length || 0;

  const studentRows = submissions.map((sub, idx) => {
    const mins = Math.floor(sub.timeSpentSeconds / 60);
    const secs = sub.timeSpentSeconds % 60;
    const timeSpent = `${mins}p ${secs}s`;
    const submittedTime = new Date(sub.submittedAt).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
    const rank = classifyScoreText(sub.result.totalScore);
    const honestText = (sub.screenExitCount || 0) === 0 
      ? 'Trung thực (0 lần)' 
      : `Vi phạm (${sub.screenExitCount} lần rời)`;

    return `
      <tr>
        <td class="text-center font-mono">${idx + 1}</td>
        <td class="font-bold">${escapeHtml(sub.studentName)}</td>
        <td class="text-center">${escapeHtml(sub.studentClass)}</td>
        <td class="text-center font-mono">${escapeHtml(sub.studentIdCode || '-')}</td>
        <td class="text-center">${sub.attempt || 1}</td>
        <td class="text-center font-mono font-bold">${escapeHtml(sub.variantCode || '101')}</td>
        <td class="text-center">${sub.result.mcScore.toFixed(1)}</td>
        <td class="text-center">${sub.result.tfScore.toFixed(1)}</td>
        <td class="text-center">${sub.result.essayScore.toFixed(1)}</td>
        <td class="text-center font-bold score-cell">${sub.result.totalScore.toFixed(1)}</td>
        <td class="text-center font-semibold">${rank}</td>
        <td class="text-center text-xs">${timeSpent}</td>
        <td class="text-center text-xs">${submittedTime}</td>
        <td class="text-center text-xs ${sub.screenExitCount ? 'text-red' : 'text-green'}">${honestText}</td>
      </tr>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <title>BIÊN BẢN MINH CHỨNG BÀI KIỂM TRA - ${escapeHtml(exam.id)}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 15mm 12mm 15mm 12mm;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 13px;
          line-height: 1.4;
          color: #111;
          background: #fff;
          margin: 0;
          padding: 10px;
        }
        .header-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
        }
        .header-table td {
          vertical-align: top;
          padding: 2px 4px;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-semibold { font-weight: 600; }
        .font-mono { font-family: monospace, Courier, sans-serif; }
        .uppercase { text-transform: uppercase; }
        .underline { text-decoration: underline; }
        
        .main-title {
          font-size: 16px;
          font-weight: bold;
          text-align: center;
          text-transform: uppercase;
          margin: 10px 0 3px 0;
          color: #0f172a;
        }
        .sub-title {
          font-size: 13px;
          text-align: center;
          font-style: italic;
          margin-bottom: 15px;
          color: #334155;
        }

        .section-box {
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 10px 14px;
          margin-bottom: 14px;
          background-color: #f8fafc;
        }
        .section-header {
          font-size: 13px;
          font-weight: bold;
          text-transform: uppercase;
          color: #1e3a8a;
          margin-bottom: 6px;
          border-bottom: 1px dashed #cbd5e1;
          padding-bottom: 4px;
        }

        .grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px 16px;
        }
        .grid-4 {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px 12px;
        }

        .data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          margin-top: 8px;
          margin-bottom: 14px;
        }
        .data-table th, .data-table td {
          border: 1px solid #334155;
          padding: 5px 6px;
        }
        .data-table th {
          background-color: #f1f5f9;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 11px;
        }
        .data-table tbody tr:nth-child(even) {
          background-color: #fafafa;
        }
        .score-cell {
          font-size: 13px;
          color: #0f766e;
        }

        .stat-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: bold;
          font-size: 11px;
        }
        .text-green { color: #15803d; }
        .text-red { color: #b91c1c; }

        .signature-section {
          width: 100%;
          margin-top: 25px;
          page-break-inside: avoid;
        }
        .signature-table {
          width: 100%;
          border-collapse: collapse;
        }
        .signature-table td {
          width: 33.33%;
          text-align: center;
          vertical-align: top;
          padding: 4px;
        }
        .sign-space {
          height: 65px;
        }

        .footer-note {
          font-size: 11px;
          color: #64748b;
          font-style: italic;
          border-top: 1px solid #e2e8f0;
          padding-top: 6px;
          margin-top: 20px;
        }

        @media print {
          body { padding: 0; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <!-- Header tiêu chuẩn -->
      <table class="header-table">
        <tr>
          <td style="width: 50%;" class="text-center">
            <span class="font-bold">${escapeHtml(schoolName)}</span><br>
            <span class="font-bold uppercase">${escapeHtml(departmentName)}</span>
            <div style="width: 115px; border-bottom: 1px solid #1e293b; margin: 3px auto 5px auto;"></div>
            <span>Năm học: ${escapeHtml(academicYear)}</span><br>
            <span style="font-size: 11px;">Mã quản lý hồ sơ: <strong>MC-${escapeHtml(exam.id)}</strong></span>
          </td>
          <td style="width: 50%;" class="text-center">
            <span class="font-bold uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</span><br>
            <span class="font-bold">Độc lập - Tự do - Hạnh phúc</span>
            <div style="width: 140px; border-bottom: 1px solid #1e293b; margin: 3px auto 5px auto;"></div>
            <span style="font-style: italic; font-size: 12px;">Ngày lưu trữ: ${createdDate}</span>
          </td>
        </tr>
      </table>

      <!-- Tiêu đề chính -->
      <div class="main-title">
        BIÊN BẢN LƯU TRỮ HỒ SƠ MINH CHỨNG BÀI KIỂM TRA ĐÁNH GIÁ
      </div>
      <div class="sub-title">
        (Căn cứ theo Chương trình GDPT 2018 & Quy chế đánh giá học sinh - Dùng làm minh chứng lưu trữ sư phạm và kiểm định)
      </div>

      <!-- Phần I: Thông tin đề thi -->
      <div class="section-box">
        <div class="section-header">I. THÔNG TIN BÀI KIỂM TRA ĐƯỢC LƯU GIỮ MINH CHỨNG</div>
        <div class="grid-2">
          <div>• Tên bài kiểm tra: <strong>${escapeHtml(exam.title)}</strong></div>
          <div>• Mã phòng / Mã đề thi: <strong class="font-mono text-base">${escapeHtml(exam.id)}</strong></div>
          <div>• Thời gian làm bài: <strong>${exam.duration} phút</strong></div>
          <div>• Ngày khởi tạo / Mở thi: <strong>${createdDate}</strong></div>
          <div>• Cấu trúc đề thi: <strong>${mcCount} câu Trắc nghiệm | ${tfCount} câu Đúng/Sai | ${essayCount} câu Tự luận</strong></div>
          <div>• Tình trạng lưu trữ: <strong>ĐÃ LƯU TRỮ VĨNH VIỄN LÀM MINH CHỨNG SƯ PHẠM</strong></div>
          <div>• Xáo trộn đề (Anti-cheat): <strong>${exam.shuffleQuestions !== false ? 'Có (Xáo trộn câu & phương án ngẫu nhiên)' : 'Không'}</strong></div>
          <div>• Chế độ thi toàn màn hình: <strong>${exam.preventScreenExit !== false ? 'Có (Ghi nhận vi phạm rời màn hình)' : 'Không'}</strong></div>
        </div>
      </div>

      <!-- Phần II: Tổng hợp kết quả đánh giá -->
      <div class="section-box">
        <div class="section-header">II. BẢNG TỔNG HỢP & PHÂN TÍCH PHỔ ĐIỂM THEO ĐỀ THI (MINH CHỨNG)</div>
        <div class="grid-4" style="margin-bottom: 8px;">
          <div>Tổng số bài nộp: <strong>${totalSubs} lượt</strong></div>
          <div>Số học sinh dự thi: <strong>${uniqueStudents} em</strong></div>
          <div>Điểm trung bình: <strong>${avgScore} / 10</strong></div>
          <div>Tỉ lệ đạt (&ge; 5.0): <strong class="text-green">${passRate}%</strong></div>
        </div>
        <div class="grid-4">
          <div>Điểm cao nhất: <strong>${highestScore}</strong> | Thấp nhất: <strong>${lowestScore}</strong></div>
          <div>Xuất sắc (&ge;9.0): <strong>${countXuatSac}</strong> (${totalSubs > 0 ? ((countXuatSac/totalSubs)*100).toFixed(1) : 0}%)</div>
          <div>Giỏi (8.0-8.9): <strong>${countGioi}</strong> (${totalSubs > 0 ? ((countGioi/totalSubs)*100).toFixed(1) : 0}%) | Khá (6.5-7.9): <strong>${countKha}</strong> (${totalSubs > 0 ? ((countKha/totalSubs)*100).toFixed(1) : 0}%)</div>
          <div>Đạt (5.0-6.4): <strong>${countDat}</strong> | Chưa đạt (&lt;5.0): <strong class="text-red">${countChuaDat}</strong> (${totalSubs > 0 ? ((countChuaDat/totalSubs)*100).toFixed(1) : 0}%)</div>
        </div>
        <div style="margin-top: 6px; font-size: 11px; color: #475569;">
          • Tỉ lệ học sinh làm bài thi trực tuyến trung thực tuyệt đối (0 lần chuyển tab/thoát màn hình): <strong>${honestRate}% (${countHonest}/${totalSubs} bài)</strong>.
        </div>
      </div>

      ${(() => {
        const mcQuestions = exam.test?.multipleChoiceQuestions || [];
        if (mcQuestions.length === 0 || totalSubs === 0) return '';
        const itemRows = mcQuestions.map((q, qIdx) => {
          const qTextNorm = (q.question || '').trim().toLowerCase();
          let correctCount = 0;
          let answeredCount = 0;
          for (const sub of submissions) {
            const details = sub.result?.mcDetails || [];
            // Match by question text first (since student exam may have shuffled question order), fallback to index
            const matched = details.find(d => (d.questionText || '').trim().toLowerCase() === qTextNorm) || details[qIdx];
            if (matched) {
              if (matched.studentChoice) answeredCount++;
              if (matched.isCorrect) correctCount++;
            }
          }
          const rate = totalSubs > 0 ? (correctCount / totalSubs) * 100 : 0;
          const difficultyLabel =
            rate >= 80 ? 'Cơ bản / Nhận biết' :
            rate >= 60 ? 'Trung bình / Thông hiểu' :
            rate >= 40 ? 'Phân hóa / Vận dụng' : 'Khó / Vận dụng cao';
          const shortQ = (q.question || '').replace(/^\s*Câu\s*\d+\s*[:.]?\s*/i, '').substring(0, 95);
          return `
            <tr>
              <td class="text-center font-bold">Câu ${qIdx + 1}</td>
              <td>${escapeHtml(shortQ)}${(q.question || '').length > 95 ? '...' : ''}</td>
              <td class="text-center font-mono font-bold">${escapeHtml(q.answer || 'A')}</td>
              <td class="text-center">${correctCount}/${totalSubs}</td>
              <td class="text-center font-bold ${rate >= 50 ? 'text-green' : 'text-red'}">${rate.toFixed(1)}%</td>
              <td class="text-center">${difficultyLabel}</td>
            </tr>
          `;
        }).join('');

        return `
          <div style="margin-top: 12px; margin-bottom: 14px;">
            <div class="font-bold uppercase" style="color: #1e3a8a; font-size: 13px; margin-bottom: 4px;">
              III. THỐNG KÊ & PHÂN TÍCH TỈ LỆ ĐÚNG TỪNG CÂU HỎI TRONG ĐỀ THI (${mcQuestions.length} CÂU TRẮC NGHIỆM)
            </div>
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width: 55px;">Câu số</th>
                  <th>Nội dung câu hỏi trong đề gốc</th>
                  <th style="width: 60px;">Đáp án</th>
                  <th style="width: 75px;">Số HS đúng</th>
                  <th style="width: 75px;">Tỉ lệ đúng</th>
                  <th style="width: 135px;">Đánh giá thực tế</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
              </tbody>
            </table>
          </div>
        `;
      })()}

      <!-- Danh sách học sinh làm bài -->
      <div style="margin-top: 15px;">
        <div class="font-bold uppercase" style="color: #1e3a8a; font-size: 13px; margin-bottom: 4px;">
          IV. DANH SÁCH TOÀN BỘ HỌC SINH LÀM BÀI KIỂM TRA NÀY (${totalSubs} BÀI NỘP MINH CHỨNG)
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 30px;">STT</th>
              <th>Họ và tên học sinh</th>
              <th style="width: 50px;">Lớp</th>
              <th style="width: 70px;">Mã HS</th>
              <th style="width: 35px;">Lần</th>
              <th style="width: 55px;">Mã đề</th>
              <th style="width: 45px;">Điểm TN</th>
              <th style="width: 45px;">Điểm Đ/S</th>
              <th style="width: 45px;">Điểm TL</th>
              <th style="width: 55px;">TỔNG ĐIỂM</th>
              <th style="width: 75px;">Xếp loại</th>
              <th style="width: 60px;">Thời gian</th>
              <th style="width: 75px;">Nộp lúc</th>
              <th style="width: 90px;">Giám sát</th>
            </tr>
          </thead>
          <tbody>
            ${studentRows.length > 0 ? studentRows : `
              <tr>
                <td colspan="14" class="text-center" style="padding: 16px; color: #64748b;">
                  Chưa có học sinh nào nộp bài cho đề kiểm tra này.
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>

      <!-- Chữ ký xác nhận và lưu trữ -->
      <div class="signature-section">
        <table class="signature-table">
          <tr>
            <td>
              <span class="font-bold uppercase">NGƯỜI LẬP BIÊN BẢN</span><br>
              <span style="font-size: 11px; font-style: italic;">(Giáo viên phụ trách / Coi thi)</span><br>
              <div class="sign-space"></div>
              <span class="font-bold">....................................................</span>
            </td>
            <td>
              <span class="font-bold uppercase">TỔ TRƯỞNG CHUYÊN MÔN</span><br>
              <span style="font-size: 11px; font-style: italic;">(Kiểm tra & Xác nhận hồ sơ)</span><br>
              <div class="sign-space"></div>
              <span class="font-bold">....................................................</span>
            </td>
            <td>
              <span style="font-style: italic; font-size: 12px;">Ngày ...... tháng ...... năm 202...</span><br>
              <span class="font-bold uppercase">HIỆU TRƯỞNG / PHÓ HIỆU TRƯỞNG</span><br>
              <span style="font-size: 11px; font-style: italic;">(Phê duyệt lưu trữ minh chứng)</span><br>
              <div class="sign-space"></div>
              <span class="font-bold">....................................................</span>
            </td>
          </tr>
        </table>
      </div>

      <div class="footer-note">
        * Biên bản này được in trực tiếp từ Hệ thống Trợ lý Tạo & Quản lý Đề kiểm tra Tin học GDPT 2018. Tất cả dữ liệu bài làm của từng học sinh được mã hóa lưu trữ vĩnh viễn trên máy chủ để phục vụ công tác thanh tra, kiểm định chất lượng giáo dục và đối chiếu phúc khảo. (Thời điểm trích xuất dữ liệu: ${printDate})
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;
}

/**
 * Mở cửa sổ in biên bản minh chứng bài kiểm tra kèm danh sách học sinh
 */
export function printEvidenceDossierWindow(
  exam: PublishedExam,
  submissions: ExamSubmission[],
  options?: {
    schoolName?: string;
    departmentName?: string;
    academicYear?: string;
  }
): void {
  const htmlContent = generateEvidenceDossierHtml(exam, submissions, options);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } else {
    // Dự phòng khi trình duyệt chặn popup trong môi trường iFrame
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1200);
      }, 500);
    }
  }
}
