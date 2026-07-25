/*!
 * PDFMaster Pro — tools/html-to-pdf.js
 * Converts pasted HTML or plain text into a PDF by parsing basic
 * tags (headings, paragraphs, bold/italic, lists, line breaks) and
 * laying them out with pdf-lib. This is a text-content renderer,
 * not a CSS layout engine — complex styling/positioning from the
 * source HTML is not reproduced.
 */
(function () {
  'use strict';
  const input = document.getElementById('html-input');
  const processBtn = document.getElementById('process-btn');
  const downloadBtn = document.getElementById('download-btn');
  const errorBox = document.getElementById('error-box');
  const progressWrap = document.getElementById('progress-wrap');
  const progressFill = document.getElementById('progress-fill');
  const previewArea = document.getElementById('preview-area');

  function showError(msg) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); window.showToast(msg, 'error'); }
  function clearError() { errorBox.classList.add('hidden'); errorBox.textContent = ''; }

  document.getElementById('reset-btn-2').addEventListener('click', () => {
    input.value = '';
    downloadBtn.classList.add('hidden');
    previewArea.innerHTML = '';
    clearError();
  });

  function parseInput(raw) {
    const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(raw);
    const container = document.createElement('div');
    if (looksLikeHtml) {
      container.innerHTML = raw;
    } else {
      // Plain text — treat blank-line-separated chunks as paragraphs.
      raw.split(/\n{2,}/).forEach((chunk) => {
        const p = document.createElement('p');
        p.textContent = chunk;
        container.appendChild(p);
      });
    }
    const blocks = [];
    function walk(node) {
      node.childNodes.forEach((child) => {
        if (child.nodeType !== 1) return;
        const tag = child.tagName.toLowerCase();
        if (tag === 'ul' || tag === 'ol') {
          child.querySelectorAll('li').forEach((li) => {
            const text = li.textContent.replace(/\s+/g, ' ').trim();
            if (text) blocks.push({ tag: 'li', text });
          });
        } else if (['h1', 'h2', 'h3', 'h4', 'p', 'div'].includes(tag)) {
          const text = child.textContent.replace(/\s+/g, ' ').trim();
          if (text) blocks.push({ tag: tag === 'div' ? 'p' : tag, text });
        } else {
          walk(child);
        }
      });
    }
    walk(container);
    return blocks;
  }

  function wrapText(font, text, size, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    words.forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(test, size) > maxWidth && line) { lines.push(line); line = word; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  processBtn.addEventListener('click', async () => {
    clearError();
    const raw = input.value;
    if (!raw.trim()) { showError('Paste some HTML or text first.'); return; }
    const blocks = parseInput(raw);
    if (!blocks.length) { showError('Nothing readable was found in the input.'); return; }

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const doc = await PDFLib.PDFDocument.create();
      const regularFont = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const boldFont = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const pageWidth = 612, pageHeight = 792, margin = 56;
      const maxWidth = pageWidth - margin * 2;
      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      function ensureSpace(lineHeight) {
        if (y < margin + lineHeight) { page = doc.addPage([pageWidth, pageHeight]); y = pageHeight - margin; }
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
        window.PDFUtils.setProgress(progressFill, 20 + Math.round(((idx + 1) / blocks.length) * 70));
      });

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = 'document.pdf';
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
