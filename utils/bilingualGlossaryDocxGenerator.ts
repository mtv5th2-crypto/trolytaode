import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
  VerticalAlign,
} from 'docx';
import { BilingualGlossarySheet } from '../types';

const FONT = 'Times New Roman';

const BORDER_STYLE = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '94A3B8',
};

const CELL_BORDERS = {
  top: BORDER_STYLE,
  bottom: BORDER_STYLE,
  left: BORDER_STYLE,
  right: BORDER_STYLE,
};

export async function generateBilingualGlossaryDocx(
  sheet: BilingualGlossarySheet
): Promise<Blob> {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      { label: 'Từ tiếng Anh / Từ viết tắt (ghi đầy đủ)', width: 25 },
      { label: 'Ý nghĩa tiếng Việt', width: 24 },
      { label: 'Cách đọc phiên âm', width: 21 },
      { label: 'Ví dụ đơn giản', width: 30 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.width, type: WidthType.PERCENTAGE },
          shading: { fill: '0F4C81', type: ShadingType.CLEAR, color: 'auto' },
          verticalAlign: VerticalAlign.CENTER,
          borders: CELL_BORDERS,
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: col.label,
                  bold: true,
                  font: FONT,
                  size: 22,
                  color: 'FFFFFF',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = sheet.terms.map((item, idx) => {
    const rowFill = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const col1Paragraphs: Paragraph[] = [
      new Paragraph({
        spacing: { after: item.fullForm ? 40 : 20 },
        children: [
          new TextRun({
            text: `${idx + 1}. ${item.term}`,
            bold: true,
            font: FONT,
            size: 23,
            color: '0F172A',
          }),
        ],
      }),
    ];

    if (item.fullForm) {
      col1Paragraphs.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: 'Viết tắt của: ',
              italics: true,
              font: FONT,
              size: 20,
              color: '64748B',
            }),
            new TextRun({
              text: item.fullForm,
              italics: true,
              font: FONT,
              size: 21,
              color: '1D4ED8',
            }),
          ],
        })
      );
    }

    const col2Paragraphs: Paragraph[] = [
      new Paragraph({
        children: [
          new TextRun({
            text: item.vietnameseMeaning,
            font: FONT,
            size: 22,
            color: '0F172A',
          }),
        ],
      }),
    ];

    const col3Paragraphs: Paragraph[] = [
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: item.ipaPronunciation,
            bold: true,
            font: FONT,
            size: 21,
            color: '0369A1',
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `Đọc gần âm: ${item.vietnamesePhonetic}`,
            italics: true,
            font: FONT,
            size: 20,
            color: '475569',
          }),
        ],
      }),
    ];

    const col4Paragraphs: Paragraph[] = [
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: item.simpleExampleEn,
            font: FONT,
            size: 21,
            color: '0F172A',
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `→ ${item.simpleExampleVi}`,
            italics: true,
            font: FONT,
            size: 20,
            color: '475569',
          }),
        ],
      }),
    ];

    return new TableRow({
      cantSplit: true,
      children: [
        { children: col1Paragraphs, width: 25 },
        { children: col2Paragraphs, width: 24 },
        { children: col3Paragraphs, width: 21 },
        { children: col4Paragraphs, width: 30 },
      ].map(
        (cell) =>
          new TableCell({
            width: { size: cell.width, type: WidthType.PERCENTAGE },
            shading: { fill: rowFill, type: ShadingType.CLEAR, color: 'auto' },
            verticalAlign: VerticalAlign.TOP,
            borders: CELL_BORDERS,
            margins: { top: 90, bottom: 90, left: 110, right: 110 },
            children: cell.children,
          })
      ),
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 850, bottom: 850, left: 850, right: 850 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: 'BẢNG THUẬT NGỮ SONG NGỮ ANH – VIỆT MÔN TIN HỌC',
                bold: true,
                font: FONT,
                size: 28,
                color: '0F4C81',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `${sheet.grade}  •  ${sheet.topic}`,
                bold: true,
                font: FONT,
                size: 23,
                color: '334155',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `Phạm vi: ${sheet.lessonTitle} (${sheet.textbookPages})  •  Tổng số: ${sheet.terms.length} thuật ngữ`,
                italics: true,
                font: FONT,
                size: 21,
                color: '64748B',
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...dataRows],
          }),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}
