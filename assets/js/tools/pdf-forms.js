/*!
 * PDFMaster Pro — tools/pdf-forms.js
 * Detects and fills real, existing AcroForm fields in a PDF using
 * pdf-lib's built-in form API (PDFDocument.getForm()) — genuine
 * interactive form filling, not a visual overlay.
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
  let fieldsMeta = [];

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
      const bytes = await file.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const form = doc.getForm();
      const fields = form.getFields();

      if (!fields.length) {
        toolOptions.classList.add('hidden');
        previewArea.innerHTML = `<div class="card p-5 text-sm text-muted">This PDF doesn't contain any fillable form fields. Try the <a href="edit.html" class="text-indigo-500 hover:underline">Edit PDF</a> tool to add text instead.</div>`;
        processBtn.disabled = true;
        return;
      }

      processBtn.disabled = false;
      fieldsMeta = fields.map(f => ({ name: f.getName() }));
      toolOptions.classList.remove('hidden');
      toolOptions.innerHTML = `<h2 class="font-semibold mb-4">Fill in the form (${fields.length} field${fields.length === 1 ? '' : 's'} found)</h2><div class="space-y-4" id="field-list"></div>`;
      const list = document.getElementById('field-list');

      fields.forEach((field) => {
        const name = field.getName();
        const wrap = document.createElement('div');
        if (field instanceof PDFLib.PDFCheckBox) {
          wrap.innerHTML = `<label class="flex items-center gap-2 text-sm"><input type="checkbox" data-field="${name}" data-type="checkbox" class="w-4 h-4" /> ${name}</label>`;
        } else if (field instanceof PDFLib.PDFRadioGroup) {
          const options = field.getOptions();
          wrap.innerHTML = `<div><label class="text-sm font-medium block mb-1">${name}</label>
            <select data-field="${name}" data-type="radio" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2">
              <option value="">— none —</option>
              ${options.map(o => `<option value="${o}">${o}</option>`).join('')}
            </select></div>`;
        } else if (field instanceof PDFLib.PDFDropdown) {
          const options = field.getOptions();
          wrap.innerHTML = `<div><label class="text-sm font-medium block mb-1">${name}</label>
            <select data-field="${name}" data-type="dropdown" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2">
              ${options.map(o => `<option value="${o}">${o}</option>`).join('')}
            </select></div>`;
        } else {
          wrap.innerHTML = `<div><label class="text-sm font-medium block mb-1">${name}</label>
            <input type="text" data-field="${name}" data-type="text" class="w-full text-sm rounded-lg border border-[var(--border-color)] bg-transparent px-3 py-2" /></div>`;
        }
        list.appendChild(wrap);
      });
    } catch (e) {
      console.error(e);
      showError('Could not read this PDF. It may be corrupted or password-protected.');
    }
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; fieldsMeta = [];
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
    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 20);
    processBtn.disabled = true;
    try {
      const bytes = await currentFile.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      const form = doc.getForm();

      document.querySelectorAll('[data-field]').forEach((el) => {
        const name = el.getAttribute('data-field');
        const type = el.getAttribute('data-type');
        try {
          if (type === 'checkbox') {
            const cb = form.getCheckBox(name);
            if (el.checked) cb.check(); else cb.uncheck();
          } else if (type === 'radio') {
            if (el.value) form.getRadioGroup(name).select(el.value);
          } else if (type === 'dropdown') {
            if (el.value) form.getDropdown(name).select(el.value);
          } else {
            form.getTextField(name).setText(el.value || '');
          }
        } catch (e) { console.warn('Could not set field', name, e.message); }
      });

      window.PDFUtils.setProgress(progressFill, 70);
      const outBytes = await doc.save();
      window.PDFUtils.setProgress(progressFill, 100);
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-filled.pdf';
      downloadBtn.classList.remove('hidden');
      window.showToast('Form filled!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
