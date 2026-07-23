/*!
 * PDFMaster Pro — tools/watermark.js
 * Stamps a customizable text watermark across every page.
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
      <h2 class="font-semibold mb-4">Watermark settings</h2>
      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="text-sm font-medium block mb-1">Text</label>
          <input id="wm-text" type="text" value="CONFIDENTIAL" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Color</label>
          <input id="wm-color" type="color" value="#6366f1" class="w-full h-10 rounded-lg border border-[var(--border-color)] bg-transparent" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Font size (<span id="wm-size-val">48</span>px)</label>
          <input id="wm-size" type="range" min="12" max="120" value="48" class="w-full" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Opacity (<span id="wm-opacity-val">30</span>%)</label>
          <input id="wm-opacity" type="range" min="5" max="100" value="30" class="w-full" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Rotation (<span id="wm-rotate-val">45</span>°)</label>
          <input id="wm-rotate" type="range" min="0" max="360" value="45" class="w-full" />
        </div>
        <div>
          <label class="text-sm font-medium block mb-1">Position</label>
          <select id="wm-position" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="center" selected>Center</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
        </div>
      </div>
    `;
    document.getElementById('wm-size').addEventListener('input', (e) => document.getElementById('wm-size-val').textContent = e.target.value);
    document.getElementById('wm-opacity').addEventListener('input', (e) => document.getElementById('wm-opacity-val').textContent = e.target.value);
    document.getElementById('wm-rotate').addEventListener('input', (e) => document.getElementById('wm-rotate-val').textContent = e.target.value);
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

  function hexToRgb01(hex) {
    const m = hex.replace('#', '');
    const r = parseInt(m.substr(0, 2), 16) / 255;
    const g = parseInt(m.substr(2, 2), 16) / 255;
    const b = parseInt(m.substr(4, 2), 16) / 255;
    return { r, g, b };
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    const text = document.getElementById('wm-text').value || 'WATERMARK';
    const color = hexToRgb01(document.getElementById('wm-color').value);
    const size = parseInt(document.getElementById('wm-size').value, 10);
    const opacity = parseInt(document.getElementById('wm-opacity').value, 10) / 100;
    const rotation = parseInt(document.getElementById('wm-rotate').value, 10);
    const position = document.getElementById('wm-position').value;

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, size);
        let y;
        if (position === 'top') y = height - size * 1.5;
        else if (position === 'bottom') y = size * 1.5;
        else y = height / 2;
        page.drawText(text, {
          x: width / 2 - textWidth / 2,
          y,
          size,
          font,
          color: PDFLib.rgb(color.r, color.g, color.b),
          opacity,
          rotate: PDFLib.degrees(rotation)
        });
        window.PDFUtils.setProgress(progressFill, 20 + Math.round(((i + 1) / pages.length) * 60));
      });
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-watermarked.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Watermark added!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
