/*!
 * PDFMaster Pro — tools/organize.js
 * All-in-one page organizer: drag to reorder, click ⟳ to rotate,
 * click 🗑 to mark a page for deletion — then save.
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
  const state = new Map(); // pageIndex -> { rotation, deleted }

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    state.clear();
    const bytes = new Uint8Array(await file.arrayBuffer());
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `<p class="text-sm">Drag to reorder · click <strong>⟳</strong> to rotate a page · click <strong>🗑</strong> to remove a page.</p>`;

    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';
    try {
      grid = (() => { previewArea.innerHTML = ''; const g = document.createElement('div'); g.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4'; previewArea.appendChild(g); return g; })();
      const { items } = await PDFThumbs.renderThumbnails({
        pdfBytes: bytes,
        containerEl: grid,
        renderExtras: (item, wrapper) => {
          state.set(item.pageIndex, { rotation: 0, deleted: false });
          wrapper.style.position = 'relative';

          const rotateBtn = document.createElement('button');
          rotateBtn.className = 'absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 shadow text-sm flex items-center justify-center hover:scale-110 transition';
          rotateBtn.textContent = '⟳';
          rotateBtn.setAttribute('aria-label', 'Rotate page');
          rotateBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const s = state.get(item.pageIndex);
            s.rotation = (s.rotation + 90) % 360;
            item.canvasEl.style.transform = `rotate(${s.rotation}deg)`;
          });

          const delBtn = document.createElement('button');
          delBtn.className = 'absolute top-2 left-2 w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 shadow text-sm flex items-center justify-center hover:scale-110 transition';
          delBtn.textContent = '🗑';
          delBtn.setAttribute('aria-label', 'Remove page');
          delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const s = state.get(item.pageIndex);
            s.deleted = !s.deleted;
            wrapper.style.opacity = s.deleted ? '0.3' : '1';
            wrapper.classList.toggle('selected', s.deleted);
          });

          wrapper.appendChild(rotateBtn);
          wrapper.appendChild(delBtn);
        }
      });
      Sortable.create(grid, { animation: 150, handle: undefined, filter: 'button', preventOnFilter: false });
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; grid = null; state.clear();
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
    const order = Array.from(grid.children)
      .map(el => parseInt(el.dataset.pageIndex, 10))
      .filter(idx => !state.get(idx).deleted);
    if (!order.length) { showError('At least one page must remain.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const srcDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const outDoc = await PDFLib.PDFDocument.create();
      const copied = await outDoc.copyPages(srcDoc, order);
      copied.forEach((page, i) => {
        const s = state.get(order[i]);
        if (s.rotation % 360 !== 0) {
          const current = page.getRotation().angle;
          page.setRotation(PDFLib.degrees((current + s.rotation) % 360));
        }
        outDoc.addPage(page);
      });
      window.PDFUtils.setProgress(progressFill, 80);
      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-organized.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Changes saved!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
