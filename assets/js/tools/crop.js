/*!
 * PDFMaster Pro — tools/crop.js
 * Trims a uniform margin (in points) from every page. Shows a live
 * preview of the crop region on page 1 before applying.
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
  let firstPageViewportSize = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function updateOverlay() {
    const overlay = document.getElementById('crop-overlay');
    const canvas = document.getElementById('crop-canvas');
    if (!overlay || !canvas || !firstPageViewportSize) return;
    const top = parseFloat(document.getElementById('m-top').value) || 0;
    const bottom = parseFloat(document.getElementById('m-bottom').value) || 0;
    const left = parseFloat(document.getElementById('m-left').value) || 0;
    const right = parseFloat(document.getElementById('m-right').value) || 0;
    const scaleFactor = canvas.width / firstPageViewportSize.pdfWidth;
    overlay.style.top = (top * scaleFactor) + 'px';
    overlay.style.bottom = (bottom * scaleFactor) + 'px';
    overlay.style.left = (left * scaleFactor) + 'px';
    overlay.style.right = (right * scaleFactor) + 'px';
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
      <h2 class="font-semibold mb-4">Crop margins (points, 72pt = 1 inch)</h2>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div><label class="text-xs font-medium block mb-1">Top</label><input id="m-top" type="number" value="0" min="0" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
        <div><label class="text-xs font-medium block mb-1">Bottom</label><input id="m-bottom" type="number" value="0" min="0" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
        <div><label class="text-xs font-medium block mb-1">Left</label><input id="m-left" type="number" value="0" min="0" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
        <div><label class="text-xs font-medium block mb-1">Right</label><input id="m-right" type="number" value="0" min="0" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" /></div>
      </div>
      <p class="text-xs text-muted mt-3">The shaded overlay below previews the area that will be kept.</p>
    `;
    ['m-top', 'm-bottom', 'm-left', 'm-right'].forEach(id => document.getElementById(id).addEventListener('input', updateOverlay));

    previewArea.innerHTML = '<div class="skeleton h-64 rounded-xl"></div>';
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 1.4 });
      const canvas = document.createElement('canvas');
      canvas.id = 'crop-canvas';
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
      const rawViewport = page.getViewport({ scale: 1 });
      firstPageViewportSize = { pdfWidth: rawViewport.width, pdfHeight: rawViewport.height };

      previewArea.innerHTML = `
        <div class="card p-6 flex justify-center">
          <div class="relative inline-block" id="crop-preview-wrap"></div>
        </div>
      `;
      const wrap = document.getElementById('crop-preview-wrap');
      wrap.appendChild(canvas);
      const overlay = document.createElement('div');
      overlay.id = 'crop-overlay';
      overlay.style.position = 'absolute';
      overlay.style.border = '2px dashed #6366f1';
      overlay.style.background = 'rgba(99,102,241,0.08)';
      overlay.style.pointerEvents = 'none';
      wrap.appendChild(overlay);
      updateOverlay();
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; firstPageViewportSize = null;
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
    const top = parseFloat(document.getElementById('m-top').value) || 0;
    const bottom = parseFloat(document.getElementById('m-bottom').value) || 0;
    const left = parseFloat(document.getElementById('m-left').value) || 0;
    const right = parseFloat(document.getElementById('m-right').value) || 0;

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = doc.getPages();
      pages.forEach((page) => {
        const { width, height } = page.getSize();
        if (left + right >= width || top + bottom >= height) throw new Error('Margins are too large for this page size.');
        page.setCropBox(left, bottom, width - left - right, height - top - bottom);
      });
      window.PDFUtils.setProgress(progressFill, 75);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-cropped.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Crop applied!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
