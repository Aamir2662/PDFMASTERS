/*!
 * PDFMaster Pro — tools/merge.js
 * Merge multiple PDF files into one, in a user-chosen order.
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
  const progressPct = document.getElementById('progress-pct');

  let items = []; // { id, file, name, size }
  let idSeq = 0;

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
    window.showToast(msg, 'error');
  }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function renderList() {
    previewArea.innerHTML = '';
    if (!items.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'card p-4';
    wrap.innerHTML = '<p class="text-sm font-semibold mb-3">Drag to reorder — files will be merged top to bottom</p>';
    const list = document.createElement('div');
    list.id = 'merge-list';
    list.className = 'space-y-2';
    items.forEach((it) => {
      const row = document.createElement('div');
      row.className = 'page-thumb flex items-center gap-3 p-3';
      row.dataset.id = it.id;
      row.innerHTML = `
        <span class="cursor-grab text-muted" aria-hidden="true">⠿</span>
        <span class="text-xl">📄</span>
        <span class="flex-1 text-sm font-medium truncate">${it.name}</span>
        <span class="text-xs text-muted">${window.PDFUtils.formatBytes(it.size)}</span>
        <button data-remove="${it.id}" class="text-red-500 hover:text-red-600 text-sm font-semibold" aria-label="Remove ${it.name}">✕</button>
      `;
      list.appendChild(row);
    });
    wrap.appendChild(list);
    previewArea.appendChild(wrap);

    Sortable.create(list, {
      animation: 150,
      handle: '.cursor-grab',
      onEnd: () => {
        const newOrder = Array.from(list.children).map(el => el.dataset.id);
        items.sort((a, b) => newOrder.indexOf(String(a.id)) - newOrder.indexOf(String(b.id)));
      }
    });

    list.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-remove');
        items = items.filter(i => String(i.id) !== id);
        renderList();
        updateFileInfo();
      });
    });
  }

  function updateFileInfo() {
    fileInfo.textContent = items.length
      ? `${items.length} file${items.length > 1 ? 's' : ''} ready to merge`
      : 'No files selected';
    processBtn.disabled = items.length < 2;
    processBtn.classList.toggle('opacity-50', items.length < 2);
  }

  function handleFiles(fileList) {
    clearError();
    const arr = Array.from(fileList);
    const invalid = arr.filter(f => !window.PDFUtils.isPDF(f));
    if (invalid.length) showError('Some files were skipped because they are not PDFs.');
    arr.filter(window.PDFUtils.isPDF).forEach((file) => {
      items.push({ id: ++idSeq, file, name: file.name, size: file.size });
    });
    if (!items.length) return;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    renderList();
    updateFileInfo();
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: true, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    items = [];
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  processBtn.addEventListener('click', async () => {
    if (items.length < 2) { showError('Add at least two PDF files to merge.'); return; }
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 5);
    processBtn.disabled = true;
    try {
      const { PDFDocument } = PDFLib;
      const mergedPdf = await PDFDocument.create();
      for (let i = 0; i < items.length; i++) {
        const bytes = await items[i].file.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((p) => mergedPdf.addPage(p));
        window.PDFUtils.setProgress(progressFill, 10 + Math.round(((i + 1) / items.length) * 80));
        progressPct.textContent = Math.round(((i + 1) / items.length) * 100) + '%';
      }
      const mergedBytes = await mergedPdf.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = 'merged.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('PDFs merged successfully!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong while merging: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
