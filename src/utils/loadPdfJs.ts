// src/utils/loadPdfJs.ts


export async function loadPdfJs() {
  if (typeof window === "undefined") return null;

  try {
    const pdfjs = await import("pdfjs-dist");
    await import("pdfjs-dist/build/pdf.worker.min.mjs");

    pdfjs.GlobalWorkerOptions.workerSrc =
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

    return pdfjs;
  } catch (error) {
    console.error("Failed to load PDF.js:", error);
    return null;
  }
}
