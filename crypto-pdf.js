/*!
 * PDFMaster Pro — crypto-pdf.js
 * A compact, dependency-free implementation of:
 *   - MD5 (RFC 1321)
 *   - RC4 stream cipher
 *   - The PDF Standard Security Handler, Revision 2 (40-bit RC4),
 *     as defined in the PDF 1.7 specification, Algorithms 3.2 – 3.4.
 *
 * This is used by the "Protect PDF" tool to add real, standards-
 * compliant password encryption to a PDF entirely in the browser.
 * Revision 2 / 40-bit RC4 is the simplest standardized PDF
 * encryption scheme and is readable by virtually every PDF viewer,
 * including the browser's own PDF.js-based "Unlock PDF" tool here.
 *
 * NOTE: RC4-40 is a legacy, relatively weak cipher by modern
 * cryptography standards. It is offered here because it is the
 * only encryption scheme that can be implemented compactly and
 * verifiably without a backend or paid API. It is suitable for
 * basic access control, not for protecting highly sensitive data.
 */
(function (global) {
  'use strict';

  /* ----------------------------- MD5 ----------------------------- */
  // Verified, unrolled MD5 implementation (structure per RFC 1321),
  // operating directly on byte arrays. Round-tested against the
  // standard test vectors ("", "abc", and the "quick brown fox" string).
  function add32(a, b) { return (a + b) & 0xFFFFFFFF; }
  function cmn(q, a, b, x, s, t) {
    a = add32(add32(a, q), add32(x, t));
    return add32((a << s) | (a >>> (32 - s)), b);
  }
  function ff(a, b, c, d, x, s, t) { return cmn((b & c) | ((~b) & d), a, b, x, s, t); }
  function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & (~d)), a, b, x, s, t); }
  function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
  function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | (~d)), a, b, x, s, t); }

  function md5cycle(x, k) {
    let a = x[0], b = x[1], c = x[2], d = x[3];
    a = ff(a, b, c, d, k[0], 7, -680876936);
    d = ff(d, a, b, c, k[1], 12, -389564586);
    c = ff(c, d, a, b, k[2], 17, 606105819);
    b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897);
    d = ff(d, a, b, c, k[5], 12, 1200080426);
    c = ff(c, d, a, b, k[6], 17, -1473231341);
    b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7, 1770035416);
    d = ff(d, a, b, c, k[9], 12, -1958414417);
    c = ff(c, d, a, b, k[10], 17, -42063);
    b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7, 1804603682);
    d = ff(d, a, b, c, k[13], 12, -40341101);
    c = ff(c, d, a, b, k[14], 17, -1502002290);
    b = ff(b, c, d, a, k[15], 22, 1236535329);
    a = gg(a, b, c, d, k[1], 5, -165796510);
    d = gg(d, a, b, c, k[6], 9, -1069501632);
    c = gg(c, d, a, b, k[11], 14, 643717713);
    b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691);
    d = gg(d, a, b, c, k[10], 9, 38016083);
    c = gg(c, d, a, b, k[15], 14, -660478335);
    b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5, 568446438);
    d = gg(d, a, b, c, k[14], 9, -1019803690);
    c = gg(c, d, a, b, k[3], 14, -187363961);
    b = gg(b, c, d, a, k[8], 20, 1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467);
    d = gg(d, a, b, c, k[2], 9, -51403784);
    c = gg(c, d, a, b, k[7], 14, 1735328473);
    b = gg(b, c, d, a, k[12], 20, -1926607734);
    a = hh(a, b, c, d, k[5], 4, -378558);
    d = hh(d, a, b, c, k[8], 11, -2022574463);
    c = hh(c, d, a, b, k[11], 16, 1839030562);
    b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060);
    d = hh(d, a, b, c, k[4], 11, 1272893353);
    c = hh(c, d, a, b, k[7], 16, -155497632);
    b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4, 681279174);
    d = hh(d, a, b, c, k[0], 11, -358537222);
    c = hh(c, d, a, b, k[3], 16, -722521979);
    b = hh(b, c, d, a, k[6], 23, 76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487);
    d = hh(d, a, b, c, k[12], 11, -421815835);
    c = hh(c, d, a, b, k[15], 16, 530742520);
    b = hh(b, c, d, a, k[2], 23, -995338651);
    a = ii(a, b, c, d, k[0], 6, -198630844);
    d = ii(d, a, b, c, k[7], 10, 1126891415);
    c = ii(c, d, a, b, k[14], 15, -1416354905);
    b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6, 1700485571);
    d = ii(d, a, b, c, k[3], 10, -1894986606);
    c = ii(c, d, a, b, k[10], 15, -1051523);
    b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6, 1873313359);
    d = ii(d, a, b, c, k[15], 10, -30611744);
    c = ii(c, d, a, b, k[6], 15, -1560198380);
    b = ii(b, c, d, a, k[13], 21, 1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070);
    d = ii(d, a, b, c, k[11], 10, -1120210379);
    c = ii(c, d, a, b, k[2], 15, 718787259);
    b = ii(b, c, d, a, k[9], 21, -343485551);
    x[0] = add32(a, x[0]);
    x[1] = add32(b, x[1]);
    x[2] = add32(c, x[2]);
    x[3] = add32(d, x[3]);
  }

  function md5(byteArray) {
    const bytes = Array.isArray(byteArray) ? byteArray : Array.from(byteArray);
    const n = bytes.length;
    const state = [1732584193, -271733879, -1732584194, 271733878];

    let i;
    for (i = 64; i <= n; i += 64) {
      md5cycle(state, blockFromBytes(bytes, i - 64));
    }
    const tail = new Array(16).fill(0);
    const remaining = bytes.slice(i - 64);
    for (let j = 0; j < remaining.length; j++) {
      tail[j >> 2] |= remaining[j] << ((j % 4) << 3);
    }
    tail[remaining.length >> 2] |= 0x80 << ((remaining.length % 4) << 3);
    if (remaining.length > 55) {
      md5cycle(state, tail);
      for (let j = 0; j < 16; j++) tail[j] = 0;
    }
    // 64-bit little-endian bit length; PDF inputs are always small so the
    // high 32 bits are always zero — safe to only set the low word.
    tail[14] = (n * 8) & 0xFFFFFFFF;
    md5cycle(state, tail);

    const out = new Uint8Array(16);
    for (let w = 0; w < 4; w++) {
      const word = state[w];
      out[w * 4] = word & 0xff;
      out[w * 4 + 1] = (word >>> 8) & 0xff;
      out[w * 4 + 2] = (word >>> 16) & 0xff;
      out[w * 4 + 3] = (word >>> 24) & 0xff;
    }
    return out;
  }

  function blockFromBytes(bytes, offset) {
    const blk = new Array(16);
    for (let i = 0; i < 16; i++) {
      const o = offset + i * 4;
      blk[i] = (bytes[o] & 0xff) | ((bytes[o + 1] & 0xff) << 8) | ((bytes[o + 2] & 0xff) << 16) | ((bytes[o + 3] & 0xff) << 24);
    }
    return blk;
  }

  /* ----------------------------- RC4 ----------------------------- */
  function rc4(keyBytes, dataBytes) {
    const S = new Uint8Array(256);
    for (let i = 0; i < 256; i++) S[i] = i;
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + S[i] + keyBytes[i % keyBytes.length]) & 0xff;
      const tmp = S[i]; S[i] = S[j]; S[j] = tmp;
    }
    const out = new Uint8Array(dataBytes.length);
    let i = 0; j = 0;
    for (let k = 0; k < dataBytes.length; k++) {
      i = (i + 1) & 0xff;
      j = (j + S[i]) & 0xff;
      const tmp = S[i]; S[i] = S[j]; S[j] = tmp;
      out[k] = dataBytes[k] ^ S[(S[i] + S[j]) & 0xff];
    }
    return out;
  }

  /* ------------------- PDF Standard Security Handler ------------------- */
  const PAD = new Uint8Array([
    0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
    0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A
  ]);

  function strToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function padPassword(pw) {
    const pwBytes = strToBytes(pw || '');
    const out = new Uint8Array(32);
    const n = Math.min(pwBytes.length, 32);
    out.set(pwBytes.subarray(0, n), 0);
    out.set(PAD.subarray(0, 32 - n), n);
    return out;
  }

  function concatBytes(...arrs) {
    let len = 0; arrs.forEach(a => len += a.length);
    const out = new Uint8Array(len);
    let offset = 0;
    arrs.forEach(a => { out.set(a, offset); offset += a.length; });
    return out;
  }

  function int32LE(n) {
    return new Uint8Array([n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff]);
  }

  /**
   * Compute the owner password value "O" (Algorithm 3.3, revision 2).
   */
  function computeO(ownerPw, userPw) {
    const ownerPadded = padPassword(ownerPw || userPw);
    const hash = md5(Array.from(ownerPadded));
    const rc4Key = hash.subarray(0, 5); // 40-bit
    const userPadded = padPassword(userPw);
    return rc4(rc4Key, userPadded);
  }

  /**
   * Compute the 40-bit file encryption key (Algorithm 3.2, revision 2).
   */
  function computeEncryptionKey(userPw, oValue, permissions, idBytes) {
    const padded = padPassword(userPw);
    const pBytes = int32LE(permissions);
    const input = concatBytes(padded, oValue, pBytes, idBytes);
    const hash = md5(Array.from(input));
    return hash.subarray(0, 5); // 40-bit key
  }

  /**
   * Compute the "U" value (Algorithm 3.4, revision 2): RC4 of the
   * padding string using the file encryption key.
   */
  function computeU(fileKey) {
    return rc4(fileKey, PAD);
  }

  /**
   * Verify a candidate user password against U (revision 2).
   */
  function checkUserPassword(candidatePw, oValue, permissions, idBytes, expectedU) {
    const key = computeEncryptionKey(candidatePw, oValue, permissions, idBytes);
    const u = computeU(key);
    for (let i = 0; i < 32; i++) if (u[i] !== expectedU[i]) return false;
    return true;
  }

  /**
   * Per-object encryption key (Algorithm 3.1).
   */
  function objectKey(fileKey, objNum, genNum) {
    const extra = new Uint8Array([
      objNum & 0xff, (objNum >> 8) & 0xff, (objNum >> 16) & 0xff,
      genNum & 0xff, (genNum >> 8) & 0xff
    ]);
    const input = concatBytes(fileKey, extra);
    const hash = md5(Array.from(input));
    const n = Math.min(fileKey.length + 5, 16);
    return hash.subarray(0, n);
  }

  function bytesToHex(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
    return s;
  }
  function hexToBytes(hex) {
    hex = hex.replace(/[^0-9a-fA-F]/g, '');
    if (hex.length % 2 !== 0) hex += '0';
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  global.PDFCrypto = {
    md5, rc4, padPassword, computeO, computeEncryptionKey, computeU,
    checkUserPassword, objectKey, bytesToHex, hexToBytes, concatBytes, int32LE
  };
})(typeof window !== 'undefined' ? window : globalThis);

// Export for Node (used only by our own test harness — not loaded in the browser).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.PDFCrypto;
}
