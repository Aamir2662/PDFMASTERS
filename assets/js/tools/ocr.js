/*!
 * PDFMaster Pro — tools/ocr.js
 * Runs real, in-browser OCR (Tesseract.js — a WebAssembly build of
 * the Tesseract OCR engine, no server involved) on every page of a
 * scanned PDF, then rebuilds the PDF with the original page image
 * plus an invisible, selectable text layer positioned over each
 * recognized word — the same technique "searchable PDF" scanners
 * use. This means OCR results can only be as accurate as Tesseract
 * itself; low-quality scans will produce more recognition errors.
 *
 * Note: Tesseract.js downloads its language model (a few MB) from
 * its own CDN the first time it runs on a page — this requires an
 * internet connection and may take a little while on the first run.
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
  const progressLabel = document.getElementById('progress-label');

  let currentFile = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function handleFiles(fileList) {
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
      <label class="text-sm font-medium block mb-1">Document language</label>
      <select id="ocr-lang" class="w-full sm:w-64 text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2">
        <option value="eng" selected>English</option>
        <option value="spa">Spanish</option>
        <option value="fra">French</option>
        <option value="deu">German</option>
        <option value="por">Portuguese</option>
        <option value="ara">Arabic</option>
        <option value="hin">Hindi</option>
        <option value="urd">Urdu</option>
        <option value="chi_sim">Chinese (Simplified)</option>
      </select>
      <p class="text-xs text-muted mt-3">OCR runs entirely in your browser and can take 10–30 seconds per page. The first run also downloads a small language model.</p>
    `;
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

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    const lang = document.getElementById('ocr-lang').value;

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 5);
    progressLabel.textContent = 'Loading OCR engine…';
    processBtn.disabled = true;
    let worker = null;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;

      worker = await Tesseract.createWorker(lang, 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            progressLabel.textContent = `Reading text… (${Math.round(m.progress * 100)}%)`;
          }
        }
      });

      const outDoc = await PDFLib.PDFDocument.create();
      const invisibleFont = await outDoc.embedFont(PDFLib.StandardFonts.Helvetica);

      for (let i = 1; i <= pdf.numPages; i++) {
        progressLabel.textContent = `OCR on page ${i} of ${pdf.numPages}…`;
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const { data } = await worker.recognize(canvas);

        const jpegBytes = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]), c => c.charCodeAt(0));
        const jpgImage = await outDoc.embedJpg(jpegBytes);
        const pageWidth = viewport.width / 2, pageHeight = viewport.height / 2;
        const outPage = outDoc.addPage([pageWidth, pageHeight]);
        outPage.drawImage(jpgImage, { x: 0, y: 0, width: pageWidth, height: pageHeight });

        // Lay invisible text over each recognized word at its original
        // position, scaled to match our output page size — this is what
        // makes the PDF searchable/selectable without changing how it looks.
        const scale = pageWidth / viewport.width;
        (data.words || []).forEach((word) => {
          if (!word.text || !word.text.trim() || !word.bbox) return;
          const wWidth = (word.bbox.x1 - word.bbox.x0) * scale;
          const wHeight = (word.bbox.y1 - word.bbox.y0) * scale;
          if (wWidth <= 0 || wHeight <= 0) return;
          // pdf-lib has no horizontal-scale text option, so instead of
          // stretching a fixed-size glyph we solve for the font size that
          // makes this word's rendered width match its recognized box
          // width directly — since the text is fully invisible (opacity 0),
          // only the width (for accurate copy/selection) matters, not the
          // visual height.
          const unitWidth = invisibleFont.widthOfTextAtSize(word.text, 100) || 1;
          const fontSize = Math.max(4, Math.min((wWidth / unitWidth) * 100, wHeight * 1.6));
          outPage.drawText(word.text, {
            x: word.bbox.x0 * scale,
            y: pageHeight - word.bbox.y1 * scale,
            size: fontSize,
            font: invisibleFont,
            color: PDFLib.rgb(0, 0, 0),
            opacity: 0 // invisible — image shows through, text is still selectable
          });
        });

        window.PDFUtils.setProgress(progressFill, 5 + Math.round((i / pdf.numPages) * 90));
      }

      await worker.terminate();
      worker = null;

      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      progressLabel.textContent = 'Done!';
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-searchable.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('OCR complete — your PDF is now searchable!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      if (worker) { try { await worker.terminate(); } catch (e) {} }
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
