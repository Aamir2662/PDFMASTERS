/*!
 * PDFMaster Pro — tools/preview.js
 * Quick scrollable preview of every page in a PDF before deciding
 * to download/share it (renders directly from the local file — no
 * upload involved).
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
  const processBtn = document.getElementById('process-btn');
  if (processBtn) processBtn.remove();

  let objectUrl = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl mb-4"></div>';

    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const grid = document.createElement('div');
      grid.className = 'space-y-6';
      previewArea.innerHTML = '';
      previewArea.appendChild(grid);

      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.3 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.className = 'mx-auto rounded-lg shadow-card border border-[var(--border-color)]';
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        const label = document.createElement('p');
        label.className = 'text-center text-xs text-muted mt-2';
        label.textContent = `Page ${i} of ${pdf.numPages}`;
        const wrap = document.createElement('div');
        wrap.appendChild(canvas);
        wrap.appendChild(label);
        grid.appendChild(wrap);
      }

      objectUrl = URL.createObjectURL(file);
      downloadBtn.href = objectUrl;
      downloadBtn.download = file.name;
      downloadBtn.textContent = '⬇ Download Original';
      downloadBtn.classList.remove('hidden');
    } catch (e) {
      console.error(e);
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }
})();
