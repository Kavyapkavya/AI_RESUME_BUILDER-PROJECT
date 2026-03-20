export async function loadPdfJs() {
  try {
    // ✅ Use the legacy build (browser-safe, no 'canvas' needed)
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');

    // ✅ Use worker from CDN to avoid local bundling issues
    pdfjs.GlobalWorkerOptions.workerSrc =
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

    return pdfjs;
  } catch (error) {
    console.error('❌ Failed to load PDF.js:', error);
    return null;
  }
}
