/*!
 * PDFMaster Pro — tools/extract-pages.js
 * Click thumbnails (or type a range) to choose pages, then save
 * just those pages as a new PDF.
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
  let pageCount = 0;
  const selected = new Set();

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function syncSelectionVisuals() {
    thumbItems.forEach(it => it.wrapperEl.classList.toggle('selected', selected.has(it.pageIndex)));
    toolOptions.querySelector('#extract-count').textContent = selected.size;
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    selected.clear();
    const bytes = new Uint8Array(await file.arrayBuffer());
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div class="flex flex-wrap items-center gap-3">
        <label class="text-sm font-medium">Or type a range:</label>
        <input id="range-input" type="text" placeholder="e.g. 1-3, 5" class="text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400 flex-1 min-w-[10rem]" />
        <button id="apply-range" class="btn-secondary text-sm px-4 py-2">Apply</button>
        <span class="text-xs text-muted">or click thumbnails below · <strong id="extract-count">0</strong> selected</span>
      </div>
    `;

    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';
    try {
      const grid = (() => { previewArea.innerHTML = ''; const g = document.createElement('div'); g.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4'; previewArea.appendChild(g); return g; })();
      const { items, pageCount: pc } = await PDFThumbs.renderThumbnails({
        pdfBytes: bytes,
        containerEl: grid,
        renderExtras: (item, wrapper) => {
          wrapper.style.cursor = 'pointer';
          wrapper.addEventListener('click', () => {
            if (selected.has(item.pageIndex)) selected.delete(item.pageIndex);
            else selected.add(item.pageIndex);
            syncSelectionVisuals();
          });
        }
      });
      thumbItems = items;
      pageCount = pc;
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
      return;
    }

    document.getElementById('apply-range').addEventListener('click', () => {
      const val = document.getElementById('range-input').value;
      const set = PDFThumbs.parsePageRanges(val, pageCount);
      if (!set.size) { showError('Enter a valid range like "1-3, 5".'); return; }
      clearError();
      selected.clear();
      set.forEach(i => selected.add(i));
      syncSelectionVisuals();
    });
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; thumbItems = []; selected.clear();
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
    if (!selected.size) { showError('Select at least one page to extract.'); return; }
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 30);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const srcDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const outDoc = await PDFLib.PDFDocument.create();
      const indices = Array.from(selected).sort((a, b) => a - b);
      const pages = await outDoc.copyPages(srcDoc, indices);
      pages.forEach(p => outDoc.addPage(p));
      window.PDFUtils.setProgress(progressFill, 80);
      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-extracted.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast(`${selected.size} page(s) extracted!`, 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
