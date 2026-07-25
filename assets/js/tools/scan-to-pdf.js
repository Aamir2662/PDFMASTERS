/*!
 * PDFMaster Pro — tools/scan-to-pdf.js
 * Capture photos with the device camera (or pick existing images)
 * and combine them into a single PDF — same underlying mechanism
 * as JPG/PNG to PDF, but wired for camera capture on mobile.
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

  let items = [];
  let idSeq = 0;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderList() {
    previewArea.innerHTML = '';
    if (!items.length) return;
    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div class="flex items-center gap-3">
        <label class="text-sm font-medium">Enhance scans</label>
        <input id="enhance-toggle" type="checkbox" class="w-4 h-4" checked />
        <span class="text-xs text-muted">Boosts contrast so text reads more like a clean scan</span>
      </div>
    `;
    const wrap = document.createElement('div');
    wrap.className = 'card p-4';
    wrap.innerHTML = '<p class="text-sm font-semibold mb-3">Drag to reorder pages</p>';
    const grid = document.createElement('div');
    grid.id = 'scan-list';
    grid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-4';
    items.forEach((it) => {
      const cell = document.createElement('div');
      cell.className = 'page-thumb relative';
      cell.dataset.id = it.id;
      cell.innerHTML = `
        <img src="${it.dataUrl}" class="w-full h-32 object-cover rounded-t-lg" alt="Scanned page" />
        <div class="text-xs text-center py-1.5 truncate px-1">Page ${items.indexOf(it) + 1}</div>
        <button data-remove="${it.id}" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 dark:bg-slate-900/90 text-red-500 text-xs font-bold flex items-center justify-center shadow">✕</button>
      `;
      grid.appendChild(cell);
    });
    wrap.appendChild(grid);
    previewArea.appendChild(wrap);
    Sortable.create(grid, {
      animation: 150,
      onEnd: () => {
        const newOrder = Array.from(grid.children).map(el => el.dataset.id);
        items.sort((a, b) => newOrder.indexOf(String(a.id)) - newOrder.indexOf(String(b.id)));
        renderList();
      }
    });
    grid.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items = items.filter(i => String(i.id) !== btn.getAttribute('data-remove'));
        renderList();
        updateFileInfo();
      });
    });
  }

  function updateFileInfo() {
    fileInfo.textContent = items.length ? `${items.length} page(s) captured` : 'No pages yet';
    processBtn.disabled = items.length === 0;
  }

  async function handleFiles(fileList) {
    clearError();
    const arr = Array.from(fileList).filter(f => /^image\//.test(f.type));
    if (!arr.length) { showError('Please choose or capture image files.'); return; }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    for (const file of arr) {
      const dataUrl = await readAsDataUrl(file);
      items.push({ id: ++idSeq, file, dataUrl });
    }
    renderList();
    updateFileInfo();
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: 'image/*', multiple: true, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    items = [];
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    toolOptions.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  /** Simple contrast/levels boost so photographed pages read more like scans. */
  function enhance(canvas) {
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    const contrast = 1.35, brightness = 12;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        let v = d[i + c];
        v = (v - 128) * contrast + 128 + brightness;
        d[i + c] = Math.max(0, Math.min(255, v));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  async function fileToJpegBytes(file, doEnhance) {
    const dataUrl = await readAsDataUrl(file);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        if (doEnhance) enhance(canvas);
        canvas.toBlob(async (blob) => resolve(new Uint8Array(await blob.arrayBuffer())), 'image/jpeg', 0.9);
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  }

  processBtn.addEventListener('click', async () => {
    if (!items.length) return;
    clearError();
    const doEnhance = (document.getElementById('enhance-toggle') || {}).checked !== false;
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      const doc = await PDFLib.PDFDocument.create();
      for (let i = 0; i < items.length; i++) {
        const jpegBytes = await fileToJpegBytes(items[i].file, doEnhance);
        const img = await doc.embedJpg(jpegBytes);
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        window.PDFUtils.setProgress(progressFill, 10 + Math.round(((i + 1) / items.length) * 80));
      }
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = 'scanned-document.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Scan saved as PDF!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
