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

  /**
   * Walks every indirect object in the document, finds JPEG image
   * XObjects that are safe to recompress, and replaces each one
   * in place (same object reference, so every page that uses it
   * automatically picks up the smaller version).
   */
  async function recompressImages(doc, level, onProgress) {
    const { PDFName } = PDFLib;
    const entries = Array.from(doc.context.enumerateIndirectObjects());
    const imageEntries = entries.filter(([, obj]) => {
      if (!obj || !obj.dict) return false;
      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (!nameEquals(subtype, 'Image')) return false;
      const filter = obj.dict.get(PDFName.of('Filter'));
      if (!nameEquals(filter, 'DCTDecode')) return false; // JPEG only — see file header
      if (obj.dict.get(PDFName.of('SMask'))) return false; // has transparency — skip
      const colorSpace = obj.dict.get(PDFName.of('ColorSpace'));
      if (colorSpace && !nameEquals(colorSpace, 'DeviceRGB') && !nameEquals(colorSpace, 'DeviceGray')) return false;
      return true;
    });

    let processed = 0;
    let bytesSavedTotal = 0;

    for (const [ref, obj] of imageEntries) {
      try {
        const originalBytes = obj.contents; // raw JPEG bytes as stored in the PDF
        if (!originalBytes || originalBytes.length < level.minBytesToTouch) { processed++; continue; }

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
          await embedder.embedIntoContext(doc.context, ref);
          bytesSavedTotal += (originalBytes.length - newBytes.length);
        }
        // If the re-encoded image somehow came out larger (rare, for
        // already highly-compressed small images), keep the original.
      } catch (e) {
        // Any single image failing to decode/recompress should not
        // abort the whole document — just skip that one image.
        console.warn('Skipped one image during compression:', e.message);
      }
      processed++;
      if (onProgress) onProgress(processed / Math.max(imageEntries.length, 1));
    }

    return { imagesFound: imageEntries.length, bytesSavedTotal };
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

      const { imagesFound } = await recompressImages(doc, level, (frac) => {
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
            ? `Recompressed ${imagesFound} JPEG image${imagesFound === 1 ? '' : 's'} found in this PDF.`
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
