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
  coreSummary: string; // Nội dung cốt lõi nhất của bài
  requirementSummary?: string; // YCCĐ trọng tâm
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
        spacing: { after: 70, line: 276 },
        children: [
          new TextRun({
            text: line,
            font: 'Times New Roman',
            size: 25,
          }),
        ],
      })
  );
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
                ...createMultiLineJustifiedParagraphs(item.coreSummary),
                ...(item.requirementSummary
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { before: 40, line: 276 },
                        children: [
                          new TextRun({
                            text: '→ Yêu cầu cần đạt: ',
                            bold: true,
                            italics: true,
                            font: 'Times New Roman',
                            size: 24,
                          }),
                          new TextRun({
                            text: item.requirementSummary,
                            italics: true,
                            font: 'Times New Roman',
                            size: 24,
                          }),
                        ],
                      }),
                    ]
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

  // 5. Phần III. HỆ THỐNG CÂU HỎI (Phân bổ số câu hỏi theo từng bài + Danh sách câu hỏi nếu có)
  const breakdownRows = (plan.lessonQuestionBreakdown || []).filter((r) => r.totalCount > 0);
  const mcQuestions = plan.optionalTest?.multipleChoiceQuestions || [];
  const tfQuestions = plan.optionalTest?.trueFalseQuestions || [];
  const essayQuestions = plan.optionalTest?.essayQuestions || [];
  const hasQuestions = mcQuestions.length > 0 || tfQuestions.length > 0 || essayQuestions.length > 0;
  const hasBreakdown = breakdownRows.length > 0;

  if (hasBreakdown || hasQuestions) {
    const totalPlannedMc = breakdownRows.reduce((s, r) => s + r.mcCount, 0);
    const totalPlannedTf = breakdownRows.reduce((s, r) => s + r.tfCount, 0);
    const totalPlannedEssay = breakdownRows.reduce((s, r) => s + r.essayCount, 0);
    const totalPlannedAll = breakdownRows.reduce((s, r) => s + r.totalCount, 0);
    const totalQuestionsCount = hasQuestions
      ? mcQuestions.length + tfQuestions.length + essayQuestions.length
      : totalPlannedAll;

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

    // Bảng phân bổ số câu hỏi của từng bài
    if (hasBreakdown) {
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 80 },
          children: [
            new TextRun({
              text: '1. Phân bổ số lượng và dạng câu hỏi theo từng bài học:',
              bold: true,
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        })
      );

      const breakdownTableRows: TableRow[] = [
        new TableRow({
          tableHeader: true,
          children: [
            { text: 'STT', width: 8 },
            { text: 'Bài học', width: 44 },
            { text: 'TN 4 lựa chọn', width: 12 },
            { text: 'Đúng / Sai', width: 12 },
            { text: 'Tự luận', width: 12 },
            { text: 'Tổng số câu', width: 12 },
          ].map(
            (col) =>
              new TableCell({
                width: { size: col.width, type: WidthType.PERCENTAGE },
                shading: { fill: 'E2E8F0' },
                margins: CELL_PADDING,
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: col.text,
                        bold: true,
                        font: 'Times New Roman',
                        size: 24,
                      }),
                    ],
                  }),
                ],
              })
          ),
        }),
        ...breakdownRows.map(
          (row, idx) =>
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 8, type: WidthType.PERCENTAGE },
                  margins: CELL_PADDING,
                  verticalAlign: VerticalAlign.CENTER,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: String(idx + 1),
                          bold: true,
                          font: 'Times New Roman',
                          size: 24,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 44, type: WidthType.PERCENTAGE },
                  margins: CELL_PADDING,
                  verticalAlign: VerticalAlign.CENTER,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.BOTH,
                      children: [
                        new TextRun({
                          text: row.lessonTitle,
                          bold: true,
                          font: 'Times New Roman',
                          size: 24,
                        }),
                      ],
                    }),
                  ],
                }),
                ...[row.mcCount, row.tfCount, row.essayCount, row.totalCount].map(
                  (val, cIdx) =>
                    new TableCell({
                      width: { size: 12, type: WidthType.PERCENTAGE },
                      margins: CELL_PADDING,
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: val > 0 ? String(val) : '-',
                              bold: cIdx === 3,
                              font: 'Times New Roman',
                              size: 24,
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              ],
            })
        ),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 8, type: WidthType.PERCENTAGE },
              shading: { fill: 'F1F5F9' },
              margins: CELL_PADDING,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: '', font: 'Times New Roman', size: 24 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              shading: { fill: 'F1F5F9' },
              margins: CELL_PADDING,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: 'TỔNG CỘNG',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
              ],
            }),
            ...[totalPlannedMc, totalPlannedTf, totalPlannedEssay, totalPlannedAll].map(
              (val) =>
                new TableCell({
                  width: { size: 12, type: WidthType.PERCENTAGE },
                  shading: { fill: 'F1F5F9' },
                  margins: CELL_PADDING,
                  verticalAlign: VerticalAlign.CENTER,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: String(val),
                          bold: true,
                          font: 'Times New Roman',
                          size: 24,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          ],
        }),
      ];

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: TABLE_BORDERS,
          rows: breakdownTableRows,
        })
      );

      if (hasQuestions) {
        const totalActualQuestions = mcQuestions.length + tfQuestions.length + essayQuestions.length;
        children.push(
          new Paragraph({
            spacing: { before: 140, after: 60 },
            children: [
              new TextRun({
                text: `2. Toàn bộ bộ câu hỏi ôn tập (${totalActualQuestions} câu):`,
                bold: true,
                font: 'Times New Roman',
                size: 26,
              }),
            ],
          })
        );
      }
    }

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
                      text: plan.teacherName || '',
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
