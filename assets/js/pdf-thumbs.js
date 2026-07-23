/*!
 * PDFMaster Pro — pdf-thumbs.js
 * Shared helper that renders every page of a PDF (given as bytes)
 * into small canvas thumbnails inside a container element, using
 * PDF.js. Used by Rotate, Delete Pages, Extract Pages, Rearrange,
 * Organize, and Crop tools so each one doesn't reimplement this.
 *
 * Requires pdfjsLib to already be loaded on the page.
 */
window.PDFThumbs = (function () {
  'use strict';

  function configureWorker() {
    if (window.pdfjsLib && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
  }

  /**
   * Render thumbnails for every page of `pdfBytes` into `containerEl`.
   * Each thumbnail is a `.page-thumb` div containing a canvas, a page
   * number label, and any extra controls supplied via `renderExtras`.
   *
   * Returns a Promise resolving to an array of:
   *   { pageIndex (0-based), wrapperEl, canvasEl, rotation }
   */
  async function renderThumbnails({ pdfBytes, containerEl, scale = 0.35, renderExtras }) {
    configureWorker();
    containerEl.innerHTML = '';
    const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice(0) });
    const pdf = await loadingTask.promise;
    const items = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;

      const wrapper = document.createElement('div');
      wrapper.className = 'page-thumb';
      wrapper.dataset.pageIndex = String(i - 1);
      wrapper.appendChild(canvas);

      const label = document.createElement('div');
      label.className = 'text-xs text-center py-1.5 font-medium text-muted';
      label.textContent = 'Page ' + i;
      wrapper.appendChild(label);

      containerEl.appendChild(wrapper);
      const item = { pageIndex: i - 1, wrapperEl: wrapper, canvasEl: canvas, rotation: 0 };
      items.push(item);
      if (typeof renderExtras === 'function') renderExtras(item, wrapper);
    }

    return { items, pageCount: pdf.numPages };
  }

  /** Parse a page-range string like "1-3,5,8-10" into a 0-based Set of indices. */
  function parsePageRanges(str, pageCount) {
    const set = new Set();
    if (!str || !str.trim()) return set;
    const parts = str.split(',').map(s => s.trim()).filter(Boolean);
    for (const part of parts) {
      const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        let a = parseInt(rangeMatch[1], 10), b = parseInt(rangeMatch[2], 10);
        if (a > b) [a, b] = [b, a];
        for (let n = a; n <= b; n++) if (n >= 1 && n <= pageCount) set.add(n - 1);
      } else if (/^\d+$/.test(part)) {
        const n = parseInt(part, 10);
        if (n >= 1 && n <= pageCount) set.add(n - 1);
      }
    }
    return set;
  }

  return { renderThumbnails, parsePageRanges, configureWorker };
})();
