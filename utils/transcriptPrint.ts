import { ExamSubmission, PublishedExam } from '../types';
import { formatTeacherSubjectName } from './pdfEvidenceExport';
import { formatMathForPrintHtml } from './shuffledExamPrint';

function escapeHtml(str: string | number | boolean | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Tạo nội dung HTML hoàn chỉnh cho bản điểm học sinh:
 * 1. Đã xoá toàn bộ phần ký tên của giáo viên và học sinh theo yêu cầu.
 * 2. Đầy đủ nội dung đề kiểm tra kèm theo phương án mà học sinh đã chọn cho từng câu hỏi.
 */
export function generateStudentTranscriptHtml(
  sub: ExamSubmission,
  options?: {
    examTitleFallback?: string;
    fallbackExam?: PublishedExam;
  }
): string {
  const result = sub.result;
  const isManualExam = Boolean(result?.isManualUpload || options?.fallbackExam?.test?.isManualUpload);
  const examTitle = sub.examTitle || options?.examTitleFallback || 'Bài kiểm tra trực tuyến GDPT 2018';
  const submittedDate = new Date(sub.submittedAt).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const printDate = new Date().toLocaleString('vi-VN');

  // Lấy danh sách câu trắc nghiệm từ mcDetails hoặc từ fallbackExam
  let mcItems = result?.mcDetails || [];
  if (mcItems.length === 0 && options?.fallbackExam?.test?.multipleChoiceQuestions) {
    mcItems = options.fallbackExam.test.multipleChoiceQuestions.map((q: any, idx: number) => {
      const studentChoice = sub.answers?.mc?.[idx];
      const correctChoice = q.answer;
      const isCorrect = !!studentChoice && studentChoice === correctChoice;
      return {
        questionIndex: idx,
        questionText: q.question,
        options: q.options || {},
        studentChoice,
        correctChoice,
        isCorrect,
        score: isCorrect ? 1 : 0,
        explanation: q.explanation,
        textbookPage: q.textbookPage,
      };
    });
  }

  // Lấy danh sách câu Đúng/Sai từ tfDetails hoặc fallbackExam
  let tfItems = result?.tfDetails || [];
  if (tfItems.length === 0 && options?.fallbackExam?.test?.trueFalseQuestions) {
    tfItems = options.fallbackExam.test.trueFalseQuestions.map((q: any, qIdx: number) => {
      const statements = (q.statements || []).map((st: any, sIdx: number) => {
        const studentChoice = sub.answers?.tf?.[qIdx]?.[sIdx];
        const correctChoice = st.answer ?? false;
        const isCorrect = studentChoice !== undefined && studentChoice === correctChoice;
        return {
          statementIndex: sIdx,
          statementText: st.statement,
          studentChoice,
          correctChoice,
          isCorrect,
          explanation: st.explanation,
          textbookPage: st.textbookPage,
        };
      });
      const correctCount = statements.filter((s: any) => s.isCorrect).length;
      let score = 0;
      if (correctCount === 1) score = 0.1;
      else if (correctCount === 2) score = 0.25;
      else if (correctCount === 3) score = 0.5;
      else if (correctCount >= 4) score = 1.0;

      return {
        questionIndex: qIdx,
        scenario: q.scenario,
        statements,
        correctStatementsCount: correctCount,
        totalStatements: statements.length,
        score,
        explanation: q.explanation,
        textbookPage: q.textbookPage,
      };
    });
  }

  // Lấy danh sách câu tự luận từ essayDetails hoặc fallbackExam
  let essayItems = result?.essayDetails || [];
  if (essayItems.length === 0 && options?.fallbackExam?.test?.essayQuestions) {
    essayItems = options.fallbackExam.test.essayQuestions.map((q: any, idx: number) => ({
      questionIndex: idx,
      questionText: q.question,
      studentAnswer: sub.answers?.essay?.[idx] || '',
      suggestedAnswer: q.suggestedAnswer || '',
      score: 0,
    }));
  }

  // Render danh sách câu trắc nghiệm
  let mcHtml = '';
  if (mcItems && mcItems.length > 0) {
    mcHtml = `
      <div class="section-container">
        <div class="section-header">
          <div class="section-title">PHẦN I. CÂU HỎI TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN</div>
          <div class="section-badge">${result?.mcScore?.toFixed(2) ?? '0.00'} / ${result?.mcMaxScore ?? mcItems.length} điểm (Đúng ${result?.mcCorrectCount ?? 0}/${result?.mcTotalCount ?? mcItems.length} câu)</div>
        </div>
        <div class="questions-list">
          ${mcItems.map((item, idx) => {
            const studentChoice = item.studentChoice?.toUpperCase();
            const correctChoice = item.correctChoice?.toUpperCase();
            const hasAnswered = !!studentChoice;
            const isCorrect = item.isCorrect;

            const optionKeys: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
            const optionsHtml = optionKeys.map(k => {
              const optText = item.options?.[k] || '';
              if (!optText) return '';
              const isSelectedByStudent = studentChoice === k;
              const isTheCorrectAnswer = correctChoice === k;

              let optionClass = 'option-row';
              let badgeHtml = '';

              if (isSelectedByStudent && isTheCorrectAnswer) {
                optionClass += ' option-student-correct';
                badgeHtml = '<span class="opt-tag tag-student-correct">✓ Học sinh đã chọn (Đúng)</span>';
              } else if (isSelectedByStudent && !isTheCorrectAnswer) {
                optionClass += ' option-student-wrong';
                badgeHtml = '<span class="opt-tag tag-student-wrong">✗ Học sinh đã chọn (Sai)</span>';
              } else if (isTheCorrectAnswer) {
                optionClass += ' option-correct';
                badgeHtml = '<span class="opt-tag tag-correct-key">Đáp án chuẩn</span>';
              }

              return `
                <div class="${optionClass}">
                  <span class="option-key"><strong>${k}.</strong></span>
                  <span class="option-text">${formatMathForPrintHtml(optText, true)}</span>
                  ${badgeHtml}
                </div>
              `;
            }).join('');

            return `
              <div class="question-card">
                <div class="question-heading">
                  <span class="q-num">Câu ${idx + 1}:</span>
                  <span class="q-text">${formatMathForPrintHtml(item.questionText)}</span>
                </div>
                <div class="options-container">
                  ${optionsHtml}
                </div>
                <div class="student-result-summary">
                  <div class="result-row">
                    <strong>Phương án học sinh đã chọn:</strong>
                    ${
                      hasAnswered
                        ? `<span class="student-choice-pill ${isCorrect ? 'choice-correct' : 'choice-wrong'}">${studentChoice} ${isCorrect ? '✓ (Đúng)' : '✗ (Chưa đúng)'}</span>`
                        : `<span class="student-choice-pill choice-unanswered">Chưa trả lời</span>`
                    }
                    <span class="separator">•</span>
                    <strong>Đáp án đúng:</strong> <span class="correct-choice-pill">${correctChoice || 'N/A'}</span>
                    <span class="separator">•</span>
                    <strong>Điểm:</strong> <span>${isCorrect ? '1.0' : '0.0'} đ</span>
                  </div>
                  ${
                    !isManualExam && (item.explanation || item.textbookPage)
                      ? `
                      <div class="explanation-box">
                        <div class="expl-label">📚 Căn cứ Sách giáo khoa Tin học:</div>
                        ${item.textbookPage ? `<div class="expl-page"><strong>Vị trí SGK:</strong> ${escapeHtml(item.textbookPage)}</div>` : ''}
                        ${item.explanation ? `<div class="expl-content"><strong>Nội dung đúng theo SGK:</strong> ${formatMathForPrintHtml(item.explanation)}</div>` : ''}
                      </div>
                      `
                      : ''
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // Render danh sách câu Đúng/Sai
  let tfHtml = '';
  if (tfItems && tfItems.length > 0) {
    const letters = ['a', 'b', 'c', 'd'];
    tfHtml = `
      <div class="section-container">
        <div class="section-header">
          <div class="section-title">PHẦN II. CÂU HỎI TRẮC NGHIỆM ĐÚNG - SAI</div>
          <div class="section-badge">${result?.tfScore?.toFixed(2) ?? '0.00'} / ${result?.tfMaxScore ?? tfItems.length} điểm (Đúng ${result?.tfCorrectCount ?? 0}/${result?.tfTotalCount ?? (tfItems.length * 4)} ý)</div>
        </div>
        <div class="questions-list">
          ${tfItems.map((item, qIdx) => {
            const statementsHtml = (item.statements || []).map((st, sIdx) => {
              const letter = letters[sIdx] || `${sIdx + 1}`;
              const hasAnswered = st.studentChoice !== undefined && st.studentChoice !== null;
              const studentChoiceStr = hasAnswered ? (st.studentChoice ? 'ĐÚNG' : 'SAI') : 'Chưa chọn';
              const correctChoiceStr = st.correctChoice ? 'ĐÚNG' : 'SAI';
              const isCorrect = st.isCorrect;

              return `
                <div class="tf-statement-row ${isCorrect ? 'st-correct' : 'st-wrong'}">
                  <div class="st-content">
                    <strong>${letter})</strong> ${formatMathForPrintHtml(st.statementText)}
                  </div>
                  <div class="st-compare">
                    <span class="st-item">
                      Học sinh chọn: 
                      <strong class="${hasAnswered ? (isCorrect ? 'text-green' : 'text-red') : 'text-gray'}">
                        ${studentChoiceStr}
                      </strong>
                    </span>
                    <span class="st-item">
                      Đáp án: <strong class="text-blue">${correctChoiceStr}</strong>
                    </span>
                    <span class="st-badge ${isCorrect ? 'badge-st-correct' : 'badge-st-wrong'}">
                      ${isCorrect ? '✓ Đúng' : '✗ Sai'}
                    </span>
                  </div>
                  ${
                    !isManualExam && (st.explanation || st.textbookPage)
                      ? `
                      <div class="st-explanation">
                        ${st.textbookPage ? `<em>[${escapeHtml(st.textbookPage)}]</em> ` : ''}
                        ${formatMathForPrintHtml(st.explanation || '')}
                      </div>
                      `
                      : ''
                  }
                </div>
              `;
            }).join('');

            return `
              <div class="question-card">
                <div class="question-heading">
                  <span class="q-num">Câu ${qIdx + 1}:</span>
                  <span class="q-text">${formatMathForPrintHtml(item.scenario)}</span>
                </div>
                <div class="tf-statements-box">
                  ${statementsHtml}
                </div>
                <div class="student-result-summary">
                  <div class="result-row">
                    <strong>Kết quả câu hỏi:</strong>
                    <span>Đúng <strong>${item.correctStatementsCount}/${item.totalStatements}</strong> ý</span>
                    <span class="separator">•</span>
                    <strong>Điểm đạt:</strong> <span class="correct-choice-pill">${item.score?.toFixed(2) ?? '0.00'} đ</span>
                  </div>
                  ${
                    !isManualExam && (item.explanation || item.textbookPage)
                      ? `
                      <div class="explanation-box">
                        <div class="expl-label">📚 Căn cứ Sách giáo khoa Tin học:</div>
                        ${item.textbookPage ? `<div class="expl-page"><strong>Vị trí SGK:</strong> ${escapeHtml(item.textbookPage)}</div>` : ''}
                        ${item.explanation ? `<div class="expl-content"><strong>Nội dung đúng theo SGK:</strong> ${formatMathForPrintHtml(item.explanation)}</div>` : ''}
                      </div>
                      `
                      : ''
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // Render danh sách câu tự luận (nếu có)
  let essayHtml = '';
  if (essayItems && essayItems.length > 0) {
    essayHtml = `
      <div class="section-container">
        <div class="section-header">
          <div class="section-title">PHẦN III. CÂU HỎI TỰ LUẬN</div>
          <div class="section-badge">${result?.essayScore?.toFixed(2) ?? '0.00'} / ${result?.essayMaxScore ?? (essayItems.length * 2)} điểm</div>
        </div>
        <div class="questions-list">
          ${essayItems.map((item, idx) => {
            return `
              <div class="question-card">
                <div class="question-heading">
                  <span class="q-num">Câu ${idx + 1}:</span>
                  <span class="q-text">${formatMathForPrintHtml(item.questionText)}</span>
                </div>
                <div class="essay-answer-box">
                  <div class="essay-answer-title">Bài làm của học sinh:</div>
                  <div class="essay-answer-content">
                    ${item.studentAnswer ? formatMathForPrintHtml(item.studentAnswer) : '<em>(Học sinh không ghi nội dung câu trả lời)</em>'}
                  </div>
                </div>
                ${
                  item.suggestedAnswer
                    ? `
                    <div class="essay-suggested-box">
                      <div class="essay-suggested-title">Hướng dẫn chấm / Đáp án gợi ý:</div>
                      <div class="essay-suggested-content">${formatMathForPrintHtml(item.suggestedAnswer)}</div>
                    </div>
                    `
                    : ''
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="utf-8" />
      <title>Bản điểm chi tiết - ${escapeHtml(sub.studentName)} - Lớp ${escapeHtml(sub.studentClass)}</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          margin: 24px;
          color: #0f172a;
          line-height: 1.5;
          font-size: 13px;
          background-color: #fff;
        }

        /* Header */
        .page-header {
          text-align: center;
          border-bottom: 2.5px solid #0284c7;
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .school-badge {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #0284c7;
          font-weight: 700;
          margin-bottom: 4px;
        }
        .doc-title {
          font-size: 20px;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 4px 0;
          text-transform: uppercase;
        }
        .exam-title-sub {
          font-size: 14px;
          color: #334155;
          font-weight: 600;
          margin: 0;
        }

        /* Info Grid */
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px 16px;
          margin-bottom: 14px;
          background: #f8fafc;
          padding: 10px 14px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          font-size: 13px;
        }
        .info-item strong {
          color: #334155;
        }

        /* Score Box */
        .score-hero-card {
          background: #f0fdf4;
          border: 2px solid #22c55e;
          padding: 12px 16px;
          text-align: center;
          border-radius: 10px;
          margin-bottom: 14px;
        }
        .score-hero-label {
          font-size: 11px;
          font-weight: 800;
          color: #15803d;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .score-hero-num {
          font-size: 36px;
          font-weight: 900;
          color: #15803d;
          line-height: 1.1;
          margin: 4px 0;
        }
        .score-hero-sub {
          font-size: 12px;
          color: #475569;
        }

        /* Parts Breakdown */
        .parts-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          text-align: center;
          margin-bottom: 20px;
        }
        .part-card {
          background: #f8fafc;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          font-size: 12px;
        }
        .part-card-title {
          font-weight: 700;
          color: #0369a1;
          margin-bottom: 2px;
        }
        .part-card-score {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
        }

        /* Section Containers */
        .section-container {
          margin-bottom: 20px;
        }
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #e0f2fe;
          border-left: 4px solid #0284c7;
          padding: 8px 12px;
          border-radius: 4px;
          margin-bottom: 12px;
        }
        .section-title {
          font-weight: 800;
          color: #0369a1;
          font-size: 13px;
          text-transform: uppercase;
        }
        .section-badge {
          font-weight: 700;
          color: #0f172a;
          font-size: 12px;
        }

        /* Question Cards */
        .question-card {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 12px;
          background: #ffffff;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .question-heading {
          font-size: 13px;
          font-weight: 600;
          color: #0f172a;
          margin-bottom: 8px;
          line-height: 1.45;
        }
        .q-num {
          font-weight: 800;
          color: #0284c7;
          margin-right: 4px;
        }

        /* Options */
        .options-container {
          margin: 6px 0 10px 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .option-row {
          display: flex;
          align-items: baseline;
          padding: 4px 8px;
          border-radius: 4px;
          border: 1px solid transparent;
          font-size: 12.5px;
        }
        .option-key {
          width: 24px;
          flex-shrink: 0;
          color: #334155;
        }
        .option-text {
          flex: 1;
        }
        .option-student-correct {
          background-color: #f0fdf4;
          border-color: #86efac;
          font-weight: 600;
        }
        .option-student-wrong {
          background-color: #fef2f2;
          border-color: #fca5a5;
          font-weight: 600;
        }
        .option-correct {
          background-color: #eff6ff;
          border-color: #bfdbfe;
        }

        /* Tags */
        .opt-tag {
          font-size: 11px;
          padding: 2px 6px;
          border-radius: 4px;
          margin-left: 8px;
          white-space: nowrap;
          font-weight: 700;
        }
        .tag-student-correct {
          background: #22c55e;
          color: #fff;
        }
        .tag-student-wrong {
          background: #ef4444;
          color: #fff;
        }
        .tag-correct-key {
          background: #0284c7;
          color: #fff;
        }

        /* Student Result Summary */
        .student-result-summary {
          border-top: 1px dashed #e2e8f0;
          padding-top: 8px;
          margin-top: 6px;
          font-size: 12px;
        }
        .result-row {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .separator {
          color: #cbd5e1;
        }
        .student-choice-pill {
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 700;
        }
        .choice-correct {
          background: #dcfce7;
          color: #15803d;
          border: 1px solid #86efac;
        }
        .choice-wrong {
          background: #fee2e2;
          color: #b91c1c;
          border: 1px solid #fca5a5;
        }
        .choice-unanswered {
          background: #f1f5f9;
          color: #64748b;
          border: 1px solid #cbd5e1;
          font-style: italic;
        }
        .correct-choice-pill {
          background: #e0f2fe;
          color: #0369a1;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 700;
          border: 1px solid #7dd3fc;
        }

        /* Explanations */
        .explanation-box {
          margin-top: 6px;
          padding: 6px 10px;
          background: #f8fafc;
          border-left: 3px solid #6366f1;
          border-radius: 0 4px 4px 0;
          font-size: 11.5px;
          color: #334155;
          line-height: 1.45;
        }
        .expl-label {
          font-weight: 700;
          color: #4f46e5;
          margin-bottom: 2px;
        }
        .expl-page {
          color: #0369a1;
          font-weight: 600;
        }
        .expl-content {
          margin-top: 2px;
        }

        /* True/False Statements */
        .tf-statements-box {
          margin: 6px 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .tf-statement-row {
          padding: 6px 10px;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
          background: #fafafa;
          font-size: 12px;
        }
        .tf-statement-row.st-correct {
          background: #f0fdf4;
          border-color: #bbf7d0;
        }
        .tf-statement-row.st-wrong {
          background: #fef2f2;
          border-color: #fecaca;
        }
        .st-content {
          margin-bottom: 4px;
          font-size: 12.5px;
        }
        .st-compare {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 11.5px;
        }
        .st-badge {
          margin-left: auto;
          font-size: 11px;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 4px;
        }
        .badge-st-correct {
          background: #22c55e;
          color: white;
        }
        .badge-st-wrong {
          background: #ef4444;
          color: white;
        }
        .text-green { color: #16a34a; }
        .text-red { color: #dc2626; }
        .text-blue { color: #0284c7; }
        .text-gray { color: #64748b; }
        .st-explanation {
          margin-top: 4px;
          font-size: 11px;
          color: #475569;
          border-top: 1px dotted #cbd5e1;
          padding-top: 3px;
        }

        /* Essay */
        .essay-answer-box {
          margin-top: 6px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px 10px;
        }
        .essay-answer-title {
          font-weight: 700;
          color: #0369a1;
          font-size: 11.5px;
          margin-bottom: 4px;
        }
        .essay-answer-content {
          font-size: 12px;
          color: #0f172a;
          white-space: pre-wrap;
          line-height: 1.45;
        }
        .essay-suggested-box {
          margin-top: 6px;
          background: #fdf4ff;
          border: 1px dashed #d946ef;
          border-radius: 6px;
          padding: 8px 10px;
        }
        .essay-suggested-title {
          font-weight: 700;
          color: #a21caf;
          font-size: 11.5px;
          margin-bottom: 4px;
        }
        .essay-suggested-content {
          font-size: 12px;
          color: #4a044e;
          white-space: pre-wrap;
        }

        /* Print Document Footer (No signature boxes) */
        .print-footer {
          margin-top: 24px;
          padding-top: 10px;
          border-top: 1px solid #cbd5e1;
          text-align: center;
          font-size: 11px;
          color: #64748b;
        }

        @media print {
          body {
            margin: 12mm 15mm;
            font-size: 12px;
          }
          .question-card {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .section-container {
            page-break-inside: auto;
          }
        }
      </style>
    </head>
    <body>
      <!-- Header -->
      <div class="page-header">
        <div class="school-badge">TRƯỜNG TRUNG HỌC PHỔ THÔNG • TỔ BỘ MÔN: ${escapeHtml(formatTeacherSubjectName(undefined, options?.fallbackExam))}</div>
        <h1 class="doc-title">BẢN ĐIỂM CHI TIẾT BÀI THI</h1>
        <p class="exam-title-sub">${escapeHtml(examTitle)}</p>
      </div>

      <!-- Thông tin thí sinh -->
      <div class="info-grid">
        <div class="info-item"><strong>Họ và tên thí sinh:</strong> ${escapeHtml(sub.studentName)}</div>
        <div class="info-item"><strong>Lớp học:</strong> ${escapeHtml(sub.studentClass)}</div>
        <div class="info-item"><strong>Mã số học sinh (SBD):</strong> ${escapeHtml(sub.studentIdCode || 'Chưa cung cấp')}</div>
        <div class="info-item"><strong>Lần dự thi:</strong> Lần ${sub.attempt || 1}</div>
        <div class="info-item"><strong>Mã đề thi:</strong> ${escapeHtml(sub.variantCode || '101')} (Phòng: ${escapeHtml(sub.examId)})</div>
        <div class="info-item"><strong>Thời điểm nộp bài:</strong> ${submittedDate}</div>
        <div class="info-item"><strong>Thời gian làm bài:</strong> ${Math.floor(sub.timeSpentSeconds / 60)} phút ${sub.timeSpentSeconds % 60} giây</div>
        <div class="info-item"><strong>Tình trạng nộp bài:</strong> Hoàn thành trực tuyến</div>
      </div>

      <!-- Bảng điểm tổng quan -->
      <div class="score-hero-card">
        <div class="score-hero-label">TỔNG ĐIỂM ĐẠT ĐƯỢC</div>
        <div class="score-hero-num">${result?.totalScore !== undefined ? result.totalScore.toFixed(2) : '0.00'} <span style="font-size: 18px; font-weight: normal; color: #64748b;">/ 10</span></div>
        <div class="score-hero-sub">Thời gian làm bài: ${Math.floor(sub.timeSpentSeconds / 60)} phút ${sub.timeSpentSeconds % 60} giây</div>
      </div>

      <div class="parts-grid">
        <div class="part-card">
          <div class="part-card-title">Phần I. Trắc nghiệm</div>
          <div class="part-card-score">${result?.mcScore !== undefined ? result.mcScore.toFixed(2) : '0.00'} / ${result?.mcMaxScore ?? 0}đ</div>
          <div style="color: #64748b; margin-top: 2px;">Đúng ${result?.mcCorrectCount ?? 0}/${result?.mcTotalCount ?? 0} câu</div>
        </div>
        <div class="part-card">
          <div class="part-card-title">Phần II. Đúng - Sai</div>
          <div class="part-card-score">${result?.tfScore !== undefined ? result.tfScore.toFixed(2) : '0.00'} / ${result?.tfMaxScore ?? 0}đ</div>
          <div style="color: #64748b; margin-top: 2px;">Đúng ${result?.tfCorrectCount ?? 0}/${result?.tfTotalCount ?? 0} ý</div>
        </div>
        <div class="part-card">
          <div class="part-card-title">Phần III. Tự luận</div>
          <div class="part-card-score">${result?.essayScore !== undefined ? result.essayScore.toFixed(2) : '0.00'} / ${result?.essayMaxScore ?? 0}đ</div>
          <div style="color: #64748b; margin-top: 2px;">${result?.essayCount ?? 0} câu tự luận</div>
        </div>
      </div>

      <!-- NỘI DUNG ĐỀ THI KÈM THEO PHƯƠNG ÁN HỌC SINH ĐÃ CHỌN -->
      ${mcHtml}
      ${tfHtml}
      ${essayHtml}

      <!-- Footer ghi chú (Không có phần ký tên của học sinh và giáo viên) -->
      <div class="print-footer">
        Hệ thống Kiểm tra & Quản lý đề thi Tin học GDPT 2018 • Thời điểm xuất bản điểm: ${printDate}
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 200);
        };
      </script>
    </body>
    </html>
  `;
}

/**
 * Mở cửa sổ in bản điểm học sinh
 */
export function printStudentTranscriptWindow(
  sub: ExamSubmission,
  options?: {
    examTitleFallback?: string;
    fallbackExam?: PublishedExam;
  }
): void {
  const htmlContent = generateStudentTranscriptHtml(sub, options);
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
        }, 1000);
      }, 500);
    }
  }
}
