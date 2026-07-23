/*!
 * PDFMaster Pro — tools/rotate.js
 * Rotate all pages, or click individual thumbnails to rotate just
 * those pages, then re-save with pdf-lib.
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
  let thumbItems = [];

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function applyRotationVisual(item) {
    item.canvasEl.style.transform = `rotate(${item.rotation}deg)`;
  }

  async function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    const bytes = new Uint8Array(await file.arrayBuffer());
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-semibold text-sm">Rotate all pages:</span>
        <button id="rotate-all-left" class="btn-secondary text-sm px-3 py-2">⟲ 90° Left</button>
        <button id="rotate-all-right" class="btn-secondary text-sm px-3 py-2">⟳ 90° Right</button>
        <button id="rotate-all-180" class="btn-secondary text-sm px-3 py-2">180°</button>
        <span class="text-xs text-muted ml-auto">Or click ⟳ on an individual page below to rotate just that page.</span>
      </div>
    `;

    previewArea.innerHTML = '<div class="skeleton h-40 rounded-xl"></div>';
    try {
      const { items } = await PDFThumbs.renderThumbnails({
        pdfBytes: bytes,
        containerEl: (() => { previewArea.innerHTML = ''; const g = document.createElement('div'); g.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4'; previewArea.appendChild(g); return g; })(),
        renderExtras: (item, wrapper) => {
          const btn = document.createElement('button');
          btn.className = 'absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 shadow text-sm flex items-center justify-center hover:scale-110 transition';
          btn.textContent = '⟳';
          btn.setAttribute('aria-label', 'Rotate this page 90°');
          wrapper.style.position = 'relative';
          wrapper.appendChild(btn);
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            item.rotation = (item.rotation + 90) % 360;
            applyRotationVisual(item);
          });
        }
      });
      thumbItems = items;
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }

    document.getElementById('rotate-all-left').addEventListener('click', () => {
      thumbItems.forEach(it => { it.rotation = (it.rotation - 90 + 360) % 360; applyRotationVisual(it); });
    });
    document.getElementById('rotate-all-right').addEventListener('click', () => {
      thumbItems.forEach(it => { it.rotation = (it.rotation + 90) % 360; applyRotationVisual(it); });
    });
    document.getElementById('rotate-all-180').addEventListener('click', () => {
      thumbItems.forEach(it => { it.rotation = (it.rotation + 180) % 360; applyRotationVisual(it); });
    });
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; thumbItems = [];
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
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = doc.getPages();
      thumbItems.forEach((item) => {
        if (item.rotation % 360 !== 0) {
          const page = pages[item.pageIndex];
          const current = page.getRotation().angle;
          page.setRotation(PDFLib.degrees((current + item.rotation) % 360));
        }
      });
      window.PDFUtils.setProgress(progressFill, 70);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-rotated.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Rotation applied!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong while rotating: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
