/*!
 * PDFMaster Pro — tools/resize.js
 * Resizes every page to a standard or custom size, scaling content
 * proportionally using pdf-lib's page.scale().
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

  const PRESETS = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    legal: [612, 1008],
    a3: [841.89, 1190.55],
    a5: [419.53, 595.28]
  };

  let currentFile = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function toggleCustomFields() {
    const isCustom = document.getElementById('resize-preset').value === 'custom';
    document.getElementById('custom-fields').classList.toggle('hidden', !isCustom);
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <h2 class="font-semibold mb-4">Target page size</h2>
      <select id="resize-preset" class="w-full sm:w-64 text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400 mb-4">
        <option value="a4" selected>A4 (595 × 842 pt)</option>
        <option value="letter">Letter (612 × 792 pt)</option>
        <option value="legal">Legal (612 × 1008 pt)</option>
        <option value="a3">A3 (842 × 1191 pt)</option>
        <option value="a5">A5 (420 × 595 pt)</option>
        <option value="custom">Custom…</option>
      </select>
      <div id="custom-fields" class="hidden grid grid-cols-2 gap-4 max-w-sm">
        <div><label class="text-xs font-medium block mb-1">Width (pt)</label><input id="custom-w" type="number" value="595" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
        <div><label class="text-xs font-medium block mb-1">Height (pt)</label><input id="custom-h" type="number" value="842" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
      </div>
      <p class="text-xs text-muted mt-3">Content is scaled proportionally to fit the new page size.</p>
    `;
    document.getElementById('resize-preset').addEventListener('change', toggleCustomFields);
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
    const preset = document.getElementById('resize-preset').value;
    let targetW, targetH;
    if (preset === 'custom') {
      targetW = parseFloat(document.getElementById('custom-w').value);
      targetH = parseFloat(document.getElementById('custom-h').value);
      if (!targetW || !targetH || targetW <= 0 || targetH <= 0) { showError('Enter a valid custom width and height.'); return; }
    } else {
      [targetW, targetH] = PRESETS[preset];
    }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = doc.getPages();
      pages.forEach((page) => {
        const { width, height } = page.getSize();
        const scaleFactor = Math.min(targetW / width, targetH / height);
        page.scale(scaleFactor, scaleFactor);
        // scale() resizes the box proportionally; setSize pins it to the
        // exact requested target dimensions.
        page.setSize(targetW, targetH);
      });
      window.PDFUtils.setProgress(progressFill, 75);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-resized.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Pages resized!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
