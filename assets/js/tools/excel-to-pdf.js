/*!
 * PDFMaster Pro — tools/excel-to-pdf.js
 * Converts a spreadsheet (XLSX/XLS/CSV) into a PDF by reading it
 * with SheetJS (a well-established client-side spreadsheet library)
 * and drawing each sheet as a paginated table with pdf-lib.
 *
 * Honest scope: cell values and basic table layout are preserved;
 * charts, images, cell colors/formatting, and multi-sheet workbooks
 * beyond the first sheet are not.
 */
(function () {
  'use strict';
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const uploadStage = document.getElementById('upload-stage');
  const workspace = document.getElementById('workspace');
  const fileInfo = document.getElementById('file-info');
  const previewArea = document.getElementById('preview-area');
  const processBtn = document.getElementById('process-btn');
  const downloadBtn = document.getElementById('download-btn');
  const errorBox = document.getElementById('error-box');
  const progressWrap = document.getElementById('progress-wrap');
  const progressFill = document.getElementById('progress-fill');

  let currentFile = null;

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  function handleFiles(fileList) {
    clearError();
    const file = fileList[0];
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { showError('Please upload an .xlsx, .xls, or .csv file.'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Converts the first sheet into a paginated table. Charts, images, and cell formatting are not preserved.</div>`;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.xlsx,.xls,.csv', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null;
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 15);
    processBtn.disabled = true;
    try {
      const arrayBuffer = await currentFile.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      window.PDFUtils.setProgress(progressFill, 35);

      if (!rows.length) { showError('This spreadsheet appears to be empty.'); return; }

      const colCount = Math.max(...rows.map(r => r.length));
      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const boldFont = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);

      const pageWidth = 792, pageHeight = 612; // landscape Letter — friendlier for wide tables
      const margin = 36;
      const usableWidth = pageWidth - margin * 2;
      const colWidth = Math.min(140, usableWidth / Math.max(colCount, 1));
      const rowHeight = 20, fontSize = 9;

      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      function drawRow(cells, isHeader) {
        if (y < margin + rowHeight) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        cells.forEach((cell, c) => {
          const x = margin + c * colWidth;
          let text = String(cell === null || cell === undefined ? '' : cell);
          const maxChars = Math.floor(colWidth / (fontSize * 0.55));
          if (text.length > maxChars) text = text.slice(0, maxChars - 1) + '…';
          page.drawText(text, { x: x + 4, y: y - 14, size: fontSize, font: isHeader ? boldFont : font, color: PDFLib.rgb(0.1, 0.1, 0.12) });
        });
        page.drawLine({ start: { x: margin, y: y - rowHeight }, end: { x: margin + colCount * colWidth, y: y - rowHeight }, thickness: 0.5, color: PDFLib.rgb(0.85, 0.85, 0.87) });
        y -= rowHeight;
      }

      rows.forEach((row, i) => {
        drawRow(row, i === 0);
        window.PDFUtils.setProgress(progressFill, 35 + Math.round(((i + 1) / rows.length) * 55));
      });

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.(xlsx|xls|csv)$/i, '') + '.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Converted to PDF!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
