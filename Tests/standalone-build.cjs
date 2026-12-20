const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),file=path.join(root,"Restoration-Reference-2.5.0-Windows.html");
assert.ok(fs.existsSync(file),"generated standalone Windows HTML exists");
const html=fs.readFileSync(file,"utf8");
for(const token of ["window.StudioPdfLibrary","window.StudioMaterialUI","STUDIO_OPEN_PDF_CATALOG","material-card","pdfViewer","CC BY 4.0","Resources/open-pdfs/","Пигменты","Исторические технологии"])assert.ok(html.includes(token),token+" is synchronized into standalone HTML");
assert.ok(!fs.existsSync(path.join(root,"Restoration-Reference-2.4.4-Windows.html")),"stale 2.4.4 standalone is not offered beside current release");
const pack=fs.readFileSync(path.join(root,"QA/pack.py"),"utf8");assert.match(pack,/Restoration-Reference-2\.5\.0-Windows\.html/);assert.match(pack,/Resources\/open-pdfs/);
console.log("Windows standalone source synchronization and bundled PDFs passed");
