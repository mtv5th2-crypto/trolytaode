export type CodeLanguage = 'python' | 'cpp' | 'html' | 'css';

export interface TextOrCodeSegment {
  type: 'text' | 'code' | 'dual-code';
  content: string;
  language?: CodeLanguage;
  inline?: boolean;
  // Dành cho bảng song song 2 ngôn ngữ chuẩn đề TN THPT (VD: Dòng | Python | C++)
  leftCode?: string;
  leftLanguage?: CodeLanguage;
  rightCode?: string;
  rightLanguage?: CodeLanguage;
}

const LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  python: 'Python',
  cpp: 'C++',
  html: 'HTML',
  css: 'CSS',
};

const HTML_TAG_LIST = [
  '!DOCTYPE',
  'html', 'head', 'body', 'title', 'meta', 'link', 'style', 'script', 'noscript', 'base',
  'div', 'span', 'p', 'a', 'img', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup', 'col',
  'form', 'input', 'textarea', 'button', 'select', 'option', 'optgroup', 'fieldset', 'legend', 'label', 'datalist', 'output', 'progress', 'meter',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'hr', 'wbr',
  'header', 'footer', 'nav', 'main', 'section', 'article', 'aside',
  'iframe', 'audio', 'video', 'source', 'track', 'picture', 'canvas', 'svg',
  'strong', 'em', 'b', 'i', 'u', 's', 'small', 'mark', 'sub', 'sup', 'del', 'ins',
  'pre', 'code', 'kbd', 'samp', 'var', 'blockquote', 'q', 'cite', 'abbr', 'address', 'time',
  'figure', 'figcaption', 'details', 'summary', 'dialog',
];

const HTML_TAG_NAMES = `(?:${HTML_TAG_LIST.join('|')})`;

const HTML_TAG_SET = new Set(HTML_TAG_LIST.map(t => t.toLowerCase()));

const HTML_VOID_TAGS = new Set([
  '!doctype', 'area', 'base', 'br', 'col', 'embed', 'hr', 'img',
  'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const HTML_OPEN_OR_CLOSE_TAG_RE = new RegExp(
  `<\\/?${HTML_TAG_NAMES}(?:\\s+[^<>]*)?\\s*\\/?>`,
  'i'
);

const CSS_PROPERTY_NAMES =
  '(?:color|background(?:-color|-image|-size|-position|-repeat|-attachment|-clip|-origin)?|font(?:-size|-family|-weight|-style|-variant)?|text(?:-align|-decoration|-transform|-indent|-overflow|-shadow)?|margin(?:-(?:top|right|bottom|left))?|padding(?:-(?:top|right|bottom|left))?|border(?:-(?:style|width|color|radius|collapse|spacing|top|right|bottom|left)(?:-(?:style|width|color))?)?|outline(?:-(?:style|width|color|offset))?|width|height|min-width|max-width|min-height|max-height|display|position|top|right|bottom|left|float|clear|list-style(?:-type|-position|-image)?|line-height|letter-spacing|word-spacing|word-break|white-space|vertical-align|opacity|visibility|z-index|overflow(?:-[xy])?|cursor|box-shadow|box-sizing|flex(?:-direction|-wrap|-grow|-shrink|-basis)?|justify-content|align-items|align-content|align-self|grid(?:-template-columns|-template-rows|-column|-row|-area)?|gap|row-gap|column-gap|transition|transform|animation|content|object-fit|table-layout|caption-side|pointer-events|resize)';

const CSS_PROPERTY_SET_RE = new RegExp(`^${CSS_PROPERTY_NAMES}$`, 'i');

const CSS_ANY_DECL_RE = /^([a-zA-Z-]{2,36})\s*:\s*([^;{}]+?)\s*;?\s*$/;

const CSS_DECL_LINE_RE = new RegExp(`^\\s*${CSS_PROPERTY_NAMES}\\s*:\\s*[^;{}]+;?\\s*$`, 'i');

const CPP_NON_CSS_KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'try', 'catch',
  'int', 'void', 'double', 'float', 'char', 'bool', 'long', 'short', 'unsigned', 'signed',
  'string', 'struct', 'class', 'namespace', 'return', 'public', 'private', 'protected',
  'const', 'static', 'auto', 'using', 'typedef', 'enum', 'template',
]);

const CPP_STRONG_RE =
  /(?:#include\s*<[^>]+>|#include\s*"[^"]+"|#define\s+[a-zA-Z_]\w*|using\s+namespace\s+std\s*;|\b(?:int|void|double|float|char|bool|long|string)\s+main\s*\(|\b(?:std::)?(?:cout\s*<<|cin\s*>>|endl\b|getline\s*\()|\b(?:printf|scanf)\s*\(|\b(?:int|float|double|char|bool|long\s+long|string|vector<[^>]+>)\s+[a-zA-Z_]\w*\s*(?:=|\[|;|,|\()|\bfor\s*\(\s*(?:int|size_t|auto)?\s*[a-zA-Z_]\w*\s*=|\breturn\s+0\s*;)/;

const PYTHON_STRONG_LINE_RE =
  /^\s*(?:def\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*:|class\s+[a-zA-Z_]\w*(?:\([^)]*\))?\s*:|for\s+[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*\s+in\s+.+:|while\s+.+:|if\s+.+:|elif\s+.+:|else\s*:|try\s*:|except(?:\s+[^:]+)?\s*:|finally\s*:|with\s+.+:|import\s+[a-zA-Z_]\w*|from\s+[a-zA-Z_]\w*\s+import\s+|global\s+[a-zA-Z_]\w*|nonlocal\s+[a-zA-Z_]\w*|pass\s*$|break\s*$|continue\s*$|return\b.*|yield\b.*|print\s*\(|input\s*\(|@[a-zA-Z_]\w*|[a-zA-Z_]\w*\.(?:append|extend|insert|pop|remove|sort|reverse|split|join|replace|strip|lower|upper|find|count|keys|values|items|get|add|clear|copy)\s*\()/;

const PYTHON_ASSIGN_LINE_RE =
  /^\s*[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*(?:\[[^\]]+\])?\s*(?:=|\+=|-=|\*=|\/=|\/\/=|%=)(?!=)\s*\S.*$/;

const PYTHON_INLINE_STMT_RE =
  /(?:\bfor\s+[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*\s+in\s+[^:\n]+:|\bwhile\s+[^:\n]+:|\bdef\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*:|\b(?:print|input|range|len)\s*\([^)\n]*\)|\b[a-zA-Z_]\w*\.(?:append|split|join|sort|pop|remove|insert|extend|replace)\s*\([^)\n]*\))/;

function normalizeFenceLang(raw?: string): CodeLanguage | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'python' || lower === 'py') return 'python';
  if (lower === 'cpp' || lower === 'c++' || lower === 'cxx' || lower === 'cc' || lower === 'c') return 'cpp';
  if (lower === 'html' || lower === 'htm' || lower === 'xml') return 'html';
  if (lower === 'css') return 'css';
  return null;
}

/**
 * Chuẩn hóa các ký tự xuống dòng bị escape kép dạng literal "\\n" nằm NGOÀI chuỗi nháy đơn/nháy kép.
 * Ví dụ: "Cho đoạn mã:\\ns = 0\\nprint(s)" -> xuống dòng thật, nhưng giữ nguyên "\\n" trong print("a\\nb").
 */
function normalizeEscapedNewlinesOutsideQuotes(input: string): string {
  if (!input || (!input.includes('\\n') && !input.includes('\\r\\n'))) return input;

  let out = '';
  let quote: '"' | "'" | null = null;
  let inMath = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < input.length) {
        out += input[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }

    if (ch === '$' && input[i - 1] !== '\\') {
      inMath = !inMath;
      out += ch;
      i++;
      continue;
    }

    if (!inMath && (ch === '"' || ch === "'")) {
      quote = ch;
      out += ch;
      i++;
      continue;
    }

    if (!inMath && ch === '\\') {
      if (input.slice(i, i + 4) === '\\r\\n') {
        out += '\n';
        i += 4;
        continue;
      }
      if (
        input[i + 1] === 'n' &&
        !/^\\(?:neq?|notin|nabla|neg|newline|noindent|normalsize)\b/.test(input.slice(i))
      ) {
        out += '\n';
        i += 2;
        continue;
      }
    }

    out += ch;
    i++;
  }

  return out;
}

function hasVietnameseDiacritics(str: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/.test(str);
}

function looksLikeVietnameseProse(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const withoutStringsAndComments = trimmed
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/g, '')
    .replace(/#.*$/g, '')
    .replace(/"[^"]*"|'[^']*'/g, '');

  const vnWords = withoutStringsAndComments.match(
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+/g
  );
  if (!vnWords) return false;

  if (HTML_OPEN_OR_CLOSE_TAG_RE.test(trimmed)) {
    const outsideTags = trimmed.replace(/<[^>]+>[\s\S]*?<\/[^>]+>/g, '').replace(/<[^>]+>/g, '').trim();
    if (!outsideTags) return false;
  }

  return vnWords.length >= 2;
}

/**
 * Kiểm tra xem một chuỗi selector CSS có hợp lệ hay không (hỗ trợ tổ hợp: div p, ul > li, p.intro, h1#main, input[type="text"], a:hover, @media...)
 */
function isValidCssSelector(selectorRaw: string): boolean {
  const sel = selectorRaw.trim();
  if (!sel || sel.length > 160) return false;
  if (/[;{}]/.test(sel)) return false;

  // Bỏ phần giá trị thuộc tính trong [...] khi kiểm tra dấu tiếng Việt / ký tự
  const withoutAttrValues = sel.replace(/\[[^\]]*\]/g, '[]');
  if (hasVietnameseDiacritics(withoutAttrValues)) return false;
  if (/[=<>?]/.test(withoutAttrValues.replace(/>/g, ''))) return false;

  // @media / @keyframes / @import
  if (/^@(?:media|keyframes|supports|font-face)\b/i.test(sel)) {
    return true;
  }

  // Không được bắt đầu bằng từ khóa C++ / JS
  const firstWord = withoutAttrValues.match(/^([a-zA-Z_]\w*)/)?.[1]?.toLowerCase();
  if (firstWord && CPP_NON_CSS_KEYWORDS.has(firstWord)) {
    return false;
  }

  // Cho phép các ký tự chuẩn của CSS selector
  if (!/^[*a-zA-Z.#\[][a-zA-Z0-9_.\-#\s,>+~:*()[\]"'=^$|]*$/.test(sel)) {
    return false;
  }

  // Tách theo dấu phẩy và kiểm tra từng selector con
  const parts = withoutAttrValues.split(',').map(p => p.trim()).filter(Boolean);
  if (parts.length === 0) return false;

  for (const part of parts) {
    const tokens = part.split(/(?:\s*[>+~]\s*|\s+)/).filter(Boolean);
    if (tokens.length === 0 || tokens.length > 6) return false;
    for (const tok of tokens) {
      if (tok === '*') continue;
      // Có chứa .class, #id, :pseudo, hoặc [] attribute -> rất mạnh là CSS
      if (/[.#:\[\]]/.test(tok)) {
        if (!/^(?:[a-zA-Z][a-zA-Z0-9_-]*)?(?:[.#][a-zA-Z_-][a-zA-Z0-9_-]*|\[\]|::?[a-zA-Z-]+(?:\([^)]*\))?)+$/.test(tok)) {
          return false;
        }
      } else {
        // Nếu là từ trơn (bare tag) -> phải là tên thẻ HTML hợp lệ (h1, p, body, div, ul, li, a, table, form, input...)
        if (!HTML_TAG_SET.has(tok.toLowerCase())) {
          return false;
        }
      }
    }
  }

  return true;
}

function isCssSelectorOpenLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.endsWith('{')) return false;
  const beforeBrace = trimmed.slice(0, -1).trim();
  if (!beforeBrace || beforeBrace.includes('{')) return false;
  return isValidCssSelector(beforeBrace);
}

function isCssDeclarationLine(line: string, insideCssBlock: boolean): boolean {
  const trimmed = line.trim();
  if (!trimmed || looksLikeVietnameseProse(trimmed)) return false;
  const m = trimmed.match(CSS_ANY_DECL_RE);
  if (!m) return false;
  const prop = m[1];
  const val = m[2].trim();
  if (!val) return false;
  // Loại trừ các câu có dấu hai chấm kiểu tiếng Việt hoặc Python slice/dict
  if (val.includes('==') || val.includes('!=')) return false;
  if (insideCssBlock) {
    return /^(?:--)?[a-z][a-z0-9-]*$/i.test(prop);
  }
  return CSS_PROPERTY_SET_RE.test(prop);
}

/**
 * Kiểm tra chuỗi có chứa ít nhất 1 quy tắc CSS dạng `selector { prop: val; ... }`
 */
function hasValidCssRuleBlock(text: string): boolean {
  const ruleRe = /([^{}\n;]+?)\{([^{}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = ruleRe.exec(text)) !== null) {
    const sel = m[1].trim();
    const body = m[2].trim();
    if (!isValidCssSelector(sel)) continue;
    const decls = body.split(';').map(d => d.trim()).filter(Boolean);
    if (decls.length > 0 && decls.every(d => isCssDeclarationLine(d, true)) && decls.some(d => CSS_DECL_LINE_RE.test(d))) {
      return true;
    }
  }
  return false;
}

/**
 * Kiểm tra toàn bộ 1 dòng (không phải văn xuôi) chỉ gồm 1 hoặc nhiều quy tắc CSS
 */
function isPureCssRulesLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.includes('{') || !trimmed.includes('}')) return false;
  const ruleRe = /([^{}]+?)\{([^{}]+)\}/g;
  let matchedLen = 0;
  let count = 0;
  let m: RegExpExecArray | null;
  while ((m = ruleRe.exec(trimmed)) !== null) {
    const sel = m[1].trim();
    const body = m[2].trim();
    if (!isValidCssSelector(sel)) return false;
    const decls = body.split(';').map(d => d.trim()).filter(Boolean);
    if (decls.length === 0 || !decls.every(d => isCssDeclarationLine(d, true))) return false;
    matchedLen += m[0].length;
    count++;
  }
  const leftover = trimmed.replace(ruleRe, '').trim();
  return count > 0 && matchedLen > 0 && leftover.length === 0;
}

/**
 * Nhận diện ngôn ngữ lập trình / đánh dấu của một đoạn mã (Python, C++, HTML, CSS)
 */
export function detectCodeLanguage(code: string): CodeLanguage | null {
  if (!code || !code.trim()) return null;
  const trimmed = code.trim();

  // 1. HTML
  if (HTML_OPEN_OR_CLOSE_TAG_RE.test(trimmed) && !CPP_STRONG_RE.test(trimmed)) {
    return 'html';
  }

  // 2. C++
  if (CPP_STRONG_RE.test(trimmed)) {
    return 'cpp';
  }

  // 3. CSS
  if (
    hasValidCssRuleBlock(trimmed) ||
    CSS_DECL_LINE_RE.test(trimmed) ||
    isCssSelectorOpenLine(trimmed.split(/\r?\n/)[0] || '')
  ) {
    return 'css';
  }

  // 4. Python
  const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const pyMatches = lines.filter(
    l =>
      PYTHON_STRONG_LINE_RE.test(l) ||
      PYTHON_ASSIGN_LINE_RE.test(l) ||
      /^#\s*\S+/.test(l)
  ).length;

  if (pyMatches > 0 && (pyMatches >= Math.ceil(lines.length * 0.5) || PYTHON_INLINE_STMT_RE.test(trimmed))) {
    return 'python';
  }

  if (/\b(?:if|while|for)\s*\([^)]+\)\s*\{[\s\S]*\}/.test(trimmed)) {
    return 'cpp';
  }

  return null;
}

function classifyCodeLine(
  line: string,
  prevLang: CodeLanguage | null,
  ctx?: { insideCssBlock?: boolean; cppBraceDepth?: number }
): CodeLanguage | null {
  const rawTrimmed = line.trim();
  if (!rawTrimmed) return null;

  // Hỗ trợ các dòng mã được trích xuất từ PDF/Word có sẵn số thứ tự đầu dòng (VD: "1  s = 0", "2 | for i in range(5):")
  const strippedNumMatch = rawTrimmed.match(/^\d+(?:\s{2,}|\s*[\|\t]\s*)(.+)$/);
  const trimmed = strippedNumMatch ? strippedNumMatch[1].trim() : rawTrimmed;
  if (!trimmed) return null;

  // Comments
  if (/^<!--[\s\S]*-->$/.test(trimmed)) return 'html';
  if (/^\/\*[\s\S]*\*\/$/.test(trimmed)) return prevLang === 'cpp' ? 'cpp' : 'css';
  if (/^\/\/\s*.+/.test(trimmed)) return 'cpp';
  if (/^#\s*[^\s#]/.test(trimmed) && !/^#include\b/.test(trimmed) && !/^#define\b/.test(trimmed)) {
    if (isCssSelectorOpenLine(trimmed) || isPureCssRulesLine(trimmed)) return 'css';
    if (prevLang === 'python' || prevLang === null) return 'python';
  }

  // HTML line
  if (HTML_OPEN_OR_CLOSE_TAG_RE.test(trimmed)) {
    const strippedTags = trimmed.replace(/<\/?[a-zA-Z!][^>]*>/g, '').trim();
    const startsWithTag = /^<[a-zA-Z!/]/.test(trimmed);
    const endsWithTag = />$/.test(trimmed);
    if ((startsWithTag && endsWithTag) || (startsWithTag && strippedTags.length < 60) || prevLang === 'html') {
      if (!looksLikeVietnameseProse(trimmed) || (startsWithTag && endsWithTag)) {
        return 'html';
      }
    }
  }

  // C++ line
  if (CPP_STRONG_RE.test(trimmed)) return 'cpp';
  if (prevLang === 'cpp') {
    if (
      /^[{}();]+$/.test(trimmed) ||
      /^\}?\s*(?:else(?:\s+if\s*\([^)]*\))?|if\s*\(|for\s*\(|while\s*\(|do\b|switch\s*\(|case\b|default\s*:|break\s*;|continue\s*;|return\b)/.test(trimmed) ||
      (/;\s*(?:\/\/.*)?$/.test(trimmed) && !looksLikeVietnameseProse(trimmed)) ||
      ((ctx?.cppBraceDepth || 0) > 0 && !looksLikeVietnameseProse(trimmed) && /^[a-zA-Z_}\s]/.test(trimmed))
    ) {
      return 'cpp';
    }
  }

  // CSS line
  if (
    isPureCssRulesLine(trimmed) ||
    isCssSelectorOpenLine(trimmed) ||
    isCssDeclarationLine(trimmed, Boolean(ctx?.insideCssBlock && prevLang === 'css'))
  ) {
    if (!looksLikeVietnameseProse(trimmed)) return 'css';
  }
  if (prevLang === 'css' && /^\s*\}\s*$/.test(trimmed)) {
    return 'css';
  }

  // Python line
  if (!looksLikeVietnameseProse(trimmed)) {
    if (PYTHON_STRONG_LINE_RE.test(trimmed) || PYTHON_ASSIGN_LINE_RE.test(trimmed)) {
      return 'python';
    }
    if (
      prevLang === 'python' &&
      (/^(?:\s{2,}|\t)/.test(line) || /^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*\s*\(.*\)\s*$/.test(trimmed))
    ) {
      return 'python';
    }
  }

  return null;
}

/**
 * Tách chuỗi theo dấu `;` ở cấp cao nhất (bỏ qua `;` trong nháy đơn, nháy kép, hoặc trong ngoặc `(...)` như `for (int i = 0; i < n; i++)`).
 */
function splitTopLevelBySemicolon(code: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      current += ch;
      if (ch === '\\' && i + 1 < code.length) {
        current += code[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);

    if (ch === ';' && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/**
 * Chỉ định dạng nhiều dòng cho HTML nhiều thẻ hoặc CSS quy tắc khối bị viết dính trên 1 dòng.
 * Với Python và C++: TUYỆT ĐỐI GIỮ NGUYÊN 100% CÁCH VIẾT CÁC LỆNH NHƯ TRONG ĐỀ GỐC
 * (không tự ý tách dòng, không xóa/thêm dấu chấm phẩy, không đổi thụt lề hay viết lại cú pháp).
 */
function prettyFormatSingleLineCode(code: string, lang: CodeLanguage): string | null {
  const trimmed = code.trim();
  if (!trimmed || trimmed.includes('\n')) return null;

  // Giữ nguyên tuyệt đối cách viết của các lệnh Python và C++ như trong đề
  if (lang === 'python' || lang === 'cpp') {
    return null;
  }

  if (lang === 'css') {
    if (!trimmed.includes('{') || !trimmed.includes('}')) return null;
    const ruleRe = /([^{}]+?)\{([^{}]+)\}/g;
    const lines: string[] = [];
    let matchCount = 0;
    let m: RegExpExecArray | null;
    while ((m = ruleRe.exec(trimmed)) !== null) {
      const sel = m[1].trim();
      const body = m[2].trim();
      if (!isValidCssSelector(sel)) return null;
      const decls = body.split(';').map(d => d.trim()).filter(Boolean);
      if (decls.length === 0) return null;
      lines.push(`${sel} {`);
      for (const d of decls) {
        lines.push(`    ${d.endsWith(';') ? d : `${d};`}`);
      }
      lines.push('}');
      matchCount++;
    }
    if (matchCount > 0 && lines.length >= 2) {
      return lines.join('\n');
    }
    return null;
  }

  if (lang === 'html') {
    // Tách token gồm các thẻ `<...>` và văn bản giữa thẻ
    const tokens = trimmed.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z!][^<>]*>|[^<>]+/g);
    if (!tokens) return null;
    const tagCount = tokens.filter(t => t.startsWith('<')).length;
    // Nếu chỉ là 1 thẻ đơn `<input ...>` hoặc 1 cặp thẻ ngắn `<p>Xin chào</p>` -> giữ inline
    if (tagCount <= 2) {
      const onlyOnePair =
        tagCount === 2 &&
        /^<([a-zA-Z][a-zA-Z0-9]*)[\s>]/.test(tokens[0]) &&
        tokens[tokens.length - 1].startsWith('</');
      if (tagCount === 1 || onlyOnePair) return null;
    }

    const lines: string[] = [];
    let indent = 0;
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i].trim();
      if (!tok) {
        i++;
        continue;
      }

      // Thẻ đóng `</tag>`
      if (/^<\/([a-zA-Z][a-zA-Z0-9]*)\s*>$/.test(tok)) {
        indent = Math.max(0, indent - 1);
        lines.push(`${'  '.repeat(indent)}${tok}`);
        i++;
        continue;
      }

      // Gộp cặp thẻ ngắn không chứa thẻ con: `<label>Họ tên:</label>` giữ trên 1 dòng
      const openMatch = tok.match(/^<([a-zA-Z][a-zA-Z0-9]*)(?:\s+[^<>]*)?>$/);
      if (openMatch) {
        const tagName = openMatch[1].toLowerCase();
        const isSelfClosing = tok.endsWith('/>') || HTML_VOID_TAGS.has(tagName);
        if (!isSelfClosing && i + 2 < tokens.length) {
          const nextTok = tokens[i + 1];
          const afterTok = tokens[i + 2].trim();
          if (
            !nextTok.startsWith('<') &&
            afterTok.toLowerCase() === `</${tagName}>`
          ) {
            lines.push(`${'  '.repeat(indent)}${tok}${nextTok.trim()}${afterTok}`);
            i += 3;
            continue;
          }
        }
        if (!isSelfClosing && i + 1 < tokens.length && tokens[i + 1].trim().toLowerCase() === `</${tagName}>`) {
          lines.push(`${'  '.repeat(indent)}${tok}${tokens[i + 1].trim()}`);
          i += 2;
          continue;
        }

        lines.push(`${'  '.repeat(indent)}${tok}`);
        if (!isSelfClosing) indent++;
        i++;
        continue;
      }

      // Comment, DOCTYPE, hoặc văn bản
      lines.push(`${'  '.repeat(indent)}${tok}`);
      i++;
    }

    return lines.length >= 2 ? lines.join('\n') : null;
  }

  return null;
}

function isStandaloneCodeOption(text: string): CodeLanguage | null {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 320) return null;

  if (/^<[a-zA-Z!/][\s\S]*>$/.test(trimmed) && HTML_OPEN_OR_CLOSE_TAG_RE.test(trimmed)) {
    return 'html';
  }

  if (isPureCssRulesLine(trimmed) && !looksLikeVietnameseProse(trimmed)) {
    return 'css';
  }
  if (CSS_DECL_LINE_RE.test(trimmed) && trimmed.includes(':') && !looksLikeVietnameseProse(trimmed)) {
    return 'css';
  }

  if (CPP_STRONG_RE.test(trimmed) && !looksLikeVietnameseProse(trimmed)) {
    return 'cpp';
  }

  if (!looksLikeVietnameseProse(trimmed)) {
    const subParts = splitTopLevelBySemicolon(trimmed);
    if (
      subParts.length > 0 &&
      subParts.every(p => PYTHON_STRONG_LINE_RE.test(p) || PYTHON_ASSIGN_LINE_RE.test(p))
    ) {
      return 'python';
    }
  }

  return null;
}

/**
 * Cắt bỏ phần câu hỏi tiếng Việt bám ở cuối đoạn mã C++/Python trên cùng 1 dòng
 * (VD: "int s = 0; cout << s; Kết quả in ra là bao nhiêu" -> "int s = 0; cout << s;"),
 * nhưng KHÔNG cắt tiếng Việt nằm bên trong chuỗi nháy đơn/nháy kép như print("Kết quả:", s).
 */
function trimTrailingVietnameseSentence(raw: string): string {
  let quote: '"' | "'" | null = null;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      if (ch === '\\' && i + 1 < raw.length) {
        i++;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);

    if (parenDepth === 0 && bracketDepth === 0 && braceDepth === 0 && ch === ' ') {
      const rest = raw.slice(i + 1);
      // Nếu ngay sau khoảng trắng là một từ tiếng Việt có dấu (hoặc câu hỏi bắt đầu bằng chữ hoa kèm từ tiếng Việt có dấu)
      const nextWord = rest.match(/^([A-Za-zÀ-ỹĐđ]+)/)?.[1] || '';
      if (nextWord && hasVietnameseDiacritics(nextWord)) {
        return raw.slice(0, i).replace(/[\s,]+$/, '');
      }
      if (/^[A-ZÀ-ỸĐ][a-zà-ỹđ]*\s+[A-Za-zÀ-ỹĐđ]*[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(rest)) {
        return raw.slice(0, i).replace(/[\s,]+$/, '');
      }
    }
  }

  return raw.replace(/[\s,]+$/, '');
}

function splitInlineCodeSegments(text: string, isAnswerOption = false): TextOrCodeSegment[] {
  if (!text) return [];

  if (isAnswerOption) {
    const standaloneLang = isStandaloneCodeOption(text);
    if (standaloneLang) {
      return [{ type: 'code', content: text.trim(), language: standaloneLang, inline: !text.includes('\n') }];
    }
  } else {
    const standaloneLang = isStandaloneCodeOption(text);
    if (standaloneLang && (text.includes('\n') || text.trim().length >= 10)) {
      const formatted = !text.includes('\n') ? prettyFormatSingleLineCode(text, standaloneLang) : null;
      if (formatted) {
        return [{ type: 'code', content: formatted, language: standaloneLang, inline: false }];
      }
      return [{ type: 'code', content: text.trim(), language: standaloneLang, inline: !text.includes('\n') }];
    }
  }

  // Regex nhận diện đoạn mã nhúng trên cùng 1 dòng với lời dẫn câu hỏi:
  // Lưu ý: KHÔNG dừng ở dấu chấm thập phân (3.14) hay dấu chấm phương thức (a.append(5)) —
  // chỉ dừng ở cuối câu tiếng Việt `.\s+[A-ZÀ-ỸĐ]` hoặc `?` hoặc hết dòng!
  const stmtTail = '(?:[^.?\\n]|\\.(?!\\s+[A-ZÀ-ỸĐ]|\\s*$)){1,180}';
  const cssSelTok = `(?:\\*|(?:[.#][a-zA-Z_-][a-zA-Z0-9_-]*)+|(?:${HTML_TAG_NAMES})(?:[.#][a-zA-Z_-][a-zA-Z0-9_-]*|\\[[^\\]\\n]+\\])*)(?:::[a-zA-Z-]+|:[a-zA-Z-]+(?:\\([^)\\n]*\\))?)*`;
  const cssSelExpr = `(?<![a-zA-ZÀ-ỹĐđ0-9_-])${cssSelTok}(?:(?:\\s*[,>+~]\\s*|\\s+)${cssSelTok})*`;

  const inlinePattern = new RegExp(
    [
      // Group 1: inline backticks `...`
      '`([^`\\n]{3,260})`',
      // Group 2: 1 hoặc nhiều CSS rule `selector { prop: val; ... }`
      `((?:${cssSelExpr}\\s*\\{[^{}\\n]*:[^{}\\n]+\\}\\s*)+)`,
      // Group 3: chuỗi HTML nhiều thẻ liên tiếp hoặc 1 cặp thẻ / thẻ có thuộc tính
      `((?:<\\/?${HTML_TAG_NAMES}(?:\\s+[^<>\\n]*)?\\/?>[^<>\\n]{0,60}){2,}|<(${HTML_TAG_NAMES})\\s+[^<>\\n]+>[^<>\\n]{0,80}<\\/\\4>|<${HTML_TAG_NAMES}\\s+[^<>\\n]+\\/?>|<(${HTML_TAG_NAMES})>[^<>\\n]{1,60}<\\/\\5>)`,
      // Group 6: đoạn C++ 1 dòng (từ #include / khai báo int/double/string... / cout / cin)
      `(#include\\s*<[^<>\\n]+>(?:\\s*${stmtTail})?|(?:(?:int|double|float|char|bool|long|string)\\s+[a-zA-Z_]\\w*\\s*(?:=|\\[)[^;\\n]*;\\s*)+(?:for|while|if|cout|cin|printf|return)\\b${stmtTail};?|(?:std::)?(?:cout\\s*<<|cin\\s*>>)${stmtTail};?)`,
      // Group 7: đoạn Python 1 dòng (nhiều lệnh cách nhau bằng `;`, hoặc for/while/def/print/input)
      `((?:[a-zA-Z_]\\w*(?:\\s*,\\s*[a-zA-Z_]\\w*)*\\s*=\\s*[^;\\n]{1,60};\\s*)+(?:(?:for|while|if|print|def|return)\\b|[a-zA-Z_]\\w*\\s*(?:\\.|=|\\+=|-=|\\*=))${stmtTail}|\\b(?:for\\s+[a-zA-Z_]\\w*(?:\\s*,\\s*[a-zA-Z_]\\w*)*\\s+in\\s+[^:\\n]+:${stmtTail}|(?:print|input)\\s*\\([^)\\n]+\\)))`,
    ].join('|'),
    'gi'
  );

  const result: TextOrCodeSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlinePattern.exec(text)) !== null) {
    const rawMatched = match[0];
    const backtickInner = match[1];
    const cssMatch = match[2];
    const htmlMatch = match[3];
    const cppMatch = match[6];
    const pyMatch = match[7];

    let codeContent = '';
    let lang: CodeLanguage | null = null;
    let consumedLen = rawMatched.length;

    if (backtickInner) {
      const trimmedBt = backtickInner.trim();
      // Trong câu văn thường (không phải phương án mã nguồn), KHÔNG biến tên 1 thẻ đơn lẻ (VD: `<h3>`, `<a>`)
      // hay tên hàm rỗng tham số (VD: `print()`) hoặc thẻ định dạng chữ (`<b>...</b>`, `<i>...</i>`) thành ảnh code!
      const isBareSingleHtmlTag = /^<\/?[a-zA-Z][a-zA-Z0-9-]*\s*\/?>$/.test(trimmedBt);
      const isInlineFormattingTag = /^<(?:b|i|u|em|strong|sub|sup)>[^<>]+<\/(?:b|i|u|em|strong|sub|sup)>$/i.test(trimmedBt);
      const isEmptyCallMention = /^[a-zA-Z_]\w*\(\)$/.test(trimmedBt);

      if (!isInlineFormattingTag && (isAnswerOption || (!isBareSingleHtmlTag && !isEmptyCallMention))) {
        const detected = detectCodeLanguage(trimmedBt);
        if (
          detected &&
          (trimmedBt.includes('<') ||
            trimmedBt.includes('{') ||
            trimmedBt.includes('(') ||
            trimmedBt.includes('=') ||
            trimmedBt.includes(':'))
        ) {
          codeContent = trimmedBt;
          lang = detected;
        }
      }
    } else if (cssMatch) {
      const candidate = cssMatch.trim();
      if (isPureCssRulesLine(candidate)) {
        codeContent = candidate;
        lang = 'css';
      }
    } else if (htmlMatch) {
      // Cắt bỏ văn bản tiếng Việt thừa bám ở đuôi sau thẻ đóng cuối cùng (nếu có)
      const lastGt = htmlMatch.lastIndexOf('>');
      if (lastGt >= 0) {
        const cleanHtml = htmlMatch.slice(0, lastGt + 1).trim();
        const isInlineFormattingTag = /^<(?:b|i|u|em|strong|sub|sup)>[^<>]+<\/(?:b|i|u|em|strong|sub|sup)>$/i.test(cleanHtml);
        if (HTML_OPEN_OR_CLOSE_TAG_RE.test(cleanHtml) && !isInlineFormattingTag) {
          codeContent = cleanHtml;
          lang = 'html';
          consumedLen = lastGt + 1;
          inlinePattern.lastIndex = match.index + consumedLen;
        }
      }
    } else if (cppMatch) {
      const trimmedCpp = trimTrailingVietnameseSentence(cppMatch);
      if (trimmedCpp && !looksLikeVietnameseProse(trimmedCpp)) {
        codeContent = trimmedCpp;
        lang = 'cpp';
        consumedLen = trimmedCpp.length;
        inlinePattern.lastIndex = match.index + consumedLen;
      }
    } else if (pyMatch) {
      const trimmedPy = trimTrailingVietnameseSentence(pyMatch);
      if (trimmedPy && !looksLikeVietnameseProse(trimmedPy)) {
        codeContent = trimmedPy;
        lang = 'python';
        consumedLen = trimmedPy.length;
        inlinePattern.lastIndex = match.index + consumedLen;
      }
    }

    if (lang && codeContent) {
      if (match.index > lastIndex) {
        result.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }

      // Với HTML/CSS gộp 1 dòng có thể tách thẻ/quy tắc; với Python/C++ giữ nguyên 100% nguyên văn như đề.
      // Nếu là đoạn lệnh Python/C++ nhiều lệnh (chứa `;` hoặc vòng lặp) trong phần dẫn câu hỏi -> hiển thị dạng bảng chuẩn (inline: false) nhưng giữ nguyên văn dòng lệnh!
      const formattedMultiLine = !isAnswerOption
        ? prettyFormatSingleLineCode(codeContent, lang)
        : null;

      if (formattedMultiLine) {
        result.push({
          type: 'code',
          content: formattedMultiLine,
          language: lang,
          inline: false,
        });
      } else {
        const isMultiStmtPyOrCppBlock =
          !isAnswerOption &&
          (lang === 'python' || lang === 'cpp') &&
          (splitTopLevelBySemicolon(codeContent).length >= 2 ||
            /\b(?:for|while|def)\b/.test(codeContent));
        result.push({
          type: 'code',
          content: codeContent,
          language: lang,
          inline: !isMultiStmtPyOrCppBlock,
        });
      }

      lastIndex = match.index + consumedLen;
    }
  }

  if (lastIndex === 0) {
    return [{ type: 'text', content: text }];
  }

  if (lastIndex < text.length) {
    result.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return result;
}

/**
 * Cập nhật danh sách thẻ HTML đang mở trên 1 dòng
 */
function updateHtmlOpenTagStack(line: string, stack: string[]): void {
  const tagRe = /<(\/?)([a-zA-Z!][a-zA-Z0-9-]*)(?:\s+[^<>]*)?(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(line)) !== null) {
    const isClose = m[1] === '/';
    const tag = m[2].toLowerCase();
    const isSelfClose = m[3] === '/' || HTML_VOID_TAGS.has(tag);
    if (!HTML_TAG_SET.has(tag) || isSelfClose) continue;
    if (isClose) {
      const idx = stack.lastIndexOf(tag);
      if (idx >= 0) stack.splice(idx, 1);
    } else {
      stack.push(tag);
    }
  }
}

/**
 * Kiểm tra xem trong các dòng phía sau có tồn tại thẻ đóng tương ứng với thẻ đang mở hay không
 */
function hasClosingHtmlTagAhead(rawLines: string[], startIndex: number, openTags: string[]): boolean {
  if (openTags.length === 0) return false;
  const maxLookahead = Math.min(rawLines.length, startIndex + 25);
  for (let j = startIndex + 1; j < maxLookahead; j++) {
    const ln = rawLines[j].toLowerCase();
    for (const tag of openTags) {
      if (ln.includes(`</${tag}`)) return true;
    }
  }
  return false;
}

/**
 * Nhận diện bảng mã nguồn dạng Markdown pipe table chuẩn đề TN THPT:
 * VD:
 * | Dòng | Python | C++ |
 * | --- | --- | --- |
 * | 1 | L = [4, 6, 2] | int n = 3, T = 0, L[] = {4, 6, 2}; |
 * hoặc bảng 2 cột:
 * | Dòng | Python |
 * Giữ nguyên 100% từng ký tự và thụt lề từng dòng lệnh như trong đề!
 */
function parseMarkdownCodeTableBlock(lines: string[], startIdx: number): { segment: TextOrCodeSegment; endIdx: number } | null {
  const headerLine = lines[startIdx]?.trim() || '';
  if (!headerLine.includes('|')) return null;

  const splitRowPreserveIndent = (row: string): string[] => {
    let inner = row.trim();
    if (inner.startsWith('|')) inner = inner.slice(1);
    if (inner.endsWith('|')) inner = inner.slice(0, -1);
    // Tách theo dấu `|` và chỉ bỏ tối đa 1 khoảng trắng đệm cạnh vách `|` để giữ nguyên thụt lề thật của lệnh!
    return inner.split('|').map(cell => cell.replace(/^ /, '').replace(/ +$/, ''));
  };

  const headers = splitRowPreserveIndent(headerLine).map(h => h.trim());
  if (headers.length < 2 || headers.length > 3) return null;
  if (!/^(?:dòng|dong|stt|line)$/i.test(headers[0])) return null;

  const col1Lang = normalizeFenceLang(headers[1]);
  const col2Lang = headers.length === 3 ? normalizeFenceLang(headers[2]) : null;
  if (!col1Lang) return null;
  if (headers.length === 3 && !col2Lang) return null;

  let cursor = startIdx + 1;
  // Bỏ qua dòng kẻ ngang Markdown `| --- | --- | --- |` nếu có
  if (cursor < lines.length && /^\s*\|?[\s:\-|\+]+\|?\s*$/.test(lines[cursor]) && lines[cursor].includes('-')) {
    cursor++;
  }

  const leftRows: string[] = [];
  const rightRows: string[] = [];

  while (cursor < lines.length) {
    const raw = lines[cursor];
    if (!raw.trim() || !raw.includes('|')) break;
    const cells = splitRowPreserveIndent(raw);
    if (cells.length < headers.length) break;
    // Cột đầu tiên phải là số dòng (hoặc rỗng)
    if (cells[0].trim() && !/^\d+$/.test(cells[0].trim())) break;

    leftRows.push(cells[1] ?? '');
    if (col2Lang) {
      rightRows.push(cells[2] ?? '');
    }
    cursor++;
  }

  if (leftRows.length === 0) return null;

  if (col2Lang) {
    return {
      segment: {
        type: 'dual-code',
        content: `${leftRows.join('\n')}\n---\n${rightRows.join('\n')}`,
        leftCode: leftRows.join('\n'),
        leftLanguage: col1Lang,
        rightCode: rightRows.join('\n'),
        rightLanguage: col2Lang,
      },
      endIdx: cursor - 1,
    };
  }

  return {
    segment: {
      type: 'code',
      content: leftRows.join('\n'),
      language: col1Lang,
      inline: false,
    },
    endIdx: cursor - 1,
  };
}

function splitUnfencedBlocks(text: string, isAnswerOption = false): TextOrCodeSegment[] {
  if (!text) return [];
  if (!text.includes('\n')) {
    return splitInlineCodeSegments(text, isAnswerOption);
  }

  const rawLines = text.split(/\r?\n/);
  const result: TextOrCodeSegment[] = [];

  let textBuf: string[] = [];
  let codeBuf: string[] = [];
  let codeLang: CodeLanguage | null = null;
  let insideCssBlock = false;
  let cppBraceDepth = 0;
  let htmlOpenTags: string[] = [];

  const flushText = () => {
    if (textBuf.length === 0) return;
    const joined = textBuf.join('\n');
    if (joined.trim().length > 0) {
      result.push(...splitInlineCodeSegments(joined, isAnswerOption));
    }
    textBuf = [];
  };

  const flushCode = () => {
    if (codeBuf.length === 0 || !codeLang) return;
    while (codeBuf.length > 0 && !codeBuf[0].trim()) codeBuf.shift();
    while (codeBuf.length > 0 && !codeBuf[codeBuf.length - 1].trim()) codeBuf.pop();

    if (codeBuf.length > 0) {
      const codeStr = codeBuf.join('\n');
      const finalLang = detectCodeLanguage(codeStr) || codeLang;
      result.push({
        type: 'code',
        content: codeStr,
        language: finalLang,
        inline: false,
      });
    }
    codeBuf = [];
    codeLang = null;
    insideCssBlock = false;
    cppBraceDepth = 0;
    htmlOpenTags = [];
  };

  const updateBlockState = (line: string, lang: CodeLanguage) => {
    if (lang === 'css') {
      if (line.includes('{')) insideCssBlock = true;
      if (line.includes('}')) insideCssBlock = false;
    } else if (lang === 'cpp') {
      const opens = (line.match(/\{/g) || []).length;
      const closes = (line.match(/\}/g) || []).length;
      cppBraceDepth = Math.max(0, cppBraceDepth + opens - closes);
    } else if (lang === 'html') {
      updateHtmlOpenTagStack(line, htmlOpenTags);
    }
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Kiểm tra bảng mã nguồn dạng Markdown `| Dòng | Python | C++ |` hoặc `| Dòng | Python |`
    if (codeBuf.length === 0 && trimmed.includes('|')) {
      const parsedTable = parseMarkdownCodeTableBlock(rawLines, i);
      if (parsedTable) {
        flushText();
        result.push(parsedTable.segment);
        i = parsedTable.endIdx;
        continue;
      }
    }

    if (!trimmed) {
      if (codeBuf.length > 0 && i + 1 < rawLines.length) {
        const nextLang = classifyCodeLine(rawLines[i + 1], codeLang, { insideCssBlock, cppBraceDepth });
        if (nextLang && nextLang === codeLang) {
          codeBuf.push('');
          continue;
        }
      }
      if (codeBuf.length > 0) {
        flushCode();
      } else {
        textBuf.push(line);
      }
      continue;
    }

    // Nếu đang nằm bên trong một thẻ HTML đang mở (VD: <p>\n  Xin chào\n</p> hoặc <style>...</style>)
    // và có thẻ đóng ở các dòng phía dưới -> giữ nguyên dòng nội dung này trong khối HTML
    if (codeLang === 'html' && htmlOpenTags.length > 0) {
      const detectedInside = classifyCodeLine(line, codeLang, { insideCssBlock, cppBraceDepth });
      if (detectedInside === 'html' || detectedInside === 'css') {
        codeBuf.push(line);
        updateBlockState(line, 'html');
        continue;
      }
      if (hasClosingHtmlTagAhead(rawLines, i, htmlOpenTags)) {
        codeBuf.push(line);
        continue;
      }
    }

    const detectedLineLang = classifyCodeLine(line, codeLang, { insideCssBlock, cppBraceDepth });
    if (detectedLineLang) {
      if (codeBuf.length > 0 && codeLang && codeLang !== detectedLineLang) {
        if (codeLang === 'html' && detectedLineLang === 'css') {
          codeBuf.push(line);
          updateBlockState(line, 'html');
          continue;
        }
        flushCode();
      }
      flushText();
      if (!codeLang) codeLang = detectedLineLang;
      codeBuf.push(line);
      updateBlockState(line, codeLang);
    } else {
      if (codeBuf.length > 0) {
        flushCode();
      }
      textBuf.push(line);
    }
  }

  flushCode();
  flushText();

  return result;
}

/**
 * Gộp cặp khối mã Python + C++ đứng cạnh nhau (có thể cách nhau bởi nhãn "C++:" hoặc "Hoặc C++:")
 * thành 1 bảng song song chuẩn đề TN THPT: Dòng | Python | C++
 */
function mergeAdjacentDualLanguageBlocks(segments: TextOrCodeSegment[]): TextOrCodeSegment[] {
  const merged: TextOrCodeSegment[] = [];
  let i = 0;

  const stripTrailingLangLabel = (target: TextOrCodeSegment[]) => {
    if (target.length > 0 && target[target.length - 1].type === 'text') {
      const cleanedPrev = target[target.length - 1].content
        .replace(/(?:^|\n)\s*(?:(?:Ngôn\s+ngữ|Đoạn\s+mã|Chương\s+trình)\s+)?(?:Python|C\+\+)\s*:?\s*$/i, '')
        .trimEnd();
      if (cleanedPrev) {
        target[target.length - 1] = { type: 'text', content: cleanedPrev };
      } else {
        target.pop();
      }
    }
  };

  while (i < segments.length) {
    const cur = segments[i];

    if (cur.type === 'code' && !cur.inline && (cur.language === 'python' || cur.language === 'cpp')) {
      const next = segments[i + 1];
      const next2 = segments[i + 2];

      // Trường hợp 1: 2 khối code liền kề nhau
      if (
        next &&
        next.type === 'code' &&
        !next.inline &&
        (next.language === 'python' || next.language === 'cpp') &&
        next.language !== cur.language
      ) {
        stripTrailingLangLabel(merged);
        const isCurPy = cur.language === 'python';
        merged.push({
          type: 'dual-code',
          content: `${cur.content}\n---\n${next.content}`,
          leftCode: isCurPy ? cur.content : next.content,
          leftLanguage: 'python',
          rightCode: isCurPy ? next.content : cur.content,
          rightLanguage: 'cpp',
        });
        i += 2;
        continue;
      }

      // Trường hợp 2: 2 khối code cách nhau bởi nhãn ngắn ("C++:", "Python:", "Hoặc C++:", "Hoặc:")
      if (
        next &&
        next.type === 'text' &&
        /^\s*(?:hoặc(?:\s+bằng)?\s*)?(?:(?:Ngôn\s+ngữ|Đoạn\s+mã|Chương\s+trình)\s+)?(?:Python|C\+\+)?\s*:?\s*$/i.test(next.content) &&
        next2 &&
        next2.type === 'code' &&
        !next2.inline &&
        (next2.language === 'python' || next2.language === 'cpp') &&
        next2.language !== cur.language
      ) {
        stripTrailingLangLabel(merged);
        const isCurPy = cur.language === 'python';
        merged.push({
          type: 'dual-code',
          content: `${cur.content}\n---\n${next2.content}`,
          leftCode: isCurPy ? cur.content : next2.content,
          leftLanguage: 'python',
          rightCode: isCurPy ? next2.content : cur.content,
          rightLanguage: 'cpp',
        });
        i += 3;
        continue;
      }
    }

    merged.push(cur);
    i += 1;
  }

  return merged;
}

/**
 * Phân tách một đoạn văn bản đề thi thành các phần văn bản thường và các đoạn mã nguồn (Python, C++, HTML, CSS)
 */
export function parseCodeSegments(
  text: string,
  options?: { isAnswerOption?: boolean }
): TextOrCodeSegment[] {
  if (!text || typeof text !== 'string') return [];

  const normalizedText = normalizeEscapedNewlinesOutsideQuotes(text);
  const isAnswerOption = Boolean(options?.isAnswerOption);
  const segments: TextOrCodeSegment[] = [];

  const fenceRegex = /```([a-zA-Z0-9+#-]*)[ \t]*\r?\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(normalizedText)) !== null) {
    if (match.index > lastIndex) {
      const before = normalizedText.slice(lastIndex, match.index);
      segments.push(...splitUnfencedBlocks(before, isAnswerOption));
    }

    const fenceLang = normalizeFenceLang(match[1]);
    const innerCode = (match[2] || '').replace(/^\r?\n|\r?\n$/g, '');
    const resolvedLang = fenceLang || detectCodeLanguage(innerCode);

    if (resolvedLang && innerCode.trim()) {
      const maybeFormatted =
        !innerCode.includes('\n') && !isAnswerOption
          ? prettyFormatSingleLineCode(innerCode, resolvedLang)
          : null;
      segments.push({
        type: 'code',
        content: maybeFormatted || innerCode,
        language: resolvedLang,
        inline: !maybeFormatted && !innerCode.includes('\n') && isAnswerOption,
      });
    } else {
      segments.push({ type: 'text', content: match[0] });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalizedText.length) {
    segments.push(...splitUnfencedBlocks(normalizedText.slice(lastIndex), isAnswerOption));
  }

  return mergeAdjacentDualLanguageBlocks(segments);
}

export function containsCodeSnippet(text: string, isAnswerOption = false): boolean {
  if (!text || typeof text !== 'string') return false;
  return parseCodeSegments(text, { isAnswerOption }).some(
    seg => seg.type === 'code' || seg.type === 'dual-code'
  );
}

// ============================================================================
// OFFICIAL MOET EXAM TABLE SVG RENDERER (Dòng | Python / C++ / HTML / CSS)
// ============================================================================

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Chuẩn hóa thụt lề chung thừa (dedent), bỏ số dòng lặp nếu đề gốc đã đánh sẵn 1, 2, 3...
 */
export function prepareCodeLines(code: string): string[] {
  const expanded = code.replace(/\t/g, '    ');
  const lines = expanded.split(/\r?\n/);

  while (lines.length > 0 && !lines[0].trim()) lines.shift();
  while (lines.length > 0 && !lines[lines.length - 1].trim()) lines.pop();

  if (lines.length === 0) return [''];

  // Nếu mọi dòng không rỗng đều bắt đầu bằng số dòng liên tiếp (1, 2, 3...) -> gỡ bỏ số dòng cũ mà vẫn giữ nguyên tuyệt đối thụt lề tương đối
  if (lines.length >= 2) {
    let allNumbered = true;
    let expected = 1;
    let usesDelimiter = false;
    let minSpaceSep = Infinity;
    let minCodeCol = Infinity;
    let maxNumEndCol = 0;

    for (const l of lines) {
      if (!l.trim()) continue;
      const mDelim = l.match(/^(\s*\d+\s*[\.:\|\)])(\s*)(.*)$/);
      const mSpaces = l.match(/^(\s*\d+)(\s+)(.*)$/);
      if (mDelim && Number(mDelim[1].replace(/\D/g, '')) === expected) {
        usesDelimiter = true;
        minSpaceSep = Math.min(minSpaceSep, mDelim[2].length);
        minCodeCol = Math.min(minCodeCol, mDelim[1].length + mDelim[2].length);
        maxNumEndCol = Math.max(maxNumEndCol, mDelim[1].length);
      } else if (mSpaces && Number(mSpaces[1].trim()) === expected && (mSpaces[2].length >= 2 || expected >= 10)) {
        minSpaceSep = Math.min(minSpaceSep, mSpaces[2].length);
        minCodeCol = Math.min(minCodeCol, mSpaces[1].length + mSpaces[2].length);
        maxNumEndCol = Math.max(maxNumEndCol, mSpaces[1].length);
      } else {
        allNumbered = false;
        break;
      }
      expected++;
    }

    if (allNumbered) {
      const stripSpacesCount = Number.isFinite(minSpaceSep) ? minSpaceSep : 1;
      const canUseVisualCol = !usesDelimiter && Number.isFinite(minCodeCol) && minCodeCol > maxNumEndCol;
      for (let idx = 0; idx < lines.length; idx++) {
        if (!lines[idx].trim()) continue;
        if (canUseVisualCol) {
          lines[idx] = lines[idx].slice(minCodeCol);
        } else if (usesDelimiter) {
          lines[idx] = lines[idx].replace(/^\s*\d+\s*[\.:\|\)]/, '');
          if (stripSpacesCount > 0 && lines[idx].startsWith(' '.repeat(stripSpacesCount))) {
            lines[idx] = lines[idx].slice(stripSpacesCount);
          }
        } else {
          lines[idx] = lines[idx].replace(/^\s*\d+/, '');
          if (stripSpacesCount > 0 && lines[idx].startsWith(' '.repeat(stripSpacesCount))) {
            lines[idx] = lines[idx].slice(stripSpacesCount);
          }
        }
      }
    }
  }

  let minIndent = Infinity;
  for (const l of lines) {
    if (!l.trim()) continue;
    const m = l.match(/^(\s*)/);
    const indent = m ? m[1].length : 0;
    if (indent < minIndent) minIndent = indent;
  }
  if (!Number.isFinite(minIndent) || minIndent <= 0) return lines;
  return lines.map(l => (l.trim() ? l.slice(minIndent) : ''));
}

/**
 * Ước lượng độ rộng chữ monospace rộng rãi (0.64 ASCII / 0.70 Unicode) để đảm bảo KHÔNG BAO GIỜ bị cắt chữ bên phải
 * trên mọi hệ điều hành (Windows Courier New, Linux Liberation/DejaVu Mono, macOS Courier).
 */
function estimateMonoWidth(line: string, fontSize: number): number {
  let width = 0;
  for (const ch of line) {
    width += ch.charCodeAt(0) > 127 ? fontSize * 0.7 : fontSize * 0.64;
  }
  return width;
}

const svgCache = new Map<string, string>();

function encodeSvgDataUri(svg: string): string {
  const base64Svg =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf-8').toString('base64');
  return `data:image/svg+xml;base64,${base64Svg}`;
}

/**
 * Chuyển đoạn mã Python / C++ / HTML / CSS thành ảnh SVG dạng bảng chuẩn đề thi TN THPT Bộ GD&ĐT:
 * - Bảng kẻ khung đen nền trắng: cột "Dòng" (1, 2, 3...) và cột tên ngôn ngữ ("Python", "C++", "HTML", "CSS")
 * - Phông chữ tiêu đề Times New Roman, mã nguồn Courier New rõ nét, giữ nguyên chính xác thụt lề
 */
export function renderCodeToSvgDataUri(
  code: string,
  language: CodeLanguage,
  options?: { compact?: boolean }
): string {
  const compact = Boolean(options?.compact);
  const cacheKey = `single:${language}:${compact ? '1' : '0'}:${code}`;
  const cached = svgCache.get(cacheKey);
  if (cached) return cached;

  const lines = prepareCodeLines(code);
  const langLabel = LANGUAGE_LABELS[language];
  const isCompactSingleLine = compact && lines.length === 1;

  const monoFont = "'Courier New', Consolas, 'Liberation Mono', monospace";
  const serifFont = "'Times New Roman', Times, Georgia, serif";

  let svg = '';

  if (isCompactSingleLine) {
    // Khung ảnh gọn nền trắng viền nét mảnh cho 1 dòng lệnh (phương án A/B/C/D hoặc thẻ/lệnh đơn nhúng trong câu)
    const fontSize = 14;
    const padX = 12;
    const textW = Math.max(estimateMonoWidth(lines[0], fontSize), 38);
    const totalWidth = Math.ceil(padX * 2 + textW + 10);
    const totalHeight = 28;

    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
  <rect x="0.6" y="0.6" width="${totalWidth - 1.2}" height="${totalHeight - 1.2}" fill="#ffffff" stroke="#1f2937" stroke-width="1" rx="2.5" />
  <text x="${padX}" y="19" xml:space="preserve" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${escapeXml(lines[0])}</text>
</svg>`;
  } else {
    // Bảng chuẩn đề thi Bộ GD&ĐT: [ Dòng | Python / C++ / HTML / CSS ]
    const fontSize = 14.5;
    const headerFontSize = 15;
    const headerHeight = 30;
    const rowHeight = 22;
    const padTop = 7;
    const padBottom = 9;
    const lineColWidth = lines.length >= 100 ? 68 : 60;
    const codePadLeft = 14;
    const codePadRight = 32;

    const maxCodeTextWidth = Math.max(
      ...lines.map(l => estimateMonoWidth(l, fontSize)),
      260
    );
    const codeColWidth = Math.ceil(codePadLeft + maxCodeTextWidth + codePadRight);
    const totalWidth = lineColWidth + codeColWidth;
    const totalHeight = headerHeight + padTop + lines.length * rowHeight + padBottom;

    const rowsSvg = lines
      .map((line, idx) => {
        const y = headerHeight + padTop + idx * rowHeight + 15.5;
        return `  <text x="${lineColWidth / 2}" y="${y}" text-anchor="middle" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${idx + 1}</text>
  <text x="${lineColWidth + codePadLeft}" y="${y}" xml:space="preserve" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${escapeXml(line)}</text>`;
      })
      .join('\n');

    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
  <rect x="0.75" y="0.75" width="${totalWidth - 1.5}" height="${totalHeight - 1.5}" fill="#ffffff" stroke="#111827" stroke-width="1.2" />
  <line x1="0.75" y1="${headerHeight}" x2="${totalWidth - 0.75}" y2="${headerHeight}" stroke="#111827" stroke-width="1" />
  <line x1="${lineColWidth}" y1="0.75" x2="${lineColWidth}" y2="${totalHeight - 0.75}" stroke="#111827" stroke-width="1" />
  <text x="${lineColWidth / 2}" y="20.5" text-anchor="middle" font-family="${serifFont}" font-size="${headerFontSize}" fill="#000000">Dòng</text>
  <text x="${lineColWidth + codeColWidth / 2}" y="20.5" text-anchor="middle" font-family="${serifFont}" font-size="${headerFontSize}" fill="#000000">${escapeXml(langLabel)}</text>
${rowsSvg}
</svg>`;
  }

  const dataUri = encodeSvgDataUri(svg);
  if (svgCache.size > 400) svgCache.clear();
  svgCache.set(cacheKey, dataUri);
  return dataUri;
}

/**
 * Chuyển cặp đoạn mã song song (VD: Python và C++) thành ảnh bảng 3 cột chuẩn đề thi TN THPT Bộ GD&ĐT:
 * [ Dòng | Python | C++ ]
 */
export function renderDualCodeTableToSvgDataUri(
  leftCode: string,
  leftLanguage: CodeLanguage,
  rightCode: string,
  rightLanguage: CodeLanguage
): string {
  const cacheKey = `dual:${leftLanguage}:${rightLanguage}:${leftCode}|||${rightCode}`;
  const cached = svgCache.get(cacheKey);
  if (cached) return cached;

  const leftLines = prepareCodeLines(leftCode);
  const rightLines = prepareCodeLines(rightCode);
  const totalRows = Math.max(leftLines.length, rightLines.length, 1);

  const monoFont = "'Courier New', Consolas, 'Liberation Mono', monospace";
  const serifFont = "'Times New Roman', Times, Georgia, serif";

  const fontSize = 14.5;
  const headerFontSize = 15;
  const headerHeight = 30;
  const rowHeight = 22;
  const padTop = 7;
  const padBottom = 9;
  const lineColWidth = totalRows >= 100 ? 66 : 58;
  const codePadLeft = 14;
  const codePadRight = 28;

  const maxLeftW = Math.max(...leftLines.map(l => estimateMonoWidth(l, fontSize)), 240);
  const maxRightW = Math.max(...rightLines.map(l => estimateMonoWidth(l, fontSize)), 240);

  const leftColWidth = Math.ceil(codePadLeft + maxLeftW + codePadRight);
  const rightColWidth = Math.ceil(codePadLeft + maxRightW + codePadRight);
  const divider2X = lineColWidth + leftColWidth;
  const totalWidth = divider2X + rightColWidth;
  const totalHeight = headerHeight + padTop + totalRows * rowHeight + padBottom;

  const rowsSvg = Array.from({ length: totalRows }, (_, idx) => {
    const y = headerHeight + padTop + idx * rowHeight + 15.5;
    const lLine = leftLines[idx] ?? '';
    const rLine = rightLines[idx] ?? '';
    return `  <text x="${lineColWidth / 2}" y="${y}" text-anchor="middle" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${idx + 1}</text>
  <text x="${lineColWidth + codePadLeft}" y="${y}" xml:space="preserve" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${escapeXml(lLine)}</text>
  <text x="${divider2X + codePadLeft}" y="${y}" xml:space="preserve" font-family="${monoFont}" font-size="${fontSize}" fill="#000000">${escapeXml(rLine)}</text>`;
  }).join('\n');

  const leftLabel = LANGUAGE_LABELS[leftLanguage];
  const rightLabel = LANGUAGE_LABELS[rightLanguage];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
  <rect x="0.75" y="0.75" width="${totalWidth - 1.5}" height="${totalHeight - 1.5}" fill="#ffffff" stroke="#111827" stroke-width="1.2" />
  <line x1="0.75" y1="${headerHeight}" x2="${totalWidth - 0.75}" y2="${headerHeight}" stroke="#111827" stroke-width="1" />
  <line x1="${lineColWidth}" y1="0.75" x2="${lineColWidth}" y2="${totalHeight - 0.75}" stroke="#111827" stroke-width="1" />
  <line x1="${divider2X}" y1="0.75" x2="${divider2X}" y2="${totalHeight - 0.75}" stroke="#111827" stroke-width="1" />
  <text x="${lineColWidth / 2}" y="20.5" text-anchor="middle" font-family="${serifFont}" font-size="${headerFontSize}" fill="#000000">Dòng</text>
  <text x="${lineColWidth + leftColWidth / 2}" y="20.5" text-anchor="middle" font-family="${serifFont}" font-size="${headerFontSize}" fill="#000000">${escapeXml(leftLabel)}</text>
  <text x="${divider2X + rightColWidth / 2}" y="20.5" text-anchor="middle" font-family="${serifFont}" font-size="${headerFontSize}" fill="#000000">${escapeXml(rightLabel)}</text>
${rowsSvg}
</svg>`;

  const dataUri = encodeSvgDataUri(svg);
  if (svgCache.size > 400) svgCache.clear();
  svgCache.set(cacheKey, dataUri);
  return dataUri;
}

export function getCodeLanguageLabel(language: CodeLanguage): string {
  return LANGUAGE_LABELS[language] || language.toUpperCase();
}

/**
 * Chuyển ảnh SVG bảng mã nguồn (data:image/svg+xml;base64,...) sang ảnh PNG sắc nét (2x DPI)
 * để nhúng trực tiếp vào file Word (.docx) hoặc PDF.
 */
export async function svgDataUriToPngBytes(
  svgDataUri: string,
  options?: { scale?: number; maxDisplayWidthPx?: number }
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const scale = options?.scale ?? 2;
  const maxDisplayWidthPx = options?.maxDisplayWidthPx ?? 560;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const naturalW = img.naturalWidth || img.width || 400;
          const naturalH = img.naturalHeight || img.height || 120;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(naturalW * scale));
          canvas.height = Math.max(1, Math.round(naturalH * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, naturalW, naturalH);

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

          let displayW = naturalW;
          let displayH = naturalH;
          if (displayW > maxDisplayWidthPx) {
            const ratio = maxDisplayWidthPx / displayW;
            displayW = Math.round(displayW * ratio);
            displayH = Math.round(displayH * ratio);
          }

          resolve({ data: bytes, width: displayW, height: displayH });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = svgDataUri;
    } catch {
      resolve(null);
    }
  });
}
