/*!
 * PDFMaster Pro — main.js
 * Shared site behavior: theme toggling, header/footer partial
 * injection, mobile navigation, mega menu, toast notifications,
 * and a small reusable Dropzone helper used by every tool page.
 * No external dependencies required for this file.
 */
(function () {
  'use strict';

  /* ============================================================
     1. THEME (Light / Dark) — persisted in localStorage
     ============================================================ */
  const Theme = {
    key: 'pdfmaster-theme',
    init() {
      const saved = localStorage.getItem(this.key);
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = saved ? saved === 'dark' : prefersDark;
      document.documentElement.classList.toggle('dark', isDark);
      this.reflectToggles(isDark);
    },
    toggle() {
      const isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem(this.key, isDark ? 'dark' : 'light');
      this.reflectToggles(isDark);
    },
    reflectToggles(isDark) {
      document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(isDark));
      });
    }
  };
  Theme.init();

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (btn) Theme.toggle();
  });

  /* ============================================================
     2. PARTIALS — inject shared header & footer
     Pages set <body data-base="../"> (or "" at site root) so
     partials & links resolve correctly regardless of depth.
     ============================================================ */
  async function loadPartials() {
    const base = document.body.getAttribute('data-base') || '';
    const headerMount = document.getElementById('site-header');
    const footerMount = document.getElementById('site-footer');
    try {
      if (headerMount) {
        const res = await fetch(base + 'partials/header.html');
        let html = await res.text();
        html = html.replace(/{{base}}/g, base);
        headerMount.innerHTML = html;
        markActiveNav();
        initNavBehavior();
      }
    } catch (err) { console.warn('Header partial failed to load', err); }
    try {
      if (footerMount) {
        const res = await fetch(base + 'partials/footer.html');
        let html = await res.text();
        html = html.replace(/{{base}}/g, base);
        footerMount.innerHTML = html;
        const yearEl = footerMount.querySelector('[data-year]');
        if (yearEl) yearEl.textContent = new Date().getFullYear();
      }
    } catch (err) { console.warn('Footer partial failed to load', err); }
    window.dispatchEvent(new Event('pdfmaster-partials-loaded'));
  }

  function markActiveNav() {
    const path = window.location.pathname.replace(/\/index\.html$/, '/');
    document.querySelectorAll('#site-header [data-nav-link]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (href && path.endsWith(href.replace(/^\.\.\//, '/').replace(/^\.\//, ''))) {
        a.classList.add('text-indigo-500', 'font-semibold');
      }
    });
  }

  function initNavBehavior() {
    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobilePanel = document.getElementById('mobile-menu-panel');
    if (mobileBtn && mobilePanel) {
      mobileBtn.addEventListener('click', () => {
        const isOpen = mobilePanel.classList.toggle('open');
        mobilePanel.classList.toggle('hidden', !isOpen);
        mobileBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }

    // Mega menu (Tools dropdown)
    const megaTrigger = document.getElementById('mega-menu-trigger');
    const megaMenu = document.getElementById('mega-menu');
    if (megaTrigger && megaMenu) {
      let hideTimer;
      const open = () => { clearTimeout(hideTimer); megaMenu.classList.add('open'); megaTrigger.setAttribute('aria-expanded', 'true'); };
      const close = () => { hideTimer = setTimeout(() => { megaMenu.classList.remove('open'); megaTrigger.setAttribute('aria-expanded', 'false'); }, 150); };
      megaTrigger.addEventListener('mouseenter', open);
      megaTrigger.addEventListener('focus', open);
      megaTrigger.addEventListener('mouseleave', close);
      megaMenu.addEventListener('mouseenter', () => clearTimeout(hideTimer));
      megaMenu.addEventListener('mouseleave', close);
      megaTrigger.addEventListener('click', (e) => {
        e.preventDefault();
        megaMenu.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!megaTrigger.contains(e.target) && !megaMenu.contains(e.target)) {
          megaMenu.classList.remove('open');
        }
      });
    }

    // Sticky nav shadow on scroll
    const header = document.getElementById('main-nav');
    if (header) {
      window.addEventListener('scroll', () => {
        header.classList.toggle('shadow-lg', window.scrollY > 8);
      }, { passive: true });
    }

    // Search bar (client-side filter over a static tool index)
    const searchInput = document.getElementById('site-search-input');
    const searchResults = document.getElementById('site-search-results');
    if (searchInput && searchResults && window.PDF_TOOLS_INDEX) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        searchResults.innerHTML = '';
        if (!q) { searchResults.classList.add('hidden'); return; }
        const base = document.body.getAttribute('data-base') || '';
        const matches = window.PDF_TOOLS_INDEX.filter((t) =>
          t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)
        ).slice(0, 8);
        if (!matches.length) {
          searchResults.innerHTML = '<div class="p-3 text-sm text-muted">No tools found.</div>';
        } else {
          matches.forEach((t) => {
            const a = document.createElement('a');
            a.href = base + t.href;
            a.className = 'block px-4 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 rounded-lg';
            a.textContent = t.name;
            searchResults.appendChild(a);
          });
        }
        searchResults.classList.remove('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
          searchResults.classList.add('hidden');
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', loadPartials);

  /* ============================================================
     2b. SERVICE WORKER — enables offline / installable (PWA) support
     ============================================================ */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      const base = document.body.getAttribute('data-base') || '';
      navigator.serviceWorker.register(base + 'sw.js').catch(() => {
        /* Offline support is a progressive enhancement — safe to ignore failures. */
      });
    });
  }

  /* ============================================================
     3. TOASTS
     ============================================================ */
  function ensureToastRegion() {
    let region = document.getElementById('toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    return region;
  }

  const ICONS = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
    warning: '⚠'
  };

  window.showToast = function showToast(message, type = 'info', duration = 4200) {
    const region = ensureToastRegion();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span aria-hidden="true">${ICONS[type] || ICONS.info}</span><span>${message}</span>`;
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity .25s ease, transform .25s ease';
      setTimeout(() => el.remove(), 260);
    }, duration);
  };

  /* ============================================================
     4. DROPZONE — reusable drag & drop + file-picker helper
     Usage:
       PDFDropzone.init({
         zoneEl, inputEl, accept: '.pdf', multiple: true,
         onFiles: (fileList) => { ... }
       });
     ============================================================ */
  window.PDFDropzone = {
    init({ zoneEl, inputEl, onFiles, accept, multiple }) {
      if (!zoneEl || !inputEl) return;
      if (accept) inputEl.setAttribute('accept', accept);
      if (multiple) inputEl.setAttribute('multiple', 'multiple');

      const openPicker = () => inputEl.click();
      zoneEl.addEventListener('click', openPicker);
      zoneEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); }
      });

      ['dragenter', 'dragover'].forEach((evt) => {
        zoneEl.addEventListener(evt, (e) => {
          e.preventDefault(); e.stopPropagation();
          zoneEl.classList.add('drag-active');
        });
      });
      ['dragleave', 'drop'].forEach((evt) => {
        zoneEl.addEventListener(evt, (e) => {
          e.preventDefault(); e.stopPropagation();
          zoneEl.classList.remove('drag-active');
        });
      });
      zoneEl.addEventListener('drop', (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (files && files.length) onFiles(files);
      });
      inputEl.addEventListener('change', () => {
        if (inputEl.files && inputEl.files.length) onFiles(inputEl.files);
        inputEl.value = ''; // allow re-selecting the same file
      });
    }
  };

  /* ============================================================
     5. Small utilities shared by tool pages
     ============================================================ */
  window.PDFUtils = {
    formatBytes(bytes) {
      if (!bytes) return '0 B';
      const units = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
    },
    downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
    setProgress(fillEl, percent) {
      if (fillEl) fillEl.style.width = Math.max(0, Math.min(100, percent)) + '%';
    },
    isPDF(file) {
      return file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
    }
  };
})();
