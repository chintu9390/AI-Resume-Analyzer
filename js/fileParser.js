/* ResumeIQ - Offline Resume File Parser (.txt, .md, .pdf, .docx) */
(function (global) {
  'use strict';

  async function extractTextFromFile(file) {
    const name = (file.name || '').toLowerCase();
    const ext = name.includes('.') ? name.split('.').pop() : '';

    if (ext === 'txt' || ext === 'md' || ext === 'rtf' || file.type.startsWith('text/')) {
      const raw = await file.text();
      return {
        text: ext === 'rtf' ? stripRtf(raw) : raw,
        fileName: file.name,
        format: ext.toUpperCase() || 'TXT',
        warning: null
      };
    }

    if (ext === 'docx') {
      const buf = await file.arrayBuffer();
      const text = await extractDocxText(buf);
      if (!text.trim()) {
        return {
          text: '',
          fileName: file.name,
          format: 'DOCX',
          warning: 'Could not extract readable text from this DOCX file. Try saving as plain text or pasting your resume.'
        };
      }
      return { text, fileName: file.name, format: 'DOCX', warning: null };
    }

    if (ext === 'pdf') {
      const buf = await file.arrayBuffer();
      const text = await extractPdfText(buf);
      if (text.trim().length < 40) {
        return {
          text: text.trim(),
          fileName: file.name,
          format: 'PDF',
          warning: 'This PDF appears to be scanned/image-based or uses custom font encoding. Please paste your resume text below or upload a text-based PDF / DOCX.'
        };
      }
      return { text, fileName: file.name, format: 'PDF', warning: null };
    }

    throw new Error('Unsupported file type. Please upload a PDF, DOCX, TXT, or MD file.');
  }

  function stripRtf(rtf) {
    return rtf
      .replace(/\\par[d]?/g, '\n')
      .replace(/\{\\[^{}]*\}/g, '')
      .replace(/\\[a-z]+-?\d*\s?/gi, '')
      .replace(/[{}]/g, '')
      .trim();
  }

  // ---- Pure-JS DOCX extractor using browser DecompressionStream ----
  async function extractDocxText(arrayBuffer) {
    const entries = parseZipEntries(new Uint8Array(arrayBuffer));
    const docEntry = entries.find(e => e.name === 'word/document.xml');
    if (!docEntry) {
      throw new Error('Invalid DOCX file (missing word/document.xml).');
    }

    const headerEntry = entries.find(e => e.name === 'word/header1.xml');
    const parts = [];

    if (headerEntry) {
      const hXml = await readZipEntryText(headerEntry);
      const hText = extractWordXmlText(hXml);
      if (hText) parts.push(hText);
    }

    const xml = await readZipEntryText(docEntry);
    const bodyText = extractWordXmlText(xml);
    if (bodyText) parts.push(bodyText);

    return parts.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function extractWordXmlText(xmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'application/xml');
    const paragraphs = doc.getElementsByTagName('w:p');
    const lines = [];

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      let line = '';
      const walker = p.childNodes;
      collectWordRuns(walker, chunk => { line += chunk; });
      const cleaned = line.replace(/\s+/g, ' ').trim();
      if (cleaned) lines.push(cleaned);
    }
    return lines.join('\n');
  }

  function collectWordRuns(nodes, emit) {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.nodeType !== 1) continue;
      const tag = node.localName || node.nodeName;
      if (tag === 't') {
        emit(node.textContent || '');
      } else if (tag === 'tab') {
        emit(' | ');
      } else if (tag === 'br' || tag === 'cr') {
        emit('\n');
      } else if (node.childNodes && node.childNodes.length) {
        collectWordRuns(node.childNodes, emit);
      }
    }
  }

  function parseZipEntries(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // Find End of Central Directory (signature 0x06054b50)
    let eocdOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65558);
    for (let i = bytes.length - 22; i >= minOffset; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) throw new Error('Could not parse DOCX archive.');

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let offset = view.getUint32(eocdOffset + 16, true);
    const entries = [];
    const decoder = new TextDecoder('utf-8');

    for (let i = 0; i < totalEntries; i++) {
      if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));

      const localNameLen = view.getUint16(localOffset + 26, true);
      const localExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const compData = bytes.subarray(dataStart, dataStart + compSize);

      entries.push({ name, method, compData });
      offset += 46 + nameLen + extraLen + commentLen;
    }
    return entries;
  }

  async function readZipEntryText(entry) {
    let raw;
    if (entry.method === 0) {
      raw = entry.compData;
    } else if (entry.method === 8) {
      raw = await inflateBytes(entry.compData, 'deflate-raw');
    } else {
      throw new Error('Unsupported compression method in DOCX.');
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(raw);
  }

  async function inflateBytes(bytes, format) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Your browser does not support DecompressionStream. Please paste resume text directly.');
    }
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const res = new Response(ds.readable);
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }

  // ---- Pure-JS PDF text extractor (supports FlateDecode + Tj/TJ/hex/UTF-16BE) ----
  async function extractPdfText(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const latin1 = bytesToLatin1(bytes);
    const chunks = [];

    // Extract all stream ... endstream blocks
    let pos = 0;
    while (pos < latin1.length) {
      const sIdx = latin1.indexOf('stream', pos);
      if (sIdx === -1) break;

      // Verify stream isn't part of another word like "endstream"
      const prevChar = latin1[sIdx - 1];
      if (prevChar && /[a-zA-Z]/.test(prevChar)) {
        pos = sIdx + 6;
        continue;
      }

      // Header dictionary before stream
      const dictStart = Math.max(0, sIdx - 400);
      const dict = latin1.slice(dictStart, sIdx);
      const isFlate = /\/FlateDecode\b/.test(dict) || /\/Fl\b/.test(dict);
      const isImage = /\/Subtype\s*\/Image\b/.test(dict);

      let dataStart = sIdx + 6;
      if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') dataStart += 2;
      else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') dataStart += 1;

      const eIdx = latin1.indexOf('endstream', dataStart);
      if (eIdx === -1) break;

      let dataEnd = eIdx;
      while (dataEnd > dataStart && (bytes[dataEnd - 1] === 10 || bytes[dataEnd - 1] === 13)) {
        dataEnd--;
      }

      if (!isImage && dataEnd > dataStart) {
        let streamBytes = bytes.subarray(dataStart, dataEnd);
        let decoded = null;
        if (isFlate) {
          try {
            const inflated = await inflateBytes(streamBytes, 'deflate');
            decoded = bytesToLatin1(inflated);
          } catch (_) {
            try {
              const inflated = await inflateBytes(streamBytes.subarray(2), 'deflate-raw');
              decoded = bytesToLatin1(inflated);
            } catch (__) {
              decoded = null;
            }
          }
        } else {
          decoded = latin1.slice(dataStart, dataEnd);
        }

        if (decoded && (decoded.includes('BT') || decoded.includes('Tj') || decoded.includes('TJ'))) {
          const text = parsePdfContentStream(decoded);
          if (text.trim()) chunks.push(text);
        }
      }

      pos = eIdx + 9;
    }

    // Fallback: scan raw literal strings if nothing decoded
    let joined = chunks.join('\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (joined.length < 40) {
      const rawMatches = [];
      const re = /\(([^()\\]{4,200})\)/g;
      let m;
      while ((m = re.exec(latin1)) !== null) {
        const clean = m[1].replace(/[^\x20-\x7E\n]/g, '').trim();
        if (/[a-zA-Z]{2,}/.test(clean) && !/^(Adobe|Identity|UCS|Helvetica|Times|Arial|Calibri|Microsoft)/i.test(clean)) {
          rawMatches.push(clean);
        }
      }
      if (rawMatches.join(' ').length > joined.length) {
        joined = rawMatches.join(' ');
      }
    }

    return cleanupExtractedPdfText(joined);
  }

  function bytesToLatin1(bytes) {
    let out = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return out;
  }

  function parsePdfContentStream(stream) {
    const out = [];
    const btRegex = /BT\b([\s\S]*?)\bET/g;
    let btMatch;

    while ((btMatch = btRegex.exec(stream)) !== null) {
      const block = btMatch[1];
      const tokRegex = /\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|\[(?:[\s\S]*?)\]\s*TJ|T\*|Td|TD|Tm|Tj|'|"/g;
      let lineBuf = '';
      let lastY = null;
      let tm;

      while ((tm = tokRegex.exec(block)) !== null) {
        const tok = tm[0];
        if (tok === 'T*' || tok === "'" || tok === '"') {
          if (lineBuf.trim()) { out.push(lineBuf.trim()); lineBuf = ''; }
        } else if (tok === 'Td' || tok === 'TD') {
          lineBuf += ' ';
        } else if (tok === 'Tm') {
          const before = block.slice(Math.max(0, tm.index - 48), tm.index);
          const nums = before.match(/-?\d+\.?\d*/g);
          if (nums && nums.length >= 6) {
            const y = parseFloat(nums[nums.length - 1]);
            if (lastY !== null && Math.abs(y - lastY) > 4) {
              if (lineBuf.trim()) { out.push(lineBuf.trim()); lineBuf = ''; }
            }
            lastY = y;
          }
        } else if (tok.endsWith('TJ') && tok.startsWith('[')) {
          const inner = tok.slice(1, tok.lastIndexOf(']'));
          const parts = inner.match(/\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|-?\d+\.?\d*/g) || [];
          for (const p of parts) {
            if (p.startsWith('(')) lineBuf += decodePdfLiteral(p);
            else if (p.startsWith('<')) lineBuf += decodePdfHex(p);
            else {
              const kern = parseFloat(p);
              if (kern < -140) lineBuf += ' ';
            }
          }
        } else if (tok.startsWith('(')) {
          lineBuf += decodePdfLiteral(tok);
        } else if (tok.startsWith('<')) {
          lineBuf += decodePdfHex(tok);
        }
      }
      if (lineBuf.trim()) out.push(lineBuf.trim());
    }

    return out.join('\n');
  }

  function decodePdfLiteral(token) {
    let s = token.slice(1, -1);
    s = s
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\n')
      .replace(/\\t/g, ' ')
      .replace(/\\b/g, '')
      .replace(/\\f/g, '\n')
      .replace(/\\([()\\])/g, '$1')
      .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
    return s;
  }

  function decodePdfHex(token) {
    const hex = token.slice(1, -1).replace(/\s+/g, '');
    if (!hex) return '';
    if (hex.toUpperCase().startsWith('FEFF') && hex.length >= 8) {
      let s = '';
      for (let i = 4; i + 3 < hex.length; i += 4) {
        const code = parseInt(hex.slice(i, i + 4), 16);
        if (code >= 32 || code === 10) s += String.fromCharCode(code);
      }
      return s;
    }
    let s = '';
    for (let i = 0; i + 1 < hex.length; i += 2) {
      const code = parseInt(hex.slice(i, i + 2), 16);
      if (code >= 32 && code <= 126) s += String.fromCharCode(code);
      else if (code === 10 || code === 13) s += '\n';
    }
    return s;
  }

  function cleanupExtractedPdfText(text) {
    return text
      .replace(/\r/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/[^\x20-\x7E\u2013\u2014\u2022\n]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  global.ResumeIQ = global.ResumeIQ || {};
  global.ResumeIQ.fileParser = { extractTextFromFile };
})(window);
