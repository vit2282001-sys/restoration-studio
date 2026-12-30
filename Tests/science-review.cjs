"use strict";
const assert=require("node:assert/strict");
global.window=global;
global.matchMedia=()=>({matches:false});
for(const k of ["materials-reference","research-methods","treatments","reading","protocols","science","science-review","evidence","passport-space"])require("../Resources/"+k+".js");
const {profiles,ledger,describe,states}=StudioScienceReview;
const M=studioMaterials.records,R=STUDIO_RESEARCH_METHODS,P=StudioProtocols;
const corpus=process.argv[2]&&JSON.parse(require("fs").readFileSync(process.argv[2])).items;
const claims=[...M,...R].flatMap(x=>x.claims);
for(const m of M){
 const p=profiles[m.id];
 assert(p.micro&&p.check&&p.locator,m.id);
 assert(m.reviewHistory.length>=2&&m.verification!=="Проверено по источникам");
}
assert.equal(M.length,109);
assert.equal(ledger.length,338);
assert.equal(ledger.filter(x=>!x.previous).length,124);
assert.equal(R.length,29);
assert.equal(claims.filter(c=>c.locator.epub).length,1);
assert.equal(ledger.filter(x=>x.target).length,285);
assert.equal(ledger.filter(x=>x.direct).length,118);
assert.equal(claims.length,170);
for(const r of [...M,...R])for(const c of r.claims){
 const locations=[c.locator,...c.independent,...c.conflicts.map(x=>x.locator)];
 for(const loc of locations)assert(r.reviewHistory.at(-1).sources.includes(loc.key),r.id+" / "+loc.key);
 for(const other of c.independent)assert.notEqual(other.sha256||other.web,c.locator.sha256||c.locator.web);
}
if(corpus)for(const m of P.methods)for(const f of m.facts){
 if(StudioTreatments.web[f.ref])continue;
 const {page,record}=StudioTreatments.resolve(f.ref,corpus);
 assert(record?.textPages.some(p=>p.page===page&&p.text.trim()),m.id+" / "+f.ref);
}
for(const m of R)for(const k of ["targets","principle","applications","equipment","sample","interpretation","limits","factors","access","result"])assert(m[k],m.id+" "+k);
for(const c of claims)assert(c.text&&c.checked&&!c.expert);
for(const loc of [...ledger.map(e=>e.target).filter(Boolean),...claims.flatMap(c=>[c.locator,...c.independent,...c.conflicts.map(x=>x.locator)])]){
 assert(studioMaterials.sources[loc.key]?.url.startsWith("https://")&&describe(loc),loc.key);
 if(loc.epub){
  assert(loc.epub.href.includes("#")&&loc.epub.hash.length===64);
  if(corpus)assert.equal(corpus.filter(x=>x.sha256===loc.sha256&&x.originalHash===loc.epub.hash&&x.originalFormat==="epub").length,1);
  continue;
 }
 if(!loc.pdf){assert(loc.section);continue}
 assert.match(loc.sha256,/^[a-f0-9]{64}$/);
 if(corpus){
  const hits=corpus.filter(x=>x.sha256===loc.sha256);
  assert(hits.length===1&&hits[0].textPages.some(p=>p.page===loc.pdf&&p.text.trim()),loc.key+" "+loc.pdf);
 }
}
for(const g of StudioTreatments.groups)assert(P.methods.filter(r=>r.group===g).length>=2,g);
assert.equal(new Set(Object.values(states)).size,6);
assert.equal(new Set(P.methods.map(x=>x.id)).size,P.methods.length);
for(const [text,expected] of [
 ["Разрыв холста.","butt"],["В прошлом выполнено дублирование холста.",""],["Возможно, разрыв холста.",""],
 ["Тонировка утраты красочного слоя.","retouch"],["Восполнение утрат левкаса","ground"],
 ["Лакуна в грунте.",""],["Лак не удаляли.",""],["Края: разрывы холста не выявлены.",""],
 ["Удаление лака с рамы",""],["Подрамник деревянный ослаблен. Помутнение лака.","thin"],
 ["В мастерской деревянный шпатель. Ослаблена деревянная основа.","wood"],
 ["Стеклянный стакан, предметное стекло",""],["Отслоение чешуек на стеклянной основе","glass"],
 ["Отслоение чешуек на подрамнике",""],["В публикации описано дублирование холста.",""],
 ["Раскрытие поздней записи","overpaint"],["Поверхность подрамника покрыта лаком.",""],
 ["Удаление загрязнений из фактуры красочного слоя","relief"],["Укрепление кромок холста","edge"],
 ["Рама, мастерская по деревообработке. Профилактическая заклейка.",""],["Дублирование холста?",""],
 ["Тонировка утрат грунта. Удаление лака.","ground retouch thin"],["Прорыв основы на стекле",""],
 ["Выявлен жёсткий кракелюр грунта","cupping"],["Разрыв этикетки на раме",""],["По предварительной оценке, разрыв холста.",""],
 ["Разрыв дублировочного холста",""],["Утраты реставрационного грунта.",""]
])assert.equal(PassportSpace.topics(text,"work").join(" "),expected,text);
assert.deepEqual(PassportSpace.topics("Укрепление деревянной основы","work",true),[]);
assert.deepEqual(PassportSpace.topics("Основа — дубовая доска. Деревянная рама","work",true),["oak-panel"]);
assert.deepEqual(PassportSpace.topics("Разрыв этикетки","support"),[]);
assert.deepEqual(StudioEvidence.keywords(StudioEvidence.extract("Вероятно, свинцовые белила.")),[]);
assert.deepEqual(StudioEvidence.keywords(StudioEvidence.extract("Деревянный подрамник. Стеклянный стакан.")),[]);
assert(StudioEvidence.keywords(StudioEvidence.extract("Раман-спектроскопия.")).includes("Raman"));
const total=ledger.filter(e=>e.target);
console.log({profiles:Object.keys(profiles).length,locators:total.length,filled:total.filter(x=>!x.previous).length,direct:total.filter(x=>x.direct).length,claims:claims.length,materials:claims.length-R.length,methods:R.length,independent:claims.filter(x=>x.independent.length).length,photos:M.flatMap(x=>x.plates||[]).length,protocols:P.methods.length,facts:P.methods.flatMap(x=>x.facts).length});
if(process.argv[3]){
 const data=[["Материал","Источник","Было","Указатель I.4","Результат"],...ledger.map(x=>[x.id,x.key,x.previous,x.target?describe(x.target):"",x.reason])];
 require("fs").writeFileSync(process.argv[3],"\ufeff"+data.map(r=>r.join("\t")).join("\n")+"\n");
}
