/*!
 * PDFMaster Pro — pdf-encrypt-core.js
 *
 * Takes a "normalized" PDF (produced by pdf-lib with
 * `useObjectStreams: false`, i.e. a classic PDF with a plain
 * cross-reference table and no compressed object streams) and
 * returns a new PDF encrypted with the Standard Security Handler,
 * Revision 2 (40-bit RC4) as implemented in crypto-pdf.js.
 *
 * This file intentionally does not touch the DOM or any browser
 * APIs so it can be exercised from a Node test harness as well as
 * loaded directly on a tool page.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(require('./crypto-pdf.js'));
  } else {
    root.PDFEncryptCore = factory(root.PDFCrypto);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (PDFCrypto) {
  'use strict';

  function randomBytes(n) {
    const out = new Uint8Array(n);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(out);
    } else {
      for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
    }
    return out;
  }

  // ---- byte <-> latin1 string helpers (1 char == 1 byte) ----
  function bytesToLatin1(bytes) {
    let s = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return s;
  }
  function latin1ToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  /**
   * Find every top-level PDF string token (literal "(...)" or hex "<...>")
   * in a latin1-encoded text span, and pass each one's decoded raw bytes
   * through `transform`, replacing it with a new hex-string token.
   */
  function transformStrings(text, transform) {
    let out = '';
    let i = 0;
    const n = text.length;
    while (i < n) {
      const ch = text[i];
      if (ch === '<' && text[i + 1] === '<') {
        out += '<<'; i += 2; continue;
      }
      if (ch === '>' && text[i + 1] === '>') {
        out += '>>'; i += 2; continue;
      }
      if (ch === '<') {
        // hex string
        let j = i + 1;
        let hex = '';
        while (j < n && text[j] !== '>') { hex += text[j]; j++; }
        const bytes = PDFCrypto.hexToBytes(hex);
        const transformed = transform(bytes);
        out += '<' + PDFCrypto.bytesToHex(transformed) + '>';
        i = j + 1;
        continue;
      }
      if (ch === '(') {
        // literal string: scan respecting nesting + escapes
        let depth = 1;
        let j = i + 1;
        const raw = [];
        while (j < n && depth > 0) {
          const c = text[j];
          if (c === '\\') {
            const next = text[j + 1];
            if (next === 'n') { raw.push(10); j += 2; }
            else if (next === 'r') { raw.push(13); j += 2; }
            else if (next === 't') { raw.push(9); j += 2; }
            else if (next === 'b') { raw.push(8); j += 2; }
            else if (next === 'f') { raw.push(12); j += 2; }
            else if (next === '(') { raw.push(40); j += 2; }
            else if (next === ')') { raw.push(41); j += 2; }
            else if (next === '\\') { raw.push(92); j += 2; }
            else if (next === '\r' || next === '\n') {
              // line continuation — consume CRLF/CR/LF, emit nothing
              j += 2;
              if (text[j - 1] === '\r' && text[j] === '\n') j += 1;
            } else if (next >= '0' && next <= '7') {
              let oct = '';
              let k = j + 1;
              for (let c2 = 0; c2 < 3 && text[k] >= '0' && text[k] <= '7'; c2++, k++) oct += text[k];
              raw.push(parseInt(oct, 8) & 0xff);
              j = k;
            } else { raw.push(next.charCodeAt(0)); j += 2; }
            continue;
          }
          if (c === '(') { depth++; raw.push(40); j++; continue; }
          if (c === ')') { depth--; if (depth === 0) { j++; break; } raw.push(41); j++; continue; }
          raw.push(c.charCodeAt(0) & 0xff);
          j++;
        }
        const bytes = new Uint8Array(raw);
        const transformed = transform(bytes);
        out += '<' + PDFCrypto.bytesToHex(transformed) + '>';
        i = j;
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  /**
   * Split a PDF into its indirect objects using the "stream"/"endstream"
   * and object number markers. Returns { objects: Map<num,{gen,header,streamBytes|null}>,
   * rootRef, infoRef, idBytes, headerBytes (raw PDF header prologue) }.
   */
  function parseNormalizedPdf(bytes) {
    const text = bytesToLatin1(bytes);
    const objRe = /(\d+)\s+(\d+)\s+obj\b/g;
    const objects = new Map();
    let match;
    const starts = [];
    while ((match = objRe.exec(text)) !== null) {
      starts.push({ num: parseInt(match[1], 10), gen: parseInt(match[2], 10), headerEnd: objRe.lastIndex, matchStart: match.index });
    }
    // Determine header prologue (everything before the first object)
    const prologueEnd = starts.length ? starts[0].matchStart : text.length;
    const headerBytes = bytes.slice(0, prologueEnd);

    for (let idx = 0; idx < starts.length; idx++) {
      const cur = starts[idx];
      const endBoundary = idx + 1 < starts.length ? starts[idx + 1].matchStart : text.indexOf('\nxref', cur.headerEnd);
      const body = text.slice(cur.headerEnd, endBoundary < 0 ? text.length : endBoundary);
      const endobjIdx = body.lastIndexOf('endobj');
      const objContent = endobjIdx >= 0 ? body.slice(0, endobjIdx) : body;

      const streamKeyIdx = objContent.indexOf('stream');
      let header = objContent;
      let streamBytes = null;
      if (streamKeyIdx >= 0) {
        // Ensure this is the real "stream" keyword (preceded by dict close nearby),
        // not just the substring inside another word — safe given PDF grammar.
        let sIdx = streamKeyIdx + 'stream'.length;
        // Skip CRLF/LF right after the "stream" keyword
        if (objContent[sIdx] === '\r' && objContent[sIdx + 1] === '\n') sIdx += 2;
        else if (objContent[sIdx] === '\n') sIdx += 1;
        header = objContent.slice(0, streamKeyIdx);
        const lengthMatch = header.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/);
        let streamLen;
        if (lengthMatch) {
          streamLen = parseInt(lengthMatch[1], 10);
        } else {
          const endstreamIdx = objContent.indexOf('endstream', sIdx);
          streamLen = endstreamIdx - sIdx;
        }
        const absStart = cur.headerEnd + sIdx;
        streamBytes = bytes.slice(absStart, absStart + streamLen);
      }

      objects.set(cur.num, { gen: cur.gen, header, streamBytes });
    }

    // Trailer: locate the LAST "trailer" keyword and parse its dict
    const trailerIdx = text.lastIndexOf('trailer');
    let rootRef = null, infoRef = null, idBytesFirst = null;
    if (trailerIdx >= 0) {
      const trailerText = text.slice(trailerIdx, trailerIdx + 2000);
      const rootMatch = trailerText.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
      if (rootMatch) rootRef = { num: parseInt(rootMatch[1], 10), gen: parseInt(rootMatch[2], 10) };
      const infoMatch = trailerText.match(/\/Info\s+(\d+)\s+(\d+)\s+R/);
      if (infoMatch) infoRef = { num: parseInt(infoMatch[1], 10), gen: parseInt(infoMatch[2], 10) };
      const idMatch = trailerText.match(/\/ID\s*\[\s*<([0-9a-fA-F]+)>/);
      if (idMatch) idBytesFirst = PDFCrypto.hexToBytes(idMatch[1]);
    }
    if (!rootRef) {
      // Fallback: find the object with /Type /Catalog
      for (const [num, obj] of objects) {
        if (/\/Type\s*\/Catalog/.test(obj.header)) { rootRef = { num, gen: obj.gen }; break; }
      }
    }

    return { objects, rootRef, infoRef, idBytes: idBytesFirst, headerBytes };
  }

  /**
   * Encrypt a normalized PDF's byte content with the given user/owner
   * passwords. Returns a Uint8Array of the new, encrypted PDF.
   */
  function encryptPdf(normalizedBytes, { userPassword = '', ownerPassword = '', permissions = -4 } = {}) {
    const parsed = parseNormalizedPdf(normalizedBytes);
    if (!parsed.rootRef) throw new Error('Could not locate document Catalog (/Root) — the PDF may be malformed.');

    const idBytes = parsed.idBytes || randomBytes(16);
    const O = PDFCrypto.computeO(ownerPassword, userPassword);
    const fileKey = PDFCrypto.computeEncryptionKey(userPassword, O, permissions, idBytes);
    const U = PDFCrypto.computeU(fileKey);

    const objNums = Array.from(parsed.objects.keys()).sort((a, b) => a - b);
    const maxNum = objNums.length ? objNums[objNums.length - 1] : 0;
    const encryptObjNum = maxNum + 1;

    const chunks = [];
    let offset = 0;
    function push(str) {
      const bytes = latin1ToBytes(str);
      chunks.push(bytes);
      offset += bytes.length;
    }
    function pushBytes(bytes) {
      chunks.push(bytes);
      offset += bytes.length;
    }

    push(bytesToLatin1(parsed.headerBytes));

    const xrefOffsets = new Map();

    for (const num of objNums) {
      const obj = parsed.objects.get(num);
      const objKey = PDFCrypto.objectKey(fileKey, num, obj.gen);

      const encryptedHeader = transformStrings(obj.header, (strBytes) => PDFCrypto.rc4(objKey, strBytes));

      xrefOffsets.set(num, offset);
      push(`${num} ${obj.gen} obj`);
      push(encryptedHeader);
      if (obj.streamBytes) {
        push('stream\n');
        const encStream = PDFCrypto.rc4(objKey, obj.streamBytes);
        pushBytes(encStream);
        push('\nendstream\nendobj\n');
      } else {
        push('\nendobj\n');
      }
    }

    // Add the /Encrypt dictionary as a new, unencrypted indirect object.
    xrefOffsets.set(encryptObjNum, offset);
    const encryptDictStr =
      `${encryptObjNum} 0 obj\n<< /Filter /Standard /V 1 /R 2 ` +
      `/O <${PDFCrypto.bytesToHex(O)}> /U <${PDFCrypto.bytesToHex(U)}> /P ${permissions} >>\nendobj\n`;
    push(encryptDictStr);

    const allNums = objNums.concat([encryptObjNum]);
    const size = (allNums.length ? Math.max.apply(null, allNums) : 0) + 1;

    const xrefStart = offset;
    push(`xref\n0 ${size}\n0000000000 65535 f \n`);
    for (let n = 1; n < size; n++) {
      const off = xrefOffsets.has(n) ? xrefOffsets.get(n) : 0;
      const free = xrefOffsets.has(n) ? 'n' : 'f';
      push(String(off).padStart(10, '0') + ` 00000 ${free} \n`);
    }

    const idHex = PDFCrypto.bytesToHex(idBytes);
    let trailer = `trailer\n<< /Size ${size} /Root ${parsed.rootRef.num} ${parsed.rootRef.gen} R `;
    if (parsed.infoRef) trailer += `/Info ${parsed.infoRef.num} ${parsed.infoRef.gen} R `;
    trailer += `/ID [<${idHex}> <${idHex}>] /Encrypt ${encryptObjNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    push(trailer);

    const total = chunks.reduce((sum, c) => sum + c.length, 0);
    const result = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) { result.set(c, pos); pos += c.length; }
    return result;
  }

  return { encryptPdf, parseNormalizedPdf, transformStrings };
});
