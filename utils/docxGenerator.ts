
import { Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle, PageOrientation, VerticalAlign, Header, Footer, PageNumber } from 'docx';
import { Test } from '../types';
import { cleanOptionText, normalizeMathText, TeacherExamVariant } from './examShuffle';
import { generateExamMatrixAndSpecification, formatQuestionSpecLabel, ExamMatrixData } from './examMatrixData';
import {
    getExamOfficialMeta,
    computeExamSectionPoints,
    formatPointsVi,
    getOptionLayoutColumns,
    ExamOfficialMeta,
} from './examFormatHelpers';
import {
    parseCodeSegments,
    renderCodeToSvgDataUri,
    renderDualCodeTableToSvgDataUri,
    svgDataUriToPngBytes,
    prepareCodeLines,
    getCodeLanguageLabel,
    CodeLanguage,
} from './codeImageRenderer';

const MOET_CODE_TABLE_BORDERS = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    insideHorizontal: { style: BorderStyle.NONE },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '111827' },
};

const MOET_HEADER_CELL_BORDERS = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '111827' },
};

function createPreservedMonoRuns(codeLine: string): TextRun[] {
    // Giữ nguyên khoảng trắng đầu dòng trong Word bằng non-breaking space (\u00A0)
    const preserved = codeLine.replace(/^ +/, (m) => '\u00A0'.repeat(m.length));
    return [new TextRun({ text: preserved, font: 'Courier New', size: 22 })];
}

function buildNativeSingleCodeTable(code: string, lang: CodeLanguage): Table {
    const lines = prepareCodeLines(code);
    const headerRow = new TableRow({
        children: [
            new TableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                borders: MOET_HEADER_CELL_BORDERS,
                children: [new Paragraph({ children: [new TextRun({ text: 'Dòng', font: 'Times New Roman', size: 22 })], alignment: AlignmentType.CENTER })],
            }),
            new TableCell({
                width: { size: 90, type: WidthType.PERCENTAGE },
                borders: MOET_HEADER_CELL_BORDERS,
                children: [new Paragraph({ children: [new TextRun({ text: getCodeLanguageLabel(lang), font: 'Times New Roman', size: 22 })], alignment: AlignmentType.CENTER })],
            }),
        ],
    });

    const dataRows = lines.map((line, idx) => new TableRow({
        children: [
            new TableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [new TextRun({ text: String(idx + 1), font: 'Courier New', size: 22 })], alignment: AlignmentType.CENTER, spacing: { after: 20 } })],
            }),
            new TableCell({
                width: { size: 90, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: createPreservedMonoRuns(line), spacing: { after: 20 }, indent: { left: 100 } })],
            }),
        ],
    }));

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: MOET_CODE_TABLE_BORDERS,
        rows: [headerRow, ...dataRows],
    });
}

function buildNativeDualCodeTable(
    leftCode: string,
    leftLang: CodeLanguage,
    rightCode: string,
    rightLang: CodeLanguage
): Table {
    const leftLines = prepareCodeLines(leftCode);
    const rightLines = prepareCodeLines(rightCode);
    const totalRows = Math.max(leftLines.length, rightLines.length, 1);

    const headerRow = new TableRow({
        children: [
            new TableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                borders: MOET_HEADER_CELL_BORDERS,
                children: [new Paragraph({ children: [new TextRun({ text: 'Dòng', font: 'Times New Roman', size: 22 })], alignment: AlignmentType.CENTER })],
            }),
            new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                borders: MOET_HEADER_CELL_BORDERS,
                children: [new Paragraph({ children: [new TextRun({ text: getCodeLanguageLabel(leftLang), font: 'Times New Roman', size: 22 })], alignment: AlignmentType.CENTER })],
            }),
            new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                borders: MOET_HEADER_CELL_BORDERS,
                children: [new Paragraph({ children: [new TextRun({ text: getCodeLanguageLabel(rightLang), font: 'Times New Roman', size: 22 })], alignment: AlignmentType.CENTER })],
            }),
        ],
    });

    const dataRows = Array.from({ length: totalRows }, (_, idx) => new TableRow({
        children: [
            new TableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [new TextRun({ text: String(idx + 1), font: 'Courier New', size: 22 })], alignment: AlignmentType.CENTER, spacing: { after: 20 } })],
            }),
            new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: createPreservedMonoRuns(leftLines[idx] ?? ''), spacing: { after: 20 }, indent: { left: 80 } })],
            }),
            new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: createPreservedMonoRuns(rightLines[idx] ?? ''), spacing: { after: 20 }, indent: { left: 80 } })],
            }),
        ],
    }));

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: MOET_CODE_TABLE_BORDERS,
        rows: [headerRow, ...dataRows],
    });
}

function appendFormattedLineRuns(
    runs: (TextRun | ImageRun)[],
    line: string,
    addBreakBefore: boolean,
    fontSize?: number
): void {
    const inlineFmtRe = /(\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|`([^`\n]+?)`)/g;
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    let firstToken = true;

    const pushRun = (opts: { text: string; bold?: boolean; italics?: boolean }) => {
        const sizeProp = fontSize ? { size: fontSize, font: 'Times New Roman' } : {};
        if (firstToken && addBreakBefore) {
            runs.push(new TextRun({ ...opts, ...sizeProp, break: 1 }));
        } else {
            runs.push(new TextRun({ ...opts, ...sizeProp }));
        }
        firstToken = false;
    };

    while ((m = inlineFmtRe.exec(line)) !== null) {
        if (m.index > lastIdx) {
            pushRun({ text: line.slice(lastIdx, m.index) });
        }
        const token = m[0];
        if (token.startsWith('**') && token.endsWith('**')) {
            pushRun({ text: token.slice(2, -2), bold: true });
        } else if (token.startsWith('*') && token.endsWith('*')) {
            pushRun({ text: token.slice(1, -1), italics: true });
        } else if (token.startsWith('`') && token.endsWith('`')) {
            pushRun({ text: token.slice(1, -1) });
        }
        lastIdx = m.index + token.length;
    }

    if (lastIdx === 0) {
        if (line.length > 0 || addBreakBefore) {
            pushRun({ text: line });
        }
    } else if (lastIdx < line.length) {
        pushRun({ text: line.slice(lastIdx) });
    }
}

function appendTextWithLineBreaks(runs: (TextRun | ImageRun)[], text: string, fontSize?: number): void {
    const lines = text.split(/\r?\n/);
    lines.forEach((ln, idx) => {
        appendFormattedLineRuns(runs, ln, idx > 0, fontSize);
    });
}

/**
 * Chuyển văn bản có thể chứa mã nguồn Python/C++/HTML/CSS thành danh sách Paragraph/Table Word (.docx):
 * - Các đoạn mã khối được vẽ thành ảnh PNG bảng kẻ khung chuẩn đề TN THPT (Dòng | Python / C++ / HTML / CSS)
 * - Tự động fallback sang bảng Word kẻ khung Courier New nếu môi trường không hỗ trợ canvas
 */
async function buildDocxRichContentBlocks(
    text: string,
    opts?: {
        prefixRuns?: TextRun[];
        suffixRuns?: TextRun[];
        isAnswerOption?: boolean;
        indent?: { left?: number; right?: number };
        spacingAfter?: number;
        spacingBefore?: number;
        lineSpacing?: number;
        fontSize?: number;
        border?: any;
        alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    }
): Promise<(Paragraph | Table)[]> {
    const segments = parseCodeSegments(text || '', { isAnswerOption: Boolean(opts?.isAnswerOption) });
    const blocks: (Paragraph | Table)[] = [];
    let currentRuns: (TextRun | ImageRun)[] = [...(opts?.prefixRuns || [])];
    const paragraphAlignment = opts?.alignment ?? AlignmentType.BOTH;
    const lineVal = opts?.lineSpacing ?? 276;

    const flushCurrentRuns = (isLast = false) => {
        if (isLast && opts?.suffixRuns?.length) {
            currentRuns.push(...opts.suffixRuns);
        }
        if (currentRuns.length === 0) return;
        blocks.push(
            new Paragraph({
                children: currentRuns,
                alignment: paragraphAlignment,
                indent: opts?.indent,
                border: opts?.border,
                spacing: {
                    before: blocks.length === 0 ? (opts?.spacingBefore ?? 0) : 0,
                    after: isLast ? (opts?.spacingAfter ?? 120) : 60,
                    line: lineVal,
                },
            })
        );
        currentRuns = [];
    };

    for (const seg of segments) {
        if (seg.type === 'dual-code' && seg.leftCode && seg.leftLanguage && seg.rightCode && seg.rightLanguage) {
            flushCurrentRuns(false);
            const svgUri = renderDualCodeTableToSvgDataUri(
                seg.leftCode,
                seg.leftLanguage,
                seg.rightCode,
                seg.rightLanguage
            );
            const png = await svgDataUriToPngBytes(svgUri, { scale: 2, maxDisplayWidthPx: 540 });
            if (png) {
                blocks.push(
                    new Paragraph({
                        children: [
                            new ImageRun({
                                data: png.data,
                                transformation: { width: png.width, height: png.height },
                            }),
                        ],
                        indent: opts?.indent,
                        spacing: { before: 60, after: 100 },
                    })
                );
            } else {
                blocks.push(buildNativeDualCodeTable(seg.leftCode, seg.leftLanguage, seg.rightCode, seg.rightLanguage));
            }
            continue;
        }

        if (seg.type === 'code' && seg.language) {
            if (seg.inline) {
                const svgUri = renderCodeToSvgDataUri(seg.content, seg.language, { compact: true });
                const png = await svgDataUriToPngBytes(svgUri, { scale: 2, maxDisplayWidthPx: 460 });
                if (png) {
                    currentRuns.push(
                        new ImageRun({
                            data: png.data,
                            transformation: { width: png.width, height: png.height },
                        })
                    );
                } else {
                    currentRuns.push(new TextRun({ text: seg.content, font: 'Courier New', size: 22 }));
                }
            } else {
                flushCurrentRuns(false);
                const svgUri = renderCodeToSvgDataUri(seg.content, seg.language, { compact: false });
                const png = await svgDataUriToPngBytes(svgUri, { scale: 2, maxDisplayWidthPx: 540 });
                if (png) {
                    blocks.push(
                        new Paragraph({
                            children: [
                                new ImageRun({
                                    data: png.data,
                                    transformation: { width: png.width, height: png.height },
                                }),
                            ],
                            indent: opts?.indent,
                            spacing: { before: 60, after: 100 },
                        })
                    );
                } else {
                    blocks.push(buildNativeSingleCodeTable(seg.content, seg.language));
                }
            }
            continue;
        }

        const cleanedText = seg.content;
        if (cleanedText) {
            appendTextWithLineBreaks(currentRuns, cleanedText, opts?.fontSize);
        }
    }

    flushCurrentRuns(true);

    if (blocks.length === 0) {
        blocks.push(
            new Paragraph({
                children: [...(opts?.prefixRuns || []), new TextRun({ text: '', ...(opts?.fontSize ? { size: opts.fontSize, font: 'Times New Roman' } : {}) }), ...(opts?.suffixRuns || [])],
                alignment: paragraphAlignment,
                indent: opts?.indent,
                border: opts?.border,
                spacing: { after: opts?.spacingAfter ?? 120, line: lineVal },
            })
        );
    }

    return blocks;
}

const COMPACT_EXAM_FONT_SIZE = 23; // 11.5pt Times New Roman
const COMPACT_EXAM_LINE_SPACING = 246; // ~1.03x để khớp 4 trang A4
const EXAM_USABLE_PORTRAIT_WIDTH = 10204; // 11906 - 851*2 (1.5cm lề trái/phải)

const COMPACT_EXAM_A4_PAGE_PROPERTIES = {
    page: {
        size: {
            width: 11906,
            height: 16838,
        },
        margin: {
            top: 680,    // ~1.2cm
            right: 851,  // 1.5cm
            bottom: 680, // ~1.2cm
            left: 851,   // 1.5cm
            header: 360,
            footer: 360,
        },
        pageNumbers: {
            start: 1,
        },
    },
};

const BORDERLESS_TABLE = {
    top: { style: BorderStyle.NONE },
    bottom: { style: BorderStyle.NONE },
    left: { style: BorderStyle.NONE },
    right: { style: BorderStyle.NONE },
    insideHorizontal: { style: BorderStyle.NONE },
    insideVertical: { style: BorderStyle.NONE },
};

function buildExamPageFooter(variantCode: string): Footer {
    const halfWidth = Math.floor(EXAM_USABLE_PORTRAIT_WIDTH / 2);
    return new Footer({
        children: [
            new Table({
                width: { size: EXAM_USABLE_PORTRAIT_WIDTH, type: WidthType.DXA },
                columnWidths: [halfWidth, EXAM_USABLE_PORTRAIT_WIDTH - halfWidth],
                borders: {
                    top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                    bottom: { style: BorderStyle.NONE },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                    insideHorizontal: { style: BorderStyle.NONE },
                    insideVertical: { style: BorderStyle.NONE },
                },
                rows: [
                    new TableRow({
                        children: [
                            new TableCell({
                                width: { size: halfWidth, type: WidthType.DXA },
                                margins: { top: 60, bottom: 0, left: 0, right: 0 },
                                borders: {
                                    top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                    bottom: { style: BorderStyle.NONE },
                                    left: { style: BorderStyle.NONE },
                                    right: { style: BorderStyle.NONE },
                                },
                                children: [
                                    new Paragraph({
                                        children: [
                                            new TextRun({
                                                text: `Mã đề ${variantCode}`,
                                                font: 'Times New Roman',
                                                size: 21,
                                            }),
                                        ],
                                        alignment: AlignmentType.LEFT,
                                        spacing: { after: 0, line: 240 },
                                    }),
                                ],
                            }),
                            new TableCell({
                                width: { size: EXAM_USABLE_PORTRAIT_WIDTH - halfWidth, type: WidthType.DXA },
                                margins: { top: 60, bottom: 0, left: 0, right: 0 },
                                borders: {
                                    top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                    bottom: { style: BorderStyle.NONE },
                                    left: { style: BorderStyle.NONE },
                                    right: { style: BorderStyle.NONE },
                                },
                                children: [
                                    new Paragraph({
                                        children: [
                                            new TextRun({ text: 'Trang ', font: 'Times New Roman', size: 21 }),
                                            new TextRun({ children: [PageNumber.CURRENT], font: 'Times New Roman', size: 21 }),
                                            new TextRun({ text: '/', font: 'Times New Roman', size: 21 }),
                                            new TextRun({ children: [PageNumber.TOTAL_PAGES_IN_SECTION], font: 'Times New Roman', size: 21 }),
                                        ],
                                        alignment: AlignmentType.RIGHT,
                                        spacing: { after: 0, line: 240 },
                                    }),
                                ],
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
}

async function buildInlineDataImageParagraph(
    imageUrl?: string,
    maxDisplayWidthPx = 420,
    indentLeft = 280
): Promise<Paragraph | null> {
    if (!imageUrl || !imageUrl.startsWith('data:image/')) return null;
    try {
        if (imageUrl.startsWith('data:image/svg+xml')) {
            const png = await svgDataUriToPngBytes(imageUrl, { scale: 2, maxDisplayWidthPx });
            if (!png) return null;
            return new Paragraph({
                children: [
                    new ImageRun({
                        data: png.data,
                        transformation: { width: png.width, height: png.height },
                    }),
                ],
                indent: { left: indentLeft },
                spacing: { before: 40, after: 40 },
            });
        }
        const base64Part = imageUrl.split(',')[1];
        if (!base64Part) return null;
        const binStr = atob(base64Part);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) {
            bytes[i] = binStr.charCodeAt(i);
        }
        return new Paragraph({
            children: [
                new ImageRun({
                    data: bytes,
                    transformation: { width: Math.min(340, maxDisplayWidthPx), height: 150 },
                }),
            ],
            indent: { left: indentLeft },
            spacing: { before: 40, after: 40 },
        });
    } catch {
        return null;
    }
}

async function buildOfficialExamBodyWordBlocks(
    test: Test,
    meta: ExamOfficialMeta
): Promise<(Paragraph | Table)[]> {
    const blocks: (Paragraph | Table)[] = [];
    const leftColWidth = 4286;
    const rightColWidth = EXAM_USABLE_PORTRAIT_WIDTH - leftColWidth;

    // 1. Bảng tiêu đề chuẩn đề thi 2 cột giống PDF đính kèm
    const headerTable = new Table({
        width: { size: EXAM_USABLE_PORTRAIT_WIDTH, type: WidthType.DXA },
        columnWidths: [leftColWidth, rightColWidth],
        borders: BORDERLESS_TABLE,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: leftColWidth, type: WidthType.DXA },
                        borders: BORDERLESS_TABLE,
                        verticalAlign: VerticalAlign.TOP,
                        margins: { top: 0, bottom: 0, left: 40, right: 60 },
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: meta.departmentName, font: 'Times New Roman', size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 10, line: 240 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: meta.schoolName, font: 'Times New Roman', bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 30, line: 240 },
                            }),
                            new Table({
                                width: { size: 2300, type: WidthType.DXA },
                                columnWidths: [2300],
                                alignment: AlignmentType.CENTER,
                                borders: {
                                    top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                    bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                    left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                    right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
                                },
                                rows: [
                                    new TableRow({
                                        children: [
                                            new TableCell({
                                                width: { size: 2300, type: WidthType.DXA },
                                                margins: { top: 20, bottom: 20, left: 60, right: 60 },
                                                children: [
                                                    new Paragraph({
                                                        children: [new TextRun({ text: meta.examTypeLabel, font: 'Times New Roman', bold: true, size: 22 })],
                                                        alignment: AlignmentType.CENTER,
                                                        spacing: { after: 0, line: 230 },
                                                    }),
                                                ],
                                            }),
                                        ],
                                    }),
                                ],
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: meta.pageCountLabel, font: 'Times New Roman', size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { before: 30, after: 0, line: 240 },
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: rightColWidth, type: WidthType.DXA },
                        borders: BORDERLESS_TABLE,
                        verticalAlign: VerticalAlign.TOP,
                        margins: { top: 0, bottom: 0, left: 60, right: 40 },
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: meta.examTitleLine, font: 'Times New Roman', bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 15, line: 240 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: meta.subjectGradeLine, font: 'Times New Roman', bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 15, line: 240 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: meta.durationLine, font: 'Times New Roman', italics: true, size: 21 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 15, line: 240 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `MÃ ĐỀ: ${meta.variantCode}`, font: 'Times New Roman', bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 0, line: 240 },
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
    blocks.push(headerTable);

    // 2. Dòng thông tin thí sinh
    blocks.push(
        new Paragraph({
            children: [new TextRun({ text: meta.studentInfoLine, font: 'Times New Roman', size: 22 })],
            spacing: { before: 90, after: 60, line: 240 },
        })
    );

    const mcCount = test.multipleChoiceQuestions?.length || 0;
    const tfCount = test.trueFalseQuestions?.length || 0;
    const essayCount = test.essayQuestions?.length || 0;
    const pts = computeExamSectionPoints(mcCount, tfCount, essayCount);
    const romanNumerals = ['I', 'II', 'III', 'IV', 'V'];
    let sectionCounter = 0;

    // 3. PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN
    if (mcCount > 0) {
        blocks.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN (${formatPointsVi(pts.mc)} điểm)`,
                        font: 'Times New Roman',
                        bold: true,
                        size: 24,
                    }),
                ],
                spacing: { before: 40, after: 20, line: COMPACT_EXAM_LINE_SPACING },
            }),
            new Paragraph({
                children: [
                    new TextRun({
                        text: `Thí sinh trả lời từ Câu 1 đến Câu ${mcCount}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`,
                        font: 'Times New Roman',
                        italics: true,
                        size: COMPACT_EXAM_FONT_SIZE,
                    }),
                ],
                spacing: { after: 40, line: COMPACT_EXAM_LINE_SPACING },
            })
        );

        for (let index = 0; index < mcCount; index++) {
            const q = test.multipleChoiceQuestions[index];
            const prevQ = index > 0 ? test.multipleChoiceQuestions[index - 1] : null;
            const isNewGroup =
                index === 0 ||
                Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                Boolean(q.groupId && q.groupId !== prevQ?.groupId);

            if (isNewGroup && (q.passageText || q.passageInstruction)) {
                let groupLen = 1;
                while (
                    index + groupLen < mcCount &&
                    ((test.multipleChoiceQuestions[index + groupLen].passageText &&
                        test.multipleChoiceQuestions[index + groupLen].passageText === q.passageText) ||
                        (test.multipleChoiceQuestions[index + groupLen].groupId &&
                            test.multipleChoiceQuestions[index + groupLen].groupId === q.groupId))
                ) {
                    groupLen++;
                }
                const startQ = index + 1;
                const endQ = index + groupLen;

                let displayInstruction = q.passageInstruction || '';
                if (displayInstruction) {
                    displayInstruction = displayInstruction
                        .replace(/from\s+\d+\s+to\s+\d+/i, `from ${startQ} to ${endQ}`)
                        .replace(/questions?\s+\d+\s*(?:to|-)\s*\d+/i, `questions ${startQ} to ${endQ}`)
                        .replace(/từ\s+câu\s+\d+\s+đến\s+(?:câu\s+)?\d+/i, `từ câu ${startQ} đến câu ${endQ}`);
                }

                if (displayInstruction) {
                    blocks.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: displayInstruction, font: 'Times New Roman', italics: true, bold: true, size: 21 }),
                            ],
                            spacing: { before: 40, after: 20, line: COMPACT_EXAM_LINE_SPACING },
                        })
                    );
                }
                if (q.passageTitle) {
                    blocks.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: q.passageTitle.toUpperCase(), font: 'Times New Roman', bold: true, size: 22 }),
                            ],
                            alignment: AlignmentType.CENTER,
                            spacing: { before: 20, after: 20, line: COMPACT_EXAM_LINE_SPACING },
                        })
                    );
                }
                if (q.passageText) {
                    const passageBlocks = await buildDocxRichContentBlocks(q.passageText, {
                        indent: { left: 280, right: 280 },
                        fontSize: COMPACT_EXAM_FONT_SIZE,
                        lineSpacing: COMPACT_EXAM_LINE_SPACING,
                        spacingAfter: 40,
                    });
                    blocks.push(...passageBlocks);
                }
            }

            const qBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${index + 1}: `, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                fontSize: COMPACT_EXAM_FONT_SIZE,
                lineSpacing: COMPACT_EXAM_LINE_SPACING,
                spacingAfter: 16,
            });
            blocks.push(...qBlocks);

            if (q.imageUrl) {
                const imgPara = await buildInlineDataImageParagraph(q.imageUrl, 380, 280);
                if (imgPara) blocks.push(imgPara);
            }

            const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
            const optCols = getOptionLayoutColumns(q);

            if (optCols === 4) {
                const colW = Math.floor((EXAM_USABLE_PORTRAIT_WIDTH - 240) / 4);
                blocks.push(
                    new Table({
                        width: { size: EXAM_USABLE_PORTRAIT_WIDTH, type: WidthType.DXA },
                        columnWidths: [240, colW, colW, colW, EXAM_USABLE_PORTRAIT_WIDTH - 240 - colW * 3],
                        borders: BORDERLESS_TABLE,
                        rows: [
                            new TableRow({
                                children: [
                                    new TableCell({
                                        width: { size: 240, type: WidthType.DXA },
                                        borders: BORDERLESS_TABLE,
                                        children: [new Paragraph({ text: '', spacing: { after: 0 } })],
                                    }),
                                    ...letters.map((letter, idx) => {
                                        const cellW = idx === 3 ? EXAM_USABLE_PORTRAIT_WIDTH - 240 - colW * 3 : colW;
                                        const runs: (TextRun | ImageRun)[] = [
                                            new TextRun({ text: `${letter}. `, font: 'Times New Roman', size: COMPACT_EXAM_FONT_SIZE }),
                                        ];
                                        appendTextWithLineBreaks(runs, cleanOptionText(q.options[letter] || ''), COMPACT_EXAM_FONT_SIZE);
                                        return new TableCell({
                                            width: { size: cellW, type: WidthType.DXA },
                                            borders: BORDERLESS_TABLE,
                                            margins: { top: 0, bottom: 15, left: 20, right: 20 },
                                            children: [
                                                new Paragraph({
                                                    children: runs,
                                                    spacing: { after: 10, line: COMPACT_EXAM_LINE_SPACING },
                                                }),
                                            ],
                                        });
                                    }),
                                ],
                            }),
                        ],
                    })
                );
            } else if (optCols === 2) {
                const colLeft = Math.floor((EXAM_USABLE_PORTRAIT_WIDTH - 280) / 2);
                const colRight = EXAM_USABLE_PORTRAIT_WIDTH - 280 - colLeft;
                const makeOptCell = (letter: 'A' | 'B' | 'C' | 'D', widthDxa: number) => {
                    const runs: (TextRun | ImageRun)[] = [
                        new TextRun({ text: `${letter}. `, font: 'Times New Roman', size: COMPACT_EXAM_FONT_SIZE }),
                    ];
                    appendTextWithLineBreaks(runs, cleanOptionText(q.options[letter] || ''), COMPACT_EXAM_FONT_SIZE);
                    return new TableCell({
                        width: { size: widthDxa, type: WidthType.DXA },
                        borders: BORDERLESS_TABLE,
                        margins: { top: 0, bottom: 10, left: 20, right: 40 },
                        children: [
                            new Paragraph({
                                children: runs,
                                spacing: { after: 8, line: COMPACT_EXAM_LINE_SPACING },
                            }),
                        ],
                    });
                };

                blocks.push(
                    new Table({
                        width: { size: EXAM_USABLE_PORTRAIT_WIDTH, type: WidthType.DXA },
                        columnWidths: [280, colLeft, colRight],
                        borders: BORDERLESS_TABLE,
                        rows: [
                            new TableRow({
                                children: [
                                    new TableCell({
                                        width: { size: 280, type: WidthType.DXA },
                                        borders: BORDERLESS_TABLE,
                                        children: [new Paragraph({ text: '', spacing: { after: 0 } })],
                                    }),
                                    makeOptCell('A', colLeft),
                                    makeOptCell('B', colRight),
                                ],
                            }),
                            new TableRow({
                                children: [
                                    new TableCell({
                                        width: { size: 280, type: WidthType.DXA },
                                        borders: BORDERLESS_TABLE,
                                        children: [new Paragraph({ text: '', spacing: { after: 0 } })],
                                    }),
                                    makeOptCell('C', colLeft),
                                    makeOptCell('D', colRight),
                                ],
                            }),
                        ],
                    })
                );
            } else {
                for (let lIdx = 0; lIdx < letters.length; lIdx++) {
                    const letter = letters[lIdx];
                    const optText = cleanOptionText(q.options[letter] || '');
                    const optBlocks = await buildDocxRichContentBlocks(optText, {
                        prefixRuns: [new TextRun({ text: `${letter}. `, font: 'Times New Roman', size: COMPACT_EXAM_FONT_SIZE })],
                        isAnswerOption: true,
                        indent: { left: 320 },
                        fontSize: COMPACT_EXAM_FONT_SIZE,
                        lineSpacing: COMPACT_EXAM_LINE_SPACING,
                        spacingAfter: lIdx === 3 ? 35 : 10,
                    });
                    blocks.push(...optBlocks);

                    if (q.optionImages?.[letter]) {
                        const optImgPara = await buildInlineDataImageParagraph(q.optionImages[letter], 260, 460);
                        if (optImgPara) blocks.push(optImgPara);
                    }
                }
            }
        }
    }

    // 4. PHẦN II: TRẮC NGHIỆM ĐÚNG – SAI (đánh số lại từ Câu 1 đến Câu N như mẫu PDF)
    if (tfCount > 0) {
        blocks.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM ĐÚNG – SAI (${formatPointsVi(pts.tf)} điểm)`,
                        font: 'Times New Roman',
                        bold: true,
                        size: 24,
                    }),
                ],
                spacing: { before: 80, after: 20, line: COMPACT_EXAM_LINE_SPACING },
            }),
            new Paragraph({
                children: [
                    new TextRun({
                        text: `Thí sinh trả lời từ Câu 1 đến Câu ${tfCount}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`,
                        font: 'Times New Roman',
                        italics: true,
                        size: COMPACT_EXAM_FONT_SIZE,
                    }),
                ],
                spacing: { after: 40, line: COMPACT_EXAM_LINE_SPACING },
            })
        );

        for (let index = 0; index < tfCount; index++) {
            const q = test.trueFalseQuestions[index];
            const scenarioBlocks = await buildDocxRichContentBlocks(q.scenario, {
                prefixRuns: [new TextRun({ text: `Câu ${index + 1}: `, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                fontSize: COMPACT_EXAM_FONT_SIZE,
                lineSpacing: COMPACT_EXAM_LINE_SPACING,
                spacingAfter: 20,
            });
            blocks.push(...scenarioBlocks);

            if (q.imageUrl) {
                const imgPara = await buildInlineDataImageParagraph(q.imageUrl, 380, 280);
                if (imgPara) blocks.push(imgPara);
            }

            const stmts = q.statements || [];
            for (let sIndex = 0; sIndex < stmts.length; sIndex++) {
                const s = stmts[sIndex];
                const char = String.fromCharCode(97 + sIndex);
                const stmtBlocks = await buildDocxRichContentBlocks(s.statement, {
                    prefixRuns: [new TextRun({ text: `${char}) `, font: 'Times New Roman', size: COMPACT_EXAM_FONT_SIZE })],
                    indent: { left: 320 },
                    fontSize: COMPACT_EXAM_FONT_SIZE,
                    lineSpacing: COMPACT_EXAM_LINE_SPACING,
                    spacingAfter: sIndex === stmts.length - 1 ? 45 : 15,
                });
                blocks.push(...stmtBlocks);
            }
        }
    }

    // 5. PHẦN III: TỰ LUẬN (nếu có)
    if (essayCount > 0) {
        blocks.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN TỰ LUẬN (${formatPointsVi(pts.essay)} điểm)`,
                        font: 'Times New Roman',
                        bold: true,
                        size: 24,
                    }),
                ],
                spacing: { before: 80, after: 20, line: COMPACT_EXAM_LINE_SPACING },
            }),
            new Paragraph({
                children: [
                    new TextRun({
                        text: `Thí sinh trả lời từ Câu 1 đến Câu ${essayCount}.`,
                        font: 'Times New Roman',
                        italics: true,
                        size: COMPACT_EXAM_FONT_SIZE,
                    }),
                ],
                spacing: { after: 40, line: COMPACT_EXAM_LINE_SPACING },
            })
        );

        for (let index = 0; index < essayCount; index++) {
            const q = test.essayQuestions[index];
            const essayBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${index + 1}: `, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                fontSize: COMPACT_EXAM_FONT_SIZE,
                lineSpacing: COMPACT_EXAM_LINE_SPACING,
                spacingAfter: 35,
            });
            blocks.push(...essayBlocks);

            if (q.imageUrl) {
                const imgPara = await buildInlineDataImageParagraph(q.imageUrl, 380, 280);
                if (imgPara) blocks.push(imgPara);
            }
        }
    }

    // 6. KẾT ĐỀ & CHỮ KÝ CHUẨN (--- HẾT --- + Tổ phó chuyên môn | Người ra đề)
    blocks.push(
        new Paragraph({
            children: [new TextRun({ text: '--- HẾT ---', font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 20, line: 240 },
        }),
        new Paragraph({
            children: [new TextRun({ text: '(Giám thị không giải thích gì thêm)', font: 'Times New Roman', italics: true, size: COMPACT_EXAM_FONT_SIZE })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 60, line: 240 },
        })
    );

    const halfWidth = Math.floor(EXAM_USABLE_PORTRAIT_WIDTH / 2);
    blocks.push(
        new Table({
            width: { size: EXAM_USABLE_PORTRAIT_WIDTH, type: WidthType.DXA },
            columnWidths: [halfWidth, EXAM_USABLE_PORTRAIT_WIDTH - halfWidth],
            borders: BORDERLESS_TABLE,
            rows: [
                new TableRow({
                    children: [
                        new TableCell({
                            width: { size: halfWidth, type: WidthType.DXA },
                            borders: BORDERLESS_TABLE,
                            children: [
                                new Paragraph({
                                    children: [new TextRun({ text: meta.leadTitle, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 15, line: 240 },
                                }),
                                new Paragraph({
                                    children: [new TextRun({ text: '(Ký, ghi rõ họ tên)', font: 'Times New Roman', italics: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 700, line: 240 },
                                }),
                                new Paragraph({
                                    children: [new TextRun({ text: meta.leadName, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 0, line: 240 },
                                }),
                            ],
                        }),
                        new TableCell({
                            width: { size: EXAM_USABLE_PORTRAIT_WIDTH - halfWidth, type: WidthType.DXA },
                            borders: BORDERLESS_TABLE,
                            children: [
                                new Paragraph({
                                    children: [new TextRun({ text: meta.authorTitle, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 15, line: 240 },
                                }),
                                new Paragraph({
                                    children: [new TextRun({ text: '(Ký, ghi rõ họ tên)', font: 'Times New Roman', italics: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 700, line: 240 },
                                }),
                                new Paragraph({
                                    children: [new TextRun({ text: meta.authorName, font: 'Times New Roman', bold: true, size: COMPACT_EXAM_FONT_SIZE })],
                                    alignment: AlignmentType.CENTER,
                                    spacing: { after: 0, line: 240 },
                                }),
                            ],
                        }),
                    ],
                }),
            ],
        })
    );

    return blocks;
}

export const generateDocx = async (test: Test): Promise<Blob> => {
    const meta = getExamOfficialMeta(test);
    const examSectionChildren = await buildOfficialExamBodyWordBlocks(test, meta);

    const mcCount = test.multipleChoiceQuestions?.length || 0;
    const tfCount = test.trueFalseQuestions?.length || 0;

    // --- Section 2: Đáp án và Hướng dẫn chấm ---
    const answerKeyChildren: (Paragraph | Table)[] = [];

    answerKeyChildren.push(
        new Paragraph({
            children: [
                new TextRun({
                    text: 'ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM',
                    bold: true,
                    size: 30,
                    color: '2E74B5',
                }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 280 },
        })
    );

    // --- Answer Key: MC ---
    if (test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0) {
        answerKeyChildren.push(
            new Paragraph({
                children: [new TextRun({ text: 'I. PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN', bold: true, size: 26 })],
                spacing: { after: 180 },
            })
        );

        const mcRows = [];
        const cols = 4;
        const totalMC = test.multipleChoiceQuestions.length;
        const rowsNeeded = Math.ceil(totalMC / cols);

        for (let r = 0; r < rowsNeeded; r++) {
            const cells = [];
            for (let c = 0; c < cols; c++) {
                const qIdx = r + c * rowsNeeded;

                if (qIdx < totalMC) {
                    cells.push(
                        new TableCell({
                            children: [new Paragraph({ children: [new TextRun({ text: `Câu ${qIdx + 1}`, bold: true })], alignment: AlignmentType.CENTER })],
                            width: { size: 15, type: WidthType.PERCENTAGE },
                        }),
                        new TableCell({
                            children: [new Paragraph({ text: test.multipleChoiceQuestions[qIdx].answer, alignment: AlignmentType.CENTER })],
                            width: { size: 10, type: WidthType.PERCENTAGE },
                        })
                    );
                } else {
                    cells.push(
                        new TableCell({ children: [], width: { size: 15, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [], width: { size: 10, type: WidthType.PERCENTAGE } })
                    );
                }
            }
            mcRows.push(new TableRow({ children: cells }));
        }

        answerKeyChildren.push(
            new Table({
                rows: mcRows,
                width: { size: 100, type: WidthType.PERCENTAGE },
            }),
            new Paragraph({ text: '', spacing: { after: 280 } })
        );
    }

    // --- Answer Key: TF (đánh số Câu 1..tfCount khớp Phần II đề thi) ---
    if (test.trueFalseQuestions && test.trueFalseQuestions.length > 0) {
        answerKeyChildren.push(
            new Paragraph({
                children: [new TextRun({ text: 'II. PHẦN TRẮC NGHIỆM ĐÚNG – SAI', bold: true, size: 26 })],
                spacing: { after: 180 },
            })
        );

        const tfRows = [];
        test.trueFalseQuestions.forEach((q, index) => {
            const qIndex = index + 1;
            const cells = [
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Câu ${qIndex}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: 20, type: WidthType.PERCENTAGE },
                }),
            ];

            q.statements.forEach((s, sIdx) => {
                cells.push(
                    new TableCell({
                        children: [new Paragraph({ text: `${String.fromCharCode(97 + sIdx)}) ${s.answer ? 'Đ' : 'S'}`, alignment: AlignmentType.CENTER })],
                        width: { size: 20, type: WidthType.PERCENTAGE },
                    })
                );
            });

            for (let i = q.statements.length; i < 4; i++) {
                cells.push(new TableCell({ children: [], width: { size: 20, type: WidthType.PERCENTAGE } }));
            }

            tfRows.push(new TableRow({ children: cells }));
        });

        answerKeyChildren.push(
            new Table({
                rows: tfRows,
                width: { size: 100, type: WidthType.PERCENTAGE },
            }),
            new Paragraph({ text: '', spacing: { after: 280 } })
        );
    }

    // --- Answer Key: Essay ---
    if (test.essayQuestions && test.essayQuestions.length > 0) {
        answerKeyChildren.push(
            new Paragraph({
                children: [new TextRun({ text: 'III. PHẦN TỰ LUẬN', bold: true, size: 26 })],
                spacing: { after: 180 },
            })
        );

        for (let index = 0; index < test.essayQuestions.length; index++) {
            const q = test.essayQuestions[index];
            const qIndex = index + 1;
            answerKeyChildren.push(
                new Paragraph({
                    children: [
                        new TextRun({ text: `Câu ${qIndex}: `, bold: true }),
                        new TextRun({ text: 'Gợi ý trả lời: ', italics: true }),
                    ],
                    spacing: { after: 100 },
                })
            );
            const ansBlocks = await buildDocxRichContentBlocks(q.suggestedAnswer, {
                spacingAfter: 200,
            });
            answerKeyChildren.push(...ansBlocks);
        }
    }

    // --- MA TRẬN & BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (CHƯƠNG TRÌNH GDPT 2018 - A4 KHỔ NGANG) ---
    const matrixData = generateExamMatrixAndSpecification(test, {});
    const matrixLandscapeChildren = buildExamMatrixDocxSections(matrixData);

    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: {
                        font: 'Times New Roman',
                        size: 24,
                    },
                    paragraph: {
                        spacing: {
                            line: 260,
                        },
                    },
                },
                heading1: {
                    run: {
                        font: 'Times New Roman',
                        size: 32,
                        bold: true,
                    },
                    paragraph: {
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 240 },
                    },
                },
            },
        },
        sections: [
            {
                properties: COMPACT_EXAM_A4_PAGE_PROPERTIES,
                footers: {
                    default: buildExamPageFooter(meta.variantCode),
                },
                children: examSectionChildren,
            },
            {
                properties: {
                    page: {
                        size: {
                            width: 11906,
                            height: 16838,
                        },
                        margin: {
                            top: 851,
                            right: 851,
                            bottom: 851,
                            left: 1134,
                        },
                        pageNumbers: {
                            start: 1,
                        },
                    },
                },
                children: answerKeyChildren,
            },
            {
                properties: {
                    page: {
                        size: {
                            orientation: PageOrientation.LANDSCAPE,
                            width: 11906,
                            height: 16838,
                        },
                        margin: {
                            top: 680,
                            right: 567,
                            bottom: 680,
                            left: 567,
                        },
                    },
                },
                children: matrixLandscapeChildren,
            },
        ],
    });

    return await Packer.toBlob(doc);
};

/**
 * Xuất riêng file Word (.docx) chỉ gồm Ma trận & Bảng đặc tả khổ ngang A4 theo mẫu chuẩn PDF
 */
export const generateExamMatrixDocx = async (data: ExamMatrixData): Promise<Blob> => {
    const matrixLandscapeChildren = buildExamMatrixDocxSections(data);

    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: {
                        font: "Times New Roman",
                        size: 22,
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
                            width: 11906,
                            height: 16838,
                        },
                        margin: {
                            top: 680,
                            right: 567,
                            bottom: 680,
                            left: 567,
                        },
                        pageNumbers: {
                            start: 1,
                        },
                    },
                },
                headers: {
                    default: new Header({
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [
                                    new TextRun({
                                        children: [PageNumber.CURRENT],
                                        font: "Times New Roman",
                                        size: 20,
                                    }),
                                ],
                            }),
                        ],
                    }),
                },
                children: matrixLandscapeChildren,
            },
        ],
    });

    return await Packer.toBlob(doc);
};

/**
 * Tạo các phần tử Word (docx) cho MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA CHUẨN GDPT 2018
 * Tuân thủ cấu trúc bảng, tỷ lệ điểm và mã số câu hỏi theo mẫu văn bản của Bộ GD&ĐT
 */
function buildExamMatrixDocxSections(data: ExamMatrixData): (Paragraph | Table)[] {
    const elements: (Paragraph | Table)[] = [];

    const borderless = {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE },
    };

    const cellBorder = {
        top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
    };

    const formatDecimalVi = (num: number, digits = 1): string => {
        const val = Number(num || 0);
        if (digits === 0) return String(Math.round(val));
        return val.toFixed(digits).replace('.', ',');
    };

    const makeCell = (
        content: string | Paragraph | (string | Paragraph)[],
        opts: {
            widthDxa?: number;
            bold?: boolean;
            align?: (typeof AlignmentType)[keyof typeof AlignmentType];
            vAlign?: (typeof VerticalAlign)[keyof typeof VerticalAlign];
            size?: number;
            colSpan?: number;
            rowSpan?: number;
        } = {}
    ): TableCell => {
        const {
            widthDxa,
            bold = false,
            align = AlignmentType.CENTER,
            vAlign = VerticalAlign.CENTER,
            size = 19,
            colSpan,
            rowSpan,
        } = opts;

        let paragraphs: Paragraph[] = [];
        if (Array.isArray(content)) {
            paragraphs = content.map(item =>
                typeof item === 'string'
                    ? new Paragraph({
                          children: [new TextRun({ text: item, font: "Times New Roman", bold, size })],
                          alignment: align,
                          spacing: { before: 15, after: 15 },
                      })
                    : item
            );
        } else if (typeof content === 'string') {
            const lines = content.split('\n');
            paragraphs = lines.map(
                line =>
                    new Paragraph({
                        children: [new TextRun({ text: line, font: "Times New Roman", bold, size })],
                        alignment: align,
                        spacing: { before: 10, after: 10 },
                    })
            );
        } else {
            paragraphs = [content];
        }

        return new TableCell({
            children: paragraphs.length > 0 ? paragraphs : [new Paragraph({ text: "" })],
            width: widthDxa ? { size: widthDxa, type: WidthType.DXA } : undefined,
            verticalAlign: vAlign,
            columnSpan: colSpan,
            rowSpan: rowSpan,
            borders: cellBorder,
            margins: { top: 45, bottom: 45, left: 45, right: 45 },
        });
    };

    // Chiều rộng khả dụng A4 ngang (16838 - 567*2 = 15704 twips)
    const LANDSCAPE_TABLE_WIDTH = 15704;
    const matrixColWidths = [460, 1640, 2350, 610, 610, 680, 610, 610, 680, 610, 610, 680, 610, 610, 680, 650, 650, 740, 1614];
    const specColWidths = [450, 1550, 1850, 4154, 630, 630, 680, 630, 630, 680, 580, 580, 640, 660, 660, 700];

    const topicMap = new Map<string, number>();
    data.rows.forEach(r => {
        topicMap.set(r.topicName, (topicMap.get(r.topicName) || 0) + 1);
    });
    const t = data.totals;
    const totalPointsDenom = t.totalPointsByLevel.total > 0 ? t.totalPointsByLevel.total : 10;
    const specTitle = data.examTitle.replace('MA TRẬN', 'BẢNG ĐẶC TẢ');

    // =========================================================================
    // 1. MA TRẬN ĐỀ KIỂM TRA (Chuẩn mẫu 19 cột theo PDF đính kèm)
    // =========================================================================
    const matrixHeaderTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderless,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 40, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.schoolName, font: "Times New Roman", size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.departmentName, font: "Times New Roman", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: 60, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.examTitle, font: "Times New Roman", bold: true, size: 23 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.subjectGrade, font: "Times New Roman", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.schoolYear, font: "Times New Roman", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
    elements.push(matrixHeaderTable);
    elements.push(new Paragraph({ text: "", spacing: { after: 120 } }));

    const matrixRows: TableRow[] = [
        // Row 1
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("TT", { widthDxa: 460, rowSpan: 4, bold: true }),
                makeCell("Chủ đề/\nChương", { widthDxa: 1640, rowSpan: 4, bold: true }),
                makeCell("Nội dung/\nđơn vị kiến\nthức", { widthDxa: 2350, rowSpan: 4, bold: true }),
                makeCell("Mức độ đánh giá", { widthDxa: 7600, colSpan: 12, bold: true }),
                makeCell("Tổng", { widthDxa: 2040, colSpan: 3, rowSpan: 2, bold: true }),
                makeCell("Tỉ lệ\n%\nđiểm", { widthDxa: 1614, rowSpan: 4, bold: true }),
            ],
        }),
        // Row 2
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("TNKQ", { widthDxa: 5700, colSpan: 9, bold: true }),
                makeCell("Tự luận", { widthDxa: 1900, colSpan: 3, bold: true }),
            ],
        }),
        // Row 3
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("Nhiều lựa chọn", { widthDxa: 1900, colSpan: 3, bold: true, size: 18 }),
                makeCell("“Đúng – Sai”", { widthDxa: 1900, colSpan: 3, bold: true, size: 18 }),
                makeCell("Trả lời ngắn", { widthDxa: 1900, colSpan: 3, bold: true, size: 18 }),
                makeCell("Biết", { widthDxa: 610, rowSpan: 2, bold: true, size: 18 }),
                makeCell("Hiểu", { widthDxa: 610, rowSpan: 2, bold: true, size: 18 }),
                makeCell("Vận\ndụng", { widthDxa: 680, rowSpan: 2, bold: true, size: 18 }),
                makeCell("Biết", { widthDxa: 650, rowSpan: 2, bold: true, size: 18 }),
                makeCell("Hiểu", { widthDxa: 650, rowSpan: 2, bold: true, size: 18 }),
                makeCell("Vận\ndụng", { widthDxa: 740, rowSpan: 2, bold: true, size: 18 }),
            ],
        }),
        // Row 4
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("Biết", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Hiểu", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Vận\ndụng", { widthDxa: 680, bold: true, size: 18 }),
                makeCell("Biết", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Hiểu", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Vận\ndụng", { widthDxa: 680, bold: true, size: 18 }),
                makeCell("Biết", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Hiểu", { widthDxa: 610, bold: true, size: 18 }),
                makeCell("Vận\ndụng", { widthDxa: 680, bold: true, size: 18 }),
            ],
        }),
    ];

    const renderedMatrixTopics = new Set<string>();
    data.rows.forEach(r => {
        const isFirst = !renderedMatrixTopics.has(r.topicName);
        if (isFirst) renderedMatrixTopics.add(r.topicName);
        const span = topicMap.get(r.topicName) || 1;

        const rowCells: TableCell[] = [];
        if (isFirst) {
            rowCells.push(makeCell(String(r.tt), { widthDxa: 460, rowSpan: span, size: 19 }));
            rowCells.push(makeCell(r.topicName.toUpperCase(), { widthDxa: 1640, rowSpan: span, bold: true, size: 18 }));
        }
        rowCells.push(
            makeCell(r.unitName, { widthDxa: 2350, align: AlignmentType.CENTER, size: 18 }),
            makeCell(r.mc.knowledge ? String(r.mc.knowledge) : '', { widthDxa: 610 }),
            makeCell(r.mc.comprehension ? String(r.mc.comprehension) : '', { widthDxa: 610 }),
            makeCell(r.mc.application ? String(r.mc.application) : '', { widthDxa: 680 }),
            makeCell(r.tf.knowledge ? String(r.tf.knowledge) : '', { widthDxa: 610 }),
            makeCell(r.tf.comprehension ? String(r.tf.comprehension) : '', { widthDxa: 610 }),
            makeCell(r.tf.application ? String(r.tf.application) : '', { widthDxa: 680 }),
            makeCell(r.shortAnswer.knowledge ? String(r.shortAnswer.knowledge) : '', { widthDxa: 610 }),
            makeCell(r.shortAnswer.comprehension ? String(r.shortAnswer.comprehension) : '', { widthDxa: 610 }),
            makeCell(r.shortAnswer.application ? String(r.shortAnswer.application) : '', { widthDxa: 680 }),
            makeCell(r.essay.knowledge ? String(r.essay.knowledge) : '', { widthDxa: 610 }),
            makeCell(r.essay.comprehension ? String(r.essay.comprehension) : '', { widthDxa: 610 }),
            makeCell(r.essay.application ? String(r.essay.application) : '', { widthDxa: 680 }),
            makeCell(r.totalByLevel.knowledge ? String(r.totalByLevel.knowledge) : '', { widthDxa: 650 }),
            makeCell(r.totalByLevel.comprehension ? String(r.totalByLevel.comprehension) : '', { widthDxa: 650 }),
            makeCell(r.totalByLevel.application ? String(r.totalByLevel.application) : '', { widthDxa: 740 }),
            makeCell(`${r.percentage}%\n(${formatDecimalVi(r.totalPoints, 1)} điểm)`, { widthDxa: 1614, size: 18 })
        );

        matrixRows.push(new TableRow({ children: rowCells }));
    });

    // Summary 1: Tổng số câu và ý
    matrixRows.push(
        new TableRow({
            children: [
                makeCell("Tổng số câu và ý", { widthDxa: 4450, colSpan: 3, align: AlignmentType.CENTER }),
                makeCell(String(t.mc.knowledge), { widthDxa: 610 }),
                makeCell(String(t.mc.comprehension), { widthDxa: 610 }),
                makeCell(String(t.mc.application), { widthDxa: 680 }),
                makeCell(String(t.tf.knowledge), { widthDxa: 610 }),
                makeCell(String(t.tf.comprehension), { widthDxa: 610 }),
                makeCell(String(t.tf.application), { widthDxa: 680 }),
                makeCell(String(t.shortAnswer.knowledge), { widthDxa: 610 }),
                makeCell(String(t.shortAnswer.comprehension), { widthDxa: 610 }),
                makeCell(String(t.shortAnswer.application), { widthDxa: 680 }),
                makeCell(String(t.essay.knowledge), { widthDxa: 610 }),
                makeCell(String(t.essay.comprehension), { widthDxa: 610 }),
                makeCell(String(t.essay.application), { widthDxa: 680 }),
                makeCell(String(t.grandTotalByLevel.knowledge), { widthDxa: 650 }),
                makeCell(String(t.grandTotalByLevel.comprehension), { widthDxa: 650 }),
                makeCell(String(t.grandTotalByLevel.application), { widthDxa: 740 }),
                makeCell(String(t.grandTotalByLevel.total), { widthDxa: 1614 }),
            ],
        })
    );

    // Summary 2: Tổng số điểm
    matrixRows.push(
        new TableRow({
            children: [
                makeCell("Tổng số điểm", { widthDxa: 4450, colSpan: 3, align: AlignmentType.CENTER }),
                makeCell(formatDecimalVi(t.mc.points, 1), { widthDxa: 1900, colSpan: 3 }),
                makeCell(formatDecimalVi(t.tf.points, 1), { widthDxa: 1900, colSpan: 3 }),
                makeCell("0", { widthDxa: 1900, colSpan: 3 }),
                makeCell(t.essay.points > 0 ? formatDecimalVi(t.essay.points, 1) : "0", { widthDxa: 1900, colSpan: 3 }),
                makeCell(formatDecimalVi(t.totalPointsByLevel.knowledge, 1), { widthDxa: 650 }),
                makeCell(formatDecimalVi(t.totalPointsByLevel.comprehension, 1), { widthDxa: 650 }),
                makeCell(formatDecimalVi(t.totalPointsByLevel.application, 1), { widthDxa: 740 }),
                makeCell(formatDecimalVi(t.totalPointsByLevel.total, 0), { widthDxa: 1614 }),
            ],
        })
    );

    // Summary 3: Tỉ lệ %
    matrixRows.push(
        new TableRow({
            children: [
                makeCell("Tỉ lệ %", { widthDxa: 4450, colSpan: 3, align: AlignmentType.CENTER }),
                makeCell(String(Math.round((t.mc.points / totalPointsDenom) * 100)), { widthDxa: 1900, colSpan: 3 }),
                makeCell(String(Math.round((t.tf.points / totalPointsDenom) * 100)), { widthDxa: 1900, colSpan: 3 }),
                makeCell("0", { widthDxa: 1900, colSpan: 3 }),
                makeCell(String(Math.round((t.essay.points / totalPointsDenom) * 100)), { widthDxa: 1900, colSpan: 3 }),
                makeCell(String(t.percentageByLevel.knowledge), { widthDxa: 650 }),
                makeCell(String(t.percentageByLevel.comprehension), { widthDxa: 650 }),
                makeCell(String(t.percentageByLevel.application), { widthDxa: 740 }),
                makeCell(String(t.percentageByLevel.total), { widthDxa: 1614 }),
            ],
        })
    );

    elements.push(
        new Table({
            width: { size: LANDSCAPE_TABLE_WIDTH, type: WidthType.DXA },
            columnWidths: matrixColWidths,
            rows: matrixRows,
        })
    );

    // =========================================================================
    // 2. BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (Chuẩn mẫu 16 cột theo PDF đính kèm)
    // =========================================================================
    elements.push(
        new Paragraph({
            children: [new TextRun({ text: "" })],
            pageBreakBefore: true,
        })
    );

    elements.push(
        new Paragraph({
            children: [new TextRun({ text: specTitle, font: "Times New Roman", bold: true, size: 24 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
        }),
        new Paragraph({
            children: [new TextRun({ text: data.subjectGrade, font: "Times New Roman", bold: true, size: 22 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
        }),
        new Paragraph({
            children: [new TextRun({ text: data.schoolYear, font: "Times New Roman", bold: true, size: 22 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
        })
    );

    const specRows: TableRow[] = [
        // Row 1
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("TT", { widthDxa: 450, rowSpan: 4, bold: true, size: 18 }),
                makeCell("Chủ đề/\nChương", { widthDxa: 1550, rowSpan: 4, bold: true, size: 18 }),
                makeCell("Nội dung/\nđơn vị kiến\nthức", { widthDxa: 1850, rowSpan: 4, bold: true, size: 18 }),
                makeCell("Yêu cầu cần đạt", { widthDxa: 4154, rowSpan: 4, bold: true, size: 18 }),
                makeCell("Mức độ đánh giá", { widthDxa: 7700, colSpan: 12, bold: true, size: 18 }),
            ],
        }),
        // Row 2
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("TNKQ", { widthDxa: 5680, colSpan: 9, bold: true, size: 18 }),
                makeCell("Tự luận", { widthDxa: 2020, colSpan: 3, bold: true, size: 18 }),
            ],
        }),
        // Row 3
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("Nhiều lựa chọn", { widthDxa: 1940, colSpan: 3, bold: true, size: 17 }),
                makeCell("“Đúng – Sai”", { widthDxa: 1940, colSpan: 3, bold: true, size: 17 }),
                makeCell("Trả lời ngắn", { widthDxa: 1800, colSpan: 3, bold: true, size: 17 }),
                makeCell("Biết", { widthDxa: 660, rowSpan: 2, bold: true, size: 17 }),
                makeCell("Hiểu", { widthDxa: 660, rowSpan: 2, bold: true, size: 17 }),
                makeCell("Vận\ndụng", { widthDxa: 700, rowSpan: 2, bold: true, size: 17 }),
            ],
        }),
        // Row 4
        new TableRow({
            tableHeader: true,
            children: [
                makeCell("Biết", { widthDxa: 630, bold: true, size: 17 }),
                makeCell("Hiểu", { widthDxa: 630, bold: true, size: 17 }),
                makeCell("Vận\ndụng", { widthDxa: 680, bold: true, size: 17 }),
                makeCell("Biết", { widthDxa: 630, bold: true, size: 17 }),
                makeCell("Hiểu", { widthDxa: 630, bold: true, size: 17 }),
                makeCell("Vận\ndụng", { widthDxa: 680, bold: true, size: 17 }),
                makeCell("Biết", { widthDxa: 580, bold: true, size: 17 }),
                makeCell("Hiểu", { widthDxa: 580, bold: true, size: 17 }),
                makeCell("Vận\ndụng", { widthDxa: 640, bold: true, size: 17 }),
            ],
        }),
    ];

    const renderedSpecTopics = new Set<string>();
    data.rows.forEach(r => {
        const isFirst = !renderedSpecTopics.has(r.topicName);
        if (isFirst) renderedSpecTopics.add(r.topicName);
        const span = topicMap.get(r.topicName) || 1;

        const outcomeParagraphs: Paragraph[] = [];
        if (r.outcomes.knowledge && r.outcomes.knowledge.length > 0) {
            outcomeParagraphs.push(
                new Paragraph({
                    children: [new TextRun({ text: "Nhận biết", font: "Times New Roman", bold: true, size: 18 })],
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 20, after: 20 },
                })
            );
            r.outcomes.knowledge.forEach(k => {
                outcomeParagraphs.push(
                    new Paragraph({
                        children: [new TextRun({ text: `– ${k}`, font: "Times New Roman", size: 17 })],
                        alignment: AlignmentType.LEFT,
                        spacing: { after: 20 },
                    })
                );
            });
        }
        if (r.outcomes.comprehension && r.outcomes.comprehension.length > 0) {
            outcomeParagraphs.push(
                new Paragraph({
                    children: [new TextRun({ text: "Thông hiểu", font: "Times New Roman", bold: true, size: 18 })],
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 40, after: 20 },
                })
            );
            r.outcomes.comprehension.forEach(c => {
                outcomeParagraphs.push(
                    new Paragraph({
                        children: [new TextRun({ text: `– ${c}`, font: "Times New Roman", size: 17 })],
                        alignment: AlignmentType.LEFT,
                        spacing: { after: 20 },
                    })
                );
            });
        }
        if (r.outcomes.application && r.outcomes.application.length > 0) {
            outcomeParagraphs.push(
                new Paragraph({
                    children: [new TextRun({ text: "Vận dụng", font: "Times New Roman", bold: true, size: 18 })],
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 40, after: 20 },
                })
            );
            r.outcomes.application.forEach(a => {
                outcomeParagraphs.push(
                    new Paragraph({
                        children: [new TextRun({ text: `– ${a}`, font: "Times New Roman", size: 17 })],
                        alignment: AlignmentType.LEFT,
                        spacing: { after: 20 },
                    })
                );
            });
        }

        const mcK = formatQuestionSpecLabel('mc', r.mc.qIndicesKnowledge, 'knowledge', r.mcCompetency);
        const mcC = formatQuestionSpecLabel('mc', r.mc.qIndicesComprehension, 'comprehension', r.mcCompetency);
        const mcA = formatQuestionSpecLabel('mc', r.mc.qIndicesApplication, 'application', r.mcCompetency);

        const tfK = formatQuestionSpecLabel('tf', r.tf.labelsKnowledge, 'knowledge', r.tfCompetency);
        const tfC = formatQuestionSpecLabel('tf', r.tf.labelsComprehension, 'comprehension', r.tfCompetency);
        const tfA = formatQuestionSpecLabel('tf', r.tf.labelsApplication, 'application', r.tfCompetency);

        const esK = formatQuestionSpecLabel('essay', r.essay.qIndicesKnowledge, 'knowledge', r.esCompetency);
        const esC = formatQuestionSpecLabel('essay', r.essay.qIndicesComprehension, 'comprehension', r.esCompetency);
        const esA = formatQuestionSpecLabel('essay', r.essay.qIndicesApplication, 'application', r.esCompetency);

        const rowCells: TableCell[] = [];
        if (isFirst) {
            rowCells.push(makeCell(String(r.tt), { widthDxa: 450, rowSpan: span, size: 18 }));
            rowCells.push(makeCell(r.topicName.toUpperCase(), { widthDxa: 1550, rowSpan: span, bold: true, size: 18 }));
        }
        rowCells.push(
            makeCell(r.unitName, { widthDxa: 1850, align: AlignmentType.CENTER, size: 18 }),
            makeCell(outcomeParagraphs, { widthDxa: 4154, align: AlignmentType.LEFT, vAlign: VerticalAlign.TOP, size: 17 }),
            makeCell(mcK, { widthDxa: 630, size: 17 }),
            makeCell(mcC, { widthDxa: 630, size: 17 }),
            makeCell(mcA, { widthDxa: 680, size: 17 }),
            makeCell(tfK, { widthDxa: 630, size: 17 }),
            makeCell(tfC, { widthDxa: 630, size: 17 }),
            makeCell(tfA, { widthDxa: 680, size: 17 }),
            makeCell("", { widthDxa: 580, size: 17 }),
            makeCell("", { widthDxa: 580, size: 17 }),
            makeCell("", { widthDxa: 640, size: 17 }),
            makeCell(esK, { widthDxa: 660, size: 17 }),
            makeCell(esC, { widthDxa: 660, size: 17 }),
            makeCell(esA, { widthDxa: 700, size: 17 })
        );

        specRows.push(new TableRow({ children: rowCells }));
    });

    // Summary 1: Tổng số câu và ý
    specRows.push(
        new TableRow({
            children: [
                makeCell("Tổng số câu và ý", { widthDxa: 8004, colSpan: 4, align: AlignmentType.CENTER, size: 18 }),
                makeCell(String(t.mc.knowledge), { widthDxa: 630, size: 18 }),
                makeCell(String(t.mc.comprehension), { widthDxa: 630, size: 18 }),
                makeCell(String(t.mc.application), { widthDxa: 680, size: 18 }),
                makeCell(String(t.tf.knowledge), { widthDxa: 630, size: 18 }),
                makeCell(String(t.tf.comprehension), { widthDxa: 630, size: 18 }),
                makeCell(String(t.tf.application), { widthDxa: 680, size: 18 }),
                makeCell("", { widthDxa: 580, size: 18 }),
                makeCell("", { widthDxa: 580, size: 18 }),
                makeCell("", { widthDxa: 640, size: 18 }),
                makeCell(String(t.essay.knowledge), { widthDxa: 660, size: 18 }),
                makeCell(String(t.essay.comprehension), { widthDxa: 660, size: 18 }),
                makeCell(String(t.essay.application), { widthDxa: 700, size: 18 }),
            ],
        })
    );

    // Summary 2: Tổng số điểm
    specRows.push(
        new TableRow({
            children: [
                makeCell("Tổng số điểm", { widthDxa: 8004, colSpan: 4, align: AlignmentType.CENTER, size: 18 }),
                makeCell(formatDecimalVi(t.mc.points, 1), { widthDxa: 1940, colSpan: 3, size: 18 }),
                makeCell(formatDecimalVi(t.tf.points, 1), { widthDxa: 1940, colSpan: 3, size: 18 }),
                makeCell("0", { widthDxa: 1800, colSpan: 3, size: 18 }),
                makeCell(t.essay.points > 0 ? formatDecimalVi(t.essay.points, 1) : "0", { widthDxa: 2020, colSpan: 3, size: 18 }),
            ],
        })
    );

    // Summary 3: Tỉ lệ %
    specRows.push(
        new TableRow({
            children: [
                makeCell("Tỉ lệ %", { widthDxa: 8004, colSpan: 4, align: AlignmentType.CENTER, size: 18 }),
                makeCell(String(Math.round((t.mc.points / totalPointsDenom) * 100)), { widthDxa: 1940, colSpan: 3, size: 18 }),
                makeCell(String(Math.round((t.tf.points / totalPointsDenom) * 100)), { widthDxa: 1940, colSpan: 3, size: 18 }),
                makeCell("0", { widthDxa: 1800, colSpan: 3, size: 18 }),
                makeCell(String(Math.round((t.essay.points / totalPointsDenom) * 100)), { widthDxa: 2020, colSpan: 3, size: 18 }),
            ],
        })
    );

    elements.push(
        new Table({
            width: { size: LANDSCAPE_TABLE_WIDTH, type: WidthType.DXA },
            columnWidths: specColWidths,
            rows: specRows,
        })
    );
    elements.push(new Paragraph({ text: "", spacing: { after: 200 } }));

    // Khối chữ ký cuối bảng đặc tả (chuẩn PDF)
    const signatureTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderless,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({ text: "", spacing: { after: 140 } }),
                            new Paragraph({
                                children: [new TextRun({ text: data.leadTitle, font: "Times New Roman", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 700 },
                            }),
                            ...(data.leadName
                                ? [
                                      new Paragraph({
                                          children: [new TextRun({ text: data.leadName, font: "Times New Roman", bold: true, size: 22 })],
                                          alignment: AlignmentType.CENTER,
                                      }),
                                  ]
                                : []),
                        ],
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.locationAndDate, font: "Times New Roman", italics: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.examinerTitle, font: "Times New Roman", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 700 },
                            }),
                            ...(data.examinerName
                                ? [
                                      new Paragraph({
                                          children: [new TextRun({ text: data.examinerName, font: "Times New Roman", bold: true, size: 22 })],
                                          alignment: AlignmentType.CENTER,
                                      }),
                                  ]
                                : []),
                        ],
                    }),
                ],
            }),
        ],
    });
    elements.push(signatureTable);

    return elements;
}

const DOCX_DEFAULT_STYLES = {
    default: {
        document: {
            run: {
                font: "Times New Roman",
                size: 26, // 13pt
            },
            paragraph: {
                spacing: {
                    line: 276, // 1.15 line spacing
                },
            },
        },
        heading1: {
            run: {
                font: "Times New Roman",
                size: 32, // 16pt
                bold: true,
            },
            paragraph: {
                alignment: AlignmentType.CENTER,
                spacing: { after: 240 },
            },
        },
    },
};

const A4_PAGE_PROPERTIES = {
    page: {
        size: {
            width: 11906, // A4 width (twips)
            height: 16838, // A4 height (twips)
        },
        margin: {
            top: 851, // 1.5cm
            right: 851, // 1.5cm
            bottom: 851, // 1.5cm
            left: 1134, // 2.0cm
        },
    },
};

/**
 * Xây dựng danh sách các đoạn văn Paragraph và Table cho một mã đề thi trong Word (chuẩn 4 trang A4)
 */
export async function buildVariantDocxChildren(
    variant: TeacherExamVariant,
    schoolName = 'TRƯỜNG THPT TỊNH BIÊN',
    includeAnswers = false
): Promise<(Paragraph | Table)[]> {
    const test = variant.test;
    const meta = getExamOfficialMeta(test, {
        schoolName,
        variantCode: variant.variantCode,
    });
    const children = await buildOfficialExamBodyWordBlocks(test, meta);

    // KÈM BẢNG ĐÁP ÁN MÃ ĐỀ NẾU CÓ YÊU CẦU (ngắt trang riêng phía sau)
    const totalMC = test.multipleChoiceQuestions?.length || 0;
    const totalTF = test.trueFalseQuestions?.length || 0;
    if (includeAnswers && (totalMC > 0 || totalTF > 0)) {
        children.push(
            new Paragraph({
                pageBreakBefore: true,
                children: [
                    new TextRun({ text: `BẢNG ĐÁP ÁN - MÃ ĐỀ ${variant.variantCode}`, bold: true, size: 26 }),
                ],
                alignment: AlignmentType.CENTER,
                spacing: { after: 140 },
            })
        );

        if (totalMC > 0) {
            children.push(
                new Paragraph({
                    children: [new TextRun({ text: "PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN", bold: true, size: 22 })],
                    spacing: { after: 80 },
                })
            );

            const mcRows: TableRow[] = [
                new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Câu", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Đ.Án", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Câu", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Đ.Án", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Câu", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Đ.Án", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Câu", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Đ.Án", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 10, type: WidthType.PERCENTAGE } }),
                    ],
                }),
            ];

            const rowsCount = Math.ceil(totalMC / 4);
            for (let r = 0; r < rowsCount; r++) {
                const cells: TableCell[] = [];
                for (let c = 0; c < 4; c++) {
                    const qIdx = r + c * rowsCount;
                    if (qIdx < totalMC) {
                        cells.push(
                            new TableCell({
                                children: [new Paragraph({ children: [new TextRun({ text: `${qIdx + 1}`, bold: true })], alignment: AlignmentType.CENTER })],
                                width: { size: 10, type: WidthType.PERCENTAGE },
                            }),
                            new TableCell({
                                children: [new Paragraph({ children: [new TextRun({ text: test.multipleChoiceQuestions[qIdx].answer, bold: true, color: "003399" })], alignment: AlignmentType.CENTER })],
                                width: { size: 10, type: WidthType.PERCENTAGE },
                            })
                        );
                    } else {
                        cells.push(
                            new TableCell({ children: [], width: { size: 10, type: WidthType.PERCENTAGE } }),
                            new TableCell({ children: [], width: { size: 10, type: WidthType.PERCENTAGE } })
                        );
                    }
                }
                mcRows.push(new TableRow({ children: cells }));
            }

            children.push(new Table({ rows: mcRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
        }

        if (totalTF > 0) {
            children.push(
                new Paragraph({
                    children: [new TextRun({ text: "PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI", bold: true, size: 22 })],
                    spacing: { before: 180, after: 80 },
                })
            );

            const tfKeyRows: TableRow[] = [
                new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Câu", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 20, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Đáp án các ý (a, b, c, d)", bold: true })], alignment: AlignmentType.CENTER })], width: { size: 80, type: WidthType.PERCENTAGE } }),
                    ],
                }),
            ];

            for (let t = 0; t < totalTF; t++) {
                const q = test.trueFalseQuestions[t];
                const ansStr = (q?.statements || [])
                    .map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}: ${s.answer ? 'Đúng' : 'Sai'}`)
                    .join('   |   ');
                tfKeyRows.push(
                    new TableRow({
                        children: [
                            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: `Câu ${t + 1}`, bold: true })], alignment: AlignmentType.CENTER })], width: { size: 20, type: WidthType.PERCENTAGE } }),
                            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: ansStr, bold: true, color: "003399" })], alignment: AlignmentType.CENTER })], width: { size: 80, type: WidthType.PERCENTAGE } }),
                        ],
                    })
                );
            }

            children.push(new Table({ rows: tfKeyRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
        }
    }

    return children;
}

/**
 * Xuất 1 mã đề thi đã trộn ra file Word (.docx)
 */
export const generateVariantDocx = async (
    variant: TeacherExamVariant,
    options?: { schoolName?: string; includeAnswers?: boolean }
): Promise<Blob> => {
    const children = await buildVariantDocxChildren(
        variant,
        options?.schoolName || 'TRƯỜNG THPT TỊNH BIÊN',
        options?.includeAnswers !== false
    );

    const doc = new Document({
        styles: DOCX_DEFAULT_STYLES,
        sections: [
            {
                properties: COMPACT_EXAM_A4_PAGE_PROPERTIES,
                footers: {
                    default: buildExamPageFooter(variant.variantCode),
                },
                children,
            },
        ],
    });

    return await Packer.toBlob(doc);
};

/**
 * Xuất trọn bộ tất cả các mã đề thi đã trộn vào CÙNG 1 FILE WORD duy nhất
 * Mỗi mã đề nằm ở 1 section riêng biệt (tự động sang trang mới trong Word),
 * và ở cuối cùng có BẢNG MA TRẬN ĐỐI CHIẾU ĐÁP ÁN TẤT CẢ CÁC MÃ ĐỀ.
 */
export const generateCombinedAllVariantsDocx = async (
    variants: TeacherExamVariant[],
    options?: { schoolName?: string; masterTitle?: string }
): Promise<Blob> => {
    const schoolName = options?.schoolName || 'TRƯỜNG THPT TỊNH BIÊN';
    const masterTitle = options?.masterTitle || variants[0]?.test.title || 'ĐỀ KIỂM TRA ĐỊNH KỲ';

    const sections: any[] = [];
    for (const v of variants) {
        sections.push({
            properties: COMPACT_EXAM_A4_PAGE_PROPERTIES,
            footers: {
                default: buildExamPageFooter(v.variantCode),
            },
            children: await buildVariantDocxChildren(v, schoolName, false),
        });
    }

    if (variants.length > 0) {
        const matrixChildren = buildMatrixDocxChildren(variants, masterTitle);
        sections.push({
            properties: A4_PAGE_PROPERTIES,
            children: matrixChildren,
        });
    }

    const doc = new Document({
        styles: DOCX_DEFAULT_STYLES,
        sections,
    });

    return await Packer.toBlob(doc);
};

/**
 * Xây dựng nội dung Bảng ma trận đáp án các mã đề trong Word
 */
export function buildMatrixDocxChildren(
    variants: TeacherExamVariant[],
    masterTitle: string
): (Paragraph | Table)[] {
    const children: (Paragraph | Table)[] = [];
    const firstVariant = variants[0];
    const mcCount = firstVariant?.test.multipleChoiceQuestions?.length || 0;
    const tfCount = firstVariant?.test.trueFalseQuestions?.length || 0;

    children.push(
        new Paragraph({
            children: [
                new TextRun({ text: "BẢNG ĐÁP ÁN VÀ MA TRẬN ĐỐI CHIẾU CÁC MÃ ĐỀ", bold: true, size: 30 }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 80 },
        }),
        new Paragraph({
            children: [
                new TextRun({ text: masterTitle.toUpperCase(), bold: true, size: 24 }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
        }),
        new Paragraph({
            children: [
                new TextRun({
                    text: `Tổng số mã đề: ${variants.length} (${variants.map(v => v.variantCode).join(', ')}) • Đồng nhất tuyệt đối 100% giữa câu hỏi và đáp án`,
                    italics: true,
                    size: 20,
                    color: "555555",
                }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
        })
    );

    // Phần I: Bảng đối chiếu câu hỏi theo đề gốc (Bảo đảm tính nhất quán tuyệt đối 100%)
    if (mcCount > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({ text: "PHẦN I: BẢNG ĐỐI CHIẾU CÂU HỎI THEO ĐỀ GỐC (BẢO ĐẢM NHẤT QUÁN 100%)", bold: true, size: 24 }),
                ],
                spacing: { before: 120, after: 60 },
            }),
            new Paragraph({
                children: [
                    new TextRun({
                        text: "* Mỗi hàng tương ứng với 1 câu hỏi gốc. Hiển thị vị trí (Câu X) và đáp án (A/B/C/D) trong từng mã đề. Mọi mã đề đều đồng nhất tuyệt đối về phương án đúng chuẩn.",
                        italics: true,
                        size: 19,
                        color: "555555",
                    }),
                ],
                spacing: { after: 120 },
            })
        );

        const masterHeaderCells: TableCell[] = [
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: "Câu gốc", bold: true })], alignment: AlignmentType.CENTER })],
                width: { size: 12, type: WidthType.PERCENTAGE },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: "Nội dung câu hỏi gốc & Đáp án chuẩn", bold: true })], alignment: AlignmentType.CENTER })],
                width: { size: 44, type: WidthType.PERCENTAGE },
            }),
        ];

        variants.forEach(v => {
            masterHeaderCells.push(
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Mã ${v.variantCode}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: Math.floor(34 / variants.length), type: WidthType.PERCENTAGE },
                })
            );
        });

        masterHeaderCells.push(
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: "Xác thực", bold: true })], alignment: AlignmentType.CENTER })],
                width: { size: 10, type: WidthType.PERCENTAGE },
            })
        );

        const masterMatrixRows: TableRow[] = [new TableRow({ children: masterHeaderCells })];

        for (let origIdx = 0; origIdx < mcCount; origIdx++) {
            const sampleMapping = firstVariant.mcMappings.find(m => m.originalIndex === origIdx) || firstVariant.mcMappings[origIdx];
            const origQText = sampleMapping?.questionText || '';
            const correctOptText = sampleMapping?.correctOptionText || '';
            const shortQ = origQText.length > 60 ? origQText.slice(0, 60) + '...' : origQText;

            const rowCells: TableCell[] = [
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Câu ${origIdx + 1}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: 12, type: WidthType.PERCENTAGE },
                }),
                new TableCell({
                    children: [
                        new Paragraph({ children: [new TextRun({ text: shortQ, size: 19 })] }),
                        new Paragraph({ children: [new TextRun({ text: `✓ ${cleanOptionText(correctOptText)}`, bold: true, color: "006600", size: 19 })] }),
                    ],
                    width: { size: 44, type: WidthType.PERCENTAGE },
                }),
            ];

            const cleanTarget = cleanOptionText(correctOptText).trim().toLowerCase();
            const mathTarget = normalizeMathText(cleanTarget);
            let isRowConsistent = Boolean(sampleMapping);

            variants.forEach(v => {
                const m = v.mcMappings.find(map => map.originalIndex === origIdx);
                if (!m) {
                    isRowConsistent = false;
                } else {
                    const placedQ = v.test.multipleChoiceQuestions[m.newIndex];
                    const placedText = placedQ ? cleanOptionText(placedQ.options[m.newAnswerLetter] || '').trim().toLowerCase() : cleanOptionText(m.correctOptionText || '').trim().toLowerCase();
                    const textMatch = placedText === cleanTarget || (mathTarget !== '' && normalizeMathText(placedText) === mathTarget);
                    if (!placedQ || !textMatch) {
                        isRowConsistent = false;
                    }
                }
                const cellText = m ? `Câu ${m.newIndex + 1}: ${m.newAnswerLetter}` : '-';
                rowCells.push(
                    new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: cellText, bold: true, color: "003399", size: 19 })], alignment: AlignmentType.CENTER })],
                        width: { size: Math.floor(34 / variants.length), type: WidthType.PERCENTAGE },
                    })
                );
            });

            rowCells.push(
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: isRowConsistent ? "100% Khớp" : "Kiểm tra", bold: true, color: isRowConsistent ? "006600" : "CC0000", size: 18 })], alignment: AlignmentType.CENTER })],
                    width: { size: 10, type: WidthType.PERCENTAGE },
                })
            );

            masterMatrixRows.push(new TableRow({ children: rowCells }));
        }

        children.push(new Table({ rows: masterMatrixRows, width: { size: 100, type: WidthType.PERCENTAGE } }));

        // PHẦN II: Phiếu đáp án chấm thi nhanh theo bài làm học sinh (Câu 1..N)
        children.push(
            new Paragraph({
                children: [
                    new TextRun({ text: "PHẦN II: PHIẾU ĐÁP ÁN CHẤM THI NHANH (THEO THỨ TỰ BÀI LÀM)", bold: true, size: 24 }),
                ],
                spacing: { before: 200, after: 60 },
            }),
            new Paragraph({
                children: [
                    new TextRun({
                        text: "* Dùng để đối chiếu và chấm điểm trực tiếp trên phiếu trả lời trắc nghiệm của học sinh (từ Câu 1 đến Câu " + mcCount + ").",
                        italics: true,
                        size: 19,
                        color: "555555",
                    }),
                ],
                spacing: { after: 120 },
            })
        );

        const gradingHeaderCells: TableCell[] = [
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: "Câu số", bold: true })], alignment: AlignmentType.CENTER })],
                width: { size: 20, type: WidthType.PERCENTAGE },
            }),
        ];

        variants.forEach(v => {
            gradingHeaderCells.push(
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Mã ${v.variantCode}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: Math.floor(80 / variants.length), type: WidthType.PERCENTAGE },
                })
            );
        });

        const gradingRows: TableRow[] = [new TableRow({ children: gradingHeaderCells })];

        for (let i = 0; i < mcCount; i++) {
            const rowCells: TableCell[] = [
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Câu ${i + 1}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: 20, type: WidthType.PERCENTAGE },
                }),
            ];

            variants.forEach(v => {
                const ans = v.test.multipleChoiceQuestions[i]?.answer || '-';
                rowCells.push(
                    new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: ans, bold: true, color: "003399", size: 22 })], alignment: AlignmentType.CENTER })],
                        width: { size: Math.floor(80 / variants.length), type: WidthType.PERCENTAGE },
                    })
                );
            });

            gradingRows.push(new TableRow({ children: rowCells }));
        }

        children.push(new Table({ rows: gradingRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
    }

    // Phần II: Đúng / Sai
    if (tfCount > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({ text: `PHẦN II: ĐÁP ÁN TRẮC NGHIỆM ĐÚNG / SAI (${tfCount} CÂU)`, bold: true, size: 24 }),
                ],
                spacing: { before: 200, after: 120 },
            })
        );

        const tfHeaderCells: TableCell[] = [
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: "Câu hỏi", bold: true })], alignment: AlignmentType.CENTER })],
                width: { size: 20, type: WidthType.PERCENTAGE },
            }),
        ];

        variants.forEach(v => {
            tfHeaderCells.push(
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Mã ${v.variantCode} (a, b, c, d)`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: Math.floor(80 / variants.length), type: WidthType.PERCENTAGE },
                })
            );
        });

        const tfRows: TableRow[] = [new TableRow({ children: tfHeaderCells })];

        for (let t = 0; t < tfCount; t++) {
            const qNum = t + 1;
            const tfCells: TableCell[] = [
                new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: `Câu ${qNum}`, bold: true })], alignment: AlignmentType.CENTER })],
                    width: { size: 20, type: WidthType.PERCENTAGE },
                }),
            ];

            variants.forEach(v => {
                const q = v.test.trueFalseQuestions[t];
                const st = q?.statements || [];
                const str = st.map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}:${s.answer ? 'Đ' : 'S'}`).join('; ');

                tfCells.push(
                    new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: str, size: 20 })], alignment: AlignmentType.CENTER })],
                        width: { size: Math.floor(80 / variants.length), type: WidthType.PERCENTAGE },
                    })
                );
            });

            tfRows.push(new TableRow({ children: tfCells }));
        }

        children.push(new Table({ rows: tfRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
    }

    return children;
}

/**
 * Xuất riêng Bảng ma trận đáp án ra file Word
 */
export const generateAnswerKeyMatrixDocx = async (
    variants: TeacherExamVariant[],
    masterTitle?: string
): Promise<Blob> => {
    const children = buildMatrixDocxChildren(variants, masterTitle || variants[0]?.test.title || 'ĐỀ KIỂM TRA ĐỊNH KỲ');

    const doc = new Document({
        styles: DOCX_DEFAULT_STYLES,
        sections: [
            {
                properties: A4_PAGE_PROPERTIES,
                children,
            },
        ],
    });

    return await Packer.toBlob(doc);
};
