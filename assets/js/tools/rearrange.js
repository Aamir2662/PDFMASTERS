/*!
 * PDFMaster Pro — tools/rearrange.js
 * Drag and drop thumbnails to reorder pages, then save a new PDF
 * reflecting that order.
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
  let grid = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    const bytes = new Uint8Array(await file.arrayBuffer());
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `<p class="text-sm">Drag pages to reorder them, then click "Save New Order".</p>`;

    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';
    try {
      grid = (() => { previewArea.innerHTML = ''; const g = document.createElement('div'); g.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4'; previewArea.appendChild(g); return g; })();
      await PDFThumbs.renderThumbnails({ pdfBytes: bytes, containerEl: grid });
      Sortable.create(grid, { animation: 150 });
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; grid = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    toolOptions.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile || !grid) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 30);
    processBtn.disabled = true;
    try {
      const newOrder = Array.from(grid.children).map(el => parseInt(el.dataset.pageIndex, 10));
      const bytes = await currentFile.arrayBuffer();
      const srcDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const outDoc = await PDFLib.PDFDocument.create();
      const pages = await outDoc.copyPages(srcDoc, newOrder);
      pages.forEach(p => outDoc.addPage(p));
      window.PDFUtils.setProgress(progressFill, 80);
      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-reordered.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('New page order saved!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
