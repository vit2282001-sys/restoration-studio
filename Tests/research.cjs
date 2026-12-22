"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=path.resolve(__dirname,"../Resources");
global.window=global;
for(const name of ["evidence","scholar","pdf-library","open-pdf-catalog","domestic","materials-reference"])require(path.join(root,name+".js"));
const E=StudioEvidence,S=StudioScholar;
const input="Икона. Темпера. Древесина. Сохранность неудовлетворительная. Обнаружен кракелюр. Киноварь и желток. Paraloid B-72, этанол, 3 %. Проведена Раман-спектроскопия. Выполнено укрепление. Планируется расчистка. Рентгенография не проводилась.";
const entities=E.extract(input);
assert.deepEqual(new Set(entities.map(e=>e.kind)),new Set(Object.keys(E.labels)));
assert(entities.every(e=>input.includes(e.fragment)));
assert.equal(entities.find(x=>x.label==="Рентгенография").status,"отрицание");
assert.deepEqual(entities.filter(e=>e.kind==="operation").map(e=>e.status),["выполнено по тексту","план"]);
assert.deepEqual(E.keywords(E.extract("РФА и ИК-спектроскопия")),["XRF","infrared spectroscopy"]);
const report=E.review("Проведена Raman-спектроскопия киновари.", STUDIO_OPEN_PDF_CATALOG);
assert.equal(report.findings[0].hit.page,17);
assert.equal(report.findings[0].hit.record.doi.toLowerCase(),"10.3390/min14060557");
for(const {hit} of report.findings){
 const original=hit.record.textPages.find(x=>x.page===hit.page);
 assert(original.text.includes(hit.quote));
 assert(hit.quote.length>25);
 assert(E.citation(hit.record).includes(hit.record.sourceUrl));
}
assert.deepEqual(E.review("XRF не проводили.",STUDIO_OPEN_PDF_CATALOG).refs,[]);
assert(E.lines(E.review("Киноварь",[{title:"Киноварь",summary:"Киноварь"}])).join(" ").includes("не найдено"));
const abstract=E.review("XRF",[{title:"XRF",abstract:"XRF",doi:"unknown",pageCount:22}]);
assert.equal(abstract.findings[0].hit.page,null);
assert.equal(abstract.findings[0].hit.type,"Аннотация");
assert(!E.lines(abstract).join("").includes("DOI"));
assert.equal(E.review("XRF",[{title:"XRF",textPages:[{text:"XRF",page:3}]}]).findings[0].hit.page,null);
assert.equal(StudioPdfLibrary.findTextHits([{text:"... ".repeat(1200)+"дальняя строка",page:9}],"дальняя")[0].page,9);
assert.equal(studioMaterials.records.length+Object.keys(studioMaterials.mergedRecords).length,114);
const archive=E.archive("sample.md","1. Исследования\n"+input+"\n10.3390/min14060557","hash","working");
assert(archive.terms.includes("Raman")&&archive.operations.length===2&&archive.references.length===1&&archive.sections.length===1);
const record=report.refs[0],primary=S.rank(record,{materials:["Пигменты"],methods:["Raman"]},["Raman"],archive.terms);
assert(primary.tags.has("recommended")&&primary.tags.has("projects")&&primary.why.some(x=>x.includes("Архив")));
assert(!S.rank(record,{personal:false,methods:["Raman"]},archive.terms,archive.terms).tags.has("projects"));
assert.equal(S.dedupe([record,{...record,title:"Other title",doi:"https://doi.org/"+record.doi.toUpperCase()}]).length,1);
const d1=S.digest({},{items:[record],status:[],ok:true},"2026-10-10");
const d2=S.digest(d1,{items:[record],status:[],ok:true},"2026-10-11");
assert.equal(d2.history.length,2);
assert.equal(d2.history[0].keys.length,0);
assert.deepEqual(S.digest(d1,{items:[record],status:[],ok:true},"2026-10-10").history[0].keys,[S.key(record)]);
assert.equal(STUDIO_DOMESTIC.length,6);
assert.deepEqual(STUDIO_DOMESTIC,JSON.parse(fs.readFileSync(path.join(root,"domestic.json"))));
const all=[...STUDIO_OPEN_PDF_CATALOG,...STUDIO_DOMESTIC];
assert.equal(new Set(all.map(x=>x.sha256)).size,28);
for(const x of all){
 assert((x.author||x.contents?.length)&&x.year&&x.language&&x.publisher&&x.keywords.length&&x.lastChecked&&x.licenseUrl);
 assert(/^https:/.test(E.source(x))&&/^https:/.test(x.publisherPdfUrl)&&/^[a-f0-9]{64}$/.test(x.sha256));
 assert(E.doi(x.doi)||x.id);
 if(x.fullTextStatus==="bundled"){
  assert.equal(fs.readFileSync(path.join(root,x.preview)).readUInt16BE(),0xffd8);
 }else assert(!x.file&&x.license==="CC BY-NC 4.0");
}
(async()=>{
 let attempts=0;
 const r=await S.request("https://test.invalid/a",x=>x.json(),{spacing:0,fetcher:async()=>{
  attempts++;return attempts===3?{ok:true,json:()=>true}:{status:attempts===1?429:503};
 }});
 assert(r&&attempts===3);
 await assert.rejects(S.request("https://test.invalid/b",x=>x,{spacing:0,timeout:5,fetcher:(_,options)=>
  new Promise((ok,fail)=>options.signal.addEventListener("abort",()=>fail(Error("timeout"))))}),/Тайм-аут/);
 const visited=[],memory=new Map();
 const cache={get:key=>memory.get(key),put:(k,v)=>memory.set(k,v)};
 const fetcher=async url=>{
  visited.push(decodeURIComponent(url));
  if(url.includes("doaj.org"))return {status:403};
  return {ok:true,json:()=>({results:[]})};
 };
 const query=[...E.extract("PRIVATE123. Проведён XRF."),{label:"PRIVATE123",fragment:"PRIVATE123"}];
 const response=await S.search(query,{fetcher,cache});
 assert(response.ok&&response.status.some(x=>x.includes("403")));
 assert.equal(visited.length,4);
 assert(visited.every(x=>!x.includes("PRIVATE")&&x.includes("XRF")));
 const again=await S.search(query,{fetcher,cache});
 assert.equal(visited.length,5);
 assert.equal(again.status.filter(x=>x.includes("кэш")).length,3);
 console.log("Evidence, provenance, metadata, archive, privacy, ranking, daily history, cache and provider failures passed");
})().catch(err=>{console.error(err);process.exitCode=1});
