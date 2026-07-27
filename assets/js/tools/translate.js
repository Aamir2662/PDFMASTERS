/*!
 * PDFMaster Pro — tools/translate.js
 * Extracts a PDF's text locally, then opens Google Translate's own
 * free website with that text pre-filled for the actual translation.
 * This project never calls a paid translation API or runs a
 * backend — Google's translate.google.com is a normal, free web
 * page, and this is the same as a user copying text and pasting it
 * there themselves, just automated as a convenience. The source
 * PDF file itself is never uploaded anywhere by this site.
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
  let extractedText = '';

  // Google Translate's text box has a practical URL-length-friendly limit;
  // very long documents are truncated with a clear note so the link still
  // opens reliably instead of silently failing on an oversized URL.
  const MAX_CHARS = 4500;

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
    toolOptions.classList.remove('hidden');
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; extractedText = '';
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
    const targetLang = document.getElementById('target-lang').value;

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 15);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map(it => it.str).join(' ') + '\n\n';
        window.PDFUtils.setProgress(progressFill, 15 + Math.round((i / pdf.numPages) * 70));
      }
      extractedText = text.trim();

      if (!extractedText) {
        showError('No extractable text was found in this PDF — it may be a scanned image. Try the OCR PDF tool first.');
        return;
      }

      window.PDFUtils.setProgress(progressFill, 100);
      const truncated = extractedText.length > MAX_CHARS;
      const sendText = truncated ? extractedText.slice(0, MAX_CHARS) : extractedText;

      previewArea.innerHTML = `
        <div class="card p-5">
          <h2 class="font-semibold mb-2 text-sm">Extracted text ${truncated ? `(first ${MAX_CHARS.toLocaleString()} characters sent to Google Translate)` : ''}</h2>
          <pre class="text-xs whitespace-pre-wrap bg-[var(--bg-surface-alt)] p-4 rounded-lg max-h-72 overflow-y-auto">${extractedText.slice(0, 2000).replace(/</g, '&lt;')}${extractedText.length > 2000 ? '\n…' : ''}</pre>
        </div>
      `;

      const url = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(targetLang)}&text=${encodeURIComponent(sendText)}&op=translate`;
      window.open(url, '_blank', 'noopener');

      const blob = new Blob([extractedText], { type: 'text/plain' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-text.txt';
      downloadBtn.classList.remove('hidden');
      window.showToast('Opened in Google Translate in a new tab!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
