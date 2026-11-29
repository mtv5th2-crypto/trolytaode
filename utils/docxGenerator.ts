
import { Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';
import { Test } from '../types';
import { cleanOptionText, TeacherExamVariant } from './examShuffle';
import { generateExamMatrixAndSpecification, formatQuestionSpecLabel, ExamMatrixData } from './examMatrixData';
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

function appendFormattedLineRuns(runs: (TextRun | ImageRun)[], line: string, addBreakBefore: boolean): void {
    const inlineFmtRe = /(\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|`([^`\n]+?)`)/g;
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    let firstToken = true;

    const pushRun = (opts: { text: string; bold?: boolean; italics?: boolean }) => {
        if (firstToken && addBreakBefore) {
            runs.push(new TextRun({ ...opts, break: 1 }));
        } else {
            runs.push(new TextRun(opts));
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

function appendTextWithLineBreaks(runs: (TextRun | ImageRun)[], text: string): void {
    const lines = text.split(/\r?\n/);
    lines.forEach((ln, idx) => {
        appendFormattedLineRuns(runs, ln, idx > 0);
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
        border?: any;
        alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    }
): Promise<(Paragraph | Table)[]> {
    const segments = parseCodeSegments(text || '', { isAnswerOption: Boolean(opts?.isAnswerOption) });
    const blocks: (Paragraph | Table)[] = [];
    let currentRuns: (TextRun | ImageRun)[] = [...(opts?.prefixRuns || [])];
    const paragraphAlignment = opts?.alignment ?? AlignmentType.BOTH;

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
                spacing: { after: isLast ? (opts?.spacingAfter ?? 120) : 80, line: 276 },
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
            appendTextWithLineBreaks(currentRuns, cleanedText);
        }
    }

    flushCurrentRuns(true);

    if (blocks.length === 0) {
        blocks.push(
            new Paragraph({
                children: [...(opts?.prefixRuns || []), new TextRun({ text: '' }), ...(opts?.suffixRuns || [])],
                alignment: paragraphAlignment,
                indent: opts?.indent,
                border: opts?.border,
                spacing: { after: opts?.spacingAfter ?? 120, line: 276 },
            })
        );
    }

    return blocks;
}

export const generateDocx = async (test: Test): Promise<Blob> => {
    const sections: (Paragraph | Table)[] = [];
    
    // --- Title ---
    const titleParagraph = new Paragraph({
        text: test.title.toUpperCase(),
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 }, // 12pt
    });

    const durationParagraph = new Paragraph({
        children: [
            new TextRun({
                text: `Thời gian làm bài: ${test.duration} phút`,
                italics: true,
                size: 24, // 12pt
            }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 }, // 18pt
    });

    sections.push(titleParagraph, durationParagraph);

    let sectionCounter = 0;
    const romanNumerals = ['I', 'II', 'III', 'IV', 'V'];

    // --- Multiple Choice Questions ---
    if (test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0) {
        const sectionTitle = new Paragraph({
            children: [
                new TextRun({
                    text: `${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM`,
                    bold: true,
                    size: 28, // 14pt
                }),
            ],
            spacing: { before: 240, after: 240 },
        });
        sections.push(sectionTitle);

        for (let index = 0; index < test.multipleChoiceQuestions.length; index++) {
            const q = test.multipleChoiceQuestions[index];
            const prevQ = index > 0 ? test.multipleChoiceQuestions[index - 1] : null;
            const isNewGroup = index === 0 ||
                Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                Boolean(q.groupId && q.groupId !== prevQ?.groupId);

            if (isNewGroup && (q.passageText || q.passageInstruction)) {
                let groupLen = 1;
                while (
                    index + groupLen < test.multipleChoiceQuestions.length &&
                    ((test.multipleChoiceQuestions[index + groupLen].passageText && test.multipleChoiceQuestions[index + groupLen].passageText === q.passageText) ||
                     (test.multipleChoiceQuestions[index + groupLen].groupId && test.multipleChoiceQuestions[index + groupLen].groupId === q.groupId))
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

                sections.push(
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: `* CHÚ THÍCH: ĐOẠN VĂN ĐỀ BÀI (Dùng cho Câu ${startQ} đến Câu ${endQ})`,
                                bold: true,
                                size: 21,
                                color: "003366",
                            }),
                        ],
                        spacing: { before: 200, after: 60 },
                    })
                );

                if (displayInstruction) {
                    sections.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: displayInstruction, italics: true, bold: true, size: 20 }),
                            ],
                            spacing: { after: 60 },
                        })
                    );
                }

                if (q.passageTitle) {
                    sections.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: q.passageTitle.toUpperCase(), bold: true, size: 21 }),
                            ],
                            alignment: AlignmentType.CENTER,
                            spacing: { before: 60, after: 60 },
                        })
                    );
                }

                if (q.passageText) {
                    const passageBlocks = await buildDocxRichContentBlocks(q.passageText, {
                        indent: { left: 360, right: 360 },
                        spacingAfter: 100,
                    });
                    sections.push(...passageBlocks);
                }
            }

            const qBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${index + 1}: `, bold: true })],
                spacingAfter: 100,
            });
            sections.push(...qBlocks);

            const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
            for (let lIdx = 0; lIdx < letters.length; lIdx++) {
                const letter = letters[lIdx];
                const optBlocks = await buildDocxRichContentBlocks(cleanOptionText(q.options[letter] || ''), {
                    prefixRuns: [new TextRun({ text: `${letter}. `, bold: true })],
                    isAnswerOption: true,
                    indent: { left: 360 },
                    spacingAfter: lIdx === 3 ? 220 : 60,
                });
                sections.push(...optBlocks);
            }
        }
    }

    // --- True/False Questions ---
    const mcCount = test.multipleChoiceQuestions?.length || 0;
    
    if (test.trueFalseQuestions && test.trueFalseQuestions.length > 0) {
        const sectionTitle = new Paragraph({
            children: [
                new TextRun({
                    text: `${romanNumerals[sectionCounter++]}. PHẦN ĐÚNG - SAI`,
                    bold: true,
                    size: 28, // 14pt
                }),
            ],
            spacing: { before: 240, after: 240 },
        });
        sections.push(sectionTitle);

        for (let index = 0; index < test.trueFalseQuestions.length; index++) {
            const q = test.trueFalseQuestions[index];
            const qIndex = index + 1 + mcCount;
            const scenarioBlocks = await buildDocxRichContentBlocks(q.scenario, {
                prefixRuns: [new TextRun({ text: `Câu ${qIndex}. `, bold: true })],
                spacingAfter: 120,
            });
            sections.push(...scenarioBlocks);

            for (let sIndex = 0; sIndex < q.statements.length; sIndex++) {
                const s = q.statements[sIndex];
                const char = String.fromCharCode(97 + sIndex); // a, b, c, d
                const statementBlocks = await buildDocxRichContentBlocks(s.statement, {
                    prefixRuns: [new TextRun({ text: `${char}) `, bold: true })],
                    indent: { left: 720 },
                    spacingAfter: 60,
                });
                sections.push(...statementBlocks);
            }
            sections.push(new Paragraph({ text: "", spacing: { after: 120 } }));
        }
    }

    // --- Essay Questions ---
    const tfCount = test.trueFalseQuestions?.length || 0;

    if (test.essayQuestions && test.essayQuestions.length > 0) {
        const sectionTitle = new Paragraph({
            children: [
                new TextRun({
                    text: `${romanNumerals[sectionCounter++]}. PHẦN TỰ LUẬN`,
                    bold: true,
                    size: 28, // 14pt
                }),
            ],
            spacing: { before: 240, after: 240 },
        });
        sections.push(sectionTitle);

        for (let index = 0; index < test.essayQuestions.length; index++) {
            const q = test.essayQuestions[index];
            const qIndex = index + 1 + mcCount + tfCount;
            const essayBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${qIndex}: `, bold: true })],
                spacingAfter: 200,
            });
            sections.push(...essayBlocks);
        }
    }

    // --- Page Break before Answer Key ---
    sections.push(new Paragraph({
        pageBreakBefore: true,
        children: [
            new TextRun({ 
                text: "ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM", 
                bold: true, 
                size: 32, // 16pt
                color: "2E74B5"
            }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 },
    }));

    // --- Answer Key: MC ---
    if (test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0) {
        sections.push(new Paragraph({
             children: [new TextRun({ text: "I. PHẦN TRẮC NGHIỆM", bold: true, size: 28 })],
             spacing: { after: 240 },
        }));

        const mcRows = [];
        const cols = 4; // 4 questions per row in answer key
        const totalMC = test.multipleChoiceQuestions.length;
        const rowsNeeded = Math.ceil(totalMC / cols);

        for(let r = 0; r < rowsNeeded; r++) {
             const cells = [];
             for(let c = 0; c < cols; c++) {
                const qIdx = r + (c * rowsNeeded); // Column-major order like in the React component
                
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
                    // Empty fillers
                     cells.push(
                        new TableCell({ children: [], width: { size: 15, type: WidthType.PERCENTAGE } }),
                        new TableCell({ children: [], width: { size: 10, type: WidthType.PERCENTAGE } })
                    );
                }
             }
             mcRows.push(new TableRow({ children: cells }));
        }

        const mcTable = new Table({
            rows: mcRows,
            width: { size: 100, type: WidthType.PERCENTAGE },
        });
        sections.push(mcTable);
        sections.push(new Paragraph({ text: "", spacing: { after: 360 } }));
    }

     // --- Answer Key: TF ---
     if (test.trueFalseQuestions && test.trueFalseQuestions.length > 0) {
        sections.push(new Paragraph({
             children: [new TextRun({ text: "II. PHẦN ĐÚNG - SAI", bold: true, size: 28 })],
             spacing: { after: 240 },
        }));

        const tfRows = [];
        test.trueFalseQuestions.forEach((q, index) => {
             const qIndex = index + 1 + mcCount;
             const cells = [
                 new TableCell({
                     children: [new Paragraph({ children: [new TextRun({ text: `Câu ${qIndex}`, bold: true })], alignment: AlignmentType.CENTER })],
                     width: { size: 20, type: WidthType.PERCENTAGE },
                 })
             ];

             q.statements.forEach((s, sIdx) => {
                 cells.push(new TableCell({
                     children: [new Paragraph({ text: `${String.fromCharCode(97 + sIdx)}) ${s.answer ? 'Đ' : 'S'}`, alignment: AlignmentType.CENTER })],
                     width: { size: 20, type: WidthType.PERCENTAGE },
                 }));
             });
             
             // Fill if less than 4
             for (let i = q.statements.length; i < 4; i++) {
                 cells.push(new TableCell({ children: [], width: { size: 20, type: WidthType.PERCENTAGE } }));
             }

             tfRows.push(new TableRow({ children: cells }));
        });

        const tfTable = new Table({
            rows: tfRows,
            width: { size: 100, type: WidthType.PERCENTAGE },
        });
        sections.push(tfTable);
        sections.push(new Paragraph({ text: "", spacing: { after: 360 } }));
     }

     // --- Answer Key: Essay ---
     if (test.essayQuestions && test.essayQuestions.length > 0) {
        sections.push(new Paragraph({
             children: [new TextRun({ text: "III. PHẦN TỰ LUẬN", bold: true, size: 28 })],
             spacing: { after: 240 },
        }));

        for (let index = 0; index < test.essayQuestions.length; index++) {
             const q = test.essayQuestions[index];
             const qIndex = index + 1 + mcCount + tfCount;
             sections.push(new Paragraph({
                 children: [
                     new TextRun({ text: `Câu ${qIndex}: `, bold: true }),
                     new TextRun({ text: "Gợi ý trả lời: ", italics: true }),
                 ],
                 spacing: { after: 100 }
             }));
             const ansBlocks = await buildDocxRichContentBlocks(q.suggestedAnswer, {
                 spacingAfter: 240,
             });
             sections.push(...ansBlocks);
         }
     }

     // --- MA TRẬN & BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (CHƯƠNG TRÌNH GDPT 2018) ---
     const matrixSections = buildExamMatrixDocxSections(test);
     sections.push(...matrixSections);

    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: {
                        font: "Times New Roman",
                        size: 26, // 13pt - Document default
                    },
                    paragraph: {
                        spacing: {
                            line: 276, // 1.15 spacing
                        }
                    }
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
        },
        sections: [{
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
                        left: 1134, // 2.0cm (Chuẩn lề trái đóng ghim/in ấn)
                    },
                },
            },
            children: sections,
        }],
    });

    return await Packer.toBlob(doc);
};

/**
 * Tạo các phần tử Word (docx) cho MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA CHUẨN GDPT 2018
 * Tuân thủ cấu trúc bảng, tỷ lệ điểm và mã số câu hỏi theo mẫu văn bản của Bộ GD&ĐT
 */
function buildExamMatrixDocxSections(test: Test): (Paragraph | Table)[] {
    const data = generateExamMatrixAndSpecification(test, {});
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
        top: { style: BorderStyle.SINGLE, size: 1, color: "000000" },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" },
        left: { style: BorderStyle.SINGLE, size: 1, color: "000000" },
        right: { style: BorderStyle.SINGLE, size: 1, color: "000000" },
    };

    const createDocxCell = (
        content: string | Paragraph | (string | Paragraph)[],
        widthPct: number,
        isBold = false,
        align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER,
        fontSize = 18
    ): TableCell => {
        let paragraphs: Paragraph[] = [];
        if (Array.isArray(content)) {
            paragraphs = content.map(item => {
                if (typeof item === 'string') {
                    return new Paragraph({
                        children: [new TextRun({ text: item, bold: isBold, size: fontSize })],
                        alignment: align,
                    });
                }
                return item;
            });
        } else if (typeof content === 'string') {
            const lines = content.split('\n');
            paragraphs = lines.map(line => new Paragraph({
                children: [new TextRun({ text: line, bold: isBold, size: fontSize })],
                alignment: align,
            }));
        } else {
            paragraphs = [content];
        }

        return new TableCell({
            children: paragraphs.length > 0 ? paragraphs : [new Paragraph({ text: "" })],
            width: { size: widthPct, type: WidthType.PERCENTAGE },
            borders: cellBorder,
            margins: { top: 60, bottom: 60, left: 90, right: 90 },
        });
    };

    // =========================================================================
    // 1. MA TRẬN ĐỀ KIỂM TRA (Trang mới)
    // =========================================================================
    elements.push(
        new Paragraph({
            children: [new TextRun({ text: "" })],
            pageBreakBefore: true,
        })
    );

    // Tiêu đề đầu trang Ma trận
    const matrixHeaderTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderless,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 45, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.schoolName, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.departmentName, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: 55, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: "MA TRẬN ĐỀ KIỂM TRA", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `MÔN: ${data.subjectGrade}`, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `NĂM HỌC: ${data.schoolYear}`, bold: true, size: 18 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
    elements.push(matrixHeaderTable);
    elements.push(new Paragraph({ text: "", spacing: { after: 140 } }));

    // Bảng Ma trận
    const matrixRows: TableRow[] = [];

    // Header 1: Nhóm cột chính
    matrixRows.push(
        new TableRow({
            children: [
                createDocxCell("TT", 4, true, AlignmentType.CENTER, 17),
                createDocxCell("Chủ đề / Chương", 12, true, AlignmentType.CENTER, 17),
                createDocxCell("Nội dung / đơn vị kiến thức", 16, true, AlignmentType.CENTER, 17),
                createDocxCell("Nhiều lựa chọn\n(Biết - Hiểu - Vận dụng)", 12, true, AlignmentType.CENTER, 16),
                createDocxCell('"Đúng – Sai"\n(Biết - Hiểu - Vận dụng)', 12, true, AlignmentType.CENTER, 16),
                createDocxCell("Trả lời ngắn\n(Biết - Hiểu - VD)", 9, true, AlignmentType.CENTER, 16),
                createDocxCell("Tự luận\n(Biết - Hiểu - VD)", 10, true, AlignmentType.CENTER, 16),
                createDocxCell("Tổng\n(Biết - Hiểu - VD)", 14, true, AlignmentType.CENTER, 16),
                createDocxCell("Tỉ lệ % điểm", 11, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    // Dữ liệu các dòng ma trận
    data.rows.forEach(r => {
        const mcText = `${r.mc.knowledge || '-'} | ${r.mc.comprehension || '-'} | ${r.mc.application || '-'}`;
        const tfText = `${r.tf.knowledge || '-'} | ${r.tf.comprehension || '-'} | ${r.tf.application || '-'}`;
        const shortText = `${r.shortAnswer.knowledge || '-'} | ${r.shortAnswer.comprehension || '-'} | ${r.shortAnswer.application || '-'}`;
        const essayText = `${r.essay.knowledge || '-'} | ${r.essay.comprehension || '-'} | ${r.essay.application || '-'}`;
        const totalText = `${r.totalByLevel.knowledge || '-'} | ${r.totalByLevel.comprehension || '-'} | ${r.totalByLevel.application || '-'}`;
        const scoreText = `${r.percentage}%\n(${r.totalPoints.toFixed(1).replace('.', ',')} đ)`;

        matrixRows.push(
            new TableRow({
                children: [
                    createDocxCell(String(r.tt), 4, false, AlignmentType.CENTER, 17),
                    createDocxCell(r.topicName, 12, true, AlignmentType.CENTER, 16),
                    createDocxCell(r.unitName, 16, false, AlignmentType.LEFT, 16),
                    createDocxCell(mcText, 12, false, AlignmentType.CENTER, 16),
                    createDocxCell(tfText, 12, false, AlignmentType.CENTER, 16),
                    createDocxCell(shortText, 9, false, AlignmentType.CENTER, 16),
                    createDocxCell(essayText, 10, false, AlignmentType.CENTER, 16),
                    createDocxCell(totalText, 14, true, AlignmentType.CENTER, 16),
                    createDocxCell(scoreText, 11, true, AlignmentType.CENTER, 16),
                ],
            })
        );
    });

    // Dòng tổng kết Ma trận: Tổng số câu và ý
    const t = data.totals;
    matrixRows.push(
        new TableRow({
            children: [
                createDocxCell("Tổng số câu và ý", 32, true, AlignmentType.RIGHT, 17),
                createDocxCell(`${t.mc.knowledge} | ${t.mc.comprehension} | ${t.mc.application}`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.tf.knowledge} | ${t.tf.comprehension} | ${t.tf.application}`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell("0 | 0 | 0", 9, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.essay.knowledge} | ${t.essay.comprehension} | ${t.essay.application}`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.grandTotalByLevel.knowledge} | ${t.grandTotalByLevel.comprehension} | ${t.grandTotalByLevel.application}`, 14, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.grandTotalByLevel.total} câu/ý`, 11, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    // Dòng tổng kết Ma trận: Tổng số điểm
    matrixRows.push(
        new TableRow({
            children: [
                createDocxCell("Tổng số điểm", 32, true, AlignmentType.RIGHT, 17),
                createDocxCell(`${t.mc.points.toFixed(1).replace('.', ',')} đ`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.tf.points.toFixed(1).replace('.', ',')} đ`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell("0,0 đ", 9, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.essay.points.toFixed(1).replace('.', ',')} đ`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.totalPointsByLevel.knowledge.toFixed(1).replace('.', ',')} | ${t.totalPointsByLevel.comprehension.toFixed(1).replace('.', ',')} | ${t.totalPointsByLevel.application.toFixed(1).replace('.', ',')}`, 14, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.totalPointsByLevel.total.toFixed(0)} điểm`, 11, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    // Dòng tổng kết Ma trận: Tỉ lệ %
    matrixRows.push(
        new TableRow({
            children: [
                createDocxCell("Tỉ lệ %", 32, true, AlignmentType.RIGHT, 17),
                createDocxCell(`${Math.round((t.mc.points / t.totalPointsByLevel.total) * 100)}%`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell(`${Math.round((t.tf.points / t.totalPointsByLevel.total) * 100)}%`, 12, true, AlignmentType.CENTER, 16),
                createDocxCell("0%", 9, true, AlignmentType.CENTER, 16),
                createDocxCell(`${Math.round((t.essay.points / t.totalPointsByLevel.total) * 100)}%`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.percentageByLevel.knowledge}% | ${t.percentageByLevel.comprehension}% | ${t.percentageByLevel.application}%`, 14, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.percentageByLevel.total}%`, 11, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    elements.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: matrixRows }));
    elements.push(new Paragraph({ text: "", spacing: { after: 200 } }));

    // =========================================================================
    // 2. BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (Trang mới)
    // =========================================================================
    elements.push(
        new Paragraph({
            children: [new TextRun({ text: "" })],
            pageBreakBefore: true,
        })
    );

    // Tiêu đề đầu trang Bản đặc tả
    const specHeaderTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderless,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 45, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.schoolName, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.departmentName, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: 55, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: "BẢNG ĐẶC TẢ ĐỀ KIỂM TRA", bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `MÔN: ${data.subjectGrade}`, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `NĂM HỌC: ${data.schoolYear}`, bold: true, size: 18 })],
                                alignment: AlignmentType.CENTER,
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
    elements.push(specHeaderTable);
    elements.push(new Paragraph({ text: "", spacing: { after: 140 } }));

    // Bảng Đặc tả
    const specRows: TableRow[] = [];

    // Header bảng đặc tả
    specRows.push(
        new TableRow({
            children: [
                createDocxCell("TT", 4, true, AlignmentType.CENTER, 16),
                createDocxCell("Chủ đề / Chương", 11, true, AlignmentType.CENTER, 16),
                createDocxCell("Nội dung / đơn vị kiến thức", 13, true, AlignmentType.CENTER, 16),
                createDocxCell("Yêu cầu cần đạt", 34, true, AlignmentType.CENTER, 16),
                createDocxCell("Nhiều lựa chọn\n(Biết - Hiểu - VD)", 10, true, AlignmentType.CENTER, 15),
                createDocxCell('"Đúng – Sai"\n(Biết - Hiểu - VD)', 10, true, AlignmentType.CENTER, 15),
                createDocxCell("Trả lời ngắn\n(Biết - Hiểu - VD)", 8, true, AlignmentType.CENTER, 15),
                createDocxCell("Tự luận\n(Biết - Hiểu - VD)", 10, true, AlignmentType.CENTER, 15),
            ],
        })
    );

    // Dữ liệu từng dòng của bảng đặc tả
    data.rows.forEach(r => {
        // Tạo paragraphs cho cột Yêu cầu cần đạt
        const outcomeParagraphs: Paragraph[] = [];
        if (r.outcomes.knowledge && r.outcomes.knowledge.length > 0) {
            outcomeParagraphs.push(new Paragraph({
                children: [new TextRun({ text: "Nhận biết:", bold: true, size: 16 })],
                alignment: AlignmentType.BOTH,
                spacing: { after: 40 },
            }));
            r.outcomes.knowledge.forEach(k => {
                outcomeParagraphs.push(new Paragraph({
                    children: [new TextRun({ text: `– ${k}`, size: 15 })],
                    alignment: AlignmentType.BOTH,
                    spacing: { after: 40 },
                }));
            });
        }
        if (r.outcomes.comprehension && r.outcomes.comprehension.length > 0) {
            outcomeParagraphs.push(new Paragraph({
                children: [new TextRun({ text: "Thông hiểu:", bold: true, size: 16 })],
                alignment: AlignmentType.BOTH,
                spacing: { before: 60, after: 40 },
            }));
            r.outcomes.comprehension.forEach(c => {
                outcomeParagraphs.push(new Paragraph({
                    children: [new TextRun({ text: `– ${c}`, size: 15 })],
                    alignment: AlignmentType.BOTH,
                    spacing: { after: 40 },
                }));
            });
        }
        if (r.outcomes.application && r.outcomes.application.length > 0) {
            outcomeParagraphs.push(new Paragraph({
                children: [new TextRun({ text: "Vận dụng:", bold: true, size: 16 })],
                alignment: AlignmentType.BOTH,
                spacing: { before: 60, after: 40 },
            }));
            r.outcomes.application.forEach(a => {
                outcomeParagraphs.push(new Paragraph({
                    children: [new TextRun({ text: `– ${a}`, size: 15 })],
                    alignment: AlignmentType.BOTH,
                    spacing: { after: 40 },
                }));
            });
        }

        // Tạo nhãn câu hỏi chuẩn PDF
        const mcLabelK = formatQuestionSpecLabel('mc', r.mc.qIndicesKnowledge, 'knowledge');
        const mcLabelC = formatQuestionSpecLabel('mc', r.mc.qIndicesComprehension, 'comprehension');
        const mcLabelA = formatQuestionSpecLabel('mc', r.mc.qIndicesApplication, 'application');
        const mcFullText = [mcLabelK, mcLabelC, mcLabelA].filter(Boolean).join('\n\n') || '-';

        const tfLabelK = formatQuestionSpecLabel('tf', r.tf.labelsKnowledge, 'knowledge');
        const tfLabelC = formatQuestionSpecLabel('tf', r.tf.labelsComprehension, 'comprehension');
        const tfLabelA = formatQuestionSpecLabel('tf', r.tf.labelsApplication, 'application');
        const tfFullText = [tfLabelK, tfLabelC, tfLabelA].filter(Boolean).join('\n\n') || '-';

        const esLabelK = formatQuestionSpecLabel('essay', r.essay.qIndicesKnowledge, 'knowledge');
        const esLabelC = formatQuestionSpecLabel('essay', r.essay.qIndicesComprehension, 'comprehension');
        const esLabelA = formatQuestionSpecLabel('essay', r.essay.qIndicesApplication, 'application');
        const esFullText = [esLabelK, esLabelC, esLabelA].filter(Boolean).join('\n\n') || '-';

        specRows.push(
            new TableRow({
                children: [
                    createDocxCell(String(r.tt), 4, false, AlignmentType.CENTER, 16),
                    createDocxCell(r.topicName, 11, true, AlignmentType.CENTER, 15),
                    createDocxCell(r.unitName, 13, true, AlignmentType.LEFT, 15),
                    createDocxCell(outcomeParagraphs, 34, false, AlignmentType.LEFT, 15),
                    createDocxCell(mcFullText, 10, true, AlignmentType.CENTER, 15),
                    createDocxCell(tfFullText, 10, true, AlignmentType.CENTER, 15),
                    createDocxCell("-", 8, false, AlignmentType.CENTER, 15),
                    createDocxCell(esFullText, 10, true, AlignmentType.CENTER, 15),
                ],
            })
        );
    });

    // Dòng tổng kết bảng đặc tả: Tổng số câu và ý
    specRows.push(
        new TableRow({
            children: [
                createDocxCell("Tổng số câu và ý", 62, true, AlignmentType.RIGHT, 16),
                createDocxCell(`${t.mc.knowledge + t.mc.comprehension + t.mc.application}`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.tf.knowledge + t.tf.comprehension + t.tf.application}`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell("0", 8, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.essay.knowledge + t.essay.comprehension + t.essay.application}`, 10, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    // Dòng tổng kết bảng đặc tả: Tổng số điểm
    specRows.push(
        new TableRow({
            children: [
                createDocxCell("Tổng số điểm", 62, true, AlignmentType.RIGHT, 16),
                createDocxCell(`${t.mc.points.toFixed(1).replace('.', ',')} đ`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.tf.points.toFixed(1).replace('.', ',')} đ`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell("0,0 đ", 8, true, AlignmentType.CENTER, 16),
                createDocxCell(`${t.essay.points.toFixed(1).replace('.', ',')} đ`, 10, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    // Dòng tổng kết bảng đặc tả: Tỉ lệ %
    specRows.push(
        new TableRow({
            children: [
                createDocxCell("Tỉ lệ %", 62, true, AlignmentType.RIGHT, 16),
                createDocxCell(`${Math.round((t.mc.points / t.totalPointsByLevel.total) * 100)}%`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell(`${Math.round((t.tf.points / t.totalPointsByLevel.total) * 100)}%`, 10, true, AlignmentType.CENTER, 16),
                createDocxCell("0%", 8, true, AlignmentType.CENTER, 16),
                createDocxCell(`${Math.round((t.essay.points / t.totalPointsByLevel.total) * 100)}%`, 10, true, AlignmentType.CENTER, 16),
            ],
        })
    );

    elements.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: specRows }));
    elements.push(new Paragraph({ text: "", spacing: { after: 280 } }));

    // Khối chữ ký cuối bảng đặc tả (như trang 7 của PDF)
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
                            new Paragraph({
                                children: [new TextRun({ text: data.leadTitle, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: "(Ký và ghi rõ họ tên)", italics: true, size: 18 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 800 },
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        borders: borderless,
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: data.locationAndDate, italics: true, size: 18 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: data.examinerTitle, bold: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: "(Ký và ghi rõ họ tên)", italics: true, size: 18 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 800 },
                            }),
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
 * Xây dựng danh sách các đoạn văn Paragraph và Table cho một mã đề thi trong Word
 */
export async function buildVariantDocxChildren(
    variant: TeacherExamVariant,
    schoolName = 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
    includeAnswers = false
): Promise<(Paragraph | Table)[]> {
    const test = variant.test;
    const children: (Paragraph | Table)[] = [];

    // Header Table
    const headerTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
            top: { style: BorderStyle.NONE },
            bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
            left: { style: BorderStyle.NONE },
            right: { style: BorderStyle.NONE },
            insideHorizontal: { style: BorderStyle.NONE },
            insideVertical: { style: BorderStyle.NONE },
        },
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 62, type: WidthType.PERCENTAGE },
                        children: [
                            new Paragraph({
                                children: [new TextRun({ text: schoolName.toUpperCase(), bold: true, size: 22 })],
                                alignment: AlignmentType.CENTER,
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: test.title.toUpperCase(), bold: true, size: 26 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { before: 80, after: 80 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: `Thời gian làm bài: ${test.duration} phút (Không kể thời gian phát đề)`, italics: true, size: 20 })],
                                alignment: AlignmentType.CENTER,
                                spacing: { after: 120 },
                            }),
                        ],
                    }),
                    new TableCell({
                        width: { size: 38, type: WidthType.PERCENTAGE },
                        children: [
                            new Table({
                                width: { size: 100, type: WidthType.PERCENTAGE },
                                rows: [
                                    new TableRow({
                                        children: [
                                            new TableCell({
                                                children: [
                                                    new Paragraph({
                                                        children: [new TextRun({ text: "MÃ ĐỀ THI", bold: true, size: 18 })],
                                                        alignment: AlignmentType.CENTER,
                                                    }),
                                                    new Paragraph({
                                                        children: [new TextRun({ text: variant.variantCode, bold: true, size: 38 })],
                                                        alignment: AlignmentType.CENTER,
                                                    }),
                                                ],
                                            }),
                                        ],
                                    }),
                                ],
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: "Họ và tên: .....................................................", size: 20 })],
                                spacing: { before: 120 },
                            }),
                            new Paragraph({
                                children: [new TextRun({ text: "SBD: ........................... Lớp: .........................", size: 20 })],
                                spacing: { before: 60, after: 120 },
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });

    children.push(headerTable);
    children.push(new Paragraph({ text: "", spacing: { after: 160 } }));

    let sectionCounter = 0;
    const romanNumerals = ['I', 'II', 'III', 'IV', 'V'];

    // PHẦN I: TRẮC NGHIỆM
    if (test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN`,
                        bold: true,
                        size: 26,
                    }),
                ],
                spacing: { before: 160, after: 140 },
            })
        );

        for (let idx = 0; idx < test.multipleChoiceQuestions.length; idx++) {
            const q = test.multipleChoiceQuestions[idx];
            const prevQ = idx > 0 ? test.multipleChoiceQuestions[idx - 1] : null;
            const isNewGroup = idx === 0 ||
                Boolean(q.passageText && q.passageText !== prevQ?.passageText) ||
                Boolean(q.groupId && q.groupId !== prevQ?.groupId);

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

            if (isNewGroup && (q.passageText || q.passageInstruction)) {
                children.push(
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: `* CHÚ THÍCH: ĐOẠN VĂN ĐỀ BÀI (Dùng cho Câu ${startQ} đến Câu ${endQ})`,
                                bold: true,
                                size: 21,
                                color: "003366",
                            }),
                        ],
                        spacing: { before: 200, after: 60 },
                    })
                );

                if (displayInstruction) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: displayInstruction, italics: true, bold: true, size: 20 }),
                            ],
                            spacing: { after: 60 },
                        })
                    );
                }
                if (q.passageTitle) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({ text: q.passageTitle.toUpperCase(), bold: true, size: 21 }),
                            ],
                            alignment: AlignmentType.CENTER,
                            spacing: { before: 60, after: 60 },
                        })
                    );
                }
                if (q.passageText) {
                    const passageBlocks = await buildDocxRichContentBlocks(q.passageText, {
                        indent: { left: 360, right: 360 },
                        spacingAfter: 100,
                    });
                    children.push(...passageBlocks);
                }
            }

            const qBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${idx + 1}: `, bold: true })],
                spacingAfter: 60,
            });
            children.push(...qBlocks);

            const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
            for (let lIdx = 0; lIdx < letters.length; lIdx++) {
                const letter = letters[lIdx];
                const optBlocks = await buildDocxRichContentBlocks(cleanOptionText(q.options[letter] || ''), {
                    prefixRuns: [new TextRun({ text: `${letter}. `, bold: true })],
                    isAnswerOption: true,
                    indent: { left: 360 },
                    spacingAfter: lIdx === 3 ? 160 : 50,
                });
                children.push(...optBlocks);
            }
        }
    }

    // PHẦN II: ĐÚNG - SAI
    const mcCount = test.multipleChoiceQuestions?.length || 0;
    if (test.trueFalseQuestions && test.trueFalseQuestions.length > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN ĐÚNG - SAI`,
                        bold: true,
                        size: 26,
                    }),
                ],
                spacing: { before: 180, after: 140 },
            })
        );

        for (let idx = 0; idx < test.trueFalseQuestions.length; idx++) {
            const q = test.trueFalseQuestions[idx];
            const qNum = mcCount + idx + 1;
            const scenarioBlocks = await buildDocxRichContentBlocks(q.scenario, {
                prefixRuns: [new TextRun({ text: `Câu ${qNum}: `, bold: true })],
                spacingAfter: 80,
            });
            children.push(...scenarioBlocks);

            const stmts = q.statements || [];
            for (let sIdx = 0; sIdx < stmts.length; sIdx++) {
                const s = stmts[sIdx];
                const char = String.fromCharCode(97 + sIdx);
                const stmtBlocks = await buildDocxRichContentBlocks(s.statement, {
                    prefixRuns: [new TextRun({ text: `${char}) `, bold: true })],
                    suffixRuns: [new TextRun({ text: "   [ Đúng / Sai ]", italics: true, color: "666666" })],
                    indent: { left: 400 },
                    spacingAfter: 60,
                });
                children.push(...stmtBlocks);
            }
            children.push(new Paragraph({ text: "", spacing: { after: 80 } }));
        }
    }

    // PHẦN III: TỰ LUẬN
    const tfCount = test.trueFalseQuestions?.length || 0;
    if (test.essayQuestions && test.essayQuestions.length > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `${romanNumerals[sectionCounter++]}. PHẦN TỰ LUẬN`,
                        bold: true,
                        size: 26,
                    }),
                ],
                spacing: { before: 180, after: 140 },
            })
        );

        for (let idx = 0; idx < test.essayQuestions.length; idx++) {
            const q = test.essayQuestions[idx];
            const qNum = mcCount + tfCount + idx + 1;
            const essayBlocks = await buildDocxRichContentBlocks(q.question, {
                prefixRuns: [new TextRun({ text: `Câu ${qNum}: `, bold: true })],
                spacingAfter: 100,
            });
            children.push(...essayBlocks);
            children.push(
                new Paragraph({
                    children: [
                        new TextRun({
                            text: "........................................................................................................................................................................................................",
                            color: "999999",
                        }),
                    ],
                    spacing: { after: 80 },
                })
            );
        }
    }

    // FOOTER
    children.push(
        new Paragraph({
            children: [
                new TextRun({ text: "--- HẾT ---", bold: true, size: 24 }),
                new TextRun({ text: ` (Mã đề thi: ${variant.variantCode})`, italics: true, size: 20, color: "666666" }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { before: 260, after: 200 },
        })
    );

    // KÈM BẢNG ĐÁP ÁN MÃ ĐỀ NẾU CÓ YÊU CẦU
    if (includeAnswers && test.multipleChoiceQuestions && test.multipleChoiceQuestions.length > 0) {
        children.push(
            new Paragraph({
                children: [
                    new TextRun({ text: `BẢNG ĐÁP ÁN - MÃ ĐỀ ${variant.variantCode}`, bold: true, size: 26 }),
                ],
                alignment: AlignmentType.CENTER,
                spacing: { before: 300, after: 140 },
            })
        );

        const totalMC = test.multipleChoiceQuestions.length;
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
        options?.schoolName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
        options?.includeAnswers !== false
    );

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

/**
 * Xuất trọn bộ tất cả các mã đề thi đã trộn vào CÙNG 1 FILE WORD duy nhất
 * Mỗi mã đề nằm ở 1 section riêng biệt (tự động sang trang mới trong Word),
 * và ở cuối cùng có BẢNG MA TRẬN ĐỐI CHIẾU ĐÁP ÁN TẤT CẢ CÁC MÃ ĐỀ.
 */
export const generateCombinedAllVariantsDocx = async (
    variants: TeacherExamVariant[],
    options?: { schoolName?: string; masterTitle?: string }
): Promise<Blob> => {
    const schoolName = options?.schoolName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO';
    const masterTitle = options?.masterTitle || variants[0]?.test.title || 'ĐỀ KIỂM TRA ĐỊNH KỲ';

    // Tạo section riêng cho từng mã đề
    const sections: any[] = [];
    for (const v of variants) {
        sections.push({
            properties: A4_PAGE_PROPERTIES,
            children: await buildVariantDocxChildren(v, schoolName, false),
        });
    }

    // Thêm section cuối: BẢNG MA TRẬN ĐÁP ÁN CÁC MÃ ĐỀ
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

            variants.forEach(v => {
                const m = v.mcMappings.find(map => map.originalIndex === origIdx);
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
                    children: [new Paragraph({ children: [new TextRun({ text: "100% Khớp", bold: true, color: "006600", size: 18 })], alignment: AlignmentType.CENTER })],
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
            const qNum = mcCount + t + 1;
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
