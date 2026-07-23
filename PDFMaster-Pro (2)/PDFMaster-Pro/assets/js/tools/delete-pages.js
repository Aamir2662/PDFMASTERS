/*!
 * PDFMaster Pro — tools/delete-pages.js
 * Click thumbnails to mark pages for deletion, then save a new PDF
 * with those pages removed.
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
  let thumbItems = [];
  const marked = new Set();

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function updateCount() {
    toolOptions.querySelector('#delete-count').textContent = marked.size;
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    marked.clear();
    const bytes = new Uint8Array(await file.arrayBuffer());
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `<p class="text-sm">Click on a page to mark it for deletion. <strong id="delete-count">0</strong> page(s) selected.</p>`;

    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';
    try {
      const grid = (() => { previewArea.innerHTML = ''; const g = document.createElement('div'); g.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4'; previewArea.appendChild(g); return g; })();
      const { items } = await PDFThumbs.renderThumbnails({
        pdfBytes: bytes,
        containerEl: grid,
        renderExtras: (item, wrapper) => {
          wrapper.style.cursor = 'pointer';
          wrapper.addEventListener('click', () => {
            if (marked.has(item.pageIndex)) { marked.delete(item.pageIndex); wrapper.classList.remove('selected'); wrapper.style.opacity = '1'; }
            else { marked.add(item.pageIndex); wrapper.classList.add('selected'); wrapper.style.opacity = '0.45'; }
            updateCount();
          });
        }
      });
      thumbItems = items;
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; thumbItems = []; marked.clear();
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
    if (!marked.size) { showError('Select at least one page to delete.'); return; }
    if (marked.size === thumbItems.length) { showError('You cannot delete every page — at least one must remain.'); return; }
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 30);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const indicesToRemove = Array.from(marked).sort((a, b) => b - a); // remove from the end first
      indicesToRemove.forEach(idx => doc.removePage(idx));
      window.PDFUtils.setProgress(progressFill, 80);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-edited.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast(`${marked.size} page(s) deleted!`, 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
