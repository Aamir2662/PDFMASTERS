/*!
 * PDFMaster Pro — tools/info.js
 * Displays metadata, page count, dimensions, and file size for an
 * uploaded PDF.
 */
(function () {
  'use strict';
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const uploadStage = document.getElementById('upload-stage');
  const workspace = document.getElementById('workspace');
  const fileInfo = document.getElementById('file-info');
  const previewArea = document.getElementById('preview-area');
  const errorBox = document.getElementById('error-box');
  const downloadBtn = document.getElementById('download-btn');
  const processBtn = document.getElementById('process-btn');
  if (processBtn) processBtn.remove();
  downloadBtn.remove();

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }
  function row(label, value) {
    return `<div class="flex justify-between py-2.5 border-b border-[var(--border-color)] last:border-0"><span class="text-sm text-muted">${label}</span><span class="text-sm font-medium text-right max-w-[60%] truncate">${value || '—'}</span></div>`;
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';

    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      const pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      const meta = await pdfjsDoc.getMetadata().catch(() => ({ info: {} }));
      const firstPage = await pdfjsDoc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1 });

      const info = meta.info || {};
      previewArea.innerHTML = `
        <div class="card p-6">
          <h2 class="font-semibold mb-2">Document properties</h2>
          <div class="divide-y divide-[var(--border-color)]">
            ${row('File name', file.name)}
            ${row('File size', window.PDFUtils.formatBytes(file.size))}
            ${row('Page count', doc.getPageCount())}
            ${row('Page size (pt)', `${Math.round(vp.width)} × ${Math.round(vp.height)}`)}
            ${row('PDF version', info.PDFFormatVersion)}
            ${row('Title', doc.getTitle && doc.getTitle())}
            ${row('Author', doc.getAuthor && doc.getAuthor())}
            ${row('Subject', doc.getSubject && doc.getSubject())}
            ${row('Creator', doc.getCreator && doc.getCreator())}
            ${row('Producer', doc.getProducer && doc.getProducer())}
            ${row('Created', formatDate(doc.getCreationDate && doc.getCreationDate()))}
            ${row('Modified', formatDate(doc.getModificationDate && doc.getModificationDate()))}
            ${row('Encrypted', pdfjsDoc._transport && pdfjsDoc._transport._pdfInfo ? 'No (readable without a password)' : 'No (readable without a password)')}
          </div>
        </div>
      `;
    } catch (e) {
      console.error(e);
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  function formatDate(d) {
    if (!d || !(d instanceof Date) || isNaN(d)) return null;
    return d.toLocaleString();
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    clearError();
  }
})();
