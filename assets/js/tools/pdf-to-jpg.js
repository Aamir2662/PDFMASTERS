/*!
 * PDFMaster Pro — tools/pdf-to-jpg.js
 * Renders every page of a PDF to a JPG image using PDF.js and
 * delivers them as a ZIP (or a single download for one page).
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

    toolOptions.classList.remove('hidden');
    toolOptions.innerHTML = `
      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="text-sm font-medium block mb-1">Image quality (<span id="q-val">90</span>%)</label>
          <input id="q-range" type="range" min="30" max="100" value="90" class="w-full" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Resolution</label>
          <select id="scale-select" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="1">Standard (1x)</option>
            <option value="2" selected>High (2x)</option>
            <option value="3">Very High (3x)</option>
          </select>
        </div>
      </div>
    `;
    document.getElementById('q-range').addEventListener('input', (e) => document.getElementById('q-val').textContent = e.target.value);
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null;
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
    const quality = parseInt(document.getElementById('q-range').value, 10) / 100;
    const scale = parseFloat(document.getElementById('scale-select').value);

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 10);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const zip = new JSZip();
      const baseName = currentFile.name.replace(/\.pdf$/i, '');
      let lastBlob = null;

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        lastBlob = blob;
        zip.file(`${baseName}-page-${i}.jpg`, blob);
        window.PDFUtils.setProgress(progressFill, 10 + Math.round((i / pdf.numPages) * 75));
      }

      if (pdf.numPages === 1 && lastBlob) {
        downloadBtn.href = URL.createObjectURL(lastBlob);
        downloadBtn.download = `${baseName}.jpg`;
        downloadBtn.textContent = '⬇ Download JPG';
      } else {
        const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
          window.PDFUtils.setProgress(progressFill, 85 + Math.round(meta.percent * 0.15));
        });
        downloadBtn.href = URL.createObjectURL(zipBlob);
        downloadBtn.download = `${baseName}-images.zip`;
        downloadBtn.textContent = '⬇ Download ZIP';
      }
      window.PDFUtils.setProgress(progressFill, 100);
      downloadBtn.classList.remove('hidden');
      window.showToast(`Converted ${pdf.numPages} page(s) to JPG!`, 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
