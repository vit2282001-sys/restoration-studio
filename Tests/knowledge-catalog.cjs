const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=path.resolve(__dirname,"../Resources");
const catalog=vm.runInNewContext(fs.readFileSync(path.join(root,"catalog.js"),"utf8")+";catalog");
const taxonomy=JSON.parse(fs.readFileSync(path.join(root,"conservation-taxonomy.json"),"utf8"));
const list=JSON.parse(fs.readFileSync(path.join(root,"russian-conservation-reading-list.json"),"utf8"));
const ids=new Set(taxonomy.categories.map(x=>x.id));
assert.equal(ids.size,taxonomy.categories.length);
assert.ok(ids.has("oil")&&ids.has("tempera")&&ids.has("metal")&&ids.has("paper")&&ids.has("sculpture"));
assert.ok(list.length>=40);
for(const item of list){
 assert.ok(item.title&&item.url&&item.abstract);
 assert.ok(item.categories.every(x=>ids.has(x)),item.title);
 assert.ok(["linked_not_bundled","publisher_download_available","not_applicable_institutional_directory","publisher_pdf_download","publisher_page_link","official_document_or_institution_page","official_pdf_or_publisher_page"].includes(item.full_text_status));
}
for(const [lang,title,author,source,url,type,abstract,tags] of catalog.slice(-49)){
 assert.ok(["ru","en"].includes(lang)&&title&&source&&/^https:/.test(url));
 assert.ok(["article","volume","material","index","poster","book"].includes(type));
 assert.ok(abstract||tags);
}
const ref=fs.readFileSync(path.join(root,"reference.js"),"utf8");
assert.match(fs.readFileSync(path.join(root,"research-store.js"),"utf8"),/indexedDB\.open\("studio-reference-texts",2\)/);
assert.match(fs.readFileSync(path.join(root,"research-store.js"),"utf8"),/createObjectStore\("pdfs"/);
assert.match(ref,/async function importPdfFile/);
assert.match(ref,/function pdfBackupDownload/);
assert.match(ref,/function pdfManifestRestore/);
assert.match(ref,/function zipPack/);
assert.match(ref,/function zipUnpack/);
const html=fs.readFileSync(path.join(root,"reference.html"),"utf8");
for(const id of ["pdfs","pdfTools","pdfImport","pdfManifest","pdfRestore"])assert.ok(html.includes('id="'+id+'"'));
console.log("Knowledge catalogue, taxonomy and PDF library tests passed");

const materialsSource=fs.readFileSync(path.join(root,"materials-reference.js"),"utf8");
const materialsContext={};materialsContext.window=materialsContext;vm.runInNewContext(materialsSource,materialsContext);const materials=materialsContext.studioMaterials;
assert.ok(materials.records.length>=65);
assert.ok(materials.sources.cameo&&materials.sources.nap&&materials.sources.wood);
for(const item of materials.records){
 assert.ok(item.id&&item.name&&item.group&&item.formula&&item.period&&item.dating&&item.methods&&item.limits,item.name);
 assert.ok(materials.sources[item.source],item.name+" source");
 assert.ok(Number.isFinite(item.dateOrder)||item.dateOrder===null&&item.period.length>0);
}
assert.ok(materials.records.some(x=>x.name.includes("Свинцовые белила")));
assert.ok(materials.records.some(x=>x.name.includes("Гипсовый левкас")));
assert.ok(materials.records.some(x=>x.name.includes("Льняной холст")));
assert.ok(materials.records.some(x=>x.name.includes("Дубовая доска")));
assert.match(ref,/function renderMaterials\(/);
assert.match(ref,/StudioMaterialImport\?\.classify\(p\.title\)/);
assert.match(ref,/StudioMaterialImport\?\.pageCount\(results\.length,perPage\)/);
assert.match(ref,/activeDownload\.stop\)return null/);
assert.match(ref,/setTimeout\(\(\)=>controller\.abort\(\),25000\)/);
assert.match(ref,/saved\.has\(key\)\|\|allPapers\(\)\.some/);
assert.match(ref,/node\("h2",r\.name\)/);
assert.match(ref,/textPages/);
assert.match(ref,/indexPDF/);
assert.ok(html.includes('id="materials"'));
assert.ok(html.includes('materials-reference.js'));
console.log("Material reference, chronology and PDF full-text integration tests passed");
