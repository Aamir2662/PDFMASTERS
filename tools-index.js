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
  { id: 'preview', name: 'Preview PDF', desc: 'Quickly preview a PDF before downloading.', icon: '👁️', href: 'tools/preview.html', category: 'View' },

  { id: 'scan-to-pdf', name: 'Scan to PDF', desc: 'Capture pages with your camera and save as a PDF.', icon: '📷', href: 'tools/scan-to-pdf.html', category: 'Organize' },
  { id: 'repair', name: 'Repair PDF', desc: 'Attempt to fix a damaged or corrupted PDF.', icon: '🛠️', href: 'tools/repair.html', category: 'Optimize' },
  { id: 'ocr', name: 'OCR PDF', desc: 'Make scanned PDFs searchable and selectable.', icon: '🔍', href: 'tools/ocr.html', category: 'Optimize' },
  { id: 'word-to-pdf', name: 'Word to PDF', desc: 'Convert DOCX documents into a PDF file.', icon: '📄', href: 'tools/word-to-pdf.html', category: 'Convert' },
  { id: 'pdf-to-word', name: 'PDF to Word', desc: 'Export a PDF as an editable Word document.', icon: '📝', href: 'tools/pdf-to-word.html', category: 'Convert' },
  { id: 'excel-to-pdf', name: 'Excel to PDF', desc: 'Convert spreadsheets into a PDF file.', icon: '📊', href: 'tools/excel-to-pdf.html', category: 'Convert' },
  { id: 'pdf-to-excel', name: 'PDF to Excel', desc: 'Export tables and text from a PDF into a spreadsheet.', icon: '📈', href: 'tools/pdf-to-excel.html', category: 'Convert' },
  { id: 'ppt-to-pdf', name: 'PowerPoint to PDF', desc: 'Convert PPTX slide text into a PDF file.', icon: '🎞️', href: 'tools/ppt-to-pdf.html', category: 'Convert' },
  { id: 'pdf-to-ppt', name: 'PDF to PowerPoint', desc: 'Turn each PDF page into a PowerPoint slide.', icon: '🖥️', href: 'tools/pdf-to-ppt.html', category: 'Convert' },
  { id: 'html-to-pdf', name: 'HTML to PDF', desc: 'Convert pasted HTML or plain text into a PDF.', icon: '🌐', href: 'tools/html-to-pdf.html', category: 'Convert' },
  { id: 'pdf-to-pdfa', name: 'PDF to PDF/A', desc: 'Create a best-effort archival copy of a PDF.', icon: '🗄️', href: 'tools/pdf-to-pdfa.html', category: 'Convert' },
  { id: 'pdf-to-markdown', name: 'PDF to Markdown', desc: 'Extract PDF text as clean Markdown.', icon: '⬇️', href: 'tools/pdf-to-markdown.html', category: 'Convert' },
  { id: 'edit', name: 'Edit PDF', desc: 'Add text boxes directly onto PDF pages.', icon: '✏️', href: 'tools/edit.html', category: 'Edit' },
  { id: 'pdf-forms', name: 'PDF Forms', desc: 'Fill in fillable PDF form fields.', icon: '🧾', href: 'tools/pdf-forms.html', category: 'Edit' },
  { id: 'sign', name: 'Sign PDF', desc: 'Draw, type, or upload a signature onto a PDF.', icon: '✍️', href: 'tools/sign.html', category: 'Security' },
  { id: 'redact', name: 'Redact PDF', desc: 'Permanently black out sensitive content.', icon: '⬛', href: 'tools/redact.html', category: 'Security' },
  { id: 'compare', name: 'Compare PDF', desc: 'See the text differences between two PDFs.', icon: '🔬', href: 'tools/compare.html', category: 'Security' }
,
  { id: 'edit-metadata', name: 'Edit PDF Metadata', desc: 'Change or clear a PDF\'s title, author, subject, and keywords.', icon: '🏷️', href: 'tools/edit-metadata.html', category: 'View' },
  { id: 'add-blank-page', name: 'Add Blank Page', desc: 'Insert blank pages exactly where you need them.', icon: '➕', href: 'tools/add-blank-page.html', category: 'Edit' },
  { id: 'grayscale', name: 'Grayscale PDF', desc: 'Remove color from every page for black-and-white printing.', icon: '🎞️', href: 'tools/grayscale.html', category: 'Edit' },
  { id: 'remove-blank-pages', name: 'Remove Blank Pages', desc: 'Detect and remove near-empty pages.', icon: '🗑️', href: 'tools/remove-blank-pages.html', category: 'Organize' },
  { id: 'ai-summarizer', name: 'AI Summarizer', desc: 'Extract the key sentences of a PDF in your browser.', icon: '🧠', href: 'tools/ai-summarizer.html', category: 'Intelligence' },
  { id: 'translate', name: 'Translate PDF', desc: 'Extract a PDF\'s text and open it in Google Translate.', icon: '🌍', href: 'tools/translate.html', category: 'Intelligence' }
];
