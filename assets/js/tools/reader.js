/*!
 * PDFMaster Pro — tools/reader.js
 * Simple in-browser PDF reader: renders one page at a time with
 * next/previous navigation and zoom.
 */
(function () {
  'use strict';
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const uploadStage = document.getElementById('upload-stage');
  const workspace = document.getElementById('workspace');
  const fileInfo = document.getElementById('file-info');
  const previewArea = document.getElementById('preview-area');
  const errorBox = document.getElementById('error-box');
  const downloadBtn = document.getElementById('download-btn');
  // No process button for this read-only tool.
  const processBtn = document.getElementById('process-btn');
  if (processBtn) processBtn.remove();
  downloadBtn.remove();

  let pdf = null;
  let currentPage = 1;
  let zoom = 1.1;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function renderPage(num) {
    const page = await pdf.getPage(num);
    const viewport = page.getViewport({ scale: zoom });
    const canvas = document.getElementById('reader-canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    document.getElementById('page-indicator').textContent = `Page ${num} of ${pdf.numPages}`;
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await file.arrayBuffer());
      pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      currentPage = 1;

      previewArea.innerHTML = `
        <div class="card p-5">
          <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div class="flex items-center gap-2">
              <button id="prev-page" class="btn-secondary text-sm px-3 py-2">← Prev</button>
              <span id="page-indicator" class="text-sm font-medium"></span>
              <button id="next-page" class="btn-secondary text-sm px-3 py-2">Next →</button>
            </div>
            <div class="flex items-center gap-2">
              <button id="zoom-out" class="btn-secondary text-sm px-3 py-2">−</button>
              <span class="text-sm">Zoom</span>
              <button id="zoom-in" class="btn-secondary text-sm px-3 py-2">+</button>
            </div>
          </div>
          <div class="overflow-auto hide-scrollbar rounded-lg border border-[var(--border-color)] flex justify-center bg-[var(--bg-surface-alt)] p-4">
            <canvas id="reader-canvas"></canvas>
          </div>
        </div>
      `;
      document.getElementById('prev-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(currentPage); } });
      document.getElementById('next-page').addEventListener('click', () => { if (currentPage < pdf.numPages) { currentPage++; renderPage(currentPage); } });
      document.getElementById('zoom-in').addEventListener('click', () => { zoom = Math.min(zoom + 0.2, 3); renderPage(currentPage); });
      document.getElementById('zoom-out').addEventListener('click', () => { zoom = Math.max(zoom - 0.2, 0.4); renderPage(currentPage); });

      await renderPage(currentPage);
    } catch (e) {
      console.error(e);
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    pdf = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    clearError();
  }
})();
