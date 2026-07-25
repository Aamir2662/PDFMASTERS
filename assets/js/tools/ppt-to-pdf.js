/*!
 * PDFMaster Pro — tools/ppt-to-pdf.js
 * Converts a .pptx presentation to PDF by unzipping it (a .pptx is
 * a ZIP of XML files) with JSZip and extracting each slide's text
 * runs directly from its XML — no server-side conversion involved.
 *
 * Honest scope: this is a text-content conversion, one PDF page per
 * slide with the slide's text laid out top-to-bottom. Original
 * slide design, images, colors, and precise text positioning are
 * not reproduced.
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
    if (!/\.pptx$/i.test(file.name)) { showError('Please upload a .pptx file (older .ppt files are not supported by browser-only conversion).'); return; }
    currentFile = file;
    uploadStage.classList.add('hidden');
    workspace.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    fileInfo.textContent = `${file.name} · ${window.PDFUtils.formatBytes(file.size)}`;
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">Converts each slide's text into one PDF page. Slide design, images, and precise layout are not preserved.</div>`;
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pptx', multiple: false, onFiles: handleFiles });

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

  function xmlUnescape(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }

  /** Extracts every <a:t>...</a:t> text run from a slide's raw XML, in document order. */
  function extractSlideTextLines(slideXml) {
    // Each <a:p>...</a:p> is one paragraph/bullet; join the <a:t> runs within it.
    const paragraphs = [];
    const pRegex = /<a:p>([\s\S]*?)<\/a:p>/g;
    let pMatch;
    while ((pMatch = pRegex.exec(slideXml)) !== null) {
      const tRegex = /<a:t>([\s\S]*?)<\/a:t>/g;
      let tMatch, line = '';
      while ((tMatch = tRegex.exec(pMatch[1])) !== null) line += xmlUnescape(tMatch[1]);
      if (line.trim()) paragraphs.push(line.trim());
    }
    return paragraphs;
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      const arrayBuffer = await currentFile.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);

      const slideFiles = Object.keys(zip.files)
        .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort((a, b) => {
          const na = parseInt(a.match(/slide(\d+)\.xml/)[1], 10);
          const nb = parseInt(b.match(/slide(\d+)\.xml/)[1], 10);
          return na - nb;
        });

      if (!slideFiles.length) { showError('No slides were found — this may not be a valid .pptx file.'); return; }

      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const boldFont = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const pageWidth = 792, pageHeight = 612, margin = 50; // landscape, matches slide proportions

      for (let i = 0; i < slideFiles.length; i++) {
        const xml = await zip.files[slideFiles[i]].async('string');
        const lines = extractSlideTextLines(xml);
        const page = doc.addPage([pageWidth, pageHeight]);
        let y = pageHeight - margin;

        lines.forEach((line, idx) => {
          const isTitle = idx === 0;
          const size = isTitle ? 24 : 15;
          const useFont = isTitle ? boldFont : font;
          const maxWidth = pageWidth - margin * 2;
          const words = line.split(' ');
          let wrapped = '';
          const wrappedLines = [];
          words.forEach((w) => {
            const test = wrapped ? wrapped + ' ' + w : w;
            if (useFont.widthOfTextAtSize(test, size) > maxWidth && wrapped) { wrappedLines.push(wrapped); wrapped = w; }
            else wrapped = test;
          });
          if (wrapped) wrappedLines.push(wrapped);
          wrappedLines.forEach((wl) => {
            if (y < margin) return;
            page.drawText(wl, { x: margin, y, size, font: useFont, color: PDFLib.rgb(0.1, 0.1, 0.12) });
            y -= size * 1.4;
          });
          y -= 6;
        });

        page.drawText(`Slide ${i + 1} of ${slideFiles.length}`, { x: pageWidth - margin - 90, y: margin - 30, size: 9, font, color: PDFLib.rgb(0.6, 0.6, 0.65) });
        window.PDFUtils.setProgress(progressFill, 10 + Math.round(((i + 1) / slideFiles.length) * 80));
      }

      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pptx$/i, '') + '.pdf';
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
