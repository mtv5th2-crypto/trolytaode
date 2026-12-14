import { Test } from '../types';
import { TeacherExamVariant, cleanOptionText, normalizeMathText } from './examShuffle';
import {
  getExamOfficialMeta,
  computeExamSectionPoints,
  formatPointsVi,
  getOptionLayoutColumns,
} from './examFormatHelpers';
import {
  parseCodeSegments,
  renderCodeToSvgDataUri,
  renderDualCodeTableToSvgDataUri,
  getCodeLanguageLabel,
} from './codeImageRenderer';

function escapeHtml(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPlainSegmentHtml(segment: string): string {
  return escapeHtml(segment)
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(?!\s)([^*\n]+?)(?<!\s)\*/g, '<em>$1</em>')
    .replace(/`([^`\n]+?)`/g, '$1')
    .replace(/\r?\n/g, '<br/>');
}

function formatPlainTextWithMathForPrint(text: string): string {
  if (!text.includes('$') && !text.includes('\\')) {
    return formatPlainSegmentHtml(text);
  }

  // Tách các đoạn văn bản thường và công thức $...$
  const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
  return parts.map(part => {
    if (!part.startsWith('$')) {
      return formatPlainSegmentHtml(part);
    }
    let math = part.replace(/^\${1,2}|\${1,2}$/g, '').trim();
    math = math
      .replace(/\\mathbb\{R\}/g, 'ℝ')
      .replace(/\\mathbb\{N\}/g, 'ℕ')
      .replace(/\\mathbb\{Z\}/g, 'ℤ')
      .replace(/\\mathbb\{Q\}/g, 'ℚ')
      .replace(/\\mathbb\{C\}/g, 'ℂ')
      .replace(/\\le(?:q)?(?![a-zA-Z])/g, '≤')
      .replace(/\\ge(?:q)?(?![a-zA-Z])/g, '≥')
      .replace(/\\ne(?:q)?(?![a-zA-Z])/g, '≠')
      .replace(/\\pm(?![a-zA-Z])/g, '±')
      .replace(/\\times(?![a-zA-Z])/g, '×')
      .replace(/\\cdot(?![a-zA-Z])/g, '·')
      .replace(/\\div(?![a-zA-Z])/g, '÷')
      .replace(/\\in(?![a-zA-Z])/g, '∈')
      .replace(/\\notin(?![a-zA-Z])/g, '∉')
      .replace(/\\subset(?![a-zA-Z])/g, '⊂')
      .replace(/\\cap(?![a-zA-Z])/g, '∩')
      .replace(/\\cup(?![a-zA-Z])/g, '∪')
      .replace(/\\emptyset(?![a-zA-Z])/g, '∅')
      .replace(/\\infty(?![a-zA-Z])/g, '∞')
      .replace(/\\alpha(?![a-zA-Z])/g, 'α')
      .replace(/\\beta(?![a-zA-Z])/g, 'β')
      .replace(/\\Delta(?![a-zA-Z])/g, 'Δ')
      .replace(/\\pi(?![a-zA-Z])/g, 'π')
      .replace(/\\to(?![a-zA-Z])/g, '→')
      .replace(/\\Rightarrow(?![a-zA-Z])/g, '⇒')
      .replace(/\\Leftrightarrow(?![a-zA-Z])/g, '⇔')
      .replace(/\\int(?![a-zA-Z])/g, '∫')
      .replace(/\\sum(?![a-zA-Z])/g, '∑')
      .replace(/\\left|\\right/g, '');

    const escaped = escapeHtml(math)
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span style="display:inline-flex; flex-direction:column; vertical-align:middle; text-align:center; font-size:0.85em; line-height:1.1; margin:0 2px;"><span style="border-bottom:1px solid #000; padding:0 2px;">$1</span><span style="padding:0 2px;">$2</span></span>')
      .replace(/\\sqrt\{([^{}]+)\}/g, '√<span style="border-top:1px solid #000; padding:0 2px;">$1</span>')
      .replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>')
      .replace(/\^([0-9a-zA-Z\+\-]+)/g, '<sup>$1</sup>')
      .replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>')
      .replace(/_([0-9a-zA-Z\+\-]+)/g, '<sub>$1</sub>');

    return `<span style="font-family:'Cambria Math','Times New Roman',serif; font-style:italic; padding:0 1px;">${escaped}</span>`;
  }).join('');
}

export function formatMathForPrintHtml(str: any, isAnswerOption = false): string {
  if (str === null || str === undefined) return '';
  const text = String(str);

  const segments = parseCodeSegments(text, { isAnswerOption });
  if (!segments.some(s => s.type === 'code' || s.type === 'dual-code')) {
    return formatPlainTextWithMathForPrint(text);
  }

  return segments.map(seg => {
    if (seg.type === 'dual-code' && seg.leftCode && seg.leftLanguage && seg.rightCode && seg.rightLanguage) {
      const uri = renderDualCodeTableToSvgDataUri(
        seg.leftCode,
        seg.leftLanguage,
        seg.rightCode,
        seg.rightLanguage
      );
      const label = escapeHtml(`${getCodeLanguageLabel(seg.leftLanguage)} / ${getCodeLanguageLabel(seg.rightLanguage)}`);
      return `<div style="margin:6px 0;"><img src="${uri}" alt="Bảng đoạn mã ${label}" style="display:block; max-width:100%; height:auto;" /></div>`;
    }
    if (seg.type === 'code' && seg.language) {
      const uri = renderCodeToSvgDataUri(seg.content, seg.language, { compact: seg.inline });
      const label = escapeHtml(getCodeLanguageLabel(seg.language));
      if (seg.inline) {
        return `<img src="${uri}" alt="Đoạn mã ${label}" style="display:inline-block; vertical-align:middle; max-width:100%; height:auto; margin:2px 2px;" />`;
      }
      return `<div style="margin:6px 0;"><img src="${uri}" alt="Đoạn mã ${label}" style="display:block; max-width:100%; height:auto;" /></div>`;
    }
    return formatPlainTextWithMathForPrint(seg.content);
  }).join('');
}

function openPrintWindow(htmlContent: string) {
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    try {
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 350);
      return;
    } catch (e) {
      console.warn('Direct print window write failed, falling back to iframe', e);
    }
  }

  // Fallback for iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(htmlContent);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch (_) {}
      }, 1000);
    }, 400);
  } else {
    window.print();
  }
}

/**
 * Tạo khung HTML chuẩn 4 trang A4 cho 1 đề thi (theo mẫu đề thi chính thức THPT đính kèm)
 */
export function buildOfficialExamPrintHtml(
  test: Test,
  options?: { schoolName?: string; variantCode?: string }
): string {
  const meta = getExamOfficialMeta(test, {
    schoolName: options?.schoolName,
    variantCode: options?.variantCode,
  });

  const mcCount = test.multipleChoiceQuestions?.length || 0;
  const tfCount = test.trueFalseQuestions?.length || 0;
  const essayCount = test.essayQuestions?.length || 0;
  const pts = computeExamSectionPoints(mcCount, tfCount, essayCount);
  const romanNumerals = ['I', 'II', 'III', 'IV', 'V'];
  let sectionCounter = 0;

  let mcHtml = '';
  if (mcCount > 0) {
    mcHtml = `
      <div class="section-title">${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN (${formatPointsVi(pts.mc)} điểm)</div>
      <div class="section-instruction">Thí sinh trả lời từ Câu 1 đến Câu ${mcCount}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.</div>
      <div class="questions-list">
        ${test.multipleChoiceQuestions.map((q, idx) => {
          const prevQ = idx > 0 ? test.multipleChoiceQuestions[idx - 1] : null;
          const isNewGroup = idx === 0 ||
            Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
            Boolean(q.groupId && q.groupId !== prevQ?.groupId);

          let passageBlock = '';
          if (isNewGroup && (q.passageText || q.passageInstruction)) {
            let groupLen = 1;
            while (
              idx + groupLen < test.multipleChoiceQuestions.length &&
              ((test.multipleChoiceQuestions[idx + groupLen].passageText && test.multipleChoiceQuestions[idx + groupLen].passageText === q.passageText) ||
               (test.multipleChoiceQuestions[idx + groupLen].groupId && test.multipleChoiceQuestions[idx + groupLen].groupId === q.groupId))
            ) {
              groupLen++;
            }
            const startQ = idx + 1;
            const endQ = idx + groupLen;

            let displayInstruction = q.passageInstruction || '';
            if (displayInstruction) {
              displayInstruction = displayInstruction
                .replace(/from\s+\d+\s+to\s+\d+/i, `from ${startQ} to ${endQ}`)
                .replace(/questions?\s+\d+\s*(?:to|-)\s*\d+/i, `questions ${startQ} to ${endQ}`)
                .replace(/từ\s+câu\s+\d+\s+đến\s+(?:câu\s+)?\d+/i, `từ câu ${startQ} đến câu ${endQ}`);
            }

            passageBlock = `
              <div class="passage-box">
                ${displayInstruction ? `<div class="passage-instruction">${escapeHtml(displayInstruction)}</div>` : ''}
                ${q.passageTitle ? `<div class="passage-title">${escapeHtml(q.passageTitle)}</div>` : ''}
                ${q.passageText ? `<div class="passage-text">${escapeHtml(q.passageText)}</div>` : ''}
              </div>
            `;
          }

          const stemImgHtml = q.imageUrl
            ? `<div class="q-img"><img src="${q.imageUrl}" style="max-height: 150px; max-width: 100%; object-fit: contain;" alt="Hình câu ${idx + 1}" /></div>`
            : '';

          const cols = getOptionLayoutColumns(q);
          const optionsHtml = (['A', 'B', 'C', 'D'] as const).map(letter => {
            const optImg = q.optionImages?.[letter];
            return `
              <div class="opt">
                <div>${letter}. ${formatMathForPrintHtml(cleanOptionText(q.options[letter]), true)}</div>
                ${optImg ? `<div class="opt-img" style="margin-top: 3px;"><img src="${optImg}" style="max-height: 80px; max-width: 100%; object-fit: contain;" alt="Hình phương án ${letter}" /></div>` : ''}
              </div>
            `;
          }).join('');

          return `
            ${passageBlock}
            <div class="question-item">
              <div class="q-title"><strong>Câu ${idx + 1}:</strong> ${formatMathForPrintHtml(q.question)}</div>
              ${stemImgHtml}
              <div class="options-grid cols-${cols}">
                ${optionsHtml}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  let tfHtml = '';
  if (tfCount > 0) {
    tfHtml = `
      <div class="section-title" style="margin-top: 8px;">${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM ĐÚNG – SAI (${formatPointsVi(pts.tf)} điểm)</div>
      <div class="section-instruction">Thí sinh trả lời từ Câu 1 đến Câu ${tfCount}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.</div>
      <div class="questions-list">
        ${test.trueFalseQuestions.map((q, idx) => `
          <div class="question-item">
            <div class="q-title"><strong>Câu ${idx + 1}:</strong> ${formatMathForPrintHtml(q.scenario)}</div>
            ${q.imageUrl ? `<div class="q-img"><img src="${q.imageUrl}" style="max-height: 150px; max-width: 100%; object-fit: contain;" alt="Hình câu ${idx + 1}" /></div>` : ''}
            <div class="tf-statements">
              ${(q.statements || []).map((s, sIdx) => `
                <div class="tf-line">
                  <span class="tf-char">${String.fromCharCode(97 + sIdx)})</span>
                  <span class="tf-text">${formatMathForPrintHtml(s.statement)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  let essayHtml = '';
  if (essayCount > 0) {
    essayHtml = `
      <div class="section-title" style="margin-top: 8px;">${romanNumerals[sectionCounter++]}. PHẦN TỰ LUẬN (${formatPointsVi(pts.essay)} điểm)</div>
      <div class="section-instruction">Thí sinh trả lời từ Câu 1 đến Câu ${essayCount}.</div>
      <div class="questions-list">
        ${test.essayQuestions.map((q, idx) => `
          <div class="question-item">
            <div class="q-title"><strong>Câu ${idx + 1}:</strong> ${formatMathForPrintHtml(q.question)}</div>
            ${q.imageUrl ? `<div class="q-img"><img src="${q.imageUrl}" style="max-height: 150px; max-width: 100%; object-fit: contain;" alt="Hình câu ${idx + 1}" /></div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  return `
    <div class="exam-page">
      <table class="official-header-table">
        <tr>
          <td class="hdr-left">
            <div class="hdr-dept">${escapeHtml(meta.departmentName)}</div>
            <div class="hdr-school">${escapeHtml(meta.schoolName)}</div>
            <div class="hdr-official-box">${escapeHtml(meta.examTypeLabel)}</div>
            <div class="hdr-pages">${escapeHtml(meta.pageCountLabel)}</div>
          </td>
          <td class="hdr-right">
            <div class="hdr-exam-title">${escapeHtml(meta.examTitleLine)}</div>
            <div class="hdr-subject">${escapeHtml(meta.subjectGradeLine)}</div>
            <div class="hdr-duration">${escapeHtml(meta.durationLine)}</div>
            <div class="hdr-code">MÃ ĐỀ: ${escapeHtml(meta.variantCode)}</div>
          </td>
        </tr>
      </table>

      <div class="student-line">${escapeHtml(meta.studentInfoLine)}</div>

      <div class="exam-body">
        ${mcHtml}
        ${tfHtml}
        ${essayHtml}
      </div>

      <div class="exam-end-block">
        <div class="exam-end-title">--- HẾT ---</div>
        <div class="exam-end-note">(Giám thị không giải thích gì thêm)</div>
        <table class="signature-table">
          <tr>
            <td>
              <div class="sig-role">${escapeHtml(meta.leadTitle)}</div>
              <div class="sig-hint">(Ký, ghi rõ họ tên)</div>
              <div class="sig-space"></div>
              <div class="sig-name">${escapeHtml(meta.leadName)}</div>
            </td>
            <td>
              <div class="sig-role">${escapeHtml(meta.authorTitle)}</div>
              <div class="sig-hint">(Ký, ghi rõ họ tên)</div>
              <div class="sig-space"></div>
              <div class="sig-name">${escapeHtml(meta.authorName)}</div>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

/**
 * Tạo khung HTML cho 1 mã đề thi in ấn chuẩn 4 trang A4
 */
export function buildSingleVariantPrintHtml(variant: TeacherExamVariant, schoolName = 'TRƯỜNG THPT TỊNH BIÊN'): string {
  return buildOfficialExamPrintHtml(variant.test, {
    schoolName,
    variantCode: variant.variantCode,
  });
}

/**
 * In 1 mã đề thi cho học sinh
 */
export function printShuffledExamVariant(variant: TeacherExamVariant, schoolName?: string) {
  const bodyHtml = buildSingleVariantPrintHtml(variant, schoolName);
  const fullHtml = getFullPrintDocument(bodyHtml, `Đề thi - Mã đề ${variant.variantCode}`, variant.variantCode);
  openPrintWindow(fullHtml);
}

/**
 * In đề thi gốc chuẩn 4 trang A4
 */
export function printOfficialMasterExam(test: Test, schoolName?: string) {
  const meta = getExamOfficialMeta(test, { schoolName });
  const bodyHtml = buildOfficialExamPrintHtml(test, { schoolName, variantCode: meta.variantCode });
  const fullHtml = getFullPrintDocument(bodyHtml, `${test.title || 'Đề kiểm tra'} - Mã đề ${meta.variantCode}`, meta.variantCode);
  openPrintWindow(fullHtml);
}

/**
 * In trọn bộ tất cả các mã đề thi đã trộn (mỗi mã đề ngắt trang A4 tự động)
 */
export function printAllShuffledVariants(variants: TeacherExamVariant[], schoolName?: string) {
  const pagesHtml = variants.map(v => buildSingleVariantPrintHtml(v, schoolName)).join('<div class="page-break"></div>');
  const fullHtml = getFullPrintDocument(pagesHtml, `Trọn bộ ${variants.length} Mã đề thi`);
  openPrintWindow(fullHtml);
}

/**
 * In Bảng ma trận đáp án tổng hợp của các mã đề (dành cho giáo viên chấm bài)
 */
export function printAnswerKeyMatrix(variants: TeacherExamVariant[], masterTitle = 'ĐỀ KIỂM TRA ĐỊNH KỲ') {
  if (variants.length === 0) return;
  const firstVariant = variants[0];
  const mcCount = firstVariant.test.multipleChoiceQuestions?.length || 0;
  const tfCount = firstVariant.test.trueFalseQuestions?.length || 0;

  // 1. Hàng cho PHIẾU ĐÁP ÁN CHẤM THI NHANH (Theo thứ tự câu 1..N của học sinh)
  let gradingRowsHtml = '';
  for (let i = 0; i < mcCount; i++) {
    const qNum = i + 1;
    const variantAnswers = variants.map(v => {
      const q = v.test.multipleChoiceQuestions[i];
      return `<td class="text-center bold-ans">${escapeHtml(q?.answer || '-')}</td>`;
    }).join('');

    gradingRowsHtml += `
      <tr>
        <td class="text-center font-bold">Câu ${qNum}</td>
        ${variantAnswers}
      </tr>
    `;
  }

  // 2. Hàng cho BẢNG ĐỐI CHIẾU CÂU HỎI THEO ĐỀ GỐC (Chứng nhận đồng nhất tuyệt đối 100%)
  let masterRowsHtml = '';
  for (let origIdx = 0; origIdx < mcCount; origIdx++) {
    const masterQNum = origIdx + 1;
    // Tìm thông tin câu hỏi gốc từ variant đầu tiên có mapping
    const sampleMapping = firstVariant.mcMappings.find(m => m.originalIndex === origIdx) || firstVariant.mcMappings[origIdx];
    const origQText = sampleMapping?.questionText || '';
    const cleanExcerpt = origQText.length > 80 ? origQText.slice(0, 80) + '...' : origQText;
    const correctOptText = sampleMapping?.correctOptionText || '';

    const cleanTarget = cleanOptionText(correctOptText).trim().toLowerCase();
    const mathTarget = normalizeMathText(cleanTarget);
    let isRowConsistent = Boolean(sampleMapping);

    const variantPlacements = variants.map(v => {
      const m = v.mcMappings.find(map => map.originalIndex === origIdx);
      if (m) {
        const placedQ = v.test.multipleChoiceQuestions[m.newIndex];
        const placedText = placedQ ? cleanOptionText(placedQ.options[m.newAnswerLetter] || '').trim().toLowerCase() : cleanOptionText(m.correctOptionText || '').trim().toLowerCase();
        const textMatch = placedText === cleanTarget || (mathTarget !== '' && normalizeMathText(placedText) === mathTarget);
        if (!placedQ || !textMatch) {
          isRowConsistent = false;
        }
        return `<td class="text-center"><span style="font-size:11px; color:#475569;">Câu ${m.newIndex + 1}:</span> <strong style="color:#1e40af; font-size:13px;">${escapeHtml(m.newAnswerLetter)}</strong></td>`;
      }
      isRowConsistent = false;
      return `<td class="text-center">-</td>`;
    }).join('');

    masterRowsHtml += `
      <tr>
        <td class="text-center font-bold" style="background:#f8fafc;">Câu ${masterQNum}</td>
        <td class="text-left">
          <div style="font-weight:600; color:#0f172a;">${escapeHtml(cleanExcerpt)}</div>
          <div style="font-size:11px; color:#047857; font-weight:bold; margin-top:3px;">
            ✓ ${escapeHtml(cleanOptionText(correctOptText))}
          </div>
        </td>
        ${variantPlacements}
        <td class="text-center" style="color:${isRowConsistent ? '#047857' : '#be123c'}; font-weight:bold; font-size:11px;">${isRowConsistent ? '100% Khớp' : 'Kiểm tra'}</td>
      </tr>
    `;
  }

  let tfRowsHtml = '';
  for (let t = 0; t < tfCount; t++) {
    const qNum = t + 1;
    const variantAnswers = variants.map(v => {
      const q = v.test.trueFalseQuestions[t];
      if (!q || !q.statements) return `<td>-</td>`;
      const answersStr = q.statements.map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join('; ');
      return `<td class="text-center" style="font-size: 11px;">${answersStr}</td>`;
    }).join('');

    tfRowsHtml += `
      <tr>
        <td class="text-center font-bold">Câu ${qNum}</td>
        ${variantAnswers}
      </tr>
    `;
  }

  // Dải đáp án nhanh cho từng mã đề
  const quickStripsHtml = variants.map(v => {
    const code = v.variantCode;
    const ansList = v.test.multipleChoiceQuestions.map((q, idx) => `<b>${idx + 1}</b>:${q.answer}`).join(' &nbsp; ');
    const tfList = (v.test.trueFalseQuestions || [])
      .map((q, idx) => `<b>Đ/S ${idx + 1}</b> (${(q.statements || []).map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join(' ')})`)
      .join(' &nbsp; ');
    return `
      <div style="margin-bottom: 8px; padding: 6px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px;">
        <div><strong style="color: #4338ca;">Mã đề ${escapeHtml(code)}:</strong> &nbsp; ${ansList}</div>
        ${tfList ? `<div style="margin-top: 3px; color: #0369a1;"><strong>Đúng/Sai:</strong> &nbsp; ${tfList}</div>` : ''}
      </div>
    `;
  }).join('');

  const matrixHtml = `
    <div class="exam-page">
      <div style="text-align: center; margin-bottom: 18px;">
        <h2 style="font-size: 18px; margin: 0 0 6px 0; text-transform: uppercase;">BẢNG ĐÁP ÁN VÀ MA TRẬN ĐỐI CHIẾU CÁC MÃ ĐỀ</h2>
        <div style="font-size: 13px; font-weight: bold; color: #1e293b;">${escapeHtml(masterTitle)}</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Tổng số mã đề: <strong>${variants.length}</strong> (${variants.map(v => v.variantCode).join(', ')}) • Cam kết sự nhất quán giữa câu hỏi và đáp án chính xác 100%</div>
      </div>

      <div style="margin-bottom: 20px;">
        <div class="section-title">PHẦN I: BẢNG ĐỐI CHIẾU CÂU HỎI THEO ĐỀ GỐC (BẢO ĐẢM NHẤT QUÁN 100%)</div>
        <p style="font-size: 11px; color: #475569; margin: -4px 0 10px 0; font-style: italic;">
          * Mỗi hàng là 1 câu hỏi gốc. Đối chiếu vị trí (Câu X) và chữ cái đáp án trong từng mã đề. Mọi mã đề đều có cùng một nội dung phương án đúng chuẩn.
        </p>
        <table class="matrix-table">
          <thead>
            <tr>
              <th style="width: 70px;">Câu gốc</th>
              <th>Nội dung câu hỏi gốc & Phương án đúng chuẩn</th>
              ${variants.map(v => `<th style="width: 95px;">Mã đề ${escapeHtml(v.variantCode)}</th>`).join('')}
              <th style="width: 80px;">Xác thực</th>
            </tr>
          </thead>
          <tbody>
            ${masterRowsHtml}
          </tbody>
        </table>
      </div>

      <div class="page-break"></div>

      <div style="margin-top: 15px; margin-bottom: 20px;">
        <div class="section-title">PHẦN II: PHIẾU ĐÁP ÁN CHẤM THI NHANH (THEO THỨ TỰ BÀI LÀM)</div>
        <p style="font-size: 11px; color: #475569; margin: -4px 0 10px 0; font-style: italic;">
          * Thầy/cô sử dụng bảng này để đặt cạnh bài thi của học sinh để chấm bài nhanh theo câu 1 đến ${mcCount}.
        </p>
        <table class="matrix-table" style="max-width: 600px; margin: 0 auto;">
          <thead>
            <tr>
              <th style="width: 90px;">Câu số</th>
              ${variants.map(v => `<th>Mã đề ${escapeHtml(v.variantCode)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${gradingRowsHtml}
          </tbody>
        </table>

        <div style="margin-top: 18px;">
          <div style="font-size: 12px; font-weight: bold; color: #1e293b; margin-bottom: 6px;">Dải đáp án chấm thi nhanh theo từng mã đề:</div>
          ${quickStripsHtml}
        </div>
      </div>

      ${tfCount > 0 ? `
        <div class="section-title" style="margin-top: 25px;">PHẦN III: ĐÁP ÁN TRẮC NGHIỆM ĐÚNG / SAI (${tfCount} CÂU)</div>
        <table class="matrix-table">
          <thead>
            <tr>
              <th style="width: 80px;">Câu hỏi</th>
              ${variants.map(v => `<th>Mã đề ${escapeHtml(v.variantCode)} (a, b, c, d)</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${tfRowsHtml}
          </tbody>
        </table>
      ` : ''}

      <div style="margin-top: 30px; font-size: 12px; font-style: italic; color: #475569; text-align: right;">
        In ngày: ${new Date().toLocaleDateString('vi-VN')} • Hệ thống Trợ lý Tạo đề & Trộn đề AI GDPT 2018
      </div>
    </div>
  `;

  const fullHtml = getFullPrintDocument(matrixHtml, 'Bảng đáp án và ma trận đối chiếu các mã đề');
  openPrintWindow(fullHtml);
}

function getFullPrintDocument(contentHtml: string, pageTitle: string, footerCode?: string): string {
  const footerRules = footerCode
    ? `
      @bottom-left {
        content: "Mã đề ${escapeHtml(footerCode)}";
        font-family: 'Times New Roman', Times, serif;
        font-size: 10.5pt;
        border-top: 1px solid #000;
        padding-top: 4px;
        vertical-align: top;
      }
      @bottom-right {
        content: "Trang " counter(page) "/" counter(pages);
        font-family: 'Times New Roman', Times, serif;
        font-size: 10.5pt;
        border-top: 1px solid #000;
        padding-top: 4px;
        vertical-align: top;
      }
    `
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(pageTitle)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm 15mm 14mm;
      ${footerRules}
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Times New Roman', Times, serif;
      color: #000000;
      line-height: 1.24;
      font-size: 11.5pt;
      margin: 0;
      padding: 0;
      background: #fff;
      text-align: justify;
    }
    .exam-page {
      position: relative;
      margin: 0 auto;
      max-width: 780px;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
      height: 0;
      margin: 0;
      padding: 0;
    }
    .official-header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 6px;
    }
    .official-header-table td {
      vertical-align: top;
      text-align: center;
      padding: 0 4px;
    }
    .hdr-left {
      width: 42%;
    }
    .hdr-right {
      width: 58%;
    }
    .hdr-dept {
      font-size: 11pt;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .hdr-school {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .hdr-official-box {
      display: inline-block;
      border: 1px solid #000;
      padding: 1px 10px;
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 2px 0;
      line-height: 1.2;
    }
    .hdr-pages {
      font-size: 11pt;
      line-height: 1.2;
    }
    .hdr-exam-title {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .hdr-subject {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
      line-height: 1.2;
      margin-top: 1px;
    }
    .hdr-duration {
      font-size: 10.5pt;
      font-style: italic;
      line-height: 1.2;
      margin-top: 1px;
    }
    .hdr-code {
      font-size: 11pt;
      font-weight: bold;
      text-transform: uppercase;
      line-height: 1.2;
      margin-top: 1px;
    }
    .student-line {
      font-size: 11pt;
      margin: 6px 0 4px 0;
      text-align: left;
    }
    .section-title {
      font-weight: bold;
      font-size: 11.5pt;
      margin-top: 4px;
      margin-bottom: 1px;
      text-transform: uppercase;
      text-align: left;
    }
    .section-instruction {
      font-style: italic;
      font-size: 11.5pt;
      margin-bottom: 4px;
      text-align: left;
    }
    .passage-box {
      margin: 6px 0;
      padding: 6px 10px;
      border: 1px solid #475569;
      font-size: 11pt;
    }
    .passage-instruction {
      font-style: italic;
      font-weight: bold;
      margin-bottom: 4px;
    }
    .passage-title {
      text-align: center;
      font-weight: bold;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .passage-text {
      white-space: pre-line;
      text-align: justify;
    }
    .question-item {
      margin-bottom: 3px;
      page-break-inside: avoid;
      break-inside: avoid;
      text-align: justify;
    }
    .q-title {
      font-size: 11.5pt;
      margin-bottom: 1px;
      text-align: justify;
      text-justify: inter-word;
    }
    .q-img {
      margin: 3px 0 3px 16px;
      text-align: left;
    }
    .options-grid {
      display: grid;
      gap: 1px 10px;
      padding-left: 16px;
    }
    .options-grid.cols-4 {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .options-grid.cols-2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .options-grid.cols-1 {
      grid-template-columns: 1fr;
    }
    .opt {
      font-size: 11.5pt;
      text-align: justify;
      text-justify: inter-word;
    }
    .tf-statements {
      padding-left: 18px;
    }
    .tf-line {
      display: flex;
      align-items: baseline;
      margin-bottom: 1px;
      font-size: 11.5pt;
    }
    .tf-char {
      width: 22px;
      flex-shrink: 0;
    }
    .tf-text {
      flex: 1;
      text-align: justify;
    }
    .exam-end-block {
      margin-top: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
      text-align: center;
    }
    .exam-end-title {
      font-weight: bold;
      font-size: 11.5pt;
    }
    .exam-end-note {
      font-style: italic;
      font-size: 11.5pt;
      margin-bottom: 8px;
    }
    .signature-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
    }
    .signature-table td {
      width: 50%;
      text-align: center;
      vertical-align: top;
      font-size: 11.5pt;
    }
    .sig-role {
      font-weight: bold;
    }
    .sig-hint {
      font-style: italic;
    }
    .sig-space {
      height: 52px;
    }
    .sig-name {
      font-weight: bold;
    }
    /* Matrix Table */
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 11pt;
    }
    .matrix-table th, .matrix-table td {
      border: 1px solid #334155;
      padding: 6px 8px;
    }
    .matrix-table th {
      background-color: #f1f5f9;
      font-weight: bold;
      text-align: center;
    }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .bold-ans {
      font-weight: 900;
      font-size: 13pt;
      color: #1e3a8a;
    }
    .text-muted {
      color: #475569;
      font-size: 10pt;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
      .exam-page {
        max-width: none;
      }
    }
  </style>
</head>
<body>
  ${contentHtml}
</body>
</html>`;
}
