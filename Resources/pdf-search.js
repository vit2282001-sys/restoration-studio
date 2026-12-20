// Optional PDF.js text extraction for the Windows desktop package.
try {
const pdfjsLib = await import('./vendor/pdf.mjs');
pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.mjs';
window.studioPdfText = async function(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data, cMapUrl: './vendor/cmaps/', cMapPacked: true, standardFontDataUrl: './vendor/standard_fonts/', wasmUrl: './vendor/wasm/' }).promise;
  const pages = []; let bytes = 0;
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str || '').join(' ').replace(/\s+/g, ' ').trim();
    if (text) { pages.push({ page: pageNumber, text }); bytes += text.length; }
  }
  return { pages, pageCount: pdf.numPages, indexedPages: pages.length, textBytes: bytes };
};
} catch (error) { console.info('PDF.js is not bundled in this build; use the native PDFKit bridge or import a TXT layer.', error?.message); }
