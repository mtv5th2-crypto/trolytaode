import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  VerticalAlign,
} from 'docx';
import { Test } from '../types';
import { cleanOptionText } from './examShuffle';

export type ExamPeriodType = 'mid_term_1' | 'final_term_1' | 'mid_term_2' | 'final_term_2';

export interface CoreLessonReviewItem {
  id: string;
  grade: string;
  topic: string;
  lessonTitle: string;
  pageRange?: string;
  coreConcepts: string[];
  coreSummary: string; // Nội dung chính cốt lõi bám sát YCCĐ
  requirementSummary?: string; // YCCĐ trọng tâm
  practicalSteps?: string; // Các bước thao tác thực hành (nếu bài có thực hành)
  commandsAndExamples?: string; // Ý nghĩa các câu lệnh (HTML/CSS/Python/SQL) / công thức tính toán & ví dụ minh hoạ
}

export interface LessonQuestionBreakdownItem {
  lessonTitle: string;
  topic: string;
  mcCount: number;
  tfCount: number;
  essayCount: number;
  totalCount: number;
}

export interface TestPlanDocumentData {
  schoolName: string;
  departmentName: string;
  teacherName: string;
  schoolYear: string;
  grade: string;
  examPeriodType: ExamPeriodType;
  examPeriodLabel: string;
  durationMinutes: number;
  examFormat: string;
  executionTime: string;
  selectedLessons: CoreLessonReviewItem[];
  lessonQuestionBreakdown?: LessonQuestionBreakdownItem[];
  optionalTest: Test | null;
  includeAnswerKey: boolean;
}

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const CELL_PADDING = {
  top: 80,
  bottom: 80,
  left: 110,
  right: 110,
};

function createMultiLineJustifiedParagraphs(text: string): Paragraph[] {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [
      new Paragraph({
        alignment: AlignmentType.BOTH,
        children: [new TextRun({ text: ' ', font: 'Times New Roman', size: 25 })],
      }),
    ];
  }

  return lines.map(
    (line) =>
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 60, line: 276 },
        children: [
          new TextRun({
            text: line,
            font: 'Times New Roman',
            size: 24,
          }),
        ],
      })
  );
}

function isLikelyCodeLine(rawLine: string): boolean {
  const trimmed = rawLine.trim();
  if (!trimmed) return false;
  if (/^(<[a-zA-Z!/]|\/\*|<!--|--\s|#\s*(Chương|Code|Sửa|Trong))/.test(trimmed)) return true;
  if (/^(def |for |while |if |elif |else:|print\(|return |global |SELECT |INSERT |UPDATE |DELETE |CREATE |FROM |INNER JOIN |WHERE |ORDER BY |FOREIGN KEY )/.test(trimmed)) return true;
  if (/^\.[a-zA-Z0-9_-]+\s*\{|^#[a-zA-Z0-9_-]+\s*\{|^[a-z0-9_]+\s*=\s*[^=]/.test(trimmed)) return true;
  return false;
}

function createStructuredSectionParagraphs(
  headingText: string,
  headingColor: string,
  bodyText: string,
  preserveCodeFormatting = false
): Paragraph[] {
  const rawLines = String(bodyText || '').split(/\r?\n/);
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0);
  if (nonEmptyLines.length === 0) return [];

  const result: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 80, after: 40, line: 264 },
      children: [
        new TextRun({
          text: headingText,
          bold: true,
          color: headingColor,
          font: 'Times New Roman',
          size: 24,
        }),
      ],
    }),
  ];

  for (const rawLine of nonEmptyLines) {
    const trimmed = rawLine.trim();
    const isCode = preserveCodeFormatting && isLikelyCodeLine(rawLine);
    const leadingSpaces = rawLine.match(/^(\s+)/)?.[1]?.length || 0;
    const indentLeft = isCode ? Math.min(leadingSpaces, 8) * 60 + 180 : leadingSpaces >= 2 ? 220 : 120;

    result.push(
      new Paragraph({
        alignment: isCode ? AlignmentType.LEFT : AlignmentType.BOTH,
        indent: { left: indentLeft },
        spacing: { after: isCode ? 30 : 50, line: isCode ? 240 : 268 },
        children: [
          new TextRun({
            text: trimmed,
            font: isCode ? 'Consolas' : 'Times New Roman',
            size: isCode ? 21 : 24,
            color: isCode ? '1E293B' : '0F172A',
          }),
        ],
      })
    );
  }

  return result;
}

export async function generateTestPlanDocx(plan: TestPlanDocumentData): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  // 1. Header Trường & Quốc hiệu
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 45, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: (plan.schoolName || 'TRƯỜNG THPT...').toUpperCase(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: (plan.departmentName || 'TỔ: TIN HỌC - CÔNG NGHỆ').toUpperCase(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 55, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: 'Độc lập - Tự do - Hạnh phúc',
                      bold: true,
                      font: 'Times New Roman',
                      size: 25,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // 2. Tiêu đề Kế hoạch kiểm tra & Đề cương ôn tập
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [
        new TextRun({
          text: `NỘI DUNG ÔN TẬP ${plan.examPeriodLabel.toUpperCase()}`,
          bold: true,
          font: 'Times New Roman',
          size: 29,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `MÔN: TIN HỌC – ${plan.grade.toUpperCase()} | NĂM HỌC: ${plan.schoolYear}`,
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `(Thời gian làm bài: ${plan.durationMinutes} phút | Hình thức: ${plan.examFormat} | Thời điểm kiểm tra: ${plan.executionTime})`,
          italics: true,
          font: 'Times New Roman',
          size: 24,
        }),
      ],
    })
  );

  // 3. Phần I. THÔNG TIN CHUNG & PHẠM VI BÀI HỌC KIỂM TRA
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: 'I. THÔNG TIN CHUNG VÀ PHẠM VI KIỂM TRA',
          bold: true,
          font: 'Times New Roman',
          size: 27,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { after: 60, line: 276 },
      children: [
        new TextRun({ text: '1. Kỳ kiểm tra: ', bold: true, font: 'Times New Roman', size: 26 }),
        new TextRun({
          text: `${plan.examPeriodLabel} – Môn Tin học ${plan.grade} (Bộ sách Kết nối tri thức với cuộc sống).`,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { after: 60, line: 276 },
      children: [
        new TextRun({ text: '2. Thời lượng và hình thức: ', bold: true, font: 'Times New Roman', size: 26 }),
        new TextRun({
          text: `Thời gian làm bài ${plan.durationMinutes} phút; Hình thức: ${plan.examFormat}.`,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { after: 100, line: 276 },
      children: [
        new TextRun({ text: '3. Số lượng bài học trọng tâm: ', bold: true, font: 'Times New Roman', size: 26 }),
        new TextRun({
          text: `${plan.selectedLessons.length} bài học cốt lõi được chọn trong phạm vi kiểm tra.`,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  // 4. Phần II. NỘI DUNG ÔN TẬP CỐT LÕI CỦA TỪNG BÀI HỌC
  children.push(
    new Paragraph({
      spacing: { before: 140, after: 100 },
      children: [
        new TextRun({
          text: 'II. NỘI DUNG ÔN TẬP CỐT LÕI THEO TỪNG BÀI HỌC',
          bold: true,
          font: 'Times New Roman',
          size: 27,
        }),
      ],
    })
  );

  const lessonTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          margins: CELL_PADDING,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'STT', bold: true, font: 'Times New Roman', size: 24 })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 28, type: WidthType.PERCENTAGE },
          margins: CELL_PADDING,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Bài học / Chủ đề & Khái niệm trọng tâm',
                  bold: true,
                  font: 'Times New Roman',
                  size: 24,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 66, type: WidthType.PERCENTAGE },
          margins: CELL_PADDING,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Nội dung ôn tập cốt lõi nhất cần nắm vững',
                  bold: true,
                  font: 'Times New Roman',
                  size: 24,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    ...plan.selectedLessons.map(
      (item, index) =>
        new TableRow({
          children: [
            new TableCell({
              margins: CELL_PADDING,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(index + 1),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              margins: CELL_PADDING,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { after: 50, line: 276 },
                  children: [
                    new TextRun({
                      text: item.lessonTitle,
                      bold: true,
                      font: 'Times New Roman',
                      size: 25,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { after: 50, line: 264 },
                  children: [
                    new TextRun({
                      text: `${item.topic}${item.pageRange ? ` (${item.pageRange})` : ''}`,
                      italics: true,
                      color: '475569',
                      font: 'Times New Roman',
                      size: 22,
                    }),
                  ],
                }),
                ...(item.coreConcepts.length > 0
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.LEFT,
                        spacing: { line: 264 },
                        children: [
                          new TextRun({
                            text: 'Từ khoá cốt lõi: ',
                            bold: true,
                            font: 'Times New Roman',
                            size: 22,
                          }),
                          new TextRun({
                            text: item.coreConcepts.join(', '),
                            color: '0F766E',
                            font: 'Times New Roman',
                            size: 22,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              margins: CELL_PADDING,
              verticalAlign: VerticalAlign.TOP,
              children: [
                ...(item.requirementSummary
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { after: 70, line: 268 },
                        children: [
                          new TextRun({
                            text: 'Yêu cầu cần đạt: ',
                            bold: true,
                            italics: true,
                            color: '1E40AF',
                            font: 'Times New Roman',
                            size: 24,
                          }),
                          new TextRun({
                            text: item.requirementSummary,
                            italics: true,
                            color: '1E3A8A',
                            font: 'Times New Roman',
                            size: 24,
                          }),
                        ],
                      }),
                    ]
                  : []),
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { after: 40, line: 264 },
                  children: [
                    new TextRun({
                      text: 'Nội dung chính trọng tâm:',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                ...createMultiLineJustifiedParagraphs(item.coreSummary),
                ...(item.practicalSteps && item.practicalSteps.trim()
                  ? createStructuredSectionParagraphs(
                      'Các bước thao tác thực hành:',
                      '047857',
                      item.practicalSteps,
                      false
                    )
                  : []),
                ...(item.commandsAndExamples && item.commandsAndExamples.trim()
                  ? createStructuredSectionParagraphs(
                      'Ý nghĩa câu lệnh / Công thức tính toán & Ví dụ minh hoạ:',
                      '4338CA',
                      item.commandsAndExamples,
                      true
                    )
                  : []),
              ],
            }),
          ],
        })
    ),
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: lessonTableRows,
    })
  );

  // 5. Phần III. HỆ THỐNG CÂU HỎI (Danh sách câu hỏi ôn tập nếu có)
  const mcQuestions = plan.optionalTest?.multipleChoiceQuestions || [];
  const tfQuestions = plan.optionalTest?.trueFalseQuestions || [];
  const essayQuestions = plan.optionalTest?.essayQuestions || [];
  const hasQuestions = mcQuestions.length > 0 || tfQuestions.length > 0 || essayQuestions.length > 0;

  if (hasQuestions) {
    const totalQuestionsCount = mcQuestions.length + tfQuestions.length + essayQuestions.length;

    children.push(
      new Paragraph({
        spacing: { before: 200, after: 100 },
        children: [
          new TextRun({
            text: `III. HỆ THỐNG CÂU HỎI (${totalQuestionsCount} CÂU)`,
            bold: true,
            font: 'Times New Roman',
            size: 27,
          }),
        ],
      })
    );

    // 5A. Trắc nghiệm nhiều lựa chọn
    if (mcQuestions.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 80 },
          children: [
            new TextRun({
              text: `PHẦN 1. Câu hỏi trắc nghiệm nhiều phương án lựa chọn (${mcQuestions.length} câu)`,
              bold: true,
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        })
      );

      mcQuestions.forEach((q, idx) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.BOTH,
            spacing: { before: 80, after: 50, line: 276 },
            children: [
              new TextRun({
                text: `Câu ${idx + 1}: `,
                bold: true,
                font: 'Times New Roman',
                size: 26,
              }),
              new TextRun({
                text: q.question,
                font: 'Times New Roman',
                size: 26,
              }),
            ],
          })
        );

        const letters = ['A', 'B', 'C', 'D'] as const;
        letters.forEach((letter) => {
          const opt = q.options?.[letter] || '';
          const cleanOpt = cleanOptionText(opt);
          children.push(
            new Paragraph({
              alignment: AlignmentType.BOTH,
              spacing: { after: 40, line: 276 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: `${letter}. `,
                  bold: true,
                  font: 'Times New Roman',
                  size: 26,
                }),
                new TextRun({
                  text: cleanOpt,
                  font: 'Times New Roman',
                  size: 26,
                }),
              ],
            })
          );
        });
      });
    }

    // 5B. Trắc nghiệm Đúng / Sai
    if (tfQuestions.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 80 },
          children: [
            new TextRun({
              text: `PHẦN 2. Câu hỏi trắc nghiệm Đúng / Sai (${tfQuestions.length} câu)`,
              bold: true,
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        })
      );

      tfQuestions.forEach((q, idx) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.BOTH,
            spacing: { before: 80, after: 50, line: 276 },
            children: [
              new TextRun({
                text: `Câu ${idx + 1}: `,
                bold: true,
                font: 'Times New Roman',
                size: 26,
              }),
              new TextRun({
                text: q.scenario,
                font: 'Times New Roman',
                size: 26,
              }),
            ],
          })
        );

        const subLetters = ['a', 'b', 'c', 'd'];
        (q.statements || []).forEach((st, sIdx) => {
          const cleanSt = String(st.statement || '').replace(/^[a-dA-D][.)]\s*/, '');
          children.push(
            new Paragraph({
              alignment: AlignmentType.BOTH,
              spacing: { after: 40, line: 276 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: `${subLetters[sIdx] || ''}) `,
                  bold: true,
                  font: 'Times New Roman',
                  size: 26,
                }),
                new TextRun({
                  text: cleanSt,
                  font: 'Times New Roman',
                  size: 26,
                }),
              ],
            })
          );
        });
      });
    }

    // 5C. Câu hỏi Tự luận
    if (essayQuestions.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 80 },
          children: [
            new TextRun({
              text: `PHẦN 3. Câu hỏi Tự luận (${essayQuestions.length} câu)`,
              bold: true,
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        })
      );

      essayQuestions.forEach((q, idx) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.BOTH,
            spacing: { before: 80, after: 60, line: 276 },
            children: [
              new TextRun({
                text: `Câu ${idx + 1}: `,
                bold: true,
                font: 'Times New Roman',
                size: 26,
              }),
              new TextRun({
                text: q.question,
                font: 'Times New Roman',
                size: 26,
              }),
            ],
          })
        );
      });
    }

    // 5D. Đáp án & Hướng dẫn giải (Nếu bật và có câu hỏi đã tạo)
    if (plan.includeAnswerKey && hasQuestions) {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 80 },
          children: [
            new TextRun({
              text: 'IV. ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI CHI TIẾT',
              bold: true,
              font: 'Times New Roman',
              size: 27,
            }),
          ],
        })
      );

      if (mcQuestions.length > 0) {
        const mcSummary = mcQuestions
          .map((q, idx) => {
            const ans = String(q.answer || '').trim().charAt(0).toUpperCase() || 'A';
            return `Câu ${idx + 1}: ${ans}`;
          })
          .join('  |  ');

        children.push(
          new Paragraph({
            alignment: AlignmentType.BOTH,
            spacing: { after: 80, line: 276 },
            children: [
              new TextRun({
                text: '1. Bảng đáp án Trắc nghiệm nhiều lựa chọn: ',
                bold: true,
                font: 'Times New Roman',
                size: 25,
              }),
              new TextRun({
                text: mcSummary,
                font: 'Times New Roman',
                size: 25,
              }),
            ],
          })
        );
      }

      if (tfQuestions.length > 0) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 50 },
            children: [
              new TextRun({
                text: '2. Đáp án Trắc nghiệm Đúng / Sai:',
                bold: true,
                font: 'Times New Roman',
                size: 25,
              }),
            ],
          })
        );
        const subLetters = ['a', 'b', 'c', 'd'];
        tfQuestions.forEach((q, idx) => {
          const stSummary = (q.statements || [])
            .map((st, sIdx) => `${subLetters[sIdx]}) ${st.answer ? 'Đúng' : 'Sai'}`)
            .join('; ');
          children.push(
            new Paragraph({
              alignment: AlignmentType.BOTH,
              spacing: { after: 40, line: 276 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: `- Câu ${idx + 1}: `,
                  bold: true,
                  font: 'Times New Roman',
                  size: 25,
                }),
                new TextRun({
                  text: stSummary,
                  font: 'Times New Roman',
                  size: 25,
                }),
              ],
            })
          );
        });
      }

      if (essayQuestions.length > 0) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 50 },
            children: [
              new TextRun({
                text: '3. Hướng dẫn chấm Tự luận:',
                bold: true,
                font: 'Times New Roman',
                size: 25,
              }),
            ],
          })
        );
        essayQuestions.forEach((q, idx) => {
          children.push(
            new Paragraph({
              alignment: AlignmentType.BOTH,
              spacing: { after: 60, line: 276 },
              indent: { left: 360 },
              children: [
                new TextRun({
                  text: `- Câu ${idx + 1}: `,
                  bold: true,
                  font: 'Times New Roman',
                  size: 25,
                }),
                new TextRun({
                  text: q.suggestedAnswer || 'Học sinh trình bày đúng kiến thức cốt lõi theo SGK.',
                  font: 'Times New Roman',
                  size: 25,
                }),
              ],
            })
          );
        });
      }
    }
  }

  // 6. Chữ ký Tổ chuyên môn & Giáo viên
  children.push(
    new Paragraph({ spacing: { before: 240 } }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'DUYỆT CỦA TỔ CHUYÊN MÔN',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 700 },
                  children: [
                    new TextRun({
                      text: '(Ký và ghi rõ họ tên)',
                      italics: true,
                      font: 'Times New Roman',
                      size: 22,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'GIÁO VIÊN LẬP KẾ HOẠCH',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 700 },
                  children: [
                    new TextRun({
                      text: '(Ký và ghi rõ họ tên)',
                      italics: true,
                      font: 'Times New Roman',
                      size: 22,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: (plan.teacherName || '').replace(/^(?:Thầy\s+giáo|Cô\s+giáo|Thầy|Cô)\s+/i, '').trim(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Times New Roman',
            size: 26,
          },
          paragraph: {
            spacing: {
              line: 276,
            },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width
              height: 16838, // A4 height
            },
            margin: {
              top: 851,
              right: 851,
              bottom: 851,
              left: 1134,
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
