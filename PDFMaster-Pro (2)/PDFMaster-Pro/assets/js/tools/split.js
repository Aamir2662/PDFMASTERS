/*!
 * PDFMaster Pro — tools/split.js
 * Split a PDF into separate files by page range, or into one file
 * per page, delivered as a ZIP.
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
  const progressPct = document.getElementById('progress-pct');

  let currentFile = null;
  let pageCount = 0;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    const bytes = await file.arrayBuffer();
    try {
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      pageCount = doc.getPageCount();
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
      return;
    }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${pageCount} pages · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <h2 class="font-semibold mb-3">How would you like to split it?</h2>
      <div class="flex flex-col gap-3">
        <label class="flex items-center gap-2 text-sm"><input type="radio" name="split-mode" value="ranges" checked> Split by custom ranges (each range becomes one PDF)</label>
        <input id="ranges-input" type="text" placeholder="e.g. 1-3, 4-5, 6" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" />
        <label class="flex items-center gap-2 text-sm mt-2"><input type="radio" name="split-mode" value="every"> Split into individual single-page PDFs (${pageCount} files)</label>
      </div>
    `;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null;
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
    const mode = toolOptions.querySelector('input[name="split-mode"]:checked').value;
    let ranges = [];
    if (mode === 'every') {
      for (let i = 0; i < pageCount; i++) ranges.push([i, i]);
    } else {
      const raw = toolOptions.querySelector('#ranges-input').value;
      const groups = raw.split(',').map(s => s.trim()).filter(Boolean);
      if (!groups.length) { showError('Enter at least one page range, e.g. "1-3, 4-5".'); return; }
      for (const g of groups) {
        const m = g.match(/^(\d+)\s*-\s*(\d+)$/) || g.match(/^(\d+)$/);
        if (!m) { showError(`"${g}" isn't a valid range.`); return; }
        const a = parseInt(m[1], 10) - 1;
        const b = m[2] ? parseInt(m[2], 10) - 1 : a;
        if (a < 0 || b >= pageCount || a > b) { showError(`Range "${g}" is out of bounds for a ${pageCount}-page document.`); return; }
        ranges.push([a, b]);
      }
    }

    progressWrap.classList.remove('hidden');
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const srcDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const zip = new JSZip();
      for (let i = 0; i < ranges.length; i++) {
        const [a, b] = ranges[i];
        const outDoc = await PDFLib.PDFDocument.create();
        const indices = [];
        for (let p = a; p <= b; p++) indices.push(p);
        const pages = await outDoc.copyPages(srcDoc, indices);
        pages.forEach(p => outDoc.addPage(p));
        const outBytes = await outDoc.save();
        const label = a === b ? `page-${a + 1}` : `pages-${a + 1}-${b + 1}`;
        zip.file(`${currentFile.name.replace(/\.pdf$/i, '')}-${label}.pdf`, outBytes);
        window.PDFUtils.setProgress(progressFill, Math.round(((i + 1) / ranges.length) * 90));
        progressPct.textContent = Math.round(((i + 1) / ranges.length) * 90) + '%';
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
        window.PDFUtils.setProgress(progressFill, 90 + Math.round(meta.percent * 0.1));
      });
      downloadBtn.href = URL.createObjectURL(zipBlob);
      downloadBtn.download = `${currentFile.name.replace(/\.pdf$/i, '')}-split.zip`;
      downloadBtn.textContent = '⬇ Download ZIP';
      downloadBtn.classList.remove('hidden');
      window.PDFUtils.setProgress(progressFill, 100);
      window.showToast(`Split into ${ranges.length} file(s)!`, 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong while splitting: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
