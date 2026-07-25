/*!
 * PDFMaster Pro — tools/edit.js
 * Click anywhere on a rendered page to place a text box, type your
 * text, then save — added directly onto the PDF page with pdf-lib
 * at the exact clicked position. This is a lightweight text-overlay
 * editor (adding new content), not a full editor for modifying
 * existing PDF text/objects, which the PDF format doesn't expose
 * for safe in-place editing without a full content-stream rewrite.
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
  let totalPages = 1;
  let targetPageIndex = 0;
  let annotations = []; // { pageIndex, xPct, yPct, text, size, color }
  let renderCanvas = null;
  let currentColor = '#111827';
  let currentSize = 14;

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

    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      totalPages = pdf.numPages;
      targetPageIndex = 0;
      annotations = [];

      toolOptions.classList.remove('hidden');
      toolOptions.innerHTML = `
        <div class="flex items-center gap-3 flex-wrap">
          <label class="text-sm font-medium">Page</label>
          <select id="edit-page" class="text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2"></select>
          <label class="text-sm font-medium ml-2">Size</label>
          <input id="edit-size" type="number" value="14" min="8" max="48" class="w-16 text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-2 py-2" />
          <label class="text-sm font-medium">Color</label>
          <input id="edit-color" type="color" value="#111827" class="w-10 h-9 rounded border border-[var(--border-color)]" />
          <span class="text-xs text-muted">Click anywhere on the page below to add a text box.</span>
        </div>
      `;
      const pageSelect = document.getElementById('edit-page');
      for (let i = 0; i < totalPages; i++) {
        const opt = document.createElement('option');
        opt.value = i; opt.textContent = `Page ${i + 1}`;
        pageSelect.appendChild(opt);
      }
      pageSelect.addEventListener('change', async () => {
        targetPageIndex = parseInt(pageSelect.value, 10);
        await renderPageForEditing(pdf, targetPageIndex);
      });
      document.getElementById('edit-size').addEventListener('input', (e) => currentSize = parseInt(e.target.value, 10) || 14);
      document.getElementById('edit-color').addEventListener('input', (e) => currentColor = e.target.value);

      await renderPageForEditing(pdf, targetPageIndex);
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  function hexToRgb01(hex) {
    const m = hex.replace('#', '');
    return { r: parseInt(m.substr(0, 2), 16) / 255, g: parseInt(m.substr(2, 2), 16) / 255, b: parseInt(m.substr(4, 2), 16) / 255 };
  }

  async function renderPageForEditing(pdf, pageIndex) {
    const page = await pdf.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale: 1.3 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    renderCanvas = canvas;

    previewArea.innerHTML = '<div class="card p-4 flex justify-center"><div id="edit-wrap" class="relative inline-block" style="cursor:text;"></div></div>';
    const wrap = document.getElementById('edit-wrap');
    wrap.appendChild(canvas);

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const xPct = (e.clientX - rect.left) / rect.width;
      const yPct = (e.clientY - rect.top) / rect.height;
      const text = window.prompt('Text to add:');
      if (text && text.trim()) {
        annotations.push({ pageIndex, xPct, yPct, text: text.trim(), size: currentSize, color: currentColor });
        redrawAnnotations();
      }
    });

    redrawAnnotations();
  }

  function redrawAnnotations() {
    const wrap = document.getElementById('edit-wrap');
    if (!wrap) return;
    wrap.querySelectorAll('.edit-label').forEach(el => el.remove());
    annotations.filter(a => a.pageIndex === targetPageIndex).forEach((a) => {
      const el = document.createElement('div');
      el.className = 'edit-label';
      el.textContent = a.text;
      el.style.position = 'absolute';
      el.style.left = (a.xPct * renderCanvas.width) + 'px';
      el.style.top = (a.yPct * renderCanvas.height - a.size) + 'px';
      el.style.color = a.color;
      el.style.fontSize = a.size + 'px';
      el.style.fontFamily = 'Helvetica, Arial, sans-serif';
      el.style.pointerEvents = 'none';
      el.style.whiteSpace = 'nowrap';
      wrap.appendChild(el);
    });
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; annotations = []; renderCanvas = null;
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
    if (!annotations.length) { showError('Click on the page to add at least one text box first.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 25);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const pages = doc.getPages();

      annotations.forEach((a) => {
        const page = pages[a.pageIndex];
        const { width, height } = page.getSize();
        const rgb = hexToRgb01(a.color);
        page.drawText(a.text, {
          x: a.xPct * width,
          y: height - a.yPct * height,
          size: a.size,
          font,
          color: PDFLib.rgb(rgb.r, rgb.g, rgb.b)
        });
      });

      window.PDFUtils.setProgress(progressFill, 75);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-edited.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Changes saved!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
