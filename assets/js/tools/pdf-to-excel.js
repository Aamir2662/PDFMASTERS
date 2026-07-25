/*!
 * PDFMaster Pro — tools/pdf-to-excel.js
 * Extracts text from a PDF (via PDF.js) and builds a genuine, valid
 * .xlsx spreadsheet (hand-assembled SpreadsheetML inside a ZIP, via
 * JSZip) — one row per line of text, split into columns wherever a
 * run of 2+ spaces or a tab is found (a common heuristic for
 * table-like PDF text). No server-side conversion service involved.
 *
 * Honest scope: this is a text-extraction tool, not a true table
 * detector — it works well for PDFs with clearly column-aligned
 * text (reports, invoices, simple tables) and less well for complex
 * multi-column layouts or tables with merged cells.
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
    if (!window.PDFUtils.isPDF(file)) { showError('Please upload a PDF file.'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Works best on PDFs with clear column-aligned text (tables, invoices, reports). Each line becomes a row; columns are split on wide gaps.</div>`;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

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

  function xmlEscape(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function colLetter(n) {
    let s = ''; n++;
    while (n > 0) { const rem = (n - 1) % 26; s = String.fromCharCode(65 + rem) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function buildSheetXml(rows) {
    const rowsXml = rows.map((row, r) => {
      const cells = row.map((val, c) => {
        const ref = colLetter(c) + (r + 1);
        const isNum = typeof val === 'number' || (val !== '' && val !== null && val !== undefined && !isNaN(val));
        if (isNum && val !== '') return `<c r="${ref}"><v>${val}</v></c>`;
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
      }).join('');
      return `<row r="${r + 1}">${cells}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`;
  }

  /** Assembles a real, minimal, valid .xlsx file from a 2D array of rows. */
  async function buildXlsxBlob(rows) {
    const zip = new JSZip();
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`);
    zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);
    zip.folder('xl').file('workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`);
    zip.folder('xl').folder('_rels').file('workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`);
    zip.folder('xl').folder('worksheets').file('sheet1.xml', buildSheetXml(rows));
    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  /** Splits a line of text into columns on 2+ spaces or a tab character. */
  function lineToRow(line) {
    return line.split(/\t| {2,}/).map(s => s.trim()).filter((s, i, arr) => !(s === '' && arr.length === 1));
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const rows = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        let currentY = null, currentLine = '';
        textContent.items.forEach((item) => {
          const y = Math.round(item.transform[5]);
          if (currentY === null || Math.abs(currentY - y) > 2) {
            if (currentLine.trim()) rows.push(lineToRow(currentLine));
            currentLine = item.str;
            currentY = y;
          } else {
            currentLine += '  ' + item.str; // preserve as a gap for column splitting
          }
        });
        if (currentLine.trim()) rows.push(lineToRow(currentLine));
        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / pdf.numPages) * 70));
      }

      if (!rows.length) {
        showError('No extractable text was found in this PDF — it may be a scanned image. Try the OCR PDF tool first.');
        return;
      }

      const xlsxBlob = await buildXlsxBlob(rows);
      window.PDFUtils.setProgress(progressFill, 100);
      downloadBtn.href = URL.createObjectURL(xlsxBlob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '.xlsx';
      downloadBtn.classList.remove('hidden');
      window.showToast('Converted to Excel!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
