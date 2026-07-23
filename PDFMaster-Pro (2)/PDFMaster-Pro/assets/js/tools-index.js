/*!
 * PDFMaster Pro — Tool Index
 * Single source of truth for every tool's name, description,
 * icon (emoji, avoids extra asset requests), href and category.
 * Used by: search bar, mega menu (rendered server-side in the
 * header partial) and the homepage tool grid.
 */
window.PDF_TOOLS_INDEX = [
  { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDFs into one document.', icon: '🧩', href: 'tools/merge.html', category: 'Organize' },
  { id: 'split', name: 'Split PDF', desc: 'Split a PDF into separate files by page range.', icon: '✂️', href: 'tools/split.html', category: 'Organize' },
  { id: 'compress', name: 'Compress PDF', desc: 'Reduce PDF file size right in your browser.', icon: '🗜️', href: 'tools/compress.html', category: 'Optimize' },
  { id: 'rotate', name: 'Rotate PDF', desc: 'Rotate one or all pages of a PDF.', icon: '🔄', href: 'tools/rotate.html', category: 'Organize' },
  { id: 'delete-pages', name: 'Delete Pages', desc: 'Remove unwanted pages from a PDF.', icon: '🗑️', href: 'tools/delete-pages.html', category: 'Organize' },
  { id: 'extract-pages', name: 'Extract Pages', desc: 'Pull out specific pages into a new PDF.', icon: '📤', href: 'tools/extract-pages.html', category: 'Organize' },
  { id: 'rearrange', name: 'Rearrange Pages', desc: 'Drag and drop to reorder PDF pages.', icon: '🔀', href: 'tools/rearrange.html', category: 'Organize' },
  { id: 'watermark', name: 'Add Watermark', desc: 'Stamp text watermarks across your PDF.', icon: '💧', href: 'tools/watermark.html', category: 'Edit' },
  { id: 'page-numbers', name: 'Add Page Numbers', desc: 'Insert page numbers in any position.', icon: '#️⃣', href: 'tools/page-numbers.html', category: 'Edit' },
  { id: 'protect', name: 'Protect PDF', desc: 'Encrypt a PDF with a password.', icon: '🔒', href: 'tools/protect.html', category: 'Security' },
  { id: 'unlock', name: 'Unlock PDF', desc: 'Remove a password you already know.', icon: '🔓', href: 'tools/unlock.html', category: 'Security' },
  { id: 'jpg-to-pdf', name: 'JPG to PDF', desc: 'Convert JPG images into a PDF file.', icon: '🖼️', href: 'tools/jpg-to-pdf.html', category: 'Convert' },
  { id: 'png-to-pdf', name: 'PNG to PDF', desc: 'Convert PNG images into a PDF file.', icon: '🖼️', href: 'tools/png-to-pdf.html', category: 'Convert' },
  { id: 'pdf-to-jpg', name: 'PDF to JPG', desc: 'Export PDF pages as JPG images.', icon: '📸', href: 'tools/pdf-to-jpg.html', category: 'Convert' },
  { id: 'reader', name: 'PDF Reader', desc: 'Read and page through a PDF in your browser.', icon: '📖', href: 'tools/reader.html', category: 'View' },
  { id: 'info', name: 'PDF Info Viewer', desc: 'Inspect metadata, page count and size.', icon: 'ℹ️', href: 'tools/info.html', category: 'View' },
  { id: 'crop', name: 'Crop PDF', desc: 'Trim margins from PDF pages.', icon: '📐', href: 'tools/crop.html', category: 'Edit' },
  { id: 'resize', name: 'Resize PDF Pages', desc: 'Change PDF page dimensions.', icon: '📏', href: 'tools/resize.html', category: 'Edit' },
  { id: 'organize', name: 'Organize PDF', desc: 'Reorder, rotate & delete pages together.', icon: '🗂️', href: 'tools/organize.html', category: 'Organize' },
  { id: 'preview', name: 'Preview PDF', desc: 'Quickly preview a PDF before downloading.', icon: '👁️', href: 'tools/preview.html', category: 'View' }
];
