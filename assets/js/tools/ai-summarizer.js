/*!
 * PDFMaster Pro — tools/ai-summarizer.js
 * A genuine, classic extractive summarization algorithm, entirely
 * client-side: score every sentence by the frequency of its
 * meaningful words (a simplified TF-based approach, in the same
 * family as TextRank/Luhn's algorithm), then keep the highest-
 * scoring sentences in their original order.
 *
 * This is deliberately NOT a generative AI / LLM call — a real one
 * of those requires a paid API or a backend to hold the key, which
 * this project intentionally never uses. What's here is a real,
 * working, well-established statistical technique that runs
 * entirely on-device.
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
  let fullText = '';

  const STOPWORDS = new Set('a an the and or but if then else for of in on at to from by with as is are was were be been being this that these those it its it\'s not no can may will would should could i you he she we they'.split(' '));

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
  }

  window.PDFDropzone.init({ zoneEl: dropzone, inputEl: fileInput, accept: '.pdf', multiple: false, onFiles: handleFiles });

  document.getElementById('reset-btn').addEventListener('click', resetAll);
  document.getElementById('reset-btn-2').addEventListener('click', resetAll);
  function resetAll() {
    currentFile = null; fullText = '';
    uploadStage.classList.remove('hidden');
    workspace.classList.add('hidden');
    toolOptions.classList.add('hidden');
    previewArea.innerHTML = '';
    downloadBtn.classList.add('hidden');
    clearError();
  }

  function splitSentences(text) {
    // A pragmatic sentence splitter: break on ./!/? followed by whitespace
    // and a capital letter or end of text, while tolerating common
    // abbreviations reasonably well for prose-style PDF text.
    return text
      .replace(/\s+/g, ' ')
      .match(/[^.!?]+[.!?]+(?=\s+[A-Z]|\s*$)|[^.!?]+$/g)
      ?.map(s => s.trim())
      .filter(s => s.split(' ').length >= 4) || [];
  }

  function summarize(text, sentenceCount) {
    const sentences = splitSentences(text);
    if (sentences.length <= sentenceCount) return sentences;

    // Word-frequency table (skipping stopwords and short tokens).
    const freq = {};
    sentences.forEach((s) => {
      s.toLowerCase().match(/[a-z']+/g)?.forEach((w) => {
        if (w.length > 2 && !STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
      });
    });

    // Score each sentence by its words' frequencies, normalized by length
    // (so long sentences don't win purely by accumulating more words).
    const scored = sentences.map((s, idx) => {
      const words = s.toLowerCase().match(/[a-z']+/g) || [];
      const score = words.reduce((sum, w) => sum + (freq[w] || 0), 0) / Math.max(words.length, 1);
      return { idx, s, score };
    });

    const top = scored.slice().sort((a, b) => b.score - a.score).slice(0, sentenceCount);
    top.sort((a, b) => a.idx - b.idx); // restore original reading order
    return top.map(t => t.s);
  }

  processBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    clearError();
    const lenKey = toolOptions.querySelector('input[name="sumlen"]:checked').value;
    const targetCount = { short: 5, medium: 10, long: 20 }[lenKey];

    progressWrap.classList.remove('hidden');
    window.PDFUtils.setProgress(progressFill, 15);
    processBtn.disabled = true;
    try {
      PDFThumbs.configureWorker();
      const bytes = new Uint8Array(await currentFile.arrayBuffer());
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map(it => it.str).join(' ') + ' ';
        window.PDFUtils.setProgress(progressFill, 15 + Math.round((i / pdf.numPages) * 55));
      }
      fullText = text;

      if (!text.trim() || text.trim().split(' ').length < 20) {
        showError('Not enough extractable text was found to summarize — this may be a scanned image. Try the OCR PDF tool first.');
        return;
      }

      window.PDFUtils.setProgress(progressFill, 85);
      const summarySentences = summarize(text, targetCount);
      window.PDFUtils.setProgress(progressFill, 100);

      if (!summarySentences.length) {
        showError('Could not identify distinct sentences to summarize in this document.');
        return;
      }

      const summaryText = summarySentences.join(' ');
      previewArea.innerHTML = `
        <div class="card p-5">
          <h2 class="font-semibold mb-3 text-sm">Summary (${summarySentences.length} sentence${summarySentences.length === 1 ? '' : 's'})</h2>
          <div class="text-sm leading-relaxed space-y-2">${summarySentences.map(s => `<p>${s.replace(/</g, '&lt;')}</p>`).join('')}</div>
        </div>
      `;

      const blob = new Blob([summaryText], { type: 'text/plain' });
      downloadBtn.href = URL.createObjectURL(blob);
      downloadBtn.download = currentFile.name.replace(/\.pdf$/i, '') + '-summary.txt';
      downloadBtn.classList.remove('hidden');
      window.showToast('Summary ready!', 'success');
    } catch (err) {
      console.error(err);
      showError('Something went wrong: ' + err.message);
    } finally {
      processBtn.disabled = false;
      setTimeout(() => progressWrap.classList.add('hidden'), 800);
    }
  });
})();
