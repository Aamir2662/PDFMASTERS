/*!
 * PDFMaster Pro — tools/pdf-to-pdfa.js
 * Produces a best-effort archival copy: embeds XMP metadata
 * declaring PDF/A-1b conformance and normalizes the document's
 * own metadata fields. This is NOT a certified/validated PDF/A
 * converter — true PDF/A compliance also requires embedding every
 * font and a full color-managed color space, which a general
 * browser-only tool cannot reliably guarantee for an arbitrary
 * input PDF. That limitation is disclosed in the UI.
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
    previewArea.innerHTML = `
      <div class="card p-5 text-sm text-muted">
        <strong class="text-main">Best-effort only:</strong> this embeds PDF/A metadata and normalizes document info,
        but true PDF/A compliance (full font embedding, color-managed color spaces) can't be fully guaranteed for
        an arbitrary input file without a dedicated validation engine. For legally required archival compliance,
        verify the result with a validator such as veraPDF before relying on it.
      </div>`;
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

  function buildXmp({ title, creator }) {
    const now = new Date().toISOString();
    return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
<pdfaid:part>1</pdfaid:part>
<pdfaid:conformance>B</pdfaid:conformance>
</rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${(title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</rdf:li></rdf:Alt></dc:title>
<dc:creator><rdf:Seq><rdf:li>${(creator || 'PDFMaster Pro').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</rdf:li></rdf:Seq></dc:creator>
</rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
<xmp:ModifyDate>${now}</xmp:ModifyDate>
<xmp:MetadataDate>${now}</xmp:MetadataDate>
</rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      window.PDFUtils.setProgress(progressFill, 45);

      const title = (doc.getTitle && doc.getTitle()) || currentFile.name.replace(/\.pdf$/i, '');
      doc.setProducer('PDFMaster Pro');
      doc.setCreator('PDFMaster Pro');
      if (!doc.getTitle || !doc.getTitle()) doc.setTitle(title);

      const xmp = buildXmp({ title, creator: (doc.getAuthor && doc.getAuthor()) || 'PDFMaster Pro' });
      const xmpStream = doc.context.stream(new TextEncoder().encode(xmp), {
        Type: 'Metadata',
        Subtype: 'XML'
      });
      const xmpRef = doc.context.register(xmpStream);
      doc.catalog.set(PDFLib.PDFName.of('Metadata'), xmpRef);

      window.PDFUtils.setProgress(progressFill, 75);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);

      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-pdfa.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Archival metadata added!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
