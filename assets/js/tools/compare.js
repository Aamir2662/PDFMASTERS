/*!
 * PDFMaster Pro — tools/compare.js
 * Extracts text from two PDFs (via PDF.js) and shows a line-level
 * diff (a compact LCS-based algorithm implemented here — no
 * external diff library needed) highlighting additions and removals.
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
  downloadBtn.remove();

  let files = [];

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function handleFiles(fileList) {
    clearError();
    const arr = Array.from(fileList).filter(window.PDFUtils.isPDF);
    if (arr.length < 2) { showError('Please choose two PDF files to compare.'); return; }
    files = arr.slice(0, 2);
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    fileInfo.textContent = `Comparing "${files[0].name}" ↔ "${files[1].name}"`;
    previewArea.innerHTML = '';
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: true, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    files = [];
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    clearError();
  }

  async function extractLines(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    const lines = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      let currentY = null, currentLine = '';
      textContent.items.forEach((item) => {
        const y = Math.round(item.transform[5]);
        if (currentY === null || Math.abs(currentY - y) > 2) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
          currentY = y;
        } else {
          currentLine += item.str;
        }
      });
      if (currentLine.trim()) lines.push(currentLine.trim());
    }
    return lines;
  }

  /** Classic LCS-based line diff — returns [{type: 'same'|'add'|'del', text}]. */
  function diffLines(a, b) {
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const result = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { result.push({ type: 'same', text: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { result.push({ type: 'del', text: a[i] }); i++; }
      else { result.push({ type: 'add', text: b[j] }); j++; }
    }
    while (i < n) { result.push({ type: 'del', text: a[i] }); i++; }
    while (j < m) { result.push({ type: 'add', text: b[j] }); j++; }
    return result;
  }

  processBtn.addEventListener('click', async () => {
    if (files.length < 2) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 15);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const [linesA, linesB] = await Promise.all([extractLines(files[0]), extractLines(files[1])]);
      window.PDFUtils.setProgress(progressFill, 70);

      const diff = diffLines(linesA, linesB);
      const added = diff.filter(d => d.type === 'add').length;
      const removed = diff.filter(d => d.type === 'del').length;
      const unchanged = diff.filter(d => d.type === 'same').length;

      const rowsHtml = diff.map((d) => {
        if (d.type === 'same') return `<div class="px-3 py-1 text-sm">${escapeHtml(d.text)}</div>`;
        if (d.type === 'del') return `<div class="px-3 py-1 text-sm bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400">− ${escapeHtml(d.text)}</div>`;
        return `<div class="px-3 py-1 text-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">+ ${escapeHtml(d.text)}</div>`;
      }).join('');

      window.PDFUtils.setProgress(progressFill, 100);
      previewArea.innerHTML = `
        <div class="card p-5 mb-4 grid grid-cols-3 gap-4 text-center">
          <div><p class="text-xs text-muted">Unchanged lines</p><p class="text-lg font-bold">${unchanged}</p></div>
          <div><p class="text-xs text-muted">Removed</p><p class="text-lg font-bold text-red-500">−${removed}</p></div>
          <div><p class="text-xs text-muted">Added</p><p class="text-lg font-bold text-emerald-500">+${added}</p></div>
        </div>
        <div class="card overflow-hidden">
          <div class="max-h-[32rem] overflow-y-auto divide-y divide-[var(--border-color)]">${rowsHtml || '<p class="p-4 text-sm text-muted">No text differences found.</p>'}</div>
        </div>
      `;
      window.showToast('Comparison complete!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
})();
