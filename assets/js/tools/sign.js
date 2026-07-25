/*!
 * PDFMaster Pro — tools/sign.js
 * Draw a signature (or type one in a script font look-alike) and
 * place it on any page of a PDF. This adds a visual signature
 * image to the document — it is not a cryptographic digital
 * signature / certificate-based signing, which requires a
 * certificate authority and is out of scope for a backend-free
 * browser tool. That distinction is disclosed in the UI.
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
  let pageCanvas = null;
  let pdfPageSize = null;
  let sigPlacement = { xPct: 0.6, yPct: 0.8, widthPct: 0.25 }; // relative to page
  let sigDataUrl = null;
  let targetPageIndex = 0;
  let totalPages = 1;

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
      targetPageIndex = totalPages - 1; // default to last page, common for signature blocks

      buildOptionsUI();
      await renderPagePreview(pdf, targetPageIndex);
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  function buildOptionsUI() {
    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div class="grid sm:grid-cols-2 gap-6">
        <div>
          <div class="flex gap-2 mb-3" role="tablist">
            <button type="button" data-mode="draw" class="sign-mode-btn btn-secondary text-sm px-3 py-2 ring-2 ring-indigo-400">Draw</button>
            <button type="button" data-mode="type" class="sign-mode-btn btn-secondary text-sm px-3 py-2">Type</button>
          </div>
          <div id="draw-panel">
            <canvas id="sig-canvas" width="360" height="140" class="w-full rounded-lg border border-[var(--border-color)] bg-white cursor-crosshair"></canvas>
            <button type="button" id="clear-sig" class="btn-secondary text-xs px-3 py-1.5 mt-2">Clear</button>
          </div>
          <div id="type-panel" class="hidden">
            <input id="sig-text" type="text" placeholder="Type your name" class="w-full text-2xl italic rounded-lg border border-[var(--border-color)] bg-white px-3 py-4 outline-none focus:ring-2 focus:ring-indigo-400" style="font-family: 'Brush Script MT', cursive;" />
          </div>
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Page to sign</label>
          <select id="sig-page" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 mb-4"></select>
          <label class="text-sm font-medium block mb-1">Position</label>
          <div class="grid grid-cols-3 gap-2">
            ${['top-left', 'top-center', 'top-right', 'middle-left', 'middle-center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']
              .map(pos => `<button type="button" data-pos="${pos}" class="sig-pos-btn btn-secondary text-xs px-2 py-2 ${pos === 'bottom-right' ? 'ring-2 ring-indigo-400' : ''}">${pos.replace('-', ' ')}</button>`).join('')}
          </div>
        </div>
      </div>
    `;

    const pageSelect = document.getElementById('sig-page');
    for (let i = 0; i < totalPages; i++) {
      const opt = document.createElement('option');
      opt.value = i; opt.textContent = `Page ${i + 1}`;
      if (i === targetPageIndex) opt.selected = true;
      pageSelect.appendChild(opt);
    }
    pageSelect.addEventListener('change', async () => {
      targetPageIndex = parseInt(pageSelect.value, 10);
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      await renderPagePreview(pdf, targetPageIndex);
    });

    document.querySelectorAll('.sign-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sign-mode-btn').forEach(b => b.classList.remove('ring-2', 'ring-indigo-400'));
        btn.classList.add('ring-2', 'ring-indigo-400');
        document.getElementById('draw-panel').classList.toggle('hidden', btn.dataset.mode !== 'draw');
        document.getElementById('type-panel').classList.toggle('hidden', btn.dataset.mode !== 'type');
      });
    });

    document.querySelectorAll('.sig-pos-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sig-pos-btn').forEach(b => b.classList.remove('ring-2', 'ring-indigo-400'));
        btn.classList.add('ring-2', 'ring-indigo-400');
        applyPosition(btn.dataset.pos);
      });
    });
    applyPosition('bottom-right');

    initDrawCanvas();
  }

  function applyPosition(pos) {
    const [v, h] = pos.split('-');
    sigPlacement.xPct = h === 'left' ? 0.06 : h === 'center' ? 0.375 : 0.68;
    sigPlacement.yPct = v === 'top' ? 0.06 : v === 'middle' ? 0.45 : 0.82;
  }

  function initDrawCanvas() {
    const canvas = document.getElementById('sig-canvas');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    let drawing = false, last = null;

    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      return { x: (p.clientX - rect.left) * (canvas.width / rect.width), y: (p.clientY - rect.top) * (canvas.height / rect.height) };
    }
    function start(e) { drawing = true; last = pos(e); e.preventDefault(); }
    function move(e) {
      if (!drawing) return;
      const p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; e.preventDefault();
    }
    function end() { drawing = false; }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    document.getElementById('clear-sig').addEventListener('click', () => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
  }

  async function renderPagePreview(pdf, pageIndex) {
    const page = await pdf.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale: 1.1 });
    pdfPageSize = { width: page.getViewport({ scale: 1 }).width, height: page.getViewport({ scale: 1 }).height };
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    pageCanvas = canvas;
    previewArea.innerHTML = '<div class="card p-4 flex justify-center"><div class="relative inline-block"></div></div>';
    previewArea.querySelector('.relative').appendChild(canvas);
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; pageCanvas = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    toolOptions.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  function getSignatureDataUrl() {
    const isTypeMode = !document.getElementById('type-panel').classList.contains('hidden');
    if (isTypeMode) {
      const text = document.getElementById('sig-text').value.trim();
      if (!text) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 500; canvas.height = 160;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#1e1b4b';
      ctx.font = "italic 56px 'Brush Script MT', cursive";
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 20, 90);
      return canvas.toDataURL('image/png');
    }
    const canvas = document.getElementById('sig-canvas');
    // Check if canvas has any non-white pixel
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let hasInk = false;
    for (let i = 0; i < data.length; i += 4) { if (data[i] !== 255 || data[i + 1] !== 255 || data[i + 2] !== 255) { hasInk = true; break; } }
    if (!hasInk) return null;
    return canvas.toDataURL('image/png');
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    const dataUrl = getSignatureDataUrl();
    if (!dataUrl) { showError('Draw or type a signature first.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 25);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const pngBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
      const pngImage = await doc.embedPng(pngBytes);

      const page = doc.getPages()[targetPageIndex];
      const { width: pw, height: ph } = page.getSize();
      const sigWidth = pw * sigPlacement.widthPct;
      const sigHeight = sigWidth * (pngImage.height / pngImage.width);
      const x = pw * sigPlacement.xPct;
      const y = ph * (1 - sigPlacement.yPct) - sigHeight / 2;

      page.drawImage(pngImage, { x, y, width: sigWidth, height: sigHeight });
      window.PDFUtils.setProgress(progressFill, 75);

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-signed.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Signature applied!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
