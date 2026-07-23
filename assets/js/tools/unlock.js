/*!
 * PDFMaster Pro — tools/unlock.js
 * Removes a password from a PDF you already know the password for.
 *
 * Approach: PDF.js has a full, battle-tested implementation of every
 * PDF encryption revision (RC4 40/128-bit and AES-128/256), so we let
 * it open + decrypt the file with the supplied password, then render
 * each page to a canvas and rebuild a brand-new, unencrypted PDF from
 * those renders using pdf-lib. This guarantees correctness for any
 * encrypted PDF PDF.js can open, entirely client-side. The trade-off:
 * the output is image-based (pages are no longer selectable text) —
 * this is disclosed in the UI before the user downloads.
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
      <h2 class="font-semibold mb-4">Enter the current password</h2>
      <input id="pw-current" type="password" placeholder="Password" class="w-full max-w-sm text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" />
      <p class="text-xs text-muted mt-3">
        We rebuild the unlocked PDF from rendered pages, so the result opens without a password in any viewer.
        Note: this produces an image-based copy — text will no longer be selectable/searchable.
      </p>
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
    const password = document.getElementById('pw-current').value;
    if (!password) { showError('Enter the PDF\'s current password.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      let pdf;
      try {
        pdf = await pdfjsLib.getDocument({ data: bytes, password }).promise;
      } catch (e) {
        if (e && e.name === 'PasswordException') {
          showError('That password is incorrect for this PDF.');
          return;
        }
        throw e;
      }

      const outDoc = await PDFLib.PDFDocument.create();
      const total = pdf.numPages;
      for (let i = 1; i <= total; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 }); // high-res render for print-quality output
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        const jpgBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
        const jpgImage = await outDoc.embedJpg(jpgBytes);
        const pdfPage = outDoc.addPage([viewport.width / 2, viewport.height / 2]);
        pdfPage.drawImage(jpgImage, { x: 0, y: 0, width: viewport.width / 2, height: viewport.height / 2 });

        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / total) * 80));
      }

      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-unlocked.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('PDF unlocked!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong while unlocking: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
