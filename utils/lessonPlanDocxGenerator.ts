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
import { LessonPlan5512 } from '../types';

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
  top: 90,
  bottom: 90,
  left: 130,
  right: 130,
};

function createMultiLineParagraphs(
  text: string,
  options?: { boldPrefix?: string; indentLeft?: number; italic?: boolean }
): Paragraph[] {
  const raw = String(text || '').trim();
  if (!raw) {
    return [
      new Paragraph({
        alignment: AlignmentType.BOTH,
        children: [new TextRun({ text: ' ', font: 'Times New Roman', size: 26 })],
      }),
    ];
  }
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.map((line, idx) => {
    const runs: TextRun[] = [];
    if (idx === 0 && options?.boldPrefix) {
      runs.push(
        new TextRun({
          text: options.boldPrefix + ' ',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        })
      );
    }
    runs.push(
      new TextRun({
        text: line.trim(),
        italics: options?.italic,
        font: 'Times New Roman',
        size: 26,
      })
    );
    return new Paragraph({
      children: runs,
      alignment: AlignmentType.BOTH,
      spacing: { after: 90, line: 288 },
      indent: options?.indentLeft ? { left: options.indentLeft } : undefined,
    });
  });
}

export async function generateLessonPlan5512Docx(plan: LessonPlan5512): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  // 1. Header Table (Phụ lục IV - Công văn 5512/BGDĐT-GDTrH)
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: (plan.schoolName || 'TRƯỜNG THPT ...').toUpperCase(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: (plan.departmentName || 'TỔ: TIN HỌC').toUpperCase(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'HỌ VÀ TÊN GIÁO VIÊN:',
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: plan.teacherName || '........................................',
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

  // 2. Title Section
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new TextRun({
          text: `TÊN BÀI DẠY: ${(plan.lessonTitle || '').toUpperCase()}`,
          bold: true,
          font: 'Times New Roman',
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `Môn học/Hoạt động giáo dục: ${plan.subject || 'Tin học'}; Lớp: ${plan.grade || 'Lớp 12'}`,
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${plan.topic || ''} — Bộ sách: ${plan.textbookName || 'Kết nối tri thức với cuộc sống'}`,
          italics: true,
          font: 'Times New Roman',
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: `Thời gian thực hiện: (${plan.periods || 2} tiết)`,
          italics: true,
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: '(Biên soạn theo Công văn 5512/BGDĐT-GDTrH; tích hợp Năng lực số theo CV 3456/BGDĐT-GDTrH và tích hợp AI theo CV 2422/BGDĐT-GDTrH)',
          italics: true,
          font: 'Times New Roman',
          size: 22,
        }),
      ],
    })
  );

  // 3. I. MỤC TIÊU
  children.push(
    new Paragraph({
      spacing: { before: 160, after: 100 },
      children: [
        new TextRun({
          text: 'I. MỤC TIÊU',
          bold: true,
          font: 'Times New Roman',
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({
          text: '1. Về kiến thức:',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.objectives?.knowledge || []).forEach((k) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 80, line: 288 },
        indent: { left: 360 },
        children: [
          new TextRun({
            text: `- ${k}`,
            font: 'Times New Roman',
            size: 26,
          }),
        ],
      })
    );
  });

  // 2. Về năng lực
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: '2. Về năng lực:',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      indent: { left: 240 },
      children: [
        new TextRun({
          text: 'a) Năng lực chung:',
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.objectives?.generalCompetencies || []).forEach((item) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 80, line: 288 },
        indent: { left: 420 },
        children: [
          new TextRun({
            text: `+ ${item.name}: `,
            bold: true,
            font: 'Times New Roman',
            size: 26,
          }),
          new TextRun({
            text: item.description,
            font: 'Times New Roman',
            size: 26,
          }),
        ],
      })
    );
  });

  children.push(
    new Paragraph({
      spacing: { before: 80, after: 60 },
      indent: { left: 240 },
      children: [
        new TextRun({
          text: 'b) Năng lực Tin học đặc thù (Chương trình GDPT 2018):',
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.objectives?.informaticsCompetencies || []).forEach((item) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 80, line: 288 },
        indent: { left: 420 },
        children: [
          new TextRun({
            text: `+ [${item.code}] ${item.name}: `,
            bold: true,
            font: 'Times New Roman',
            size: 26,
          }),
          new TextRun({
            text: item.description,
            font: 'Times New Roman',
            size: 26,
          }),
        ],
      })
    );
  });

  // c) Tích hợp Năng lực số theo Công văn 3456/BGDĐT-GDTrH
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 80 },
      indent: { left: 240 },
      children: [
        new TextRun({
          text: 'c) Tích hợp Năng lực số cho học sinh theo Công văn 3456/BGDĐT-GDTrH:',
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  const nlsList = plan.objectives?.digitalCompetencies3456 || [];
  if (nlsList.length > 0) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 14, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Mã NLS', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 24, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Miền năng lực số (CV 3456)', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 31, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Chỉ báo biểu hiện cần đạt', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 31, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Địa chỉ & Cách thức tích hợp', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
            ],
          }),
          ...nlsList.map(
            (nls) =>
              new TableRow({
                children: [
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: nls.code, bold: true, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: nls.domain, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: nls.indicator, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: nls.applicationInLesson, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                ],
              })
          ),
        ],
      })
    );
  }

  // d) Tích hợp Trí tuệ nhân tạo (AI) theo Công văn 2422/BGDĐT-GDTrH
  children.push(
    new Paragraph({
      spacing: { before: 140, after: 80 },
      indent: { left: 240 },
      children: [
        new TextRun({
          text: 'd) Tích hợp Trí tuệ nhân tạo (AI) trong dạy và học theo Công văn 2422/BGDĐT-GDTrH:',
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  const aiList = plan.objectives?.aiCompetencies2422 || [];
  if (aiList.length > 0) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 22, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Mạch năng lực AI (CV 2422)', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 26, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Mục tiêu phát triển cho HS', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 27, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Công cụ & Phương pháp ứng dụng AI', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Đạo đức AI, Kiểm chứng & An toàn số', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
            ],
          }),
          ...aiList.map(
            (ai) =>
              new TableRow({
                children: [
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: ai.competencyArea, bold: true, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: ai.learningObjective, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: ai.aiToolAndMethod, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: ai.ethicalAndSafetyNote, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                ],
              })
          ),
        ],
      })
    );
  }

  // 3. Về phẩm chất
  children.push(
    new Paragraph({
      spacing: { before: 140, after: 80 },
      children: [
        new TextRun({
          text: '3. Về phẩm chất:',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.objectives?.qualities || []).forEach((q) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 80, line: 288 },
        indent: { left: 360 },
        children: [
          new TextRun({
            text: `- ${q.name}: `,
            bold: true,
            font: 'Times New Roman',
            size: 26,
          }),
          new TextRun({
            text: q.description,
            font: 'Times New Roman',
            size: 26,
          }),
        ],
      })
    );
  });

  // II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
  children.push(
    new Paragraph({
      spacing: { before: 180, after: 100 },
      children: [
        new TextRun({
          text: 'II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU',
          bold: true,
          font: 'Times New Roman',
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: '1. Đối với giáo viên:',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.equipmentAndMaterials?.teacherPreparation || []).forEach((item) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 70, line: 288 },
        indent: { left: 360 },
        children: [new TextRun({ text: `- ${item}`, font: 'Times New Roman', size: 26 })],
      })
    );
  });

  children.push(
    new Paragraph({
      spacing: { before: 80, after: 60 },
      children: [
        new TextRun({
          text: '2. Đối với học sinh:',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  (plan.equipmentAndMaterials?.studentPreparation || []).forEach((item) => {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 70, line: 288 },
        indent: { left: 360 },
        children: [new TextRun({ text: `- ${item}`, font: 'Times New Roman', size: 26 })],
      })
    );
  });

  // III. TIẾN TRÌNH DẠY HỌC
  children.push(
    new Paragraph({
      spacing: { before: 200, after: 120 },
      children: [
        new TextRun({
          text: 'III. TIẾN TRÌNH DẠY HỌC',
          bold: true,
          font: 'Times New Roman',
          size: 28,
        }),
      ],
    })
  );

  (plan.activities || []).forEach((act) => {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        children: [
          new TextRun({
            text: `${act.title} (${act.durationMinutes || 15} phút)`,
            bold: true,
            font: 'Times New Roman',
            size: 27,
          }),
        ],
      }),
      ...createMultiLineParagraphs(act.objective, { boldPrefix: 'a) Mục tiêu:' }),
      ...createMultiLineParagraphs(act.content, { boldPrefix: 'b) Nội dung:' }),
      ...createMultiLineParagraphs(act.product, { boldPrefix: 'c) Sản phẩm:' }),
      new Paragraph({
        spacing: { before: 60, after: 80 },
        children: [
          new TextRun({
            text: 'd) Tổ chức thực hiện:',
            bold: true,
            font: 'Times New Roman',
            size: 26,
          }),
        ],
      })
    );

    // 2-column table for d) Tổ chức thực hiện (Chuẩn Công văn 5512)
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 58, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: 'HOẠT ĐỘNG CỦA GIÁO VIÊN VÀ HỌC SINH (4 bước CV 5512)',
                        bold: true,
                        font: 'Times New Roman',
                        size: 24,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 42, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: 'DỰ KIẾN SẢN PHẨM & TÍCH HỢP NLS (CV 3456) / AI (CV 2422)',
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
          new TableRow({
            children: [
              new TableCell({
                margins: CELL_PADDING,
                verticalAlign: VerticalAlign.TOP,
                children: [
                  ...createMultiLineParagraphs(act.implementation?.step1TransferTask || '', {
                    boldPrefix: '* Bước 1: Chuyển giao nhiệm vụ:',
                  }),
                  ...createMultiLineParagraphs(act.implementation?.step2PerformTask || '', {
                    boldPrefix: '* Bước 2: Thực hiện nhiệm vụ:',
                  }),
                  ...createMultiLineParagraphs(act.implementation?.step3ReportDiscuss || '', {
                    boldPrefix: '* Bước 3: Báo cáo, thảo luận:',
                  }),
                  ...createMultiLineParagraphs(act.implementation?.step4ConcludeJudge || '', {
                    boldPrefix: '* Bước 4: Kết luận, nhận định:',
                  }),
                ],
              }),
              new TableCell({
                margins: CELL_PADDING,
                verticalAlign: VerticalAlign.TOP,
                children: [
                  ...createMultiLineParagraphs(act.product || '', {
                    boldPrefix: '1. Nội dung / Sản phẩm cốt lõi:',
                  }),
                  ...createMultiLineParagraphs(act.digitalCompetencyIntegration3456 || '', {
                    boldPrefix: '2. Tích hợp Năng lực số (CV 3456):',
                  }),
                  ...createMultiLineParagraphs(act.aiIntegration2422 || '', {
                    boldPrefix: '3. Tích hợp AI có trách nhiệm (CV 2422):',
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  });

  // IV. HỒ SƠ ĐÁNH GIÁ & RUBRIC
  if (Array.isArray(plan.assessmentRubric) && plan.assessmentRubric.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 100 },
        children: [
          new TextRun({
            text: 'IV. CÔNG CỤ ĐÁNH GIÁ (RUBRIC ĐÁNH GIÁ BÀI HỌC, NĂNG LỰC SỐ CV 3456 & AI CV 2422)',
            bold: true,
            font: 'Times New Roman',
            size: 28,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Tiêu chí đánh giá', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Mức Tốt (8.0 - 10 đ)', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Mức Đạt (5.0 - 7.9 đ)', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                margins: CELL_PADDING,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Cần cố gắng (< 5.0 đ)', bold: true, font: 'Times New Roman', size: 24 })],
                  }),
                ],
              }),
            ],
          }),
          ...plan.assessmentRubric.map(
            (r) =>
              new TableRow({
                children: [
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: r.criteria, bold: true, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: r.levelGood, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: r.levelPass, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    margins: CELL_PADDING,
                    verticalAlign: VerticalAlign.TOP,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.BOTH,
                        spacing: { line: 276 },
                        children: [new TextRun({ text: r.levelNeedEffort, font: 'Times New Roman', size: 24 })],
                      }),
                    ],
                  }),
                ],
              })
          ),
        ],
      })
    );
  }

  // Signature Footer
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
                  children: [new TextRun({ text: 'DUYỆT CỦA TỔ CHUYÊN MÔN', bold: true, font: 'Times New Roman', size: 24 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 800 },
                  children: [new TextRun({ text: '(Ký và ghi rõ họ tên)', italics: true, font: 'Times New Roman', size: 22 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'GIÁO VIÊN SOẠN BÀI', bold: true, font: 'Times New Roman', size: 24 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 800 },
                  children: [new TextRun({ text: '(Ký và ghi rõ họ tên)', italics: true, font: 'Times New Roman', size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: plan.teacherName || '', bold: true, font: 'Times New Roman', size: 24 })],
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
            size: 26, // 13pt
          },
          paragraph: {
            spacing: {
              line: 288, // 1.2 line spacing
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
              width: 11906, // A4 width (twips)
              height: 16838, // A4 height (twips)
            },
            margin: {
              top: 851, // 1.5cm
              right: 851, // 1.5cm
              bottom: 851, // 1.5cm
              left: 1134, // 2.0cm (Chuẩn lề trái đóng gáy KHBD)
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
