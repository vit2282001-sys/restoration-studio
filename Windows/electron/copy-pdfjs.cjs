const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, 'node_modules', 'pdfjs-dist');
const target = path.resolve(__dirname, '..', '..', 'Resources', 'vendor');
fs.mkdirSync(target, { recursive: true });
for (const file of ['build/pdf.mjs', 'build/pdf.worker.mjs', 'LICENSE']) {
  const from = path.join(source, file);
  if (!fs.existsSync(from)) throw new Error(`PDF.js build file not found: ${from}`);
  fs.copyFileSync(from, path.join(target, path.basename(file)));
}
for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
  const from = path.join(source, dir);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(target, dir), { recursive: true });
}
console.log('PDF.js runtime, worker and auxiliary assets copied to Resources/vendor');
