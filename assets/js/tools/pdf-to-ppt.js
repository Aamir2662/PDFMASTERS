/*!
 * PDFMaster Pro — tools/pdf-to-ppt.js
 * Renders every page of a PDF to an image (via PDF.js) and embeds
 * each one as a full-bleed slide in a new .pptx file using
 * pptxgenjs (a real, well-established client-side library for
 * generating PowerPoint files).
 *
 * Honest scope: this preserves the exact visual appearance of each
 * page (since it's image-based) but the result is not editable text
 * in PowerPoint — it's a slide deck of page images, which is the
 * only way to guarantee visual fidelity without a full PDF layout
 * parser.
 */
(function () {
  'use strict';
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const uploadStage = document.getElementById('upload-stage');
  const workspace = document.getElementById('workspace');
  const fileInfo = document.getElementById('file-info');
  const previewArea = document.getElementById('preview-area');
  const processBtn = document.getElementById('process-btn');
  const downloadBtn = document.getElementById('download-btn');
  const errorBox = document.getElementById('error-box');
  const progressWrap = document.getElementById('progress-wrap');
  const progressFill = document.getElementById('progress-fill');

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
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Each page becomes an image-based slide — visually identical to the PDF, but not editable text in PowerPoint.</div>`;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;

      const pres = new PptxGenJS();
      pres.defineLayout({ name: 'PDF_LAYOUT', width: 10, height: 7.5 });
      pres.layout = 'PDF_LAYOUT';

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

        const slide = pres.addSlide();
        const pageAspect = viewport.width / viewport.height;
        const slideAspect = 10 / 7.5;
        let w, h, x, y;
        if (pageAspect > slideAspect) { w = 10; h = 10 / pageAspect; x = 0; y = (7.5 - h) / 2; }
        else { h = 7.5; w = 7.5 * pageAspect; y = 0; x = (10 - w) / 2; }
        slide.addImage({ data: dataUrl, x, y, w, h });

        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / pdf.numPages) * 80));
      }

      window.PDFUtils.setProgress(progressFill, 95);
      const blob = await pres.write({ outputType: 'blob' });
      window.PDFUtils.setProgress(progressFill, 100);
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '.pptx';
      downloadBtn.classList.remove('hidden');
      window.showToast('Converted to PowerPoint!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
