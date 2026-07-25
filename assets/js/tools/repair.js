/*!
 * PDFMaster Pro — tools/repair.js
 * Attempts to recover a damaged PDF by loading it as leniently as
 * possible with pdf-lib (tolerating broken xref tables and other
 * structural errors) and re-saving a clean copy. This can fix many
 * common corruption issues, but not all — some damage is
 * unrecoverable without the original source file.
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
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Click "Attempt Repair" to try to recover this file. We'll report exactly what we find.</div>`;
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
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      // `throwOnInvalidObject: false` + `ignoreEncryption: true` make the
      // parser as forgiving as possible about structural problems.
      const doc = await PDFLib.PDFDocument.load(bytes, {
        ignoreEncryption: true,
        throwOnInvalidObject: false,
        updateMetadata: false,
        capNumbers: true
      });
      window.PDFUtils.setProgress(progressFill, 60);
      const pageCount = doc.getPageCount();
      const outBytes = await doc.save({ useObjectStreams: false });
      window.PDFUtils.setProgress(progressFill, 100);

      previewArea.innerHTML = `
        <div class="card p-5">
          <p class="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mb-2">✓ File loaded and re-saved successfully</p>
          <p class="text-sm text-muted">Recovered ${pageCount} page${pageCount === 1 ? '' : 's'}. If some pages or content still look wrong, the original damage may be beyond what a structural repair can fix — in that case a backup copy is the only reliable recovery path.</p>
        </div>
      `;
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-repaired.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Repair attempt complete!', 'success');
    } catch (err) {
      console.error(err);
      previewArea.innerHTML = `
        <div class="card p-5">
          <p class="text-sm font-semibold text-red-600 dark:text-red-400 mb-2">✕ Could not recover this file</p>
          <p class="text-sm text-muted">The damage is too severe for a structural repair to fix. This usually means core parts of the file (like the page tree) are missing or overwritten, not just the cross-reference table.</p>
        </div>
      `;
      showError('Repair failed: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
