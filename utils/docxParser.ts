import AdmZip from 'adm-zip';

export interface ExtractedDocxContent {
  rawText: string;
  annotatedText: string;
  hasMarkedAnswers: boolean;
  markedCount: number;
  images: Record<string, string>; // Mapped ID (e.g. IMG_1) -> Data URI (data:image/png;base64,...)
  hasImages: boolean;
}

/**
 * Chuyển đổi mã Office Math Markup Language (OMML) của Microsoft Word
 * thành công thức toán học chuẩn LaTeX / Unicode để AI và hệ thống xử lý trọn vẹn
 */
export function convertOmmlToLatex(xmlSnippet: string): string {
  if (!xmlSnippet) return '';

  let processed = xmlSnippet;

  // 1. Phân số <m:f>: <m:num>...</m:num> và <m:den>...</m:den>
  const fracRegex = /<m:f(?:\s+[^>]*)?>([\s\S]*?)<\/m:f>/g;
  processed = processed.replace(fracRegex, (_, fContent) => {
    const numMatch = /<m:num(?:\s+[^>]*)?>([\s\S]*?)<\/m:num>/.exec(fContent);
    const denMatch = /<m:den(?:\s+[^>]*)?>([\s\S]*?)<\/m:den>/.exec(fContent);
    const numText = numMatch ? convertOmmlToLatex(numMatch[1]) : '';
    const denText = denMatch ? convertOmmlToLatex(denMatch[1]) : '';
    return `\\frac{${numText.trim()}}{${denText.trim()}}`;
  });

  // 2. Căn thức <m:rad>: <m:deg>...</m:deg> và <m:e>...</m:e>
  const radRegex = /<m:rad(?:\s+[^>]*)?>([\s\S]*?)<\/m:rad>/g;
  processed = processed.replace(radRegex, (_, radContent) => {
    const degMatch = /<m:deg(?:\s+[^>]*)?>([\s\S]*?)<\/m:deg>/.exec(radContent);
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(radContent);
    const degText = degMatch ? convertOmmlToLatex(degMatch[1]).trim() : '';
    const eText = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    if (degText && degText.length > 0) {
      return `\\sqrt[${degText}]{${eText}}`;
    }
    return `\\sqrt{${eText}}`;
  });

  // 3. Lũy thừa và chỉ số dưới kép <m:sSubSup>
  const sSubSupRegex = /<m:sSubSup(?:\s+[^>]*)?>([\s\S]*?)<\/m:sSubSup>/g;
  processed = processed.replace(sSubSupRegex, (_, c) => {
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const subMatch = /<m:sub(?:\s+[^>]*)?>([\s\S]*?)<\/m:sub>/.exec(c);
    const supMatch = /<m:sup(?:\s+[^>]*)?>([\s\S]*?)<\/m:sup>/.exec(c);
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    const sub = subMatch ? convertOmmlToLatex(subMatch[1]).trim() : '';
    const sup = supMatch ? convertOmmlToLatex(supMatch[1]).trim() : '';
    return `{${e}}_{${sub}}^{${sup}}`;
  });

  // 4. Lũy thừa / số mũ <m:sSup>
  const sSupRegex = /<m:sSup(?:\s+[^>]*)?>([\s\S]*?)<\/m:sSup>/g;
  processed = processed.replace(sSupRegex, (_, c) => {
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const supMatch = /<m:sup(?:\s+[^>]*)?>([\s\S]*?)<\/m:sup>/.exec(c);
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    const sup = supMatch ? convertOmmlToLatex(supMatch[1]).trim() : '';
    return `{${e}}^{${sup}}`;
  });

  // 5. Chỉ số dưới <m:sSub>
  const sSubRegex = /<m:sSub(?:\s+[^>]*)?>([\s\S]*?)<\/m:sSub>/g;
  processed = processed.replace(sSubRegex, (_, c) => {
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const subMatch = /<m:sub(?:\s+[^>]*)?>([\s\S]*?)<\/m:sub>/.exec(c);
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    const sub = subMatch ? convertOmmlToLatex(subMatch[1]).trim() : '';
    return `{${e}}_{${sub}}`;
  });

  // 6. Dấu ngoặc <m:d>
  const dRegex = /<m:d(?:\s+[^>]*)?>([\s\S]*?)<\/m:d>/g;
  processed = processed.replace(dRegex, (_, c) => {
    let begChr = '(';
    let endChr = ')';
    const begMatch = /<m:begChr\s+[^>]*m:val="([^"]*)"/i.exec(c);
    const endMatch = /<m:endChr\s+[^>]*m:val="([^"]*)"/i.exec(c);
    if (begMatch) begChr = begMatch[1];
    if (endMatch) endChr = endMatch[1];

    const eMatches: string[] = [];
    const eInnerRegex = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/g;
    let em: RegExpExecArray | null;
    while ((em = eInnerRegex.exec(c)) !== null) {
      eMatches.push(convertOmmlToLatex(em[1]).trim());
    }
    const inner = eMatches.join('; ');
    return `${begChr}${inner}${endChr}`;
  });

  // 7. Giới hạn <m:limLow>
  const limLowRegex = /<m:limLow(?:\s+[^>]*)?>([\s\S]*?)<\/m:limLow>/g;
  processed = processed.replace(limLowRegex, (_, c) => {
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const limMatch = /<m:lim(?:\s+[^>]*)?>([\s\S]*?)<\/m:lim>/.exec(c);
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    const lim = limMatch ? convertOmmlToLatex(limMatch[1]).trim() : '';
    return `\\lim_{${lim}} ${e}`;
  });

  // 8. Toán tử n-ary (tích phân, tổng sigma, tích Pi) <m:nary>
  const naryRegex = /<m:nary(?:\s+[^>]*)?>([\s\S]*?)<\/m:nary>/g;
  processed = processed.replace(naryRegex, (_, c) => {
    let op = '∫';
    const chrMatch = /<m:chr\s+[^>]*m:val="([^"]*)"/i.exec(c);
    if (chrMatch && chrMatch[1]) op = chrMatch[1];
    const subMatch = /<m:sub(?:\s+[^>]*)?>([\s\S]*?)<\/m:sub>/.exec(c);
    const supMatch = /<m:sup(?:\s+[^>]*)?>([\s\S]*?)<\/m:sup>/.exec(c);
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const sub = subMatch ? convertOmmlToLatex(subMatch[1]).trim() : '';
    const sup = supMatch ? convertOmmlToLatex(supMatch[1]).trim() : '';
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    if (sub && sup) return `${op}_{${sub}}^{${sup}} ${e}`;
    if (sub) return `${op}_{${sub}} ${e}`;
    return `${op} ${e}`;
  });

  // 9. Dấu gạch đầu <m:bar> (số phức liên hợp, đoạn thẳng)
  const barRegex = /<m:bar(?:\s+[^>]*)?>([\s\S]*?)<\/m:bar>/g;
  processed = processed.replace(barRegex, (_, c) => {
    const eMatch = /<m:e(?:\s+[^>]*)?>([\s\S]*?)<\/m:e>/.exec(c);
    const e = eMatch ? convertOmmlToLatex(eMatch[1]).trim() : '';
    return `\\overline{${e}}`;
  });

  // 10. Trích xuất tất cả ký tự text toán học từ <m:t> và <w:t>
  const mathTextRegex = /<(?:m|w):t(?:\s+[^>]*)?>([\s\S]*?)<\/(?:m|w):t>/g;
  let formulaText = '';
  let mtMatch: RegExpExecArray | null;
  while ((mtMatch = mathTextRegex.exec(processed)) !== null) {
    const raw = mtMatch[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
    formulaText += raw;
  }

  if (!formulaText) {
    formulaText = processed
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
  }

  return formulaText;
}

/**
 * Trích xuất toàn bộ văn bản và HÌNH ẢNH từ file Word (.docx)
 * 1. Tự động phát hiện các đoạn chữ được GẠCH CHÂN (underline) hoặc TÔ MÀU (highlight, color, shading)
 *    và gắn nhãn [ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ...] để AI bóc tách chính xác 100% đáp án đúng của giáo viên.
 * 2. Tự động trích xuất tất cả hình ảnh trong file docx (từ thư mục word/media/),
 *    phân định CHÍNH XÁC ảnh thuộc về ĐỀ BÀI ([HÌNH_ẢNH_ĐỀ_BÀI: IMG_X]) hay thuộc về
 *    PHƯƠNG ÁN TRẢ LỜI ([HÌNH_ẢNH_PHƯƠNG_ÁN_A: IMG_X], [HÌNH_ẢNH_PHƯƠNG_ÁN_B: IMG_X]...).
 */
export function extractDocxTextWithAnnotations(buffer: Buffer): ExtractedDocxContent {
  const zip = new AdmZip(buffer);
  const docEntry = zip.getEntry('word/document.xml');
  if (!docEntry) {
    throw new Error('Không tìm thấy tệp word/document.xml trong file docx.');
  }

  const xml = docEntry.getData().toString('utf8');

  // 1. Phân tích quan hệ hình ảnh từ word/_rels/document.xml.rels
  const relIdToDataUri = new Map<string, string>();
  const relsEntry = zip.getEntry('word/_rels/document.xml.rels');
  if (relsEntry) {
    try {
      const relsXml = relsEntry.getData().toString('utf8');
      const relRegex = /<Relationship\s+([^>]+)\/?>/gi;
      let relMatch: RegExpExecArray | null;

      while ((relMatch = relRegex.exec(relsXml)) !== null) {
        const attrs = relMatch[1];
        const idMatch = /Id="([^"]+)"/i.exec(attrs);
        const typeMatch = /Type="([^"]+)"/i.exec(attrs);
        const targetMatch = /Target="([^"]+)"/i.exec(attrs);

        if (idMatch && targetMatch && typeMatch && typeMatch[1].includes('/image')) {
          const rId = idMatch[1];
          let target = targetMatch[1].replace(/\\/g, '/');

          // Chuẩn hóa đường dẫn trong zip
          let zipPath = target;
          if (zipPath.startsWith('../')) {
            zipPath = zipPath.replace(/^\.\.\//, 'word/');
          } else if (!zipPath.startsWith('word/')) {
            zipPath = 'word/' + zipPath;
          }

          let imgEntry = zip.getEntry(zipPath);
          if (!imgEntry) {
            // Thử tìm theo tên file trong word/media/
            const fileName = target.split('/').pop() || '';
            imgEntry = zip.getEntry(`word/media/${fileName}`) || zip.getEntry(`media/${fileName}`);
          }

          if (imgEntry) {
            const imgBuffer = imgEntry.getData();
            const lowerTarget = target.toLowerCase();
            let mime = 'image/png';
            if (lowerTarget.endsWith('.jpg') || lowerTarget.endsWith('.jpeg')) mime = 'image/jpeg';
            else if (lowerTarget.endsWith('.gif')) mime = 'image/gif';
            else if (lowerTarget.endsWith('.webp')) mime = 'image/webp';
            else if (lowerTarget.endsWith('.svg')) mime = 'image/svg+xml';
            else if (lowerTarget.endsWith('.bmp')) mime = 'image/bmp';

            const dataUri = `data:${mime};base64,${imgBuffer.toString('base64')}`;
            relIdToDataUri.set(rId, dataUri);
          }
        }
      }
    } catch (relsErr) {
      console.warn('Lỗi khi đọc file document.xml.rels:', relsErr);
    }
  }

  // Bảng ánh xạ ID ảnh gọn (IMG_1, IMG_2...) để tránh làm tràn token prompt của Gemini
  const images: Record<string, string> = {};
  let imageCounter = 0;
  const relIdToPlaceholderMap = new Map<string, string>();

  function getOrAssignPlaceholder(rId: string): string | null {
    const dataUri = relIdToDataUri.get(rId);
    if (!dataUri) return null;
    if (relIdToPlaceholderMap.has(rId)) {
      return relIdToPlaceholderMap.get(rId)!;
    }
    imageCounter++;
    const placeholder = `IMG_${imageCounter}`;
    relIdToPlaceholderMap.set(rId, placeholder);
    images[placeholder] = dataUri;
    return placeholder;
  }


  // Helper trích xuất nội dung văn bản của 1 <w:p> có giữ nguyên Tab (<w:tab/>), xuống dòng (<w:br/>) và khoảng trắng đầu dòng (indentation)
  function extractCodeCellLinesFromCellXml(tcXml: string): string[] {
    const cellLines: string[] = [];
    const pRe = /<w:p(?:\s+[^>]*)?>([\s\S]*?)<\/w:p>/g;
    let pm: RegExpExecArray | null;
    while ((pm = pRe.exec(tcXml)) !== null) {
      const pBody = pm[1];
      // Đọc thụt lề đoạn văn Word (<w:ind w:left="..." w:firstLine="..."/>) nếu giáo viên dùng nút Tab/Indent của Word
      let indentSpaces = '';
      const indMatch = /<w:ind\s+([^>]+)\/?>/i.exec(pBody);
      if (indMatch) {
        const leftMatch = /w:left="(-?\d+)"/i.exec(indMatch[1]);
        const firstMatch = /w:firstLine="(-?\d+)"/i.exec(indMatch[1]);
        const totalTwips = (leftMatch ? parseInt(leftMatch[1], 10) : 0) + (firstMatch ? parseInt(firstMatch[1], 10) : 0);
        if (totalTwips >= 180) {
          const level = Math.max(1, Math.min(8, Math.round(totalTwips / 360)));
          indentSpaces = '    '.repeat(level);
        }
      }

      // Trích xuất tuần tự text, tab, và line break trong <w:r>
      let lineBuf = '';
      const partRe = /<(?:w|m):t(?:\s+[^>]*)?>([\s\S]*?)<\/(?:w|m):t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g;
      let partMatch: RegExpExecArray | null;
      while ((partMatch = partRe.exec(pBody)) !== null) {
        const full = partMatch[0];
        if (full.startsWith('<w:tab')) {
          lineBuf += '    ';
        } else if (full.startsWith('<w:br')) {
          cellLines.push(indentSpaces + lineBuf.replace(/\u00A0/g, ' ').trimEnd());
          lineBuf = '';
        } else if (partMatch[1] !== undefined) {
          lineBuf += partMatch[1]
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'");
        }
      }
      cellLines.push(indentSpaces + lineBuf.replace(/\u00A0/g, ' ').trimEnd());
    }
    return cellLines;
  }

  // Tiền xử lý các bảng mã nguồn chuẩn đề thi TN THPT (<w:tbl> có hàng tiêu đề Dòng | Python | C++ hoặc Dòng | Python / C++ / HTML / CSS)
  // Chuyển sang định dạng khối mã nguyên văn giữ nguyên từng dòng, từng ký tự và thụt lề!
  const normalizeCodeTableLang = (label: string): string | null => {
    const clean = label.trim().toLowerCase();
    if (clean === 'python') return 'python';
    if (clean === 'c++' || clean === 'cpp') return 'cpp';
    if (clean === 'html') return 'html';
    if (clean === 'css') return 'css';
    return null;
  };

  const escapeXmlForSyntheticP = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const processedXml = xml.replace(/<w:tbl(?:\s+[^>]*)?>([\s\S]*?)<\/w:tbl>/g, (fullTbl, tblInner) => {
    const rows: string[][] = [];
    const trRe = /<w:tr(?:\s+[^>]*)?>([\s\S]*?)<\/w:tr>/g;
    let trM: RegExpExecArray | null;
    while ((trM = trRe.exec(tblInner)) !== null) {
      const cells: string[] = [];
      const tcRe = /<w:tc(?:\s+[^>]*)?>([\s\S]*?)<\/w:tc>/g;
      let tcM: RegExpExecArray | null;
      while ((tcM = tcRe.exec(trM[1])) !== null) {
        const lines = extractCodeCellLinesFromCellXml(tcM[1]);
        cells.push(lines.join('\n'));
      }
      if (cells.length > 0) rows.push(cells);
    }

    if (rows.length < 2) return fullTbl;
    const headerRow = rows[0].map(c => c.trim());
    if (headerRow.length < 2 || headerRow.length > 3) return fullTbl;
    if (!/^(?:dòng|dong|stt|line)$/i.test(headerRow[0])) return fullTbl;

    const lang1 = normalizeCodeTableLang(headerRow[1]);
    const lang2 = headerRow.length === 3 ? normalizeCodeTableLang(headerRow[2]) : null;
    if (!lang1 || (headerRow.length === 3 && !lang2)) return fullTbl;

    // Thu thập nguyên văn các dòng lệnh của từng cột ngôn ngữ (giữ nguyên cả các dòng trống tương ứng số dòng)
    const leftLines: string[] = [];
    const rightLines: string[] = [];

    for (let r = 1; r < rows.length; r++) {
      const rowCells = rows[r];
      const col1Lines = (rowCells[1] ?? '').split('\n');
      const col2Lines = lang2 ? (rowCells[2] ?? '').split('\n') : [];
      const maxSub = Math.max(col1Lines.length, col2Lines.length, 1);
      for (let k = 0; k < maxSub; k++) {
        leftLines.push(col1Lines[k] ?? '');
        if (lang2) rightLines.push(col2Lines[k] ?? '');
      }
    }

    const syntheticLines: string[] = [`\`\`\`${lang1}`, ...leftLines, '```'];
    if (lang2) {
      syntheticLines.push(`\`\`\`${lang2}`, ...rightLines, '```');
    }

    return syntheticLines
      .map(ln => `<w:p data-code-tbl="1"><w:r><w:t xml:space="preserve">${escapeXmlForSyntheticP(ln)}</w:t></w:r></w:p>`)
      .join('');
  });

  // Regex nhận diện các đoạn văn bản paragraph <w:p>
  const paragraphRegex = /<w:p(?:\s+[^>]*)?>([\s\S]*?)<\/w:p>/g;
  // Tokenizer tuần tự trong paragraph: <w:r>, <m:oMath>, <m:oMathPara>, <w:drawing>
  const tokenRegex = /(?:<w:r(?:\s+[^>]*)?>([\s\S]*?)<\/w:r>|<m:oMath(?:\s+[^>]*)?>([\s\S]*?)<\/m:oMath>|<m:oMathPara(?:\s+[^>]*)?>([\s\S]*?)<\/m:oMathPara>|<w:drawing(?:\s+[^>]*)?>([\s\S]*?)<\/w:drawing>)/g;
  const runPrRegex = /<w:rPr>([\s\S]*?)<\/w:rPr>/;
  const textRegex = /<(?:w|m):t(?:\s+[^>]*)?>([\s\S]*?)<\/(?:w|m):t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g;

  // Regex tìm ID hình ảnh nhúng trong run hoặc drawing
  const imageEmbedRegex = /(?:<a:blip[^>]*r:embed="([^"]+)"|<v:imagedata[^>]*r:id="([^"]+)"|<a:blip[^>]*r:link="([^"]+)")/i;

  const rawParagraphs: string[] = [];
  const annotatedParagraphs: string[] = [];
  let markedCount = 0;
  let currentActiveOption: 'A' | 'B' | 'C' | 'D' | null = null;

  let pMatch: RegExpExecArray | null;
  while ((pMatch = paragraphRegex.exec(processedXml)) !== null) {
    const isSyntheticCodeLine = pMatch[0].startsWith('<w:p data-code-tbl="1">');
    const pContent = pMatch[1];
    
    // Nếu gặp câu hỏi mới ("Câu 1", "Câu 2", "Bài 1"...), reset active option
    if (!isSyntheticCodeLine && /\b(?:câu|bài|question)\s+\d+[\.\:\-]/i.test(pContent)) {
      currentActiveOption = null;
    }

    // Thu thập tất cả các phần tử (chữ, công thức toán, hình ảnh) theo đúng thứ tự xuất hiện
    const runs: { text: string; isMarked: boolean; imagePlaceholder?: string }[] = [];

    let tokenMatch: RegExpExecArray | null;
    while ((tokenMatch = tokenRegex.exec(pContent)) !== null) {
      const fullMatchStr = tokenMatch[0];
      const rContent = tokenMatch[1];         // <w:r>
      const oMathContent = tokenMatch[2];     // <m:oMath>
      const oMathParaContent = tokenMatch[3]; // <m:oMathPara>
      const drawingContent = tokenMatch[4];   // <w:drawing>

      // TRƯỜNG HỢP 1: CÔNG THỨC TOÁN HỌC WORD EQUATION / OMML (<m:oMath> hoặc <m:oMathPara>)
      if (oMathContent !== undefined || oMathParaContent !== undefined) {
        const mathXml = oMathContent !== undefined ? oMathContent : oMathParaContent;
        const mathText = convertOmmlToLatex(mathXml).trim();

        // Kiểm tra xem công thức này có chứa đánh dấu (gạch chân, tô màu) không
        const isMarked = /<w:u(?:\s+[^>]*w:val="(?!none)[^"]*"|\s*\/?>)/i.test(mathXml) ||
                         /<w:highlight(?:\s+[^>]*w:val="(?!none)[^"]*"|\s*\/?>)/i.test(mathXml) ||
                         /<w:color(?:\s+[^>]*w:val="(?!auto|000000|black)[^"]*")/i.test(mathXml) ||
                         /<w:shd(?:\s+[^>]*w:fill="(?!auto|none|ffffff|000000)[^"]*")/i.test(mathXml);

        if (mathText) {
          // Bọc trong ký hiệu $ ... $ để phân biệt rõ ràng công thức toán học
          const formattedMath = mathText.startsWith('$') ? mathText : `$${mathText}$`;
          runs.push({ text: formattedMath, isMarked });
        }
        continue;
      }

      // TRƯỜNG HỢP 2: HÌNH VẼ / ẢNH NẰM TRONG <w:drawing>
      if (drawingContent !== undefined) {
        const imgMatch = imageEmbedRegex.exec(drawingContent);
        if (imgMatch) {
          const rId = imgMatch[1] || imgMatch[2] || imgMatch[3];
          if (rId) {
            const ph = getOrAssignPlaceholder(rId);
            if (ph) {
              runs.push({ text: '', isMarked: false, imagePlaceholder: ph });
            }
          }
        }
        continue;
      }

      // TRƯỜNG HỢP 3: ĐOẠN CHỮ THÔNG THƯỜNG TRONG <w:r>
      if (rContent !== undefined) {
        const rPrMatch = runPrRegex.exec(rContent);
        const rPr = rPrMatch ? rPrMatch[1] : '';

        // 1. Kiểm tra gạch chân: <w:u .../> ngoại trừ w:val="none"
        const hasUnderline = /<w:u(?:\s+[^>]*w:val="(?!none)[^"]*"|\s*\/?>)/i.test(rPr);

        // 2. Kiểm tra tô màu highlight: <w:highlight .../> ngoại trừ w:val="none"
        const hasHighlight = /<w:highlight(?:\s+[^>]*w:val="(?!none)[^"]*"|\s*\/?>)/i.test(rPr);

        // 3. Kiểm tra màu chữ (font color): ngoại trừ auto hoặc 000000 (đen)
        const colorMatch = /<w:color(?:\s+[^>]*w:val="([^"]+)")/i.exec(rPr);
        const colorVal = colorMatch ? colorMatch[1].trim().toLowerCase() : '';
        const hasColor = !!colorVal && colorVal !== 'auto' && colorVal !== '000000' && colorVal !== '00000000' && colorVal !== 'transparent' && colorVal !== 'black';

        // 4. Kiểm tra màu nền ô/chữ (shading): ngoại trừ auto/none/ffffff
        const shdMatch = /<w:shd(?:\s+[^>]*w:fill="([^"]+)")/i.exec(rPr);
        const shdVal = shdMatch ? shdMatch[1].trim().toLowerCase() : '';
        const hasShading = !!shdVal && shdVal !== 'auto' && shdVal !== 'none' && shdVal !== 'ffffff' && shdVal !== '000000';

        const isMarked = hasUnderline || hasHighlight || hasColor || hasShading;

        // 5. Kiểm tra lũy thừa (superscript) hoặc chỉ số dưới (subscript) trong định dạng chữ thường Word
        const isSuperscript = /<w:vertAlign\s+[^>]*w:val="superscript"/i.test(rPr);
        const isSubscript = /<w:vertAlign\s+[^>]*w:val="subscript"/i.test(rPr);

        // 6. Kiểm tra xem run có chứa hình ảnh không
        let imagePlaceholder: string | undefined;
        const imgMatch = imageEmbedRegex.exec(rContent);
        if (imgMatch) {
          const rId = imgMatch[1] || imgMatch[2] || imgMatch[3];
          if (rId) {
            const ph = getOrAssignPlaceholder(rId);
            if (ph) imagePlaceholder = ph;
          }
        }

        let rText = '';
        let tMatch: RegExpExecArray | null;
        while ((tMatch = textRegex.exec(rContent)) !== null) {
          if (tMatch[0].startsWith('<w:tab')) {
            rText += '    ';
          } else if (tMatch[0].startsWith('<w:br')) {
            rText += '\n';
          } else if (tMatch[1] !== undefined) {
            const cleanT = tMatch[1]
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&quot;/g, '"')
              .replace(/&apos;/g, "'");
            rText += cleanT;
          }
        }

        if (rText) {
          if (isSuperscript) {
            // Chuyển sang ký hiệu số mũ chuẩn hoặc Unicode (ví dụ: x² hoặc x^{2})
            if (rText === '2') rText = '²';
            else if (rText === '3') rText = '³';
            else if (rText === '0') rText = '⁰';
            else if (rText === '1') rText = '¹';
            else rText = `^{${rText}}`;
          } else if (isSubscript) {
            if (rText === '1') rText = '₁';
            else if (rText === '2') rText = '₂';
            else if (rText === '0') rText = '₀';
            else rText = `_{${rText}}`;
          }
        }

        if (rText || imagePlaceholder) {
          runs.push({ text: rText, isMarked, imagePlaceholder });
        }
      }
    }

    if (runs.length === 0) {
      if (isSyntheticCodeLine) {
        rawParagraphs.push('');
        annotatedParagraphs.push('');
      }
      continue;
    }

    // Phân tích xem paragraph này bắt đầu hoặc chứa phương án A, B, C, D nào
    let pRawText = '';
    let pAnnotatedText = '';

    for (const r of runs) {
      pRawText += r.text;

      // Cập nhật currentActiveOption nếu run có tiền tố chữ cái A., B., C., D. (bỏ qua dòng lệnh trong bảng mã nguồn)
      if (!isSyntheticCodeLine) {
        const optMatch = /(?:^|\s|\()([A-D])(?:[\.\)\:\-]|\s+)/.exec(r.text);
        if (optMatch) {
          currentActiveOption = optMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
        }
      }

      // Xử lý text đánh dấu
      if (r.text) {
        if (r.isMarked && r.text.trim().length > 0) {
          markedCount++;
          pAnnotatedText += `[ĐÁP_ÁN_ĐƯỢC_ĐÁNH_DẤU: ${r.text}]`;
        } else {
          pAnnotatedText += r.text;
        }
      }

      // Xử lý gắn thẻ hình ảnh: Xác nhận CHÍNH XÁC ảnh thuộc đề hay phương án
      if (r.imagePlaceholder) {
        if (currentActiveOption) {
          // Hình ảnh này thuộc về phương án trả lời tương ứng
          const tag = `[HÌNH_ẢNH_PHƯƠNG_ÁN_${currentActiveOption}: ${r.imagePlaceholder}]`;
          pAnnotatedText += ` ${tag} `;
          pRawText += ` ${tag} `;
        } else {
          // Hình ảnh này thuộc về đề bài / câu hỏi
          const tag = `[HÌNH_ẢNH_ĐỀ_BÀI: ${r.imagePlaceholder}]`;
          pAnnotatedText += ` ${tag} `;
          pRawText += ` ${tag} `;
        }
      }
    }

    if (isSyntheticCodeLine || pRawText.trim().length > 0) {
      // Giữ nguyên khoảng trắng thụt lề đầu dòng (nếu có) để bảo toàn chính xác thụt lề mã nguồn Python / C++ / HTML / CSS
      rawParagraphs.push(pRawText.replace(/\u00A0/g, ' ').trimEnd());
      annotatedParagraphs.push(pAnnotatedText.replace(/\u00A0/g, ' ').trimEnd());
    }
  }

  return {
    rawText: rawParagraphs.join('\n'),
    annotatedText: annotatedParagraphs.join('\n'),
    hasMarkedAnswers: markedCount > 0,
    markedCount,
    images,
    hasImages: Object.keys(images).length > 0,
  };
}
