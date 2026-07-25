/*!
 * PDFMaster Pro — tools/pdf-to-markdown.js
 * Extracts PDF text via PDF.js and formats it as Markdown, using
 * font size relative to each page's body text to guess headings.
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
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Headings are guessed from relative font size — review the result, especially for design-heavy PDFs.</div>`;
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

  function mdEscape(s) {
    return s.replace(/([\\`*_{}[\]()#+\-.!])/g, '\\$1');
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;

      let mdParts = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items.filter(it => it.str.trim());
        if (!items.length) continue;

        const sizes = items.map(it => Math.abs(it.transform[3] || it.transform[0]));
        const bodySize = sizes.slice().sort((a, b) => a - b)[Math.floor(sizes.length / 2)] || 10;

        const lines = [];
        let currentY = null, currentLine = null;
        items.forEach((it) => {
          const y = Math.round(it.transform[5]);
          const size = Math.abs(it.transform[3] || it.transform[0]);
          if (currentY === null || Math.abs(currentY - y) > 2) {
            currentLine = { text: it.str, size };
            lines.push(currentLine);
            currentY = y;
          } else {
            currentLine.text += it.str;
            currentLine.size = Math.max(currentLine.size, size);
          }
        });

        lines.forEach((line) => {
          const text = line.text.trim();
          if (!text) return;
          const ratio = line.size / bodySize;
          if (ratio >= 1.6) mdParts.push('# ' + text);
          else if (ratio >= 1.3) mdParts.push('## ' + text);
          else if (ratio >= 1.12) mdParts.push('### ' + text);
          else mdParts.push(text);
        });
        mdParts.push(''); // paragraph break between lines/pages
        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / pdf.numPages) * 80));
      }

      const markdown = mdParts.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
      if (!markdown.trim()) {
        showError('No extractable text was found in this PDF — it may be a scanned image. Try the OCR PDF tool first.');
        return;
      }

      window.PDFUtils.setProgress(progressFill, 100);
      previewArea.innerHTML = `<div class="card p-5"><h2 class="font-semibold mb-2 text-sm">Preview</h2><pre class="text-xs whitespace-pre-wrap bg-[var(--bg-surface-alt)] p-4 rounded-lg max-h-96 overflow-y-auto">${markdown.replace(/</g, '&lt;')}</pre></div>`;

      const blob = new Blob([markdown], { type: 'text/markdown' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '.md';
      downloadBtn.classList.remove('hidden');
      window.showToast('Converted to Markdown!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
