"use strict";
const assert=require("node:assert/strict");
global.window=global;
for (const name of ["evidence","scholar","open-pdf-catalog","domestic","local-reader","materials-reference","research-methods"])require("../Resources/"+name+".js");
const E=StudioEvidence,S=StudioScholar,db=studioMaterials;
const cases=require("./scientific-cases.json");
const actual=new Map(db.records.map(r=>[r.id,r]));
assert.equal(actual.size,109);
assert.equal(Object.keys(db.mergedRecords).length,5);
for(const [id,r] of Object.entries(db.mergedRecords)){
 assert.equal(r.original.id,id);
 assert.equal(r.previous.id,r.canonical);
 assert(actual.get(r.canonical).legacyIds.includes(id)&&!actual.has(id));
}
for(const r of db.records){
 assert(db.verificationStates.includes(r.verification));
 assert(r.bibliography.length>=1&&r.auditScope);
 for(const ref of r.bibliography)assert.match(db.sources[ref.key].url,/^https:\/\//);
 assert(!r.verification.startsWith("Рецензировано")||r.review?.specialist&&r.review.date&&r.review.reference);
}
assert.equal(STUDIO_RESEARCH_METHODS.length,29);
for(const m of STUDIO_RESEARCH_METHODS)assert(db.verificationStates.includes(m.verification)&&m.sources.length);
assert.match(actual.get("funori").latinName,/Gloiopeltis/);
assert.match(actual.get("manganese-blue").formula,/BaSO₄/);
assert.doesNotMatch(actual.get("lithopone").formula,/сополимер/);
assert.match(actual.get("bone-black").formula,/апатит/);
assert.equal(actual.get("phthalo-blue").dateOrder,1935);
const shared={sourceUrl:"https://example.org/volume",title:"Реставрация",year:2020,domestic:true,author:"Первый"};
const a={...shared,doi:"10.1234/one"},b={...shared,doi:"10.1234/two"};
const other={...shared,author:"Другой"};
assert.equal(S.dedupe([a,b,other,shared,{...shared,title:"Иное название"}]).length,5);
assert.equal(S.dedupe([{...a,sha256:"abc"},{...b,sha256:"abc"}]).length,2);
assert.equal(S.dedupe([{...a,domestic:false,sourceUrl:"https://example.org/one"},{...a,file:"one.pdf"}])[0].domestic,true);
assert(S.inDigest({keys:[shared.sourceUrl+"#"+E.norm(shared.title)]},shared));
assert(S.inDigest({keys:[S.key(shared)]},shared));
assert.equal(S.dedupe([...STUDIO_OPEN_PDF_CATALOG,...STUDIO_RU_LINKS,...STUDIO_DOMESTIC]).filter(p=>p.domestic).length,124);
for(const [s,status] of [
 ["Исследование методом XRF планируется.",["план"]],["Расчистка не завершена.",["отрицание"]],
 ["Не исключено наличие киновари.",["предположение"]],
 ["Выполнено укрепление и запланирована расчистка.",["выполнено по тексту","план"]],
 ["Проведён XRF, киноварь не выявлена.",["выполнено по тексту","отрицание"]],
 ["Киноварь не обнаружена, а азурит выявлен.",["отрицание","результат"]],
 ["Планируется укрепление, расчистка завершена.",["план","выполнено по тексту"]],
 ["При РФА не обнаружена киноварь.",["выполнено по тексту","отрицание"]],
 ["Киноварь и азурит не обнаружены.",["отрицание","отрицание"]],
 ["Проба расчистки выполнена. Расчистка не проводилась.",["проба","отрицание"]],
 ["Планируется укрепление. Укрепление выполнено.",["план","выполнено по тексту"]]
])assert.deepEqual(E.extract(s).map(x=>x.status),status,s);
assert.equal(E.review("Укрепление выполнено. Планируется укрепление.",[]).findings.length,2);
assert(!E.review("Киноварь",[{title:"Текст",fullText:"Киноварь не обнаружена."}]).refs.length);
assert(cases.length>=100);
assert.equal(new Set(cases.map(c=>c.text)).size,cases.length);
const reports=new Map();
let correct=0,searchable=0,matched=0,first=0,topFive=0,exactPage=0;
for(const c of cases){
 const p=STUDIO_OPEN_PDF_CATALOG.find(x=>x.id===c.id);
 const page=p.textPages.find(x=>x.page===c.page);
 assert(page&&p.doi&&p.author&&p.license==="CC BY 4.0",c.id);
 const ent=E.extract(c.text).find(x=>x.label===c.term);
 if(ent?.status===c.status)correct++;
 else console.error(c.text,c.term,ent?.status,c.status);
 // Each retrieval run uses the entire public collection with no hints about the source.
 if(c.status==="отрицание"||!ent)continue;
 const keys=E.keywords([ent]);
 if(!keys.length)continue;
 searchable++;
 if(!reports.has(c.text))reports.set(c.text,E.review(c.text,STUDIO_OPEN_PDF_CATALOG));
 const {hit,alternatives}=reports.get(c.text).findings.find(x=>x.entry.label===c.term)||{};
 if(hit){
  assert(hit.record.textPages.some(x=>x.page===hit.page&&x.text.includes(hit.quote)));
  matched++;
  if([hit.record,...alternatives].some(x=>x.id===c.id))topFive++;
  if(hit.record.id===c.id){
   first++;
   if(hit.page===c.page)exactPage++;
  }
 }
}
console.log({examples:cases.length,correct,searchable,matched,first,topFive,exactPage,publications:new Set(cases.map(x=>x.id)).size});
assert.equal(correct,cases.length);
assert.equal(matched,searchable);
assert(first>=85&&topFive>=first&&exactPage>=30);
