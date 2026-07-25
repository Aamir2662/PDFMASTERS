/*!
 * PDFMaster Pro — tools/redact.js
 * Permanently blacks out a selected rectangle on a page. Unlike a
 * simple "draw a black box over the text" approach — which leaves
 * the original text underneath, still copy-pasteable/searchable —
 * this tool rasterizes the affected page to an image FIRST, then
 * draws the black box on top of the flattened image. Once
 * flattened, there is no underlying text layer left to extract.
 * This is a genuinely secure redaction method for a browser-only
 * tool, at the cost of that page becoming a static image (no
 * longer selectable/searchable text).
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
  let boxes = []; // { xPct, yPct, wPct, hPct } relative to rendered canvas
  let renderCanvas = null;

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
      boxes = [];

      toolOptions.classList.remove('hidden');
      toolOptions.innerHTML = `
        <div class="flex items-center gap-3 flex-wrap">
          <label class="text-sm font-medium">Page</label>
          <select id="redact-page" class="text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2"></select>
          <button type="button" id="clear-boxes" class="btn-secondary text-xs px-3 py-1.5">Clear boxes on this page</button>
          <span class="text-xs text-muted">Drag on the page below to mark an area to black out. This page will become a flattened image — the text underneath is gone, not just covered.</span>
        </div>
      `;
      const pageSelect = document.getElementById('redact-page');
      for (let i = 0; i < totalPages; i++) {
        const opt = document.createElement('option');
        opt.value = i; opt.textContent = `Page ${i + 1}`;
        pageSelect.appendChild(opt);
      }
      pageSelect.addEventListener('change', async () => {
        targetPageIndex = parseInt(pageSelect.value, 10);
        await renderPageForRedaction(pdf, targetPageIndex);
      });
      document.getElementById('clear-boxes').addEventListener('click', () => {
        boxes = boxes.filter(b => b.pageIndex !== targetPageIndex);
        redrawOverlay();
      });

      await renderPageForRedaction(pdf, targetPageIndex);
    } catch (e) {
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  async function renderPageForRedaction(pdf, pageIndex) {
    const page = await pdf.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale: 1.3 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    renderCanvas = canvas;

    previewArea.innerHTML = '<div class="card p-4 flex justify-center"><div id="redact-wrap" class="relative inline-block" style="cursor:crosshair;"></div></div>';
    const wrap = document.getElementById('redact-wrap');
    wrap.appendChild(canvas);

    let dragBox = null, startX = 0, startY = 0;
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      startX = (e.clientX - rect.left) / rect.width;
      startY = (e.clientY - rect.top) / rect.height;
      dragBox = document.createElement('div');
      dragBox.style.position = 'absolute';
      dragBox.style.background = 'rgba(0,0,0,0.75)';
      dragBox.style.border = '1px solid #000';
      wrap.appendChild(dragBox);
    });
    canvas.addEventListener('mousemove', (e) => {
      if (!dragBox) return;
      const rect = canvas.getBoundingClientRect();
      const curX = (e.clientX - rect.left) / rect.width;
      const curY = (e.clientY - rect.top) / rect.height;
      const x = Math.min(startX, curX) * rect.width, y = Math.min(startY, curY) * rect.height;
      const w = Math.abs(curX - startX) * rect.width, h = Math.abs(curY - startY) * rect.height;
      dragBox.style.left = x + 'px'; dragBox.style.top = y + 'px';
      dragBox.style.width = w + 'px'; dragBox.style.height = h + 'px';
    });
    window.addEventListener('mouseup', (e) => {
      if (!dragBox) return;
      const rect = canvas.getBoundingClientRect();
      const curX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const curY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const xPct = Math.min(startX, curX), yPct = Math.min(startY, curY);
      const wPct = Math.abs(curX - startX), hPct = Math.abs(curY - startY);
      if (wPct > 0.01 && hPct > 0.01) boxes.push({ pageIndex: targetPageIndex, xPct, yPct, wPct, hPct });
      dragBox = null;
      redrawOverlay();
    });

    redrawOverlay();
  }

  function redrawOverlay() {
    const wrap = document.getElementById('redact-wrap');
    if (!wrap) return;
    wrap.querySelectorAll('.redact-box').forEach(el => el.remove());
    boxes.filter(b => b.pageIndex === targetPageIndex).forEach((b) => {
      const el = document.createElement('div');
      el.className = 'redact-box';
      el.style.position = 'absolute';
      el.style.left = (b.xPct * renderCanvas.width) + 'px';
      el.style.top = (b.yPct * renderCanvas.height) + 'px';
      el.style.width = (b.wPct * renderCanvas.width) + 'px';
      el.style.height = (b.hPct * renderCanvas.height) + 'px';
      el.style.background = 'rgba(0,0,0,0.75)';
      el.style.border = '1px solid #000';
      wrap.appendChild(el);
    });
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; boxes = []; renderCanvas = null;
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
    if (!boxes.length) { showError('Drag on the page to mark at least one area to redact.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const fileBuffer = await currentFile.arrayBuffer();
      // Use fully independent copies for PDF.js and pdf-lib — PDF.js can
      // transfer/detach a typed array's underlying buffer when it's handed
      // to getDocument(), which would silently break a second reader
      // trying to use the same bytes afterwards.
      const pdfjsBytes = new Uint8Array(fileBuffer.slice(0));
      const pdfLibBytes = new Uint8Array(fileBuffer.slice(0));

      const pdf = await pdfjsLib.getDocument({ data: pdfjsBytes }).promise;
      const outDoc = await PDFLib.PDFDocument.create();
      const srcDoc = await PDFLib.PDFDocument.load(pdfLibBytes, { ignoreEncryption: true });

      const redactedPageIndices = new Set(boxes.map(b => b.pageIndex));

      for (let i = 0; i < pdf.numPages; i++) {
        if (redactedPageIndices.has(i)) {
          // Rasterize this page at high resolution, draw black boxes, embed as image.
          const page = await pdf.getPage(i + 1);
          const viewport = page.getViewport({ scale: 2.5 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;

          ctx.fillStyle = '#000';
          boxes.filter(b => b.pageIndex === i).forEach((b) => {
            ctx.fillRect(b.xPct * canvas.width, b.yPct * canvas.height, b.wPct * canvas.width, b.hPct * canvas.height);
          });

          const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
          const jpegBytes = Uint8Array.from(atob(jpegDataUrl.split(',')[1]), c => c.charCodeAt(0));
          const jpgImage = await outDoc.embedJpg(jpegBytes);
          const outPage = outDoc.addPage([viewport.width / 2.5, viewport.height / 2.5]);
          outPage.drawImage(jpgImage, { x: 0, y: 0, width: viewport.width / 2.5, height: viewport.height / 2.5 });
        } else {
          // Untouched pages are copied as real, unmodified vector/text content.
          const [copiedPage] = await outDoc.copyPages(srcDoc, [i]);
          outDoc.addPage(copiedPage);
        }
        window.PDFUtils.setProgress(progressFill, 10 + Math.round(((i + 1) / pdf.numPages) * 80));
      }

      const outBytes = await outDoc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-redacted.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Redactions applied!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
