/*!
 * PDFMaster Pro — tools/pdf-to-word.js
 * Extracts text from a PDF (via PDF.js) and builds a genuine,
 * valid .docx file (hand-assembled WordprocessingML inside a ZIP,
 * via JSZip) — no server-side conversion service involved.
 *
 * Honest scope: this preserves paragraph structure and reading
 * order, not the original visual layout, fonts, images, or tables.
 * For text-heavy documents (reports, letters, articles) the result
 * is a fully editable, accurate Word document; for heavily
 * design-driven PDFs (brochures, multi-column layouts) expect a
 * reflowed, text-only approximation.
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
    previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">This extracts and reflows text into an editable Word document — original layout, images, and fonts are not preserved.</div>`;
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
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function buildDocumentXml(paragraphs) {
    const body = paragraphs.map((p) => {
      if (!p.trim()) return '<w:p/>';
      return `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(p)}</w:t></w:r></w:p>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${body}
<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
</w:body>
</w:document>`;
  }

  /** Assembles a real, minimal, valid .docx file from plain-text paragraphs. */
  async function buildDocxBlob(paragraphs) {
    const zip = new JSZip();
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);
    zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);
    zip.folder('word').file('document.xml', buildDocumentXml(paragraphs));
    zip.folder('word').folder('_rels').file('document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`);
    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  /** Groups a page's text items into paragraphs using vertical gaps between lines. */
  function groupIntoParagraphs(items) {
    const lines = [];
    let currentLine = null;
    items.forEach((item) => {
      const y = Math.round(item.transform[5]);
      if (!currentLine || Math.abs(currentLine.y - y) > 2) {
        currentLine = { y, text: item.str };
        lines.push(currentLine);
      } else {
        currentLine.text += item.str;
      }
    });
    const paragraphs = [];
    let buffer = '';
    for (let i = 0; i < lines.length; i++) {
      buffer += (buffer ? ' ' : '') + lines[i].text.trim();
      const gap = i < lines.length - 1 ? Math.abs(lines[i].y - lines[i + 1].y) : 0;
      if (gap > 18 || i === lines.length - 1) { paragraphs.push(buffer); buffer = ''; }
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
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      let allParagraphs = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        allParagraphs = allParagraphs.concat(groupIntoParagraphs(textContent.items));
        if (i < pdf.numPages) allParagraphs.push(''); // blank line between pages
        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / pdf.numPages) * 70));
      }

      if (!allParagraphs.some(p => p.trim())) {
        showError('No extractable text was found in this PDF — it may be a scanned image. Try the OCR PDF tool first.');
        return;
      }

      const docxBlob = await buildDocxBlob(allParagraphs);
      window.PDFUtils.setProgress(progressFill, 100);

      downloadBtn.href = URL.createObjectURL(docxBlob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '.docx';
      downloadBtn.classList.remove('hidden');
      window.showToast('Converted to Word!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
