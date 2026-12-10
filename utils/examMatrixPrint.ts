/**
 * TIỆN ÍCH IN MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA CHUẨN GDPT 2018
 * Định dạng A4 khổ ngang, đường kẻ đen sắc nét, font Times New Roman chuẩn mẫu Bộ GD&ĐT
 */

import { ExamMatrixData, formatQuestionSpecLabel } from './examMatrixData';

const formatDecimalVi = (num: number, digits = 1): string => {
  const val = Number(num || 0);
  if (digits === 0) return String(Math.round(val));
  return val.toFixed(digits).replace('.', ',');
};

export function generateExamMatrixHtml(data: ExamMatrixData): string {
  const {
    schoolName,
    departmentName,
    examTitle,
    subjectGrade,
    schoolYear,
    locationAndDate,
    examinerTitle,
    examinerName,
    leadTitle,
    leadName,
    rows,
    totals,
  } = data;

  const topicMap = new Map<string, number>();
  rows.forEach((r) => {
    topicMap.set(r.topicName, (topicMap.get(r.topicName) || 0) + 1);
  });

  const renderedMatrixTopics = new Set<string>();
  const renderedSpecTopics = new Set<string>();
  const totalPointsDenom = totals.totalPointsByLevel.total > 0 ? totals.totalPointsByLevel.total : 10;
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
      line-height: 1.25;
      color: #000;
      background: #fff;
      padding: 8px;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
    }
    .header-table td {
      vertical-align: top;
      text-align: center;
      padding: 2px 4px;
    }
    .school-title {
      font-size: 11.5pt;
      text-transform: uppercase;
    }
    .dept-title {
      font-size: 11.5pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .exam-main-title {
      font-size: 12pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .exam-sub-title {
      font-size: 11.5pt;
      font-weight: bold;
      text-transform: uppercase;
    }
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      font-size: 10pt;
    }
    .matrix-table th, .matrix-table td {
      border: 1px solid #000;
      padding: 4px 3px;
      text-align: center;
      vertical-align: middle;
    }
    .matrix-table th {
      font-weight: bold;
      background-color: #fff;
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
    .level-heading {
      font-weight: bold;
      text-align: center;
      margin-top: 3px;
      margin-bottom: 2px;
    }
    .outcome-item {
      text-align: left;
      margin-bottom: 2px;
      line-height: 1.25;
    }
    .spec-code {
      white-space: pre-line;
      line-height: 1.2;
      font-size: 9.5pt;
    }
    .signature-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 16px;
      font-size: 11pt;
    }
    .signature-table td {
      vertical-align: top;
      text-align: center;
      width: 50%;
      padding: 4px;
    }
    .signature-space {
      height: 55px;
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
        <div class="exam-sub-title">${schoolYear}</div>
      </td>
    </tr>
  </table>

  <table class="matrix-table">
    <thead>
      <tr>
        <th rowspan="4" style="width: 26px;">TT</th>
        <th rowspan="4" style="width: 96px;">Chủ đề/<br>Chương</th>
        <th rowspan="4" style="width: 135px;">Nội dung/<br>đơn vị kiến thức</th>
        <th colspan="12">Mức độ đánh giá</th>
        <th colspan="3" rowspan="2">Tổng</th>
        <th rowspan="4" style="width: 58px;">Tỉ lệ<br>%<br>điểm</th>
      </tr>
      <tr>
        <th colspan="9">TNKQ</th>
        <th colspan="3">Tự luận</th>
      </tr>
      <tr>
        <th colspan="3">Nhiều lựa chọn</th>
        <th colspan="3">“Đúng – Sai”</th>
        <th colspan="3">Trả lời ngắn</th>
        <th rowspan="2" style="width: 26px;">Biết</th>
        <th rowspan="2" style="width: 26px;">Hiểu</th>
        <th rowspan="2" style="width: 30px;">Vận<br>dụng</th>
        <th rowspan="2" style="width: 26px;">Biết</th>
        <th rowspan="2" style="width: 26px;">Hiểu</th>
        <th rowspan="2" style="width: 30px;">Vận<br>dụng</th>
      </tr>
      <tr>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
      </tr>
    </thead>
    <tbody>
      ${rows
        .map((row) => {
          let mergedPrefix = '';
          if (!renderedMatrixTopics.has(row.topicName)) {
            renderedMatrixTopics.add(row.topicName);
            const count = topicMap.get(row.topicName) || 1;
            mergedPrefix = `
              <td rowspan="${count}">${row.tt}</td>
              <td rowspan="${count}" class="font-bold text-center" style="font-size: 9.5pt; text-transform: uppercase;">${row.topicName}</td>
            `;
          }

          return `<tr>
            ${mergedPrefix}
            <td class="text-center" style="font-size: 9.5pt;">${row.unitName}</td>
            <td>${row.mc.knowledge || ''}</td>
            <td>${row.mc.comprehension || ''}</td>
            <td>${row.mc.application || ''}</td>
            <td>${row.tf.knowledge || ''}</td>
            <td>${row.tf.comprehension || ''}</td>
            <td>${row.tf.application || ''}</td>
            <td>${row.shortAnswer.knowledge || ''}</td>
            <td>${row.shortAnswer.comprehension || ''}</td>
            <td>${row.shortAnswer.application || ''}</td>
            <td>${row.essay.knowledge || ''}</td>
            <td>${row.essay.comprehension || ''}</td>
            <td>${row.essay.application || ''}</td>
            <td>${row.totalByLevel.knowledge || ''}</td>
            <td>${row.totalByLevel.comprehension || ''}</td>
            <td>${row.totalByLevel.application || ''}</td>
            <td>${row.percentage}%<br>(${formatDecimalVi(row.totalPoints, 1)} điểm)</td>
          </tr>`;
        })
        .join('\n')}

      <tr>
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

      <tr>
        <td colspan="3">Tổng số điểm</td>
        <td colspan="3">${formatDecimalVi(totals.mc.points, 1)}</td>
        <td colspan="3">${formatDecimalVi(totals.tf.points, 1)}</td>
        <td colspan="3">0</td>
        <td colspan="3">${totals.essay.points > 0 ? formatDecimalVi(totals.essay.points, 1) : '0'}</td>
        <td>${formatDecimalVi(totals.totalPointsByLevel.knowledge, 1)}</td>
        <td>${formatDecimalVi(totals.totalPointsByLevel.comprehension, 1)}</td>
        <td>${formatDecimalVi(totals.totalPointsByLevel.application, 1)}</td>
        <td>${formatDecimalVi(totals.totalPointsByLevel.total, 0)}</td>
      </tr>

      <tr>
        <td colspan="3">Tỉ lệ %</td>
        <td colspan="3">${Math.round((totals.mc.points / totalPointsDenom) * 100)}</td>
        <td colspan="3">${Math.round((totals.tf.points / totalPointsDenom) * 100)}</td>
        <td colspan="3">0</td>
        <td colspan="3">${Math.round((totals.essay.points / totalPointsDenom) * 100)}</td>
        <td>${totals.percentageByLevel.knowledge}</td>
        <td>${totals.percentageByLevel.comprehension}</td>
        <td>${totals.percentageByLevel.application}</td>
        <td>${totals.percentageByLevel.total}</td>
      </tr>
    </tbody>
  </table>

  <!-- ==================== BẢNG 2: BẢNG ĐẶC TẢ ĐỀ KIỂM TRA ==================== -->
  <div class="page-break"></div>

  <table class="header-table" style="margin-top: 6px;">
    <tr>
      <td style="width: 100%;">
        <div class="exam-main-title">${specTitle}</div>
        <div class="exam-sub-title">${subjectGrade}</div>
        <div class="exam-sub-title">${schoolYear}</div>
      </td>
    </tr>
  </table>

  <table class="matrix-table" style="font-size: 9.5pt;">
    <thead>
      <tr>
        <th rowspan="4" style="width: 26px;">TT</th>
        <th rowspan="4" style="width: 90px;">Chủ đề/<br>Chương</th>
        <th rowspan="4" style="width: 112px;">Nội dung/<br>đơn vị kiến thức</th>
        <th rowspan="4" style="width: 255px;">Yêu cầu cần đạt</th>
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
        <th rowspan="2" style="width: 30px;">Biết</th>
        <th rowspan="2" style="width: 30px;">Hiểu</th>
        <th rowspan="2" style="width: 32px;">Vận<br>dụng</th>
      </tr>
      <tr>
        <th style="width: 28px;">Biết</th>
        <th style="width: 28px;">Hiểu</th>
        <th style="width: 32px;">Vận<br>dụng</th>
        <th style="width: 28px;">Biết</th>
        <th style="width: 28px;">Hiểu</th>
        <th style="width: 32px;">Vận<br>dụng</th>
        <th style="width: 24px;">Biết</th>
        <th style="width: 24px;">Hiểu</th>
        <th style="width: 28px;">Vận<br>dụng</th>
      </tr>
    </thead>
    <tbody>
      ${rows
        .map((row) => {
          let mergedPrefix = '';
          if (!renderedSpecTopics.has(row.topicName)) {
            renderedSpecTopics.add(row.topicName);
            const count = topicMap.get(row.topicName) || 1;
            mergedPrefix = `
              <td rowspan="${count}">${row.tt}</td>
              <td rowspan="${count}" class="font-bold text-center" style="font-size: 9pt; text-transform: uppercase;">${row.topicName}</td>
            `;
          }

          const labelMC_K = formatQuestionSpecLabel('mc', row.mc.qIndicesKnowledge, 'knowledge', row.mcCompetency);
          const labelMC_C = formatQuestionSpecLabel('mc', row.mc.qIndicesComprehension, 'comprehension', row.mcCompetency);
          const labelMC_A = formatQuestionSpecLabel('mc', row.mc.qIndicesApplication, 'application', row.mcCompetency);

          const labelTF_K = formatQuestionSpecLabel('tf', row.tf.labelsKnowledge, 'knowledge', row.tfCompetency);
          const labelTF_C = formatQuestionSpecLabel('tf', row.tf.labelsComprehension, 'comprehension', row.tfCompetency);
          const labelTF_A = formatQuestionSpecLabel('tf', row.tf.labelsApplication, 'application', row.tfCompetency);

          const labelES_K = formatQuestionSpecLabel('essay', row.essay.qIndicesKnowledge, 'knowledge', row.esCompetency);
          const labelES_C = formatQuestionSpecLabel('essay', row.essay.qIndicesComprehension, 'comprehension', row.esCompetency);
          const labelES_A = formatQuestionSpecLabel('essay', row.essay.qIndicesApplication, 'application', row.esCompetency);

          return `<tr>
            ${mergedPrefix}
            <td class="text-center" style="font-size: 9pt;">${row.unitName}</td>
            <td class="text-left" style="font-size: 9pt; vertical-align: top;">
              ${
                row.outcomes.knowledge.length > 0
                  ? `<div class="level-heading">Nhận biết</div>${row.outcomes.knowledge
                      .map((o) => `<div class="outcome-item">– ${o}</div>`)
                      .join('')}`
                  : ''
              }
              ${
                row.outcomes.comprehension.length > 0
                  ? `<div class="level-heading">Thông hiểu</div>${row.outcomes.comprehension
                      .map((o) => `<div class="outcome-item">– ${o}</div>`)
                      .join('')}`
                  : ''
              }
              ${
                row.outcomes.application.length > 0
                  ? `<div class="level-heading">Vận dụng</div>${row.outcomes.application
                      .map((o) => `<div class="outcome-item">– ${o}</div>`)
                      .join('')}`
                  : ''
              }
            </td>
            <td class="spec-code">${labelMC_K}</td>
            <td class="spec-code">${labelMC_C}</td>
            <td class="spec-code">${labelMC_A}</td>
            <td class="spec-code">${labelTF_K}</td>
            <td class="spec-code">${labelTF_C}</td>
            <td class="spec-code">${labelTF_A}</td>
            <td class="spec-code"></td>
            <td class="spec-code"></td>
            <td class="spec-code"></td>
            <td class="spec-code">${labelES_K}</td>
            <td class="spec-code">${labelES_C}</td>
            <td class="spec-code">${labelES_A}</td>
          </tr>`;
        })
        .join('\n')}

      <tr>
        <td colspan="4">Tổng số câu và ý</td>
        <td>${totals.mc.knowledge}</td>
        <td>${totals.mc.comprehension}</td>
        <td>${totals.mc.application}</td>
        <td>${totals.tf.knowledge}</td>
        <td>${totals.tf.comprehension}</td>
        <td>${totals.tf.application}</td>
        <td></td>
        <td></td>
        <td></td>
        <td>${totals.essay.knowledge}</td>
        <td>${totals.essay.comprehension}</td>
        <td>${totals.essay.application}</td>
      </tr>

      <tr>
        <td colspan="4">Tổng số điểm</td>
        <td colspan="3">${formatDecimalVi(totals.mc.points, 1)}</td>
        <td colspan="3">${formatDecimalVi(totals.tf.points, 1)}</td>
        <td colspan="3">0</td>
        <td colspan="3">${totals.essay.points > 0 ? formatDecimalVi(totals.essay.points, 1) : '0'}</td>
      </tr>

      <tr>
        <td colspan="4">Tỉ lệ %</td>
        <td colspan="3">${Math.round((totals.mc.points / totalPointsDenom) * 100)}</td>
        <td colspan="3">${Math.round((totals.tf.points / totalPointsDenom) * 100)}</td>
        <td colspan="3">0</td>
        <td colspan="3">${Math.round((totals.essay.points / totalPointsDenom) * 100)}</td>
      </tr>
    </tbody>
  </table>

  <table class="signature-table">
    <tr>
      <td style="width: 50%;">
        <div style="margin-top: 18px; font-weight: bold; text-transform: uppercase;">${leadTitle}</div>
        <div class="signature-space"></div>
        ${leadName ? `<div class="font-bold">${leadName}</div>` : ''}
      </td>
      <td style="width: 50%;">
        <div style="font-style: italic; margin-bottom: 2px;">${locationAndDate}</div>
        <div style="font-weight: bold; text-transform: uppercase;">${examinerTitle}</div>
        <div class="signature-space"></div>
        ${examinerName ? `<div class="font-bold">${examinerName}</div>` : ''}
      </td>
    </tr>
  </table>

</body>
</html>`;
}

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
