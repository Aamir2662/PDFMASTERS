/*!
 * PDFMaster Pro — tools/compress.js
 * Real PDF compression: finds embedded JPEG images inside the PDF,
 * decodes them via the Canvas API, downsizes/re-encodes them at a
 * lower quality, and swaps them back into the document using
 * pdf-lib's low-level object API — then re-serializes the whole
 * document with object-stream packing and stripped metadata.
 *
 * Embedded images are almost always where a PDF's file size lives
 * (text/vector content is tiny by comparison), so recompressing
 * them is what actually produces a meaningfully smaller file.
 *
 * Scope/limitations (disclosed to the user in the UI):
 *  - Only JPEG-encoded images (/Filter /DCTDecode) are recompressed,
 *    since those can be decoded natively by the browser without a
 *    full PDF image-filter implementation. This covers the large
 *    majority of scans and photos embedded in real-world PDFs.
 *  - Images with a soft mask (transparency), CMYK images, and
 *    non-JPEG-encoded images are left untouched to avoid corrupting
 *    them — they simply aren't recompressed, not broken.
 */
(function () {
  'use strict';
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const uploadStage = document.getElementById('upload-stage');
  const workspace = document.getElementById('workspace');
  const fileInfo = document.getElementById('file-info');
  const toolOptions = document.getElementById('tool-options');
  const previewArea = document.getElementById('preview-area');
  const processBtn = document.getElementById('process-btn');
  const downloadBtn = document.getElementById('download-btn');
  const errorBox = document.getElementById('error-box');
  const progressWrap = document.getElementById('progress-wrap');
  const progressFill = document.getElementById('progress-fill');

  let currentFile = null;

  const LEVELS = {
    light:       { quality: 0.85, maxDimension: 2400, minBytesToTouch: 150 * 1024 },
    recommended: { quality: 0.72, maxDimension: 1800, minBytesToTouch: 40 * 1024 },
    max:         { quality: 0.5,  maxDimension: 1200, minBytesToTouch: 0 }
  };

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <h2 class="font-semibold mb-3">Compression level</h2>
      <div class="grid sm:grid-cols-3 gap-3" id="compress-level-group">
        <label class="card p-4 cursor-pointer text-sm text-center">
          <input type="radio" name="level" value="light" class="mb-2"><br>Light<br>
          <span class="text-xs text-muted">Only shrinks large images, high quality kept</span>
        </label>
        <label class="card p-4 cursor-pointer text-sm text-center ring-2 ring-indigo-400">
          <input type="radio" name="level" value="recommended" checked class="mb-2"><br>Recommended<br>
          <span class="text-xs text-muted">Best balance of size and quality</span>
        </label>
        <label class="card p-4 cursor-pointer text-sm text-center">
          <input type="radio" name="level" value="max" class="mb-2"><br>Maximum<br>
          <span class="text-xs text-muted">Smallest file, more visible quality loss</span>
        </label>
      </div>
      <p class="text-xs text-muted mt-3">
        Compression works by recompressing embedded JPEG images (the biggest contributor to PDF size) and
        repacking the document's internal structure. Text-only PDFs with no images will shrink very little —
        there's simply nothing large left to compress.
      </p>
    `;
    toolOptions.querySelectorAll('input[name="level"]').forEach((input) => {
      input.addEventListener('change', () => {
        toolOptions.querySelectorAll('#compress-level-group label').forEach((l) => l.classList.remove('ring-2', 'ring-indigo-400'));
        input.closest('label').classList.add('ring-2', 'ring-indigo-400');
      });
    });
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    toolOptions.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  /** Returns true if `nameObj` (a PDFName or similar) equals `name` (e.g. 'DCTDecode'). */
  function nameEquals(nameObj, name) {
    if (!nameObj) return false;
    const s = typeof nameObj.asString === 'function' ? nameObj.asString() : String(nameObj);
    return s === '/' + name || s === name;
  }

  /** Decode a JPEG byte array into a same-size (or downscaled) canvas. */
  function decodeJpegToCanvas(jpegBytes, maxDimension) {
    return new Promise((resolve, reject) => {
      const blob = new Blob([jpegBytes], { type: 'image/jpeg' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        const longest = Math.max(width, height);
        if (longest > maxDimension) {
          const scale = maxDimension / longest;
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not decode embedded JPEG image.')); };
      img.src = url;
    });
  }

  function canvasToJpegBytes(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) { reject(new Error('Canvas re-encoding failed.')); return; }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      }, 'image/jpeg', quality);
    });
  }

  /** Resolves a value that might be a direct object or an indirect PDFRef. */
  function resolveMaybeRef(context, value) {
    if (value && typeof value.tag === 'string' && typeof context.lookup === 'function') {
      try { return context.lookup(value); } catch (e) { return value; }
    }
    return value;
  }

  /** True if `value` (after resolving indirect refs) is the PDFName `/name`, or a
   *  single-entry PDFArray containing just that PDFName (chained-filter case). */
  function resolvesToName(context, value, name) {
    const resolved = resolveMaybeRef(context, value);
    if (!resolved) return false;
    if (nameEquals(resolved, name)) return true;
    if (Array.isArray(resolved.array) && resolved.array.length === 1) {
      return nameEquals(resolveMaybeRef(context, resolved.array[0]), name);
    }
    return false;
  }

  /**
   * Reads a JPEG's own SOF marker to find its real number of color
   * components (1 = grayscale, 3 = YCbCr/RGB, 4 = CMYK). We trust this
   * over the PDF's /ColorSpace dictionary entry, since that entry is
   * frequently an indirect reference to an ICC profile array that's
   * awkward to resolve reliably — the JPEG bytes themselves always know
   * their own component count.
   */
  function getJpegComponentCount(bytes) {
    for (let i = 2; i < bytes.length - 9;) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      // SOF0–SOF3, SOF5–SOF7, SOF9–SOF11, SOF13–SOF15 are "start of frame" markers.
      const isSOF = (marker >= 0xc0 && marker <= 0xcf) && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSOF) return bytes[i + 9];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const segmentLength = (bytes[i + 2] << 8) | bytes[i + 3];
      i += 2 + segmentLength;
    }
    return null; // couldn't determine — caller decides how to handle that
  }

  /**
   * Walks every indirect object in the document, finds JPEG image
   * XObjects that are safe to recompress, and replaces each one
   * in place (same object reference, so every page that uses it
   * automatically picks up the smaller version).
   */
  async function recompressImages(doc, level, onProgress) {
    const { PDFName } = PDFLib;
    const context = doc.context;
    const entries = Array.from(context.enumerateIndirectObjects());
    const candidateEntries = entries.filter(([, obj]) => {
      if (!obj || !obj.dict) return false;
      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (!resolvesToName(context, subtype, 'Image')) return false;
      const filter = obj.dict.get(PDFName.of('Filter'));
      if (!resolvesToName(context, filter, 'DCTDecode')) return false; // JPEG only
      if (obj.dict.get(PDFName.of('SMask'))) return false; // has transparency — skip to be safe
      return true;
    });

    let processed = 0;
    let bytesSavedTotal = 0;
    let skippedCmyk = 0;
    let recompressedCount = 0;

    for (const [ref, obj] of candidateEntries) {
      try {
        const originalBytes = obj.contents; // raw JPEG bytes as stored in the PDF
        if (!originalBytes || originalBytes.length < level.minBytesToTouch) { processed++; continue; }

        const components = getJpegComponentCount(originalBytes);
        if (components === 4) { skippedCmyk++; processed++; continue; } // CMYK JPEG — skip, unsafe to re-encode via canvas

        const canvas = await decodeJpegToCanvas(originalBytes, level.maxDimension);
        const newBytes = await canvasToJpegBytes(canvas, level.quality);

        if (newBytes.length < originalBytes.length) {
          // We use the lower-level JpegEmbedder directly (rather than
          // doc.embedJpg()) because embedJpg() defers the actual stream
          // creation until doc.save() runs — reading the ref back out
          // immediately afterwards would grab an empty placeholder and
          // corrupt the document. embedIntoContext() with our existing
          // `ref` writes the real image stream into place synchronously.
          const embedder = await PDFLib.JpegEmbedder.for(newBytes);
          await embedder.embedIntoContext(context, ref);
          bytesSavedTotal += (originalBytes.length - newBytes.length);
          recompressedCount++;
        }
        // If the re-encoded image somehow came out larger (rare, for
        // already highly-compressed small images), keep the original.
      } catch (e) {
        // Any single image failing to decode/recompress should not
        // abort the whole document — just skip that one image.
        console.warn('Skipped one image during compression:', e.message);
      }
      processed++;
      if (onProgress) onProgress(processed / Math.max(candidateEntries.length, 1));
    }

    return { imagesFound: candidateEntries.length, bytesSavedTotal, skippedCmyk, recompressedCount };
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    const levelKey = toolOptions.querySelector('input[name="level"]:checked').value;
    const level = LEVELS[levelKey];

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 8);
    processBtn.disabled = true;
    try {
      const originalBytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(originalBytes, { ignoreEncryption: true, updateMetadata: false });
      window.PDFUtils.setProgress(progressFill, 15);

      const { imagesFound, skippedCmyk, recompressedCount } = await recompressImages(doc, level, (frac) => {
        window.PDFUtils.setProgress(progressFill, 15 + Math.round(frac * 65));
      });

      // Strip metadata — small but safe additional savings.
      try {
        doc.setTitle(''); doc.setAuthor(''); doc.setSubject('');
        doc.setKeywords([]); doc.setProducer('PDFMaster Pro'); doc.setCreator('PDFMaster Pro');
      } catch (e) { /* some fields may not exist on this document — safe to ignore */ }

      window.PDFUtils.setProgress(progressFill, 90);
      const compressedBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 200 });
      window.PDFUtils.setProgress(progressFill, 100);

      const originalSize = originalBytes.byteLength;
      const newSize = compressedBytes.byteLength;
      const savedPct = Math.max(0, Math.round((1 - newSize / originalSize) * 100));

      previewArea.innerHTML = `
        <div class="card p-5 grid sm:grid-cols-3 gap-4 text-center">
          <div><p class="text-xs text-muted">Original size</p><p class="text-lg font-bold">${window.PDFUtils.formatBytes(originalSize)}</p></div>
          <div><p class="text-xs text-muted">New size</p><p class="text-lg font-bold gradient-text">${window.PDFUtils.formatBytes(newSize)}</p></div>
          <div><p class="text-xs text-muted">Reduction</p><p class="text-lg font-bold">${savedPct}%</p></div>
        </div>
        <p class="text-xs text-muted mt-3 text-center">
          ${imagesFound > 0
            ? `Recompressed ${recompressedCount} of ${imagesFound} JPEG image${imagesFound === 1 ? '' : 's'} found in this PDF.` +
              (skippedCmyk > 0 ? ` ${skippedCmyk} CMYK image${skippedCmyk === 1 ? ' was' : 's were'} left untouched to avoid color corruption.` : '')
            : `No JPEG images were found to recompress — this file's size mostly comes from text, fonts, or a non-JPEG image format, which explains the small reduction.`}
        </p>
      `;

      const blob = new Blob([compressedBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-compressed.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast(savedPct > 0 ? `Reduced file size by ${savedPct}%!` : 'File repacked — no further reduction was possible.', savedPct > 0 ? 'success' : 'info');
    } catch (err) {
      console.error(err);
      showError('Something went wrong while compressing: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
