/*!
 * PDFMaster Pro — tools/page-numbers.js
 * Adds page numbers to every page in a chosen position/format.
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

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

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
      <h2 class="font-semibold mb-4">Page number settings</h2>
      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="text-sm font-medium block mb-1">Position</label>
          <select id="pn-position" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="bottom-center" selected>Bottom Center</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
            <option value="top-center">Top Center</option>
            <option value="top-right">Top Right</option>
            <option value="top-left">Top Left</option>
          </select>
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Format</label>
          <select id="pn-format" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="n" selected>1, 2, 3…</option>
            <option value="page-n">Page 1, Page 2…</option>
            <option value="n-of-total">1 of N</option>
          </select>
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Start at</label>
          <input id="pn-start" type="number" value="1" min="0" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Font size (<span id="pn-size-val">11</span>px)</label>
          <input id="pn-size" type="range" min="8" max="24" value="11" class="w-full" />
        </div>
      </div>
    `;
    document.getElementById('pn-size').addEventListener('input', (e) => document.getElementById('pn-size-val').textContent = e.target.value);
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
    const position = document.getElementById('pn-position').value;
    const format = document.getElementById('pn-format').value;
    const start = parseInt(document.getElementById('pn-start').value, 10) || 1;
    const size = parseInt(document.getElementById('pn-size').value, 10);

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;
      const margin = 28;

      pages.forEach((page, i) => {
        const { width, height } = page.getSize();
        const num = start + i;
        let label;
        if (format === 'page-n') label = `Page ${num}`;
        else if (format === 'n-of-total') label = `${num} of ${total}`;
        else label = String(num);

        const textWidth = font.widthOfTextAtSize(label, size);
        let x, y;
        if (position.includes('left')) x = margin;
        else if (position.includes('right')) x = width - textWidth - margin;
        else x = width / 2 - textWidth / 2;
        y = position.startsWith('top') ? height - margin : margin - size * 0.3;

        page.drawText(label, { x, y, size, font, color: PDFLib.rgb(0.2, 0.2, 0.25) });
        window.PDFUtils.setProgress(progressFill, 20 + Math.round(((i + 1) / pages.length) * 60));
      });

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-numbered.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Page numbers added!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
