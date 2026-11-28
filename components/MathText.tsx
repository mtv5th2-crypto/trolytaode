import React, { useState } from 'react';
import {
  parseCodeSegments,
  renderCodeToSvgDataUri,
  renderDualCodeTableToSvgDataUri,
  getCodeLanguageLabel,
  CodeLanguage,
} from '../utils/codeImageRenderer';

interface Props {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
  isOption?: boolean;
  disableCodeImage?: boolean;
}

/**
 * Thay thế các mã lệnh ký hiệu LaTeX cơ bản bằng ký hiệu Unicode chuẩn
 */
function replaceLatexSymbols(mathStr: string): string {
  return mathStr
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
    .replace(/\\in(?![a-zA-Z])/g, '∈')
    .replace(/\\notin(?![a-zA-Z])/g, '∉')
    .replace(/\\subset(?![a-zA-Z])/g, '⊂')
    .replace(/\\subseteq(?![a-zA-Z])/g, '⊆')
    .replace(/\\supset(?![a-zA-Z])/g, '⊃')
    .replace(/\\cap(?![a-zA-Z])/g, '∩')
    .replace(/\\cup(?![a-zA-Z])/g, '∪')
    .replace(/\\emptyset(?![a-zA-Z])/g, '∅')
    .replace(/\\infty(?![a-zA-Z])/g, '∞')
    .replace(/\\alpha(?![a-zA-Z])/g, 'α')
    .replace(/\\beta(?![a-zA-Z])/g, 'β')
    .replace(/\\gamma(?![a-zA-Z])/g, 'γ')
    .replace(/\\Delta(?![a-zA-Z])/g, 'Δ')
    .replace(/\\delta(?![a-zA-Z])/g, 'δ')
    .replace(/\\theta(?![a-zA-Z])/g, 'θ')
    .replace(/\\lambda(?![a-zA-Z])/g, 'λ')
    .replace(/\\mu(?![a-zA-Z])/g, 'μ')
    .replace(/\\pi(?![a-zA-Z])/g, 'π')
    .replace(/\\sigma(?![a-zA-Z])/g, 'σ')
    .replace(/\\omega(?![a-zA-Z])/g, 'ω')
    .replace(/\\forall(?![a-zA-Z])/g, '∀')
    .replace(/\\exists(?![a-zA-Z])/g, '∃')
    .replace(/\\to(?![a-zA-Z])/g, '→')
    .replace(/\\rightarrow(?![a-zA-Z])/g, '→')
    .replace(/\\leftarrow(?![a-zA-Z])/g, '←')
    .replace(/\\Rightarrow(?![a-zA-Z])/g, '⇒')
    .replace(/\\Leftrightarrow(?![a-zA-Z])/g, '⇔')
    .replace(/\\approx(?![a-zA-Z])/g, '≈')
    .replace(/\\equiv(?![a-zA-Z])/g, '≡')
    .replace(/\\int(?![a-zA-Z])/g, '∫')
    .replace(/\\sum(?![a-zA-Z])/g, '∑')
    .replace(/\\prod(?![a-zA-Z])/g, '∏')
    .replace(/\\partial(?![a-zA-Z])/g, '∂')
    .replace(/\\nabla(?![a-zA-Z])/g, '∇')
    .replace(/\\circ(?![a-zA-Z])/g, '°')
    .replace(/\\degree(?![a-zA-Z])/g, '°')
    .replace(/\\setminus(?![a-zA-Z])/g, ' ∖ ')
    .replace(/\\left|\\right/g, '');
}

/**
 * Hiển thị một công thức (inline math) với phân số, số mũ, chỉ số dưới, căn thức
 */
const MathFormula: React.FC<{ formula: string }> = ({ formula }) => {
  let cleaned = formula.trim();
  cleaned = cleaned.replace(/^\${1,2}|\${1,2}$/g, '').trim();
  cleaned = replaceLatexSymbols(cleaned);

  const elements: React.ReactNode[] = [];
  let remaining = cleaned;
  let keyIdx = 0;

  const complexRegex = /(?:\\frac\{([^{}]+)\}\{([^{}]+)\}|\\sqrt(?:\[([^{}]+)\])?\{([^{}]+)\}|\\vec\{([^{}]+)\}|\\overline\{([^{}]+)\}|\^\{([^{}]+)\}|\^([0-9a-zA-Z\+\-]+)|_\{([^{}]+)\}|_([0-9a-zA-Z\+\-]+))/;

  while (remaining.length > 0) {
    const match = remaining.match(complexRegex);
    if (!match || match.index === undefined) {
      elements.push(
        <span key={`tail_${keyIdx++}`} className="tracking-wide">
          {remaining}
        </span>
      );
      break;
    }

    if (match.index > 0) {
      const beforeText = remaining.slice(0, match.index);
      elements.push(
        <span key={`before_${keyIdx++}`} className="tracking-wide">
          {beforeText}
        </span>
      );
    }

    const matchedStr = match[0];

    if (matchedStr.startsWith('\\frac')) {
      const num = match[1];
      const den = match[2];
      elements.push(
        <span key={`frac_${keyIdx++}`} className="inline-flex flex-col items-center justify-center align-middle mx-1 text-[0.88em] leading-tight">
          <span className="border-b border-current px-1 text-center font-medium pb-0.5">{num}</span>
          <span className="px-1 text-center font-medium pt-0.5">{den}</span>
        </span>
      );
    } else if (matchedStr.startsWith('\\sqrt')) {
      const deg = match[3];
      const rad = match[4];
      elements.push(
        <span key={`sqrt_${keyIdx++}`} className="inline-flex items-center align-middle mx-0.5">
          {deg ? <sup className="text-[0.7em] -mr-1">{deg}</sup> : null}
          <span className="font-sans text-base">√</span>
          <span className="border-t border-current px-0.5 font-medium">{rad}</span>
        </span>
      );
    } else if (matchedStr.startsWith('\\vec')) {
      const content = match[5];
      elements.push(
        <span key={`vec_${keyIdx++}`} className="inline-block relative">
          <span className="absolute -top-1.5 left-0 right-0 text-center text-[0.65em] leading-none">→</span>
          <span>{content}</span>
        </span>
      );
    } else if (matchedStr.startsWith('\\overline')) {
      const content = match[6];
      elements.push(
        <span key={`bar_${keyIdx++}`} className="overline decoration-1 px-0.5">
          {content}
        </span>
      );
    } else if (matchedStr.startsWith('^')) {
      const exp = match[7] || match[8];
      elements.push(
        <sup key={`sup_${keyIdx++}`} className="text-[0.75em] font-medium ml-0.5">
          {exp}
        </sup>
      );
    } else if (matchedStr.startsWith('_')) {
      const sub = match[9] || match[10];
      elements.push(
        <sub key={`sub_${keyIdx++}`} className="text-[0.75em] font-medium ml-0.5">
          {sub}
        </sub>
      );
    }

    remaining = remaining.slice(match.index + matchedStr.length);
  }

  return (
    <span className="font-['Cambria_Math','Times_New_Roman',serif] italic font-normal tracking-wide px-0.5 select-text">
      {elements}
    </span>
  );
};

/**
 * Hiển thị văn bản thường với định dạng in đậm (**...**), in nghiêng (*...*),
 * đồng thời giữ nguyên tuyệt đối xuống dòng, thụt lề, gạch đầu dòng (•) y như đề gốc.
 */
function renderInlineFormattedText(segment: string, keyPrefix: string): React.ReactNode {
  const inlineFmtRe = /(\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|`([^`\n]+?)`)/g;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = inlineFmtRe.exec(segment)) !== null) {
    if (m.index > lastIdx) {
      nodes.push(
        <React.Fragment key={`${keyPrefix}_t_${k++}`}>
          {segment.slice(lastIdx, m.index)}
        </React.Fragment>
      );
    }
    const token = m[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}_b_${k++}`} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`${keyPrefix}_i_${k++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <React.Fragment key={`${keyPrefix}_c_${k++}`}>
          {token.slice(1, -1)}
        </React.Fragment>
      );
    }
    lastIdx = m.index + token.length;
  }

  if (lastIdx === 0) return segment;
  if (lastIdx < segment.length) {
    nodes.push(
      <React.Fragment key={`${keyPrefix}_tail_${k++}`}>
        {segment.slice(lastIdx)}
      </React.Fragment>
    );
  }
  return nodes;
}

/**
 * Hiển thị một đoạn văn bản thường kết hợp công thức LaTeX $...$ và định dạng đậm/nghiêng chuẩn đề gốc
 */
const PlainWithMath: React.FC<{ text: string }> = ({ text }) => {
  const parts: React.ReactNode[] = [];
  const mathSplitRegex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let pIdx = 0;

  while ((match = mathSplitRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const plainChunk = text.substring(lastIndex, match.index);
      parts.push(
        <span key={`txt_${pIdx}`} className="whitespace-pre-wrap">
          {renderInlineFormattedText(plainChunk, `txt_${pIdx}`)}
        </span>
      );
      pIdx++;
    }

    const formula = match[0];
    parts.push(<MathFormula key={`math_${pIdx++}`} formula={formula} />);

    lastIndex = match.index + formula.length;
  }

  if (lastIndex < text.length) {
    const tailChunk = text.substring(lastIndex);
    parts.push(
      <span key={`tail_${pIdx}`} className="whitespace-pre-wrap">
        {renderInlineFormattedText(tailChunk, `tail_${pIdx}`)}
      </span>
    );
  }

  return <>{parts.length > 0 ? parts : text}</>;
};

/**
 * Hiển thị đoạn mã Python / C++ / HTML / CSS dưới dạng ảnh bảng chuẩn đề thi (hỗ trợ bấm để phóng to)
 */
const CodeImageBlock: React.FC<{
  src: string;
  label: string;
  altText?: string;
  inline?: boolean;
}> = ({ src, label, altText, inline = false }) => {
  const [zoomed, setZoomed] = useState(false);

  if (inline) {
    return (
      <img
        src={src}
        alt={altText || `Đoạn mã ${label}`}
        title={`Đoạn mã ${label}`}
        className="inline-block align-middle max-w-full h-auto my-0.5 mx-0.5 select-none"
      />
    );
  }

  return (
    <>
      <span className="block my-2.5">
        <img
          src={src}
          alt={altText || `Bảng đoạn mã ${label}`}
          title={`Đoạn mã ${label} (Bấm để phóng to)`}
          onClick={(e) => {
            e.stopPropagation();
            setZoomed(true);
          }}
          className="block max-w-full h-auto cursor-zoom-in hover:opacity-95 transition select-none"
        />
      </span>
      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setZoomed(false);
          }}
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl max-h-[90vh] overflow-auto p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-700">
                Đoạn mã {label}
              </span>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="px-2.5 py-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
              >
                Đóng
              </button>
            </div>
            <img
              src={src}
              alt={altText || `Bảng đoạn mã ${label}`}
              className="max-w-full h-auto mx-auto"
            />
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Component hiển thị thông minh nội dung câu hỏi / phương án:
 * - Tự động nhận diện đoạn mã Python, C++, HTML, CSS và chuyển sang dạng ảnh bảng chuẩn đề thi (Dòng | Ngôn ngữ)
 * - Tự động hiển thị công thức bọc trong $...$ hoặc ký hiệu Unicode
 */
export const MathText: React.FC<Props> = ({
  text,
  className = '',
  as = 'span',
  isOption = false,
  disableCodeImage = false,
}) => {
  if (!text) return null;

  const Tag = as;

  if (disableCodeImage) {
    return (
      <Tag className={className}>
        <PlainWithMath text={text} />
      </Tag>
    );
  }

  const segments = parseCodeSegments(text, { isAnswerOption: isOption });
  const hasCode = segments.some((s) => s.type === 'code' || s.type === 'dual-code');

  if (!hasCode) {
    return (
      <Tag className={className}>
        <PlainWithMath text={text} />
      </Tag>
    );
  }

  return (
    <Tag className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'dual-code' && seg.leftCode && seg.leftLanguage && seg.rightCode && seg.rightLanguage) {
          const src = renderDualCodeTableToSvgDataUri(
            seg.leftCode,
            seg.leftLanguage,
            seg.rightCode,
            seg.rightLanguage
          );
          const label = `${getCodeLanguageLabel(seg.leftLanguage)} / ${getCodeLanguageLabel(seg.rightLanguage)}`;
          return (
            <CodeImageBlock
              key={`dual_${idx}`}
              src={src}
              label={label}
              inline={false}
            />
          );
        }
        if (seg.type === 'code' && seg.language) {
          const src = renderCodeToSvgDataUri(seg.content, seg.language, { compact: seg.inline });
          const label = getCodeLanguageLabel(seg.language);
          return (
            <CodeImageBlock
              key={`code_${idx}`}
              src={src}
              label={label}
              altText={`Đoạn mã ${label}: ${seg.content}`}
              inline={seg.inline}
            />
          );
        }
        return <PlainWithMath key={`seg_${idx}`} text={seg.content} />;
      })}
    </Tag>
  );
};

export default MathText;

