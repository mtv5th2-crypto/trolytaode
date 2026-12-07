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
  ImageRun,
  PageBreak,
  ShadingType,
} from 'docx';
import { StemLessonPlan } from '../types';

const FONT = 'Times New Roman';
const SIZE_BODY = 24; // 12pt
const SIZE_SMALL = 21; // 10.5pt
const SIZE_HEADING = 26; // 13pt
const SIZE_TITLE = 30; // 15pt

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
};

const CELL_PADDING = {
  top: 80,
  bottom: 80,
  left: 120,
  right: 120,
};

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0)) + ' đ';
}

function pText(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    color?: string;
    spaceBefore?: number;
    spaceAfter?: number;
    indentLeft?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.BOTH,
    spacing: {
      before: opts?.spaceBefore ?? 0,
      after: opts?.spaceAfter ?? 80,
      line: 276,
    },
    indent: opts?.indentLeft ? { left: opts.indentLeft } : undefined,
    children: [
      new TextRun({
        text: text || '',
        font: FONT,
        size: opts?.size ?? SIZE_BODY,
        bold: opts?.bold,
        italics: opts?.italic,
        color: opts?.color ?? '0F172A',
      }),
    ],
  });
}

function sectionHeading(title: string): Paragraph {
  return pText(title, {
    bold: true,
    size: SIZE_HEADING,
    color: '0F172A',
    align: AlignmentType.LEFT,
    spaceBefore: 180,
    spaceAfter: 90,
  });
}

function bulletList(items: string[], prefix = '• '): Paragraph[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .map((item) =>
      pText(`${prefix}${item}`, {
        indentLeft: 280,
        spaceAfter: 60,
      })
    );
}

function makeCell(
  content: string | Paragraph[],
  opts?: {
    bold?: boolean;
    shading?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    widthPercent?: number;
    columnSpan?: number;
    size?: number;
  }
): TableCell {
  const paragraphs = Array.isArray(content)
    ? content
    : String(content || '')
        .split(/\r?\n/)
        .map((line) =>
          pText(line, {
            bold: opts?.bold,
            align: opts?.align ?? AlignmentType.LEFT,
            size: opts?.size ?? SIZE_SMALL,
            spaceAfter: 40,
          })
        );

  return new TableCell({
    verticalAlign: VerticalAlign.CENTER,
    columnSpan: opts?.columnSpan,
    width: opts?.widthPercent ? { size: opts.widthPercent, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.shading
      ? { type: ShadingType.CLEAR, fill: opts.shading, color: 'auto' }
      : undefined,
    margins: CELL_PADDING,
    children: paragraphs.length > 0 ? paragraphs : [pText(' ', { size: SIZE_SMALL })],
  });
}

async function rasterizeImageUrlToPngBytes(
  imageUrl: string,
  targetWidth = 540
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  if (typeof window === 'undefined' || !imageUrl) return null;
  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const naturalW = img.naturalWidth || 960;
          const naturalH = img.naturalHeight || 640;
          const scale = Math.min(1.5, 1100 / Math.max(naturalW, 1));
          const canvasW = Math.max(320, Math.round(naturalW * scale));
          const canvasH = Math.max(220, Math.round(naturalH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = canvasW;
          canvas.height = canvasH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvasW, canvasH);
          ctx.drawImage(img, 0, 0, canvasW, canvasH);
          const pngDataUrl = canvas.toDataURL('image/png');
          const base64 = pngDataUrl.split(',')[1];
          if (!base64) {
            resolve(null);
            return;
          }
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const outW = targetWidth;
          const outH = Math.round((naturalH / Math.max(naturalW, 1)) * outW);
          resolve({ data: bytes, width: outW, height: outH });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imageUrl;
    });
  } catch {
    return null;
  }
}

export async function generateStemLessonDocx(plan: StemLessonPlan): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  // =====================================================
  // PHẦN A: KẾ HOẠCH BÀI DẠY STEM
  // =====================================================
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      },
      rows: [
        new TableRow({
          children: [
            makeCell(
              [
                pText((plan.schoolName || 'TRƯỜNG THPT').toUpperCase(), {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_SMALL,
                  spaceAfter: 30,
                }),
                pText((plan.departmentName || 'TỔ CHUYÊN MÔN').toUpperCase(), {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_SMALL,
                  spaceAfter: 0,
                }),
              ],
              { widthPercent: 50 }
            ),
            makeCell(
              [
                pText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', {
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_SMALL,
                  spaceAfter: 30,
                }),
                pText('Độc lập - Tự do - Hạnh phúc', {
                  bold: true,
                  italic: true,
                  align: AlignmentType.CENTER,
                  size: SIZE_SMALL,
                  spaceAfter: 0,
                }),
              ],
              { widthPercent: 50 }
            ),
          ],
        }),
      ],
    })
  );

  children.push(
    pText('KẾ HOẠCH BÀI DẠY THEO HÌNH THỨC BÀI HỌC STEM', {
      bold: true,
      size: SIZE_TITLE,
      align: AlignmentType.CENTER,
      spaceBefore: 160,
      spaceAfter: 60,
    }),
    pText(`TÊN BÀI HỌC STEM: ${plan.lessonTitle.toUpperCase()}`, {
      bold: true,
      size: SIZE_HEADING,
      align: AlignmentType.CENTER,
      spaceAfter: 40,
    }),
    pText(
      `Môn học: ${plan.subject}  |  Khối lớp: ${plan.grade}  |  Thời lượng: ${plan.periods} tiết (${plan.periods * 45} phút)`,
      { italic: true, align: AlignmentType.CENTER, spaceAfter: 30 }
    ),
    pText(
      `Sản phẩm STEM dự kiến: ${plan.productName}  |  Giáo viên soạn: ${plan.teacherName}`,
      { italic: true, align: AlignmentType.CENTER, spaceAfter: 160 }
    )
  );

  // I. Yêu cầu & Tích hợp S-T-E-M
  children.push(sectionHeading('I. TÍCH HỢP KIẾN THỨC S-T-E-M VÀ YÊU CẦU BÀI HỌC STEM'));
  const stem = plan.requirementsMet?.stemIntegration;
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            makeCell('Lĩnh vực STEM', { bold: true, shading: 'E2E8F0', widthPercent: 26, align: AlignmentType.CENTER }),
            makeCell('Kiến thức và kỹ năng tích hợp trong bài dạy', { bold: true, shading: 'E2E8F0', widthPercent: 74 }),
          ],
        }),
        new TableRow({
          children: [
            makeCell('S - Khoa học (Science)', { bold: true }),
            makeCell(stem?.science || ''),
          ],
        }),
        new TableRow({
          children: [
            makeCell('T - Công nghệ (Technology)', { bold: true }),
            makeCell(stem?.technology || ''),
          ],
        }),
        new TableRow({
          children: [
            makeCell('E - Kỹ thuật (Engineering)', { bold: true }),
            makeCell(stem?.engineering || ''),
          ],
        }),
        new TableRow({
          children: [
            makeCell('M - Toán học (Mathematics)', { bold: true }),
            makeCell(stem?.mathematics || ''),
          ],
        }),
      ],
    })
  );

  children.push(
    pText(`• Tính thực tiễn: ${plan.requirementsMet?.practicalValue || ''}`, { spaceBefore: 100, indentLeft: 200 }),
    pText(`• Khuyến khích tư duy sáng tạo: ${plan.requirementsMet?.creativeThinking || ''}`, { indentLeft: 200 }),
    pText(`• Tăng cường vận dụng kiến thức vào thực tế: ${plan.requirementsMet?.realWorldApplication || ''}`, { indentLeft: 200 })
  );

  // II. Mục tiêu & Tiêu chí sản phẩm
  children.push(sectionHeading('II. MỤC TIÊU BÀI HỌC VÀ TIÊU CHÍ SẢN PHẨM'));
  children.push(pText('1. Về kiến thức:', { bold: true, spaceAfter: 40 }));
  children.push(...bulletList(plan.objectives?.knowledge || []));
  children.push(pText('2. Về năng lực STEM:', { bold: true, spaceBefore: 60, spaceAfter: 40 }));
  children.push(...bulletList(plan.objectives?.stemCompetencies || []));
  children.push(pText('3. Về phẩm chất:', { bold: true, spaceBefore: 60, spaceAfter: 40 }));
  children.push(...bulletList(plan.objectives?.qualities || []));
  children.push(pText('4. Tiêu chí yêu cầu đối với sản phẩm STEM:', { bold: true, spaceBefore: 60, spaceAfter: 40 }));
  children.push(...bulletList(plan.productCriteria || [], '✓ '));

  // III. Lưu ý thiết kế & Chuẩn bị nguyên vật liệu
  children.push(sectionHeading('III. LƯU Ý KHI THIẾT KẾ VÀ CHUẨN BỊ NGUYÊN VẬT LIỆU'));
  children.push(
    pText(`• Lựa chọn vấn đề phù hợp: ${plan.designNotes?.problemSelection || ''}`, { indentLeft: 200 }),
    pText(`• Xây dựng kế hoạch chi tiết: ${plan.designNotes?.detailedPlanNote || ''}`, { indentLeft: 200 }),
    pText(`• Tạo môi trường học tập tích cực: ${plan.designNotes?.positiveEnvironment || ''}`, { indentLeft: 200 }),
    pText('• Nguyên vật liệu & thiết bị cần chuẩn bị:', { bold: true, spaceBefore: 60, spaceAfter: 40 })
  );
  children.push(...bulletList(plan.designNotes?.materialsPrep || []));

  // IV. Hình ảnh sản phẩm minh họa
  if (Array.isArray(plan.illustrations) && plan.illustrations.length > 0) {
    children.push(sectionHeading('IV. HÌNH ẢNH SẢN PHẨM MINH HỌA VÀ BẢN VẼ KỸ THUẬT'));
    for (let i = 0; i < plan.illustrations.length; i++) {
      const ill = plan.illustrations[i];
      const rasterized = await rasterizeImageUrlToPngBytes(ill.imageUrl, 500);
      if (rasterized) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 80, after: 60 },
            children: [
              new ImageRun({
                data: rasterized.data,
                transformation: {
                  width: rasterized.width,
                  height: rasterized.height,
                },
              }),
            ],
          }),
          pText(`Hình ${i + 1}. ${ill.caption || ill.title}`, {
            italic: true,
            align: AlignmentType.CENTER,
            size: SIZE_SMALL,
            spaceAfter: 120,
          })
        );
      }
    }
  }

  // V. Tiến trình tổ chức dạy học STEM (9 bước)
  children.push(sectionHeading('V. TIẾN TRÌNH TỔ CHỨC DẠY HỌC BÀI HỌC STEM (9 BƯỚC)'));
  const stepRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        makeCell('Bước / Thời lượng', { bold: true, shading: 'E2E8F0', widthPercent: 18, align: AlignmentType.CENTER }),
        makeCell('Mục tiêu & Hoạt động của GV', { bold: true, shading: 'E2E8F0', widthPercent: 32 }),
        makeCell('Hoạt động của Học sinh', { bold: true, shading: 'E2E8F0', widthPercent: 30 }),
        makeCell('Sản phẩm dự kiến', { bold: true, shading: 'E2E8F0', widthPercent: 20 }),
      ],
    }),
  ];

  for (const step of plan.steps9 || []) {
    stepRows.push(
      new TableRow({
        children: [
          makeCell([
            pText(step.stepName || `Bước ${step.stepNumber}`, { bold: true, size: SIZE_SMALL, spaceAfter: 40 }),
            pText(`(${step.durationMinutes} phút)`, { italic: true, size: SIZE_SMALL, spaceAfter: 0 }),
          ]),
          makeCell([
            pText(`Mục tiêu: ${step.objective}`, { italic: true, size: SIZE_SMALL, spaceAfter: 50 }),
            pText(`GV: ${step.teacherActivity}`, { size: SIZE_SMALL, spaceAfter: 0 }),
          ]),
          makeCell(step.studentActivity || '', { size: SIZE_SMALL }),
          makeCell(step.expectedProduct || '', { size: SIZE_SMALL }),
        ],
      })
    );
  }

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: stepRows,
    })
  );

  // VI. Bảng đánh giá Rubric
  if (Array.isArray(plan.assessmentRubric) && plan.assessmentRubric.length > 0) {
    children.push(sectionHeading('VI. BẢNG TIÊU CHÍ ĐÁNH GIÁ (RUBRIC ĐỊNH LƯỢNG & ĐỊNH TÍNH)'));
    const rubricRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('Tiêu chí đánh giá', { bold: true, shading: 'E2E8F0', widthPercent: 22 }),
          makeCell('Điểm', { bold: true, shading: 'E2E8F0', widthPercent: 8, align: AlignmentType.CENTER }),
          makeCell('Xuất sắc / Tốt', { bold: true, shading: 'E2E8F0', widthPercent: 24 }),
          makeCell('Khá', { bold: true, shading: 'E2E8F0', widthPercent: 18 }),
          makeCell('Đạt', { bold: true, shading: 'E2E8F0', widthPercent: 14 }),
          makeCell('Cần cải thiện', { bold: true, shading: 'E2E8F0', widthPercent: 14 }),
        ],
      }),
      ...plan.assessmentRubric.map(
        (r) =>
          new TableRow({
            children: [
              makeCell(r.criteria, { bold: true }),
              makeCell(String(r.maxScore), { align: AlignmentType.CENTER, bold: true }),
              makeCell(r.excellent),
              makeCell(r.good),
              makeCell(r.pass),
              makeCell(r.needImprovement),
            ],
          })
      ),
    ];
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: rubricRows,
      })
    );
  }

  // =====================================================
  // PHẦN B: PHIẾU HỌC TẬP HỌC SINH (QUY TRÌNH THIẾT KẾ KỸ THUẬT 7 BƯỚC)
  // =====================================================
  const ws = plan.studentWorksheet;
  if (ws) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      pText('PHIẾU HỌC TẬP HỌC SINH', {
        bold: true,
        size: SIZE_TITLE,
        align: AlignmentType.CENTER,
        spaceAfter: 40,
      }),
      pText(`CHỦ ĐỀ STEM: ${plan.lessonTitle.toUpperCase()}`, {
        bold: true,
        size: SIZE_HEADING,
        align: AlignmentType.CENTER,
        spaceAfter: 40,
      }),
      pText(`Sản phẩm: ${plan.productName}`, {
        italic: true,
        align: AlignmentType.CENTER,
        spaceAfter: 60,
      }),
      pText('Tên nhóm: ..............................................   Lớp: ..................   Ngày thực hiện: ....../....../20......', {
        spaceAfter: 120,
      })
    );

    // Bước 1: Vấn đề
    children.push(sectionHeading('1. VẤN ĐỀ'));
    children.push(pText(`Vấn đề cần giải quyết: ${ws.step1Problem?.problemStatement || ''}`));
    children.push(pText('Câu hỏi tìm hiểu kiến thức nền:', { bold: true, spaceAfter: 40 }));
    for (const q of ws.step1Problem?.backgroundQuestions || []) {
      children.push(pText(`- ${q}`, { indentLeft: 200, spaceAfter: 30 }));
      children.push(pText('Trả lời: ...........................................................................................................................', { indentLeft: 320, spaceAfter: 50 }));
    }
    children.push(pText(`Vật liệu / dụng cụ được cung cấp: ${(ws.step1Problem?.providedMaterials || []).join(', ')}`, { spaceBefore: 40 }));

    // Bước 2: Ý tưởng (4 ô phác thảo)
    children.push(sectionHeading('2. Ý TƯỞNG'));
    children.push(pText(ws.step2Ideas?.instruction || 'Phác thảo 4 ý tưởng thiết kế của nhóm vào các ô bên dưới, sau đó khoanh tròn ý tưởng tốt nhất.'));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              makeCell('Ý tưởng 1:\n\n\n\n\n', { bold: true, widthPercent: 50 }),
              makeCell('Ý tưởng 2:\n\n\n\n\n', { bold: true, widthPercent: 50 }),
            ],
          }),
          new TableRow({
            children: [
              makeCell('Ý tưởng 3:\n\n\n\n\n', { bold: true, widthPercent: 50 }),
              makeCell('Ý tưởng 4:\n\n\n\n\n', { bold: true, widthPercent: 50 }),
            ],
          }),
        ],
      })
    );

    // Bước 3: Lập kế hoạch
    children.push(sectionHeading('3. LẬP KẾ HOẠCH'));
    children.push(pText(ws.step3Plan?.sketchInstruction || 'Phác họa chi tiết sản phẩm đã chọn và chỉ rõ các nguyên lí / kiến thức nền áp dụng:'));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              makeCell('KHUNG BẢN VẼ PHÁC HỌA SẢN PHẨM (ghi rõ kích thước, cấu tạo và nguyên lí áp dụng):\n\n\n\n\n\n\n', {
                bold: true,
                widthPercent: 100,
              }),
            ],
          }),
        ],
      })
    );
    children.push(
      pText(`Danh sách vật liệu nhóm cần chuẩn bị: ${(ws.step3Plan?.requiredMaterialsHint || []).join(', ')}`, { spaceBefore: 80 }),
      pText('Phân công nhiệm vụ các thành viên trong nhóm:', { bold: true, spaceAfter: 40 }),
      ...bulletList(ws.step3Plan?.teamRoles || [])
    );

    // Bước 4: Tạo dựng
    children.push(sectionHeading('4. TẠO DỰNG'));
    children.push(pText('Các bước thực hiện chế tạo sản phẩm:', { bold: true, spaceAfter: 40 }));
    children.push(...bulletList(ws.step4Create?.buildSteps || []));
    children.push(pText('Lưu ý an toàn khi sử dụng dụng cụ và thiết bị:', { bold: true, spaceBefore: 40, spaceAfter: 40 }));
    children.push(...bulletList(ws.step4Create?.safetyNotes || [], '⚠ '));

    // Bước 5: Kiểm tra
    children.push(sectionHeading('5. KIỂM TRA'));
    const testRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('Câu hỏi kiểm tra thử nghiệm sản phẩm', { bold: true, shading: 'E2E8F0', widthPercent: 74 }),
          makeCell('Có', { bold: true, shading: 'E2E8F0', widthPercent: 13, align: AlignmentType.CENTER }),
          makeCell('Chưa', { bold: true, shading: 'E2E8F0', widthPercent: 13, align: AlignmentType.CENTER }),
        ],
      }),
      ...(ws.step5Test?.testQuestions || []).map(
        (q) =>
          new TableRow({
            children: [
              makeCell(q),
              makeCell('☐', { align: AlignmentType.CENTER }),
              makeCell('☐', { align: AlignmentType.CENTER }),
            ],
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: TABLE_BORDERS, rows: testRows }));

    children.push(pText('Bảng nhận xét sau khi thử nghiệm:', { bold: true, spaceBefore: 80, spaceAfter: 40 }));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            tableHeader: true,
            children: [
              makeCell('Thành phần tốt', { bold: true, shading: 'DCFCE7', widthPercent: 50, align: AlignmentType.CENTER }),
              makeCell('Thành phần chưa tốt', { bold: true, shading: 'FEE2E2', widthPercent: 50, align: AlignmentType.CENTER }),
            ],
          }),
          new TableRow({
            children: [
              makeCell('\n\n\n\n'),
              makeCell('\n\n\n\n'),
            ],
          }),
        ],
      })
    );

    // Bước 6: Cải thiện
    children.push(sectionHeading('6. CẢI THIỆN'));
    for (const q of ws.step6Improve?.guidingQuestions || []) {
      children.push(pText(`• ${q}`, { indentLeft: 200, spaceAfter: 30 }));
      children.push(pText('........................................................................................................................................', { indentLeft: 260, spaceAfter: 60 }));
    }

    // Bước 7: Chia sẻ
    children.push(sectionHeading('7. CHIA SẺ'));
    children.push(pText('a) Bảng tính chi phí sản phẩm:', { bold: true, spaceAfter: 50 }));
    const costs = ws.step7Share?.estimatedCosts || [];
    const totalCost = costs.reduce((acc, item) => acc + (Number(item.totalPrice) || 0), 0);
    const costRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('Tên vật liệu', { bold: true, shading: 'E2E8F0', widthPercent: 34 }),
          makeCell('Đơn vị tính', { bold: true, shading: 'E2E8F0', widthPercent: 16, align: AlignmentType.CENTER }),
          makeCell('Đơn giá', { bold: true, shading: 'E2E8F0', widthPercent: 18, align: AlignmentType.RIGHT }),
          makeCell('Số lượng', { bold: true, shading: 'E2E8F0', widthPercent: 12, align: AlignmentType.CENTER }),
          makeCell('Thành tiền', { bold: true, shading: 'E2E8F0', widthPercent: 20, align: AlignmentType.RIGHT }),
        ],
      }),
      ...costs.map(
        (c) =>
          new TableRow({
            children: [
              makeCell(c.name),
              makeCell(c.unit, { align: AlignmentType.CENTER }),
              makeCell(formatVnd(c.unitPrice), { align: AlignmentType.RIGHT }),
              makeCell(String(c.quantity), { align: AlignmentType.CENTER }),
              makeCell(formatVnd(c.totalPrice), { align: AlignmentType.RIGHT }),
            ],
          })
      ),
      new TableRow({
        children: [
          makeCell('TỔNG CHI PHÍ DỰ KIẾN', { bold: true, shading: 'F1F5F9', columnSpan: 4, align: AlignmentType.RIGHT }),
          makeCell(formatVnd(totalCost), { bold: true, shading: 'F1F5F9', align: AlignmentType.RIGHT }),
        ],
      }),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: TABLE_BORDERS, rows: costRows }));

    children.push(pText('b) Dàn ý thuyết trình chia sẻ sản phẩm:', { bold: true, spaceBefore: 100, spaceAfter: 50 }));
    for (const item of ws.step7Share?.presentationOutline || []) {
      children.push(
        pText(`${item.label}. ${item.title}: ${item.prompt}`, {
          indentLeft: 200,
          spaceAfter: 50,
        })
      );
    }

    // Phiếu đánh giá chéo các nhóm (8 nhóm x 7 tiêu chí, thang 5 sao)
    children.push(sectionHeading('PHIẾU ĐÁNH GIÁ CHÉO GIỮA CÁC NHÓM'));
    children.push(
      pText('Quy ước thang điểm 5 sao: Xuất sắc = 5 điểm | Tốt = 4 điểm | Khá = 3 điểm | Trung bình = 2 điểm | Yếu = 1 điểm', {
        italic: true,
        size: SIZE_SMALL,
        spaceAfter: 60,
      })
    );
    const peerCriteria = (ws.step7Share?.peerEvaluationCriteria || []).slice(0, 7);
    const groupHeaders = ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8'];
    const peerRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('STT', { bold: true, shading: 'E2E8F0', widthPercent: 6, align: AlignmentType.CENTER }),
          makeCell('Tiêu chí đánh giá sản phẩm', { bold: true, shading: 'E2E8F0', widthPercent: 46 }),
          ...groupHeaders.map((g) =>
            makeCell(g, { bold: true, shading: 'E2E8F0', widthPercent: 6, align: AlignmentType.CENTER })
          ),
        ],
      }),
      ...peerCriteria.map(
        (crit, idx) =>
          new TableRow({
            children: [
              makeCell(String(idx + 1), { align: AlignmentType.CENTER }),
              makeCell(crit),
              ...groupHeaders.map(() => makeCell('', { align: AlignmentType.CENTER })),
            ],
          })
      ),
      new TableRow({
        children: [
          makeCell('TỔNG ĐIỂM', { bold: true, shading: 'F1F5F9', columnSpan: 2, align: AlignmentType.RIGHT }),
          ...groupHeaders.map(() => makeCell('', { shading: 'F1F5F9', align: AlignmentType.CENTER })),
        ],
      }),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: TABLE_BORDERS, rows: peerRows }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, right: 900, bottom: 900, left: 1100 },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
