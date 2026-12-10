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
  PageOrientation,
} from 'docx';
import { TeacherEducationalPlanPL3, EducationalPlanLessonRow } from './educationalPlanData';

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
  top: 75,
  bottom: 75,
  left: 100,
  right: 100,
};

function buildRequirementsCellParagraphs(row: EducationalPlanLessonRow): Paragraph[] {
  const paragraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { after: 60, line: 264 },
      children: [
        new TextRun({
          text: '• YCCĐ Môn học: ',
          bold: true,
          font: 'Times New Roman',
          size: 22,
        }),
        new TextRun({
          text: row.subjectRequirement,
          font: 'Times New Roman',
          size: 22,
        }),
      ],
    }),
  ];

  if (row.atmRequirement) {
    const levelLabel = row.atmLevel === 'B' ? '[B - Bắt buộc]' : '[KK - Khuyến khích]';
    const atmGroupLabel = row.atmGroups.length > 0 ? ` (${row.atmGroups.join(', ')} - ${levelLabel})` : '';
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 60, line: 264 },
        children: [
          new TextRun({
            text: `• [Yêu cầu An toàn mạng toàn diện]${atmGroupLabel}: `,
            bold: true,
            italics: true,
            color: row.atmLevel === 'B' ? 'B91C1C' : '0369A1',
            font: 'Times New Roman',
            size: 22,
          }),
          new TextRun({
            text: row.atmRequirement,
            font: 'Times New Roman',
            size: 22,
          }),
        ],
      })
    );
  }

  if (row.aiIntegration2422) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 40, line: 264 },
        children: [
          new TextRun({
            text: '• Tích hợp AI (CV 2422): ',
            bold: true,
            color: '4338CA',
            font: 'Times New Roman',
            size: 22,
          }),
          new TextRun({
            text: row.aiIntegration2422,
            font: 'Times New Roman',
            size: 22,
          }),
        ],
      })
    );
  }

  return paragraphs;
}

function buildIndicatorsCellParagraphs(row: EducationalPlanLessonRow): Paragraph[] {
  const paragraphs: Paragraph[] = [];

  if (row.nlsCodes && row.nlsCodes.length > 0) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 50, line: 264 },
        children: [
          new TextRun({
            text: 'NLS (CV 3456): ',
            bold: true,
            font: 'Times New Roman',
            size: 22,
          }),
          new TextRun({
            text: row.nlsCodes.join(', '),
            bold: true,
            color: '0F766E',
            font: 'Times New Roman',
            size: 22,
          }),
        ],
      })
    );
  }

  if (row.atmGroups && row.atmGroups.length > 0) {
    const badge = row.atmLevel ? `[${row.atmLevel}] ` : '';
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 50, line: 264 },
        children: [
          new TextRun({
            text: 'Mã ATM: ',
            bold: true,
            font: 'Times New Roman',
            size: 22,
          }),
          new TextRun({
            text: `${badge}${row.atmGroups.join(', ')}`,
            bold: true,
            color: row.atmLevel === 'B' ? 'B91C1C' : '0369A1',
            font: 'Times New Roman',
            size: 22,
          }),
        ],
      })
    );
  }

  if (row.suggestedActivityAndEvidence) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        spacing: { after: 40, line: 264 },
        children: [
          new TextRun({
            text: 'Minh chứng/HĐ: ',
            bold: true,
            italics: true,
            font: 'Times New Roman',
            size: 21,
          }),
          new TextRun({
            text: row.suggestedActivityAndEvidence,
            font: 'Times New Roman',
            size: 21,
          }),
        ],
      })
    );
  }

  if (paragraphs.length === 0) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: '-', font: 'Times New Roman', size: 22 })],
      })
    );
  }

  return paragraphs;
}

export async function generateEducationalPlanPL3Docx(
  plan: TeacherEducationalPlanPL3,
  semesterFilter: 'ALL' | 'HK1' | 'HK2' = 'ALL'
): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  const orientationLabel =
    plan.grade === 'Lớp 10'
      ? 'Chương trình GDPT 2018'
      : plan.orientation === 'CS'
      ? 'Định hướng Khoa học máy tính (CS)'
      : 'Định hướng Tin học ứng dụng (ICT)';

  const filteredLessons =
    semesterFilter === 'ALL'
      ? plan.lessons
      : plan.lessons.filter((l) => l.semester === semesterFilter);

  const totalPeriods = filteredLessons.reduce((sum, item) => sum + (item.periodCount || 0), 0);

  // 1. Header Quốc hiệu & Tên trường (Chuẩn Phụ lục 3 Công văn 5512/BGDĐT-GDTrH)
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 46, type: WidthType.PERCENTAGE },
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
                  children: [
                    new TextRun({
                      text: (plan.departmentName || 'TỔ: TIN HỌC - CÔNG NGHỆ').toUpperCase(),
                      bold: true,
                      font: 'Times New Roman',
                      size: 24,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({
                      text: `Họ và tên giáo viên: ${plan.teacherName || '................................'}`,
                      bold: true,
                      font: 'Times New Roman',
                      size: 23,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 54, type: WidthType.PERCENTAGE },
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
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: 'Độc lập - Tự do - Hạnh phúc',
                      bold: true,
                      font: 'Times New Roman',
                      size: 25,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: '(Kèm theo Phụ lục 3 - Công văn số 5512/BGDĐT-GDTrH)',
                      italics: true,
                      font: 'Times New Roman',
                      size: 21,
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

  // 2. Tiêu đề chính Kế hoạch giáo dục của giáo viên
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [
        new TextRun({
          text: 'KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN',
          bold: true,
          font: 'Times New Roman',
          size: 30,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `MÔN HỌC: ${(plan.subject || 'TIN HỌC').toUpperCase()} – ${plan.grade.toUpperCase()} (${orientationLabel.toUpperCase()})`,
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
          text: `(Bộ sách: ${plan.textbook || 'Kết nối tri thức với cuộc sống'} | Năm học: ${plan.schoolYear || '2026 - 2027'} | Tổng số tiết: ${totalPeriods} tiết)`,
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 24,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: 'Tích hợp Năng lực số (CV 3456/BGDĐT-GDPT & TT 02/2025/TT-BGDĐT), Trí tuệ nhân tạo (CV 2422/BGDĐT) và Giáo dục An toàn mạng toàn diện (Phụ lục 6 & Bảng 7.1)',
          italics: true,
          font: 'Times New Roman',
          size: 23,
        }),
      ],
    })
  );

  // 3. Phần I. Kế hoạch dạy học (Phân phối chương trình)
  children.push(
    new Paragraph({
      spacing: { before: 100, after: 80 },
      children: [
        new TextRun({
          text: 'I. KẾ HOẠCH DẠY HỌC (PHÂN PHỐI CHƯƠNG TRÌNH)',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.BOTH,
      spacing: { after: 100, line: 264 },
      children: [
        new TextRun({
          text: 'Ghi chú kí hiệu tích hợp: ',
          bold: true,
          italics: true,
          font: 'Times New Roman',
          size: 22,
        }),
        new TextRun({
          text: '[B] là địa chỉ tích hợp An toàn mạng toàn diện bắt buộc; [KK] là địa chỉ tích hợp khuyến khích; ATM1–ATM8 là 8 nhóm năng lực An toàn mạng toàn diện; Mã NLS ở bậc NC1 (Bậc 5 – THPT theo Thông tư 02/2025/TT-BGDĐT và Công văn 3456/BGDĐT-GDPT); Tích hợp AI có trách nhiệm theo Công văn 2422/BGDĐT.',
          italics: true,
          font: 'Times New Roman',
          size: 22,
        }),
      ],
    })
  );

  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 4, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'STT', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 17, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Bài học / Chủ đề', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 7, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Số tiết (PPCT)', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 7, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Thời điểm', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 13, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Thiết bị dạy học & Học liệu', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 8, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Địa điểm dạy học', bold: true, font: 'Times New Roman', size: 22 })],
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
                text: 'Yêu cầu cần đạt (Tích hợp YCCĐ Môn học, [Yêu cầu An toàn mạng toàn diện - ATM] & Tích hợp AI CV 2422)',
                bold: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 16, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'Chỉ báo NLS (CV 3456), Mã ATM & Minh chứng đánh giá',
                bold: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const dataRows = filteredLessons.map(
    (row, idx) =>
      new TableRow({
        children: [
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: String(idx + 1), bold: true, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { after: 40, line: 264 },
                children: [
                  new TextRun({
                    text: row.lessonTitle,
                    bold: true,
                    font: 'Times New Roman',
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: 250 },
                children: [
                  new TextRun({
                    text: row.topic,
                    italics: true,
                    color: '475569',
                    font: 'Times New Roman',
                    size: 20,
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
                alignment: AlignmentType.CENTER,
                spacing: { after: 30 },
                children: [new TextRun({ text: row.periods, bold: true, font: 'Times New Roman', size: 22 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `(Tiết ${row.ppct})`,
                    italics: true,
                    font: 'Times New Roman',
                    size: 20,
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
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: row.week, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { line: 264 },
                children: [new TextRun({ text: row.equipment, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 264 },
                children: [new TextRun({ text: row.location, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: buildRequirementsCellParagraphs(row),
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: buildIndicatorsCellParagraphs(row),
          }),
        ],
      })
  );

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [headerRow, ...dataRows],
    })
  );

  // 4. Phần II. Nhiệm vụ giáo dục khác (nếu có) - Chuẩn Phụ lục 3 Công văn 5512
  children.push(
    new Paragraph({
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({
          text: 'II. NHIỆM VỤ GIÁO DỤC KHÁC (BỒI DƯỠNG HSG, PHỤ TRÁCH CÂU LẠC BỘ CÔNG DÂN SỐ, HỖ TRỢ ĐỒNG NGHIỆP...)',
          bold: true,
          font: 'Times New Roman',
          size: 26,
        }),
      ],
    })
  );

  const otherTaskHeader = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 5, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'STT', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Nội dung công việc', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 18, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Đối tượng', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 13, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Thời gian thực hiện', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 11, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Địa điểm', bold: true, font: 'Times New Roman', size: 22 })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 28, type: WidthType.PERCENTAGE },
        margins: CELL_PADDING,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'Sản phẩm dự kiến & Tích hợp NLS - ATM - AI',
                bold: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const otherTaskRows = (plan.otherTasks || []).map(
    (task, idx) =>
      new TableRow({
        children: [
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: String(idx + 1), bold: true, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { line: 264 },
                children: [new TextRun({ text: task.content, bold: true, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { line: 264 },
                children: [new TextRun({ text: task.targetAudience, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 264 },
                children: [new TextRun({ text: task.timeline, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 264 },
                children: [new TextRun({ text: task.location, font: 'Times New Roman', size: 22 })],
              }),
            ],
          }),
          new TableCell({
            margins: CELL_PADDING,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { line: 264 },
                children: [
                  new TextRun({
                    text: task.expectedProductAndIntegration,
                    font: 'Times New Roman',
                    size: 22,
                  }),
                ],
              }),
            ],
          }),
        ],
      })
  );

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [otherTaskHeader, ...otherTaskRows],
    })
  );

  // 5. Chữ ký Tổ trưởng chuyên môn & Giáo viên (Chuẩn Phụ lục 3 Công văn 5512)
  children.push(
    new Paragraph({ spacing: { before: 220 } }),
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
                  children: [new TextRun({ text: 'TỔ TRƯỞNG CHUYÊN MÔN', bold: true, font: 'Times New Roman', size: 24 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 750 },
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
                  children: [
                    new TextRun({
                      text: '............, ngày ...... tháng ...... năm 202...',
                      italics: true,
                      font: 'Times New Roman',
                      size: 22,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'GIÁO VIÊN', bold: true, font: 'Times New Roman', size: 24 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 650 },
                  children: [new TextRun({ text: '(Ký và ghi rõ họ tên)', italics: true, font: 'Times New Roman', size: 22 })],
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
            size: 23,
          },
          paragraph: {
            spacing: {
              line: 264,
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
              orientation: PageOrientation.LANDSCAPE,
              width: 11906, // A4 portrait width (becomes landscape height)
              height: 16838, // A4 portrait height (becomes landscape width)
            },
            margin: {
              top: 851, // 1.5cm
              right: 851, // 1.5cm
              bottom: 851, // 1.5cm
              left: 1134, // 2.0cm
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
