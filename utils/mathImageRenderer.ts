import type { Test, MultipleChoiceQuestion, TrueFalseQuestion, EssayQuestion } from '../types.ts';

function cleanOptionText(text: string): string {
  if (!text) return '';
  return text.replace(/^[A-D]\s*[\.:\)\-]\s*/i, '').trim();
}

/**
 * Kiểm tra xem một đoạn văn bản có chứa công thức hoặc ký hiệu toán học hay không
 */
export function containsMathFormula(text: string): boolean {
  if (!text || typeof text !== 'string') return false;

  // 1. Chứa khối công thức LaTeX bọc trong $...$ hoặc $$...$$
  if (/\$[^$\n]+\$/i.test(text) || /\$\$[\s\S]+?\$\$/i.test(text)) {
    return true;
  }

  // 2. Chứa các lệnh LaTeX toán học đặc trưng
  if (/\\(?:frac|sqrt|vec|overline|lim|int|sum|prod|alpha|beta|gamma|Delta|theta|lambda|pi|infty|emptyset|subset|cap|cup|in|notin|le|ge|ne|pm|times|div|mathbb|rightarrow|to)/i.test(text)) {
    return true;
  }

  // 3. Chứa ký hiệu số mũ hoặc chỉ số dưới (ví dụ: x^2, (a-b)^2, x_1, u_{n+1} — tránh nhận nhầm tên biến Python snake_case như tong_chan)
  if (/[a-zA-Z0-9\)]\^[0-9a-zA-Z\+\-\(]|\b[a-zA-Z]_[0-9]+\b|\^\{[^}]+\}|_\{[^}]+\}/.test(text)) {
    return true;
  }

  // 4. Chứa các ký hiệu toán học Unicode
  if (/[\u00B2\u00B3\u2200-\u22FF\u2190-\u21FF\u03B1-\u03C9\u0391-\u03A9\u221A\u00B1\u2264\u2265\u2260\u2208\u2209\u2282\u222A\u2229\u2205\u221E\u03C0\u222B\u2211]/.test(text)) {
    return true;
  }

  return false;
}

/**
 * Thay thế các mã lệnh LaTeX cơ bản thành Unicode toán học
 */
function replaceLatexToUnicode(str: string): string {
  return str
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/\\log_([0-9a-zA-Z]+)/g, 'log_$1')
    .replace(/\\log_\{([^}]+)\}/g, 'log_{$1}')
    .replace(/\\ln/g, 'ln')
    .replace(/\\log/g, 'log')
    .replace(/\\sin/g, 'sin')
    .replace(/\\cos/g, 'cos')
    .replace(/\\tan/g, 'tan')
    .replace(/\\cot/g, 'cot')
    .replace(/\\lim/g, 'lim')
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\mathbb\{N\}/g, 'ℕ')
    .replace(/\\mathbb\{Z\}/g, 'ℤ')
    .replace(/\\mathbb\{Q\}/g, 'ℚ')
    .replace(/\\mathbb\{C\}/g, 'ℂ')
    .replace(/\\le(?:q)?(?![a-zA-Z])/g, '≤')
    .replace(/\\ge(?:q)?(?![a-zA-Z])/g, '≥')
    .replace(/\\ne(?:q)?(?![a-zA-Z])/g, '≠')
    .replace(/\\pm(?![a-zA-Z])/g, '±')
    .replace(/\\mp(?![a-zA-Z])/g, '∓')
    .replace(/\\times(?![a-zA-Z])/g, '×')
    .replace(/\\cdot(?![a-zA-Z])/g, '·')
    .replace(/\\div(?![a-zA-Z])/g, '÷')
    .replace(/\\approx/g, '≈')
    .replace(/\\in(?![a-zA-Z])/g, '∈')
    .replace(/\\notin(?![a-zA-Z])/g, '∉')
    .replace(/\\subset(?![a-zA-Z])/g, '⊂')
    .replace(/\\cap(?![a-zA-Z])/g, '∩')
    .replace(/\\cup(?![a-zA-Z])/g, '∪')
    .replace(/\\emptyset(?![a-zA-Z])/g, '∅')
    .replace(/\\infty(?![a-zA-Z])/g, '∞')
    .replace(/\\alpha(?![a-zA-Z])/g, 'α')
    .replace(/\\beta(?![a-zA-Z])/g, 'β')
    .replace(/\\gamma(?![a-zA-Z])/g, 'γ')
    .replace(/\\Delta(?![a-zA-Z])/g, 'Δ')
    .replace(/\\theta(?![a-zA-Z])/g, 'θ')
    .replace(/\\lambda(?![a-zA-Z])/g, 'λ')
    .replace(/\\pi(?![a-zA-Z])/g, 'π')
    .replace(/\\parallel/g, '∥')
    .replace(/\\perp/g, '⊥')
    .replace(/\\to(?![a-zA-Z])/g, '→')
    .replace(/\\rightarrow(?![a-zA-Z])/g, '→')
    .replace(/\\Rightarrow(?![a-zA-Z])/g, '⇒')
    .replace(/\\Leftrightarrow(?![a-zA-Z])/g, '⇔')
    .replace(/\\int(?![a-zA-Z])/g, '∫')
    .replace(/\\sum(?![a-zA-Z])/g, '∑')
    .replace(/\\left|\\right/g, '')
    .replace(/\\,|\\;|\\quad/g, ' ');
}

/**
 * Thoát ký tự đặc biệt cho SVG XML
 */
function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface SvgToken {
  type: 'text' | 'frac' | 'sqrt' | 'sup' | 'sub' | 'vec' | 'bar';
  text?: string;
  num?: string;
  den?: string;
  rad?: string;
  deg?: string;
  width: number;
}

/**
 * Chuyển đổi công thức toán học hoặc đoạn văn bản chứa công thức thành SVG Data URI sắc nét
 * Phục vụ việc hiển thị và hoán vị câu hỏi/phương án dưới dạng hình ảnh,
 * chống vỡ layout, lệch font hay mất công thức khi trộn đề.
 */
export function renderMathToSvgDataUri(
  mathOrText: string,
  options?: {
    labelPrefix?: string; // Ví dụ: "A.", "Câu 1:"
    fontSize?: number;
    textColor?: string;
    bgColor?: string;
    maxWidth?: number;
  }
): string {
  const fontSize = options?.fontSize || 17;
  const textColor = options?.textColor || '#0f172a'; // Slate 900
  const bgColor = options?.bgColor || '#ffffff';
  const prefix = options?.labelPrefix ? `${options.labelPrefix} ` : '';

  let cleanInput = mathOrText.trim();
  // Loại bỏ các dấu $ bao quanh công thức để không bị in ra ký tự $
  cleanInput = cleanInput.replace(/\$([^$]+)\$/g, '$1').replace(/\$/g, '').trim();

  // Chuẩn hóa ký hiệu LaTeX sang Unicode
  let processed = replaceLatexToUnicode(cleanInput);

  // Phân tích các khối toán phức tạp: phân số \frac{a}{b}, căn thức \sqrt{x}, lũy thừa, chỉ số dưới
  const tokens: SvgToken[] = [];
  const complexRegex = /(?:\\frac\{([^{}]+)\}\{([^{}]+)\}|\\sqrt(?:\[([^{}]+)\])?\{([^{}]+)\}|\\vec\{([^{}]+)\}|\\overline\{([^{}]+)\}|\^\{([^{}]+)\}|\^([0-9a-zA-Z\+\-]+)|_\{([^{}]+)\}|_([0-9a-zA-Z\+\-]+))/;

  const charWidth = fontSize * 0.58;

  let remaining = processed;
  while (remaining.length > 0) {
    const match = remaining.match(complexRegex);
    if (!match || match.index === undefined) {
      if (remaining.length > 0) {
        tokens.push({ type: 'text', text: remaining, width: remaining.length * charWidth });
      }
      break;
    }

    if (match.index > 0) {
      const txt = remaining.slice(0, match.index);
      tokens.push({ type: 'text', text: txt, width: txt.length * charWidth });
    }

    const matched = match[0];
    if (matched.startsWith('\\frac')) {
      const num = match[1].trim();
      const den = match[2].trim();
      const numW = num.length * (fontSize * 0.54);
      const denW = den.length * (fontSize * 0.54);
      const fracW = Math.max(numW, denW, 20) + 12;
      tokens.push({ type: 'frac', num, den, width: fracW });
    } else if (matched.startsWith('\\sqrt')) {
      const deg = match[3]?.trim();
      const rad = match[4].trim();
      const radW = Math.max(16, rad.length * charWidth);
      tokens.push({ type: 'sqrt', deg, rad, width: radW + 24 });
    } else if (matched.startsWith('\\vec')) {
      const txt = match[5].trim();
      tokens.push({ type: 'vec', text: txt, width: txt.length * charWidth + 4 });
    } else if (matched.startsWith('\\overline')) {
      const txt = match[6].trim();
      tokens.push({ type: 'bar', text: txt, width: txt.length * charWidth + 4 });
    } else if (matched.startsWith('^')) {
      const txt = (match[7] || match[8]).trim();
      tokens.push({ type: 'sup', text: txt, width: txt.length * (fontSize * 0.42) + 4 });
    } else if (matched.startsWith('_')) {
      const txt = (match[9] || match[10]).trim();
      tokens.push({ type: 'sub', text: txt, width: txt.length * (fontSize * 0.42) + 4 });
    }

    remaining = remaining.slice(match.index + matched.length);
  }

  // Tách dòng thông minh nếu văn bản dài (chống bị co bé thành dải mảnh unreadable)
  const prefixWidth = prefix ? prefix.length * (fontSize * 0.65) + 6 : 0;
  const maxLineBudget = options?.maxWidth || 660;

  interface SvgLine {
    tokens: SvgToken[];
    hasFrac: boolean;
    width: number;
    hasPrefix: boolean;
  }

  const lines: SvgLine[] = [];
  let currentLineTokens: SvgToken[] = [];
  let currentLineWidth = prefixWidth;
  let currentHasFrac = false;
  let isFirstLine = true;

  // Nếu input ngắn (như 4 phương án A, B, C, D hoặc công thức gọn):
  const totalTokensWidth = tokens.reduce((acc, t) => acc + t.width, 0) + prefixWidth;
  if (totalTokensWidth <= maxLineBudget) {
    lines.push({
      tokens,
      hasFrac: tokens.some(t => t.type === 'frac'),
      width: totalTokensWidth,
      hasPrefix: Boolean(prefix),
    });
  } else {
    // Với câu hỏi dài: gom theo dòng
    tokens.forEach(tok => {
      if (tok.type === 'text' && tok.text && tok.text.includes(' ') && tok.text.length > 20) {
        // Tách các từ riêng lẻ để ngắt dòng tự nhiên
        const words = tok.text.split(/(\s+)/);
        words.forEach(w => {
          if (!w) return;
          const wWidth = w.length * charWidth;
          if (currentLineWidth + wWidth > maxLineBudget && currentLineTokens.length > 0) {
            lines.push({
              tokens: currentLineTokens,
              hasFrac: currentHasFrac,
              width: currentLineWidth,
              hasPrefix: isFirstLine && Boolean(prefix),
            });
            currentLineTokens = [];
            currentLineWidth = 0;
            currentHasFrac = false;
            isFirstLine = false;
          }
          currentLineTokens.push({ type: 'text', text: w, width: wWidth });
          currentLineWidth += wWidth;
        });
      } else {
        if (currentLineWidth + tok.width > maxLineBudget && currentLineTokens.length > 0) {
          lines.push({
            tokens: currentLineTokens,
            hasFrac: currentHasFrac,
            width: currentLineWidth,
            hasPrefix: isFirstLine && Boolean(prefix),
          });
          currentLineTokens = [];
          currentLineWidth = 0;
          currentHasFrac = false;
          isFirstLine = false;
        }
        currentLineTokens.push(tok);
        currentLineWidth += tok.width;
        if (tok.type === 'frac') currentHasFrac = true;
      }
    });

    if (currentLineTokens.length > 0) {
      lines.push({
        tokens: currentLineTokens,
        hasFrac: currentHasFrac,
        width: currentLineWidth,
        hasPrefix: isFirstLine && Boolean(prefix),
      });
    }
  }

  // Tính chiều cao tổng thể của SVG dựa theo số dòng
  let totalHeight = 16; // padding trên dưới
  const lineHeights = lines.map(l => (l.hasFrac ? 54 : 32));
  totalHeight += lineHeights.reduce((a, b) => a + b, 0) + 12;

  const maxLineWidth = Math.max(...lines.map(l => l.width), 120);
  const totalSvgWidth = Math.min(maxLineBudget + 36, Math.max(160, maxLineWidth + 32));

  // Render từng dòng
  let currentY = 16;
  let svgContent = '';

  lines.forEach((line, lineIdx) => {
    const lHeight = lineHeights[lineIdx];
    const baseline = currentY + (line.hasFrac ? 32 : 22);
    let curX = 16;

    if (line.hasPrefix && prefix) {
      svgContent += `<text x="${curX}" y="${baseline}" font-family="'Segoe UI', system-ui, Roboto, sans-serif" font-size="${fontSize}" font-weight="bold" fill="#4338ca">${escapeXml(prefix)}</text>`;
      curX += prefixWidth;
    }

    line.tokens.forEach(tok => {
      if (tok.type === 'text' && tok.text) {
        // Nhận diện xem là chữ thông thường hay biểu thức toán
        const isPureWord = /^[a-zA-ZÀ-ỹ\s,.:;?!\-\(\)]+$/.test(tok.text);
        const fontFam = isPureWord 
          ? "'Segoe UI', system-ui, -apple-system, sans-serif"
          : "'Cambria Math', 'Times New Roman', Georgia, serif";
        const fStyle = isPureWord ? 'normal' : 'italic';
        const fColor = isPureWord ? textColor : '#1e3a8a';

        svgContent += `<text x="${curX}" y="${baseline}" font-family="${fontFam}" font-size="${fontSize}" font-style="${fStyle}" fill="${fColor}">${escapeXml(tok.text)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'sup' && tok.text) {
        const supSize = Math.max(11, fontSize * 0.72);
        svgContent += `<text x="${curX}" y="${baseline - fontSize * 0.45}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${supSize}" font-weight="bold" fill="${textColor}">${escapeXml(tok.text)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'sub' && tok.text) {
        const subSize = Math.max(11, fontSize * 0.72);
        svgContent += `<text x="${curX}" y="${baseline + fontSize * 0.32}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${subSize}" font-weight="bold" fill="${textColor}">${escapeXml(tok.text)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'vec' && tok.text) {
        svgContent += `<text x="${curX}" y="${baseline - fontSize * 0.55}" font-family="sans-serif" font-size="${fontSize * 0.65}" fill="${textColor}">→</text>`;
        svgContent += `<text x="${curX}" y="${baseline}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize}" font-style="italic" fill="#1e3a8a">${escapeXml(tok.text)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'bar' && tok.text) {
        const barW = tok.width - 4;
        svgContent += `<line x1="${curX}" y1="${baseline - fontSize * 0.75}" x2="${curX + barW}" y2="${baseline - fontSize * 0.75}" stroke="${textColor}" stroke-width="1.5" />`;
        svgContent += `<text x="${curX}" y="${baseline}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize}" font-style="italic" fill="#1e3a8a">${escapeXml(tok.text)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'sqrt' && tok.rad) {
        if (tok.deg) {
          svgContent += `<text x="${curX - 2}" y="${baseline - fontSize * 0.4}" font-family="sans-serif" font-size="${fontSize * 0.6}" fill="${textColor}">${escapeXml(tok.deg)}</text>`;
        }
        svgContent += `<text x="${curX + 2}" y="${baseline + 1}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize * 1.25}" fill="${textColor}">√</text>`;
        const radX = curX + 16;
        const radW = tok.width - 20;
        svgContent += `<line x1="${radX}" y1="${baseline - fontSize * 0.8}" x2="${radX + radW}" y2="${baseline - fontSize * 0.8}" stroke="${textColor}" stroke-width="1.5" />`;
        svgContent += `<text x="${radX + 2}" y="${baseline}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize}" font-style="italic" fill="#1e3a8a">${escapeXml(tok.rad)}</text>`;
        curX += tok.width;
      } else if (tok.type === 'frac' && tok.num && tok.den) {
        const midY = baseline - 5;
        const numW = tok.num.length * (fontSize * 0.54);
        const denW = tok.den.length * (fontSize * 0.54);
        const fracW = tok.width;

        const numX = curX + (fracW - numW) / 2;
        const denX = curX + (fracW - denW) / 2;

        svgContent += `<text x="${numX}" y="${midY - 6}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize * 0.88}" font-style="italic" fill="#1e3a8a">${escapeXml(tok.num)}</text>`;
        svgContent += `<line x1="${curX + 2}" y1="${midY}" x2="${curX + fracW - 2}" y2="${midY}" stroke="${textColor}" stroke-width="1.5" />`;
        svgContent += `<text x="${denX}" y="${midY + fontSize * 0.82}" font-family="'Cambria Math', 'Times New Roman', serif" font-size="${fontSize * 0.88}" font-style="italic" fill="#1e3a8a">${escapeXml(tok.den)}</text>`;
        curX += fracW;
      }
    });

    currentY += lHeight;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSvgWidth} ${totalHeight}" width="${totalSvgWidth}" height="${totalHeight}">
    <rect width="100%" height="100%" fill="${bgColor}" stroke="#e2e8f0" stroke-width="1.2" rx="10" />
    ${svgContent}
  </svg>`;

  // Đóng gói thành Data URI UTF-8 chuẩn xác, an toàn
  const base64Svg = typeof btoa === 'function' 
    ? btoa(unescape(encodeURIComponent(svg))) 
    : Buffer.from(svg).toString('base64');

  return `data:image/svg+xml;base64,${base64Svg}`;
}

/**
 * Chuyển đổi các công thức toán trong câu hỏi trắc nghiệm thành dạng hình ảnh
 * - Nếu đề bài chứa công thức -> gán vào imageUrl, imagePosition = 'question'
 * - Nếu các phương án trả lời chứa công thức -> gán vào optionImages (A, B, C, D), imagePosition = 'options'
 */
export function convertQuestionMathToImages(q: MultipleChoiceQuestion, qNum?: number): MultipleChoiceQuestion {
  const updated: MultipleChoiceQuestion = { ...q };

  // 1. Kiểm tra và chuyển đổi công thức trong câu hỏi nếu có
  if (containsMathFormula(q.question) && !q.imageUrl) {
    const qLabel = qNum !== undefined ? `Câu ${qNum}:` : '';
    const imgDataUri = renderMathToSvgDataUri(q.question, {
      labelPrefix: qLabel,
      fontSize: 18,
      bgColor: '#ffffff',
    });
    updated.imageUrl = imgDataUri;
    updated.imagePosition = updated.imagePosition || 'question';
    updated.imageCaption = 'Công thức toán học của đề bài';
  }

  // 2. Kiểm tra và chuyển đổi công thức trong 4 phương án A, B, C, D
  const rawA = q.options?.A || '';
  const rawB = q.options?.B || '';
  const rawC = q.options?.C || '';
  const rawD = q.options?.D || '';

  const hasMathInOptions = 
    containsMathFormula(rawA) || 
    containsMathFormula(rawB) || 
    containsMathFormula(rawC) || 
    containsMathFormula(rawD);

  if (hasMathInOptions) {
    const cleanA = cleanOptionText(rawA);
    const cleanB = cleanOptionText(rawB);
    const cleanC = cleanOptionText(rawC);
    const cleanD = cleanOptionText(rawD);

    const optionImgs: { A?: string; B?: string; C?: string; D?: string } = {
      ...(q.optionImages || {}),
    };

    if (!optionImgs.A && cleanA) {
      optionImgs.A = renderMathToSvgDataUri(cleanA, { labelPrefix: 'A.', fontSize: 17 });
    }
    if (!optionImgs.B && cleanB) {
      optionImgs.B = renderMathToSvgDataUri(cleanB, { labelPrefix: 'B.', fontSize: 17 });
    }
    if (!optionImgs.C && cleanC) {
      optionImgs.C = renderMathToSvgDataUri(cleanC, { labelPrefix: 'C.', fontSize: 17 });
    }
    if (!optionImgs.D && cleanD) {
      optionImgs.D = renderMathToSvgDataUri(cleanD, { labelPrefix: 'D.', fontSize: 17 });
    }

    updated.optionImages = optionImgs;
    updated.imagePosition = 'options';
  }

  return updated;
}

/**
 * Tự động quét toàn bộ bài thi: Nếu câu hỏi hoặc phương án trả lời có chứa công thức toán học
 * thì tự động chuyển đổi chúng sang dạng hình ảnh để phục vụ việc trộn đề an toàn 100%,
 * bảo toàn đáp án và không bị biến dạng công thức.
 */
export function convertTestMathToImages(test: Test): Test {
  if (!test) return test;

  // 1. Chuyển đổi trắc nghiệm
  const updatedMC = (test.multipleChoiceQuestions || []).map((q, idx) => 
    convertQuestionMathToImages(q, idx + 1)
  );

  // 2. Chuyển đổi đúng/sai
  const updatedTF = (test.trueFalseQuestions || []).map((q, idx) => {
    if (containsMathFormula(q.scenario) && !q.imageUrl) {
      const qNum = (test.multipleChoiceQuestions?.length || 0) + idx + 1;
      const imgDataUri = renderMathToSvgDataUri(q.scenario, {
        labelPrefix: `Câu ${qNum}:`,
        fontSize: 18,
      });
      return {
        ...q,
        imageUrl: imgDataUri,
        imageCaption: 'Tình huống toán học',
      };
    }
    return q;
  });

  // 3. Chuyển đổi tự luận
  const updatedEssay = (test.essayQuestions || []).map((q, idx) => {
    if (containsMathFormula(q.question) && !q.imageUrl) {
      const qNum = (test.multipleChoiceQuestions?.length || 0) + (test.trueFalseQuestions?.length || 0) + idx + 1;
      const imgDataUri = renderMathToSvgDataUri(q.question, {
        labelPrefix: `Câu ${qNum}:`,
        fontSize: 18,
      });
      return {
        ...q,
        imageUrl: imgDataUri,
        imageCaption: 'Đề bài toán tự luận',
      };
    }
    return q;
  });

  return {
    ...test,
    multipleChoiceQuestions: updatedMC,
    trueFalseQuestions: updatedTF,
    essayQuestions: updatedEssay,
  };
}
