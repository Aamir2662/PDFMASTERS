/*!
 * PDFMaster Pro — tools/word-to-pdf.js
 * Converts a .docx file to PDF by extracting its text via
 * mammoth.js (a real, well-established client-side DOCX reader)
 * and laying it out as paragraphs with pdf-lib.
 *
 * Honest scope: preserves headings and paragraph structure and
 * bold/italic emphasis is read but rendered as plain text (pdf-lib's
 * built-in fonts don't support mixed bold/italic runs within a single
 * drawn line without more complex text-run splitting). Images, tables,
 * and precise visual layout from the original Word file are not
 * reproduced — this is a text-content conversion, not a pixel clone.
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
    if (!/\.docx$/i.test(file.name)) { showError('Please upload a .docx file (older .doc files are not supported by browser-only conversion).'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">This preserves text, headings, and paragraph structure. Images, tables, and exact visual layout are not carried over.</div>`;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.docx', multiple: false, onFiles: handleFiles });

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

  /** Very small HTML parser: walks mammoth's output HTML and returns
   *  [{ text, tag }] blocks (h1/h2/h3/p/li), stripping inline markup. */
  function htmlToBlocks(html) {
    const container = document.createElement('div');
    container.innerHTML = html;
    const blocks = [];
    container.childNodes.forEach((node) => {
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        node.querySelectorAll('li').forEach((li) => {
          const text = li.textContent.replace(/\s+/g, ' ').trim();
          if (text) blocks.push({ tag: 'li', text });
        });
        return;
      }
      const text = node.textContent.replace(/\s+/g, ' ').trim();
      if (!text) return;
      if (['h1', 'h2', 'h3', 'h4', 'p', 'li'].includes(tag)) {
        blocks.push({ tag, text });
      }
    });
    return blocks;
  }

  function wrapText(font, text, size, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    words.forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 15);
    processBtn.disabled = true;
    try {
      const arrayBuffer = await currentFile.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const blocks = htmlToBlocks(result.value);
      window.PDFUtils.setProgress(progressFill, 40);

      if (!blocks.length) {
        showError('No readable text was found in this document.');
        return;
      }

      const doc = await PDFLib.PDFDocument.create();
      const regularFont = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const boldFont = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);

      const pageWidth = 612, pageHeight = 792, margin = 56;
      const maxWidth = pageWidth - margin * 2;
      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      function ensureSpace(lineHeight) {
        if (y < margin + lineHeight) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
      }

      blocks.forEach((block, idx) => {
        let size = 11, font = regularFont, spacingAfter = 8, prefix = '';
        if (block.tag === 'h1') { size = 20; font = boldFont; spacingAfter = 14; }
        else if (block.tag === 'h2') { size = 16; font = boldFont; spacingAfter = 12; }
        else if (block.tag === 'h3' || block.tag === 'h4') { size = 13; font = boldFont; spacingAfter = 10; }
        else if (block.tag === 'li') { prefix = '•  '; }

        const lines = wrapText(font, prefix + block.text, size, maxWidth);
        const lineHeight = size * 1.35;
        lines.forEach((line) => {
          ensureSpace(lineHeight);
          page.drawText(line, { x: margin, y, size, font, color: PDFLib.rgb(0.1, 0.1, 0.12) });
          y -= lineHeight;
        });
        y -= spacingAfter;
        window.PDFUtils.setProgress(progressFill, 40 + Math.round(((idx + 1) / blocks.length) * 50));
      });

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.docx$/i, '') + '.pdf';
      downloadBtn.classList.remove('hidden');

      if (result.messages && result.messages.length) {
        window.showToast('Converted — some formatting (images/tables) could not be carried over.', 'info');
      } else {
        window.showToast('Converted to PDF!', 'success');
      }
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
