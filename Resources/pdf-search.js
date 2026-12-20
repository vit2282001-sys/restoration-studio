// Optional PDF.js text extraction for the Windows desktop package.
try {
const pdfjsLib = await import('./vendor/pdf.mjs');
pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.mjs';
window.studioPdfText = async function(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjsLib.getDocument({ data, cMapUrl: './vendor/cmaps/', cMapPacked: true, standardFontDataUrl: './vendor/standard_fonts/', wasmUrl: './vendor/wasm/' });
  try {
  const pdf = await task.promise;
  const pages = []; let preview = ""; let bytes = 0;
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    if (pageNumber === 1) {
      try {
        const viewport = page.getViewport({ scale: 320 / page.getViewport({scale:1}).height });
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(640,viewport.width); canvas.height = viewport.height;
        await page.render({ canvasContext:canvas.getContext("2d"), viewport }).promise;
        preview = canvas.toDataURL("image/jpeg",.76);
      } catch { /* Leave a neutral card when preview rendering is unsupported. */ }
    }
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str || '').join(' ').replace(/\s+/g, ' ').trim();
    if (text) { pages.push({ page: pageNumber, text }); bytes += text.length; }
  }
  return { pages, preview, pageCount: pdf.numPages, indexedPages: pages.length, textBytes: bytes };
  } finally { await task.destroy(); }
};
} catch (error) { console.info('PDF.js is not bundled in this build; use the native PDFKit bridge or import a TXT layer.', error?.message); }
