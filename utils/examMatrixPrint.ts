/**
 * TIỆN ÍCH IN MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA CHUẨN GDPT 2018
 * Thiết kế chuẩn A4 Landscape / Portrait, đường kẻ sắc nét, font Times New Roman chuẩn Bộ GD&ĐT
 */

import { ExamMatrixData, formatQuestionSpecLabel } from './examMatrixData';

export function generateExamMatrixHtml(data: ExamMatrixData): string {
  const {
    schoolName,
    departmentName,
    examTitle,
    subjectGrade,
    schoolYear,
    locationAndDate,
    examinerTitle,
    leadTitle,
    rows,
    totals,
  } = data;

  // Gom các dòng theo Chủ đề để hiển thị rowspan cho cột Chủ đề / Chương
  const topicMap = new Map<string, number>();
  rows.forEach(r => {
    topicMap.set(r.topicName, (topicMap.get(r.topicName) || 0) + 1);
  });

  const renderedTopics = new Set<string>();

  const specTitle = examTitle.replace('MA TRẬN', 'BẢNG ĐẶC TẢ');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>${examTitle} & ${specTitle}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm 10mm 12mm 10mm;
    }
    @media print {
      body {
        margin: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page-break {
        page-break-before: always;
        break-before: page;
      }
      .no-print {
        display: none !important;
      }
    }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 11pt;
      line-height: 1.3;
      color: #000;
      background: #fff;
      padding: 10px;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
    }
    .header-table td {
      vertical-align: top;
      text-align: center;
      padding: 2px 4px;
    }
    .school-title {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .dept-title {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .exam-main-title {
      font-size: 12pt;
      font-weight: bold;
      text-transform: uppercase;
      margin-top: 2px;
    }
    .exam-sub-title {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 9.5pt;
    }
    .matrix-table th, .matrix-table td {
      border: 1px solid #000;
      padding: 4px 3px;
      text-align: center;
      vertical-align: middle;
    }
    .matrix-table th {
      font-weight: bold;
      background-color: #f7f7f7;
    }
    .text-left {
      text-align: left !important;
    }
    .text-center {
      text-align: center !important;
    }
    .font-bold {
      font-weight: bold;
    }
    .outcome-list {
      margin: 0;
      padding-left: 14px;
      text-align: left;
    }
    .outcome-list li {
      margin-bottom: 3px;
      line-height: 1.25;
    }
    .level-heading {
      font-weight: bold;
      text-decoration: underline;
      margin-top: 4px;
      margin-bottom: 2px;
      text-align: left;
    }
    .spec-code {
      white-space: pre-line;
      line-height: 1.2;
      font-weight: 500;
    }
    .signature-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
      font-size: 10.5pt;
    }
    .signature-table td {
      vertical-align: top;
      text-align: center;
      width: 50%;
      padding: 4px;
    }
    .signature-space {
      height: 70px;
    }
  </style>
</head>
<body>

  <!-- ==================== BẢNG 1: MA TRẬN ĐỀ KIỂM TRA ==================== -->
  <table class="header-table">
    <tr>
      <td style="width: 40%;">
        <div class="school-title">${schoolName}</div>
        <div class="dept-title">${departmentName}</div>
      </td>
      <td style="width: 60%;">
        <div class="exam-main-title">${examTitle}</div>
        <div class="exam-sub-title">${subjectGrade}</div>
        <div style="font-size: 10pt; font-weight: bold;">${schoolYear}</div>
      </td>
    </tr>
  </table>

  <table class="matrix-table">
    <thead>
      <tr>
        <th rowspan="4" style="width: 25px;">TT</th>
        <th rowspan="4" style="width: 100px;">Chủ đề/<br>Chương</th>
        <th rowspan="4" style="width: 130px;">Nội dung/<br>đơn vị kiến thức</th>
        <th colspan="12">Mức độ đánh giá</th>
        <th colspan="3" rowspan="2">Tổng</th>
        <th rowspan="4" style="width: 55px;">Tỉ lệ<br>%<br>điểm</th>
      </tr>
      <tr>
        <th colspan="9">TNKQ</th>
        <th colspan="3">Tự luận</th>
      </tr>
      <tr>
        <th colspan="3">Nhiều lựa chọn</th>
        <th colspan="3">“Đúng – Sai”</th>
        <th colspan="3">Trả lời ngắn</th>
        <th rowspan="2" style="width: 25px;">Biết</th>
        <th rowspan="2" style="width: 25px;">Hiểu</th>
        <th rowspan="2" style="width: 25px;">Vận<br>dụng</th>
        <th rowspan="2" style="width: 25px;">Biết</th>
        <th rowspan="2" style="width: 25px;">Hiểu</th>
        <th rowspan="2" style="width: 25px;">Vận<br>dụng</th>
      </tr>
      <tr>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 24px;">Vận<br>dụng</th>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 24px;">Vận<br>dụng</th>
        <th style="width: 22px;">Biết</th>
        <th style="width: 22px;">Hiểu</th>
        <th style="width: 22px;">Vận<br>dụng</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map((row) => {
        let topicCell = '';
        if (!renderedTopics.has(row.topicName)) {
          renderedTopics.add(row.topicName);
          const count = topicMap.get(row.topicName) || 1;
          topicCell = `<td rowspan="${count}" class="font-bold text-center" style="font-size: 8.5pt;">${row.topicName}</td>`;
        }

        return `<tr>
          <td>${row.tt}</td>
          ${topicCell}
          <td class="text-left" style="font-size: 8.5pt;">${row.unitName}</td>
          
          <!-- Nhiều lựa chọn -->
          <td>${row.mc.knowledge || ''}</td>
          <td>${row.mc.comprehension || ''}</td>
          <td>${row.mc.application || ''}</td>

          <!-- Đúng - Sai -->
          <td>${row.tf.knowledge || ''}</td>
          <td>${row.tf.comprehension || ''}</td>
          <td>${row.tf.application || ''}</td>

          <!-- Trả lời ngắn -->
          <td>${row.shortAnswer.knowledge || ''}</td>
          <td>${row.shortAnswer.comprehension || ''}</td>
          <td>${row.shortAnswer.application || ''}</td>

          <!-- Tự luận -->
          <td>${row.essay.knowledge || ''}</td>
          <td>${row.essay.comprehension || ''}</td>
          <td>${row.essay.application || ''}</td>

          <!-- Tổng -->
          <td class="font-bold">${row.totalByLevel.knowledge || ''}</td>
          <td class="font-bold">${row.totalByLevel.comprehension || ''}</td>
          <td class="font-bold">${row.totalByLevel.application || ''}</td>

          <!-- Tỉ lệ % -->
          <td class="font-bold">${row.percentage}%<br><span style="font-size: 8pt; font-weight: normal;">(${row.totalPoints.toFixed(1)}đ)</span></td>
        </tr>`;
      }).join('\n')}

      <!-- DÒNG TỔNG KẾT -->
      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="3">Tổng số câu và ý</td>
        <td>${totals.mc.knowledge}</td>
        <td>${totals.mc.comprehension}</td>
        <td>${totals.mc.application}</td>
        <td>${totals.tf.knowledge}</td>
        <td>${totals.tf.comprehension}</td>
        <td>${totals.tf.application}</td>
        <td>${totals.shortAnswer.knowledge}</td>
        <td>${totals.shortAnswer.comprehension}</td>
        <td>${totals.shortAnswer.application}</td>
        <td>${totals.essay.knowledge}</td>
        <td>${totals.essay.comprehension}</td>
        <td>${totals.essay.application}</td>
        <td>${totals.grandTotalByLevel.knowledge}</td>
        <td>${totals.grandTotalByLevel.comprehension}</td>
        <td>${totals.grandTotalByLevel.application}</td>
        <td>${totals.grandTotalByLevel.total}</td>
      </tr>

      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="3">Tổng số điểm</td>
        <td colspan="3">${totals.mc.points.toFixed(1)}</td>
        <td colspan="3">${totals.tf.points.toFixed(1)}</td>
        <td colspan="3">${totals.shortAnswer.points.toFixed(1)}</td>
        <td colspan="3">${totals.essay.points.toFixed(1)}</td>
        <td>${totals.totalPointsByLevel.knowledge.toFixed(1)}</td>
        <td>${totals.totalPointsByLevel.comprehension.toFixed(1)}</td>
        <td>${totals.totalPointsByLevel.application.toFixed(1)}</td>
        <td>${totals.totalPointsByLevel.total.toFixed(1)}</td>
      </tr>

      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="3">Tỉ lệ %</td>
        <td colspan="3">${Math.round((totals.mc.points / totals.totalPointsByLevel.total) * 100)}%</td>
        <td colspan="3">${Math.round((totals.tf.points / totals.totalPointsByLevel.total) * 100)}%</td>
        <td colspan="3">0%</td>
        <td colspan="3">${Math.round((totals.essay.points / totals.totalPointsByLevel.total) * 100)}%</td>
        <td>${totals.percentageByLevel.knowledge}%</td>
        <td>${totals.percentageByLevel.comprehension}%</td>
        <td>${totals.percentageByLevel.application}%</td>
        <td>100%</td>
      </tr>
    </tbody>
  </table>

  <!-- ==================== BẢNG 2: BẢNG ĐẶC TẢ ĐỀ KIỂM TRA ==================== -->
  <div class="page-break"></div>

  <table class="header-table" style="margin-top: 10px;">
    <tr>
      <td style="width: 100%;">
        <div class="exam-main-title">${specTitle}</div>
        <div class="exam-sub-title">${subjectGrade}</div>
        <div style="font-size: 10pt; font-weight: bold;">${schoolYear}</div>
      </td>
    </tr>
  </table>

  <table class="matrix-table" style="font-size: 9pt;">
    <thead>
      <tr>
        <th rowspan="4" style="width: 25px;">TT</th>
        <th rowspan="4" style="width: 95px;">Chủ đề/<br>Chương</th>
        <th rowspan="4" style="width: 110px;">Nội dung/<br>đơn vị kiến thức</th>
        <th rowspan="4" style="width: 250px;">Yêu cầu cần đạt</th>
        <th colspan="12">Mức độ đánh giá</th>
      </tr>
      <tr>
        <th colspan="9">TNKQ</th>
        <th colspan="3">Tự luận</th>
      </tr>
      <tr>
        <th colspan="3">Nhiều lựa chọn</th>
        <th colspan="3">“Đúng – Sai”</th>
        <th colspan="3">Trả lời ngắn</th>
        <th rowspan="2" style="width: 28px;">Biết</th>
        <th rowspan="2" style="width: 28px;">Hiểu</th>
        <th rowspan="2" style="width: 28px;">Vận<br>dụng</th>
      </tr>
      <tr>
        <th style="width: 28px;">Biết</th>
        <th style="width: 28px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
        <th style="width: 28px;">Biết</th>
        <th style="width: 28px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 24px;">Vận<br>dụng</th>
      </tr>
    </thead>
    <tbody>
      ${(() => {
        const renderedSpecTopics = new Set<string>();
        return rows.map((row) => {
          let topicCell = '';
          if (!renderedSpecTopics.has(row.topicName)) {
            renderedSpecTopics.add(row.topicName);
            const count = topicMap.get(row.topicName) || 1;
            topicCell = `<td rowspan="${count}" class="font-bold text-center" style="font-size: 8.5pt;">${row.topicName}</td>`;
          }

          // Format labels: 1MC (1) Nla, 3MC (2,3,4) Nla, 1YN (4a) Nld...
          const labelMC_K = formatQuestionSpecLabel('mc', row.mc.qIndicesKnowledge, 'knowledge');
          const labelMC_C = formatQuestionSpecLabel('mc', row.mc.qIndicesComprehension, 'comprehension');
          const labelMC_A = formatQuestionSpecLabel('mc', row.mc.qIndicesApplication, 'application');

          const labelTF_K = formatQuestionSpecLabel('tf', row.tf.labelsKnowledge, 'knowledge');
          const labelTF_C = formatQuestionSpecLabel('tf', row.tf.labelsComprehension, 'comprehension');
          const labelTF_A = formatQuestionSpecLabel('tf', row.tf.labelsApplication, 'application');

          const labelES_K = formatQuestionSpecLabel('essay', row.essay.qIndicesKnowledge, 'knowledge');
          const labelES_C = formatQuestionSpecLabel('essay', row.essay.qIndicesComprehension, 'comprehension');
          const labelES_A = formatQuestionSpecLabel('essay', row.essay.qIndicesApplication, 'application');

          return `<tr>
            <td>${row.tt}</td>
            ${topicCell}
            <td class="text-left font-bold" style="font-size: 8.5pt;">${row.unitName}</td>
            
            <!-- YÊU CẦU CẦN ĐẠT THEO 3 MỨC ĐỘ -->
            <td class="text-left" style="font-size: 8.5pt; vertical-align: top;">
              ${row.outcomes.knowledge.length > 0 ? `
                <div class="level-heading">Nhận biết</div>
                <ul class="outcome-list">
                  ${row.outcomes.knowledge.map(o => `<li>${o}</li>`).join('')}
                </ul>
              ` : ''}

              ${row.outcomes.comprehension.length > 0 ? `
                <div class="level-heading">Thông hiểu</div>
                <ul class="outcome-list">
                  ${row.outcomes.comprehension.map(o => `<li>${o}</li>`).join('')}
                </ul>
              ` : ''}

              ${row.outcomes.application.length > 0 ? `
                <div class="level-heading">Vận dụng</div>
                <ul class="outcome-list">
                  ${row.outcomes.application.map(o => `<li>${o}</li>`).join('')}
                </ul>
              ` : ''}
            </td>

            <!-- Nhiều lựa chọn -->
            <td class="spec-code">${labelMC_K}</td>
            <td class="spec-code">${labelMC_C}</td>
            <td class="spec-code">${labelMC_A}</td>

            <!-- Đúng - Sai -->
            <td class="spec-code">${labelTF_K}</td>
            <td class="spec-code">${labelTF_C}</td>
            <td class="spec-code">${labelTF_A}</td>

            <!-- Trả lời ngắn -->
            <td class="spec-code"></td>
            <td class="spec-code"></td>
            <td class="spec-code"></td>

            <!-- Tự luận -->
            <td class="spec-code">${labelES_K}</td>
            <td class="spec-code">${labelES_C}</td>
            <td class="spec-code">${labelES_A}</td>
          </tr>`;
        }).join('\n');
      })()}

      <!-- DÒNG TỔNG KẾT ĐẶC TẢ -->
      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="4">Tổng số câu và ý</td>
        <td>${totals.mc.knowledge}</td>
        <td>${totals.mc.comprehension}</td>
        <td>${totals.mc.application}</td>
        <td>${totals.tf.knowledge}</td>
        <td>${totals.tf.comprehension}</td>
        <td>${totals.tf.application}</td>
        <td>${totals.shortAnswer.knowledge}</td>
        <td>${totals.shortAnswer.comprehension}</td>
        <td>${totals.shortAnswer.application}</td>
        <td>${totals.essay.knowledge}</td>
        <td>${totals.essay.comprehension}</td>
        <td>${totals.essay.application}</td>
      </tr>

      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="4">Tổng số điểm</td>
        <td colspan="3">${totals.mc.points.toFixed(1)}</td>
        <td colspan="3">${totals.tf.points.toFixed(1)}</td>
        <td colspan="3">${totals.shortAnswer.points.toFixed(1)}</td>
        <td colspan="3">${totals.essay.points.toFixed(1)}</td>
      </tr>

      <tr class="font-bold" style="background-color: #fcfcfc;">
        <td colspan="4">Tỉ lệ %</td>
        <td colspan="3">${Math.round((totals.mc.points / totals.totalPointsByLevel.total) * 100)}%</td>
        <td colspan="3">${Math.round((totals.tf.points / totals.totalPointsByLevel.total) * 100)}%</td>
        <td colspan="3">0%</td>
        <td colspan="3">${Math.round((totals.essay.points / totals.totalPointsByLevel.total) * 100)}%</td>
      </tr>
    </tbody>
  </table>

  <!-- KHUNG CHỮ KÝ PHÊ DUYỆT (THEO MẪU BẢNG ĐẶC TẢ) -->
  <table class="signature-table">
    <tr>
      <td style="width: 50%;">
        <div style="font-weight: bold; text-transform: uppercase;">${leadTitle}</div>
        <div style="font-style: italic; font-size: 9.5pt;">(Ký và ghi rõ họ tên)</div>
        <div class="signature-space"></div>
      </td>
      <td style="width: 50%;">
        <div style="font-style: italic; margin-bottom: 2px;">${locationAndDate}</div>
        <div style="font-weight: bold; text-transform: uppercase;">${examinerTitle}</div>
        <div style="font-style: italic; font-size: 9.5pt;">(Ký và ghi rõ họ tên)</div>
        <div class="signature-space"></div>
      </td>
    </tr>
  </table>

</body>
</html>`;
}

/**
 * Mở cửa sổ in trực tiếp hoặc fallback sang iframe ẩn
 */
export function printExamMatrixWindow(data: ExamMatrixData): void {
  const htmlContent = generateExamMatrixHtml(data);
  let win: Window | null = null;
  try {
    win = window.open('', '_blank');
  } catch (_) {
    win = null;
  }

  if (win) {
    win.document.open();
    win.document.write(htmlContent);
    win.document.close();
    setTimeout(() => {
      try {
        win!.focus();
        win!.print();
      } catch (_) {}
    }, 450);
  } else {
    // Fallback: iframe ẩn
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
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (_) {}
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 3000);
      }, 500);
    }
  }
}
