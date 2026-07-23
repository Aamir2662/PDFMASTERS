/*!
 * PDFMaster Pro — tools/jpg-to-pdf.js
 * Converts one or more JPG images into a single PDF, one image per
 * page, in a user-chosen order.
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

  function renderList() {
    previewArea.innerHTML = '';
    if (!items.length) return;
    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div>
        <label class="text-sm font-medium block mb-1">Page size</label>
        <select id="page-size" class="text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400">
          <option value="fit" selected>Fit to image</option>
          <option value="a4">A4</option>
          <option value="letter">Letter</option>
        </select>
      </div>
    `;
    const wrap = document.createElement('div');
    wrap.className = 'card p-4';
    wrap.innerHTML = '<p class="text-sm font-semibold mb-3">Drag to reorder — images become pages top to bottom</p>';
    const grid = document.createElement('div');
    grid.id = 'image-list';
    grid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-4';
    items.forEach((it) => {
      const cell = document.createElement('div');
      cell.className = 'page-thumb relative';
      cell.dataset.id = it.id;
      cell.innerHTML = `
        <img src="${it.dataUrl}" class="w-full h-32 object-cover rounded-t-lg" alt="${it.name}" />
        <div class="text-xs text-center py-1.5 truncate px-1">${it.name}</div>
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
    fileInfo.textContent = items.length ? `${items.length} image(s) ready` : 'No images selected';
    processBtn.disabled = items.length === 0;
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleFiles(fileList) {
    clearError();
    const arr = Array.from(fileList).filter(f => /image\/(jpe?g)/i.test(f.type) || /\.jpe?g$/i.test(f.name));
    if (!arr.length) { showError('Please choose JPG image files.'); return; }
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    for (const file of arr) {
      const dataUrl = await readAsDataUrl(file);
      items.push({ id: ++idSeq, file, name: file.name, dataUrl });
    }
    renderList();
    updateFileInfo();
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.jpg,.jpeg', multiple: true, onFiles: handleFiles });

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

  const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] };

  processBtn.addEventListener('click', async () => {
    if (!items.length) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      const sizeMode = (document.getElementById('page-size') || {}).value || 'fit';
      const doc = await PDFLib.PDFDocument.create();
      for (let i = 0; i < items.length; i++) {
        const bytes = await items[i].file.arrayBuffer();
        const img = await doc.embedJpg(bytes);
        let pageW, pageH, drawW, drawH, x, y;
        if (sizeMode === 'fit') {
          pageW = img.width; pageH = img.height; drawW = pageW; drawH = pageH; x = 0; y = 0;
        } else {
          [pageW, pageH] = PAGE_SIZES[sizeMode];
          const scale = Math.min((pageW - 40) / img.width, (pageH - 40) / img.height, 1);
          drawW = img.width * scale; drawH = img.height * scale;
          x = (pageW - drawW) / 2; y = (pageH - drawH) / 2;
        }
        const page = doc.addPage([pageW, pageH]);
        page.drawImage(img, { x, y, width: drawW, height: drawH });
        window.PDFUtils.setProgress(progressFill, 10 + Math.round(((i + 1) / items.length) * 80));
      }
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = 'images.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('PDF created from images!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
