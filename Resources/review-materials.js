"use strict";
// Opt-in by reviewed substance and physical PDF page. Never infer a unique formula from free prose.
window.ReviewMaterials=(()=>{
 const entries={
  "zinc-white":[35,"ZnO",["оксид цинка"]],
  "titanium-white":[38,"TiO2",["диоксид титана","двуокись титана"]],
  "barium-white":[35,"BaSO4",["бланфикс","сульфат бария"]],
  "red-lead":[31,"Pb3O4",["сурик свинцовый"]],
  vermilion:[31,"HgS",["вермильон"]],
  orpiment:[32,"As2S3"],realgar:[32,"As4S4"],
  malachite:[20,"Cu2CO3(OH)2",[],["CuCO3·Cu(OH)2","Cu2(OH)2CO3"]],
  azurite:[34,"2CuCO3·Cu(OH)2",[],["Cu3(CO3)2(OH)2"]],
  "cobalt-blue":[37,"CoAl2O4",["синий кобальт","синяя тенара"],["CoO·Al2O3"]],
  "barium-yellow":[36,"BaCrO4",["баритовая жёлтая","хромат бария"],[],1809,"Предложение использовать как пигмент в 1809 г. не означает широкого применения."],
  "strontium-yellow":[36,"SrCrO4",["стронциановая жёлтая","хромат стронция"],[],1808,"Получение в 1808 г. и широкое применение с середины XIX в. — разные события."],
  "cobalt-yellow":[36,"K3[Co(NO2)6]",["кобальт жёлтый","соль Фишера"],[],1831,"Указан синтез в 1831 г. Начало применения требует отдельной сверки."]
 };
 const formula=s=>s.normalize("NFKC").replace(/[СОНВАКМТРХ]/g,x=>"COHBAKMTPX"["СОНВАКМТРХ".indexOf(x)]).replace(/[⋅•]/g,"·");
 const engine=window.snowballFactory.newStemmer("russian"),memo=new Map();
 function stem(token){
  const w=token.toLowerCase().replace(/ё/g,"е");
  if(memo.has(w))return memo.get(w);
  const k=/^белил(?:а|ам|ами|ах)?$/.test(w)?"белила":/^барит(?:а|у|е|ом)?$/.test(w)?"барит":engine.stem(w);
  if(memo.size<12000)memo.set(w,k);
  return k;
 }
 const words=s=>Array.from(s.matchAll(/[А-Яа-яЁё]+|[a-zA-Z]+|\d+/g),m=>({key:stem(m[0]),start:m.index,end:m.index+m[0].length}));
 const index=new Map(),approved=new Map(),known=new Set(["CaCO3","PbO","PbCO3","ZnS","ZnCO3","CaSO4","Fe2O3","CuO","Cu2O","Cr2O3","PbCrO4","TiO","Ti2O3","HgO"]);
 const source=(page)=>({section:"library",id:"local-57fd377362212ddb0a",page,title:"С. А. Писарева · Методика идентификации · PDF "+page});
 for(const material of studioMaterials.records){
  const r=entries[material.id];
  if(r&&material.bibliography?.some(b=>b.key==="pub1"&&b.locator)&&formula(material.formula).includes(r[1])){
   approved.set(material.id,r);
   for(const form of [r[1],...r[3]||[]])known.add(form);
  }
  const names=[...material.name.split(/\s+\/\s+|[()]/),...r?.[2]||[],...Array.isArray(material.synonyms)?material.synonyms:[]];
  for(const name of names){
   const keys=words(name).map(w=>w.key);
   if(!keys.length||keys.length>6||name.trim().length<3)continue;
   for(const key of new Set(keys)){
    if(!index.has(key))index.set(key,[]);
    index.get(key).push({keys,material});
   }
  }
 }
 function mentions(text){
  const tokens=words(text),out=[];
  for(let i=0;i<tokens.length;i++){
   const choices=[];
   for(const {keys,material} of index.get(tokens[i].key)||[]){
    const span=tokens.slice(i,i+keys.length);
    if(span.length!==keys.length||span.map(x=>x.key).sort().join("|")!==keys.slice().sort().join("|"))continue;
    if(/[,;:!?]/.test(text.slice(span[0].start,span.at(-1).end)))continue;
    choices.push({material,start:span[0].start,end:span.at(-1).end,len:keys.length});
   }
   choices.sort((a,b)=>b.len-a.len);
   const v=choices[0];
   if(v&&!choices.some(x=>x.len===v.len&&x.material.id!==v.material.id)){out.push(v);i+=v.len-1}
  }
  return out;
 }
 const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const chem=new RegExp("(?<![A-Za-z0-9])(?:"+[...known].sort((a,b)=>b.length-a.length).map(x=>escaped(x).replace(/(?!^)(?=[A-Z0-9])/g,"[ \\t]*")).join("|")+")(?![A-Za-z0-9·])","g");
 function pairs(text){
  const names=mentions(text),out=[];
  const normalized=formula(text.replace(/№/g,"#"));
  if(!names.length||normalized.length!==text.length)return out;
  for(const m of normalized.matchAll(chem)){
   const links=[];
   for(const n of names){
    const gap=text.slice(Math.min(n.end,m.index+m[0].length),Math.max(n.start,m.index));
    if(gap.length>65||/[;,!?+]/.test(gap)||/\s(?:и|с|или|в|не|без|а)\s|смес|примес|добав|наполн|содерж|вмест|компонент|сигнал|обнаруж/i.test(gap))continue;
    if(/[а-яё]/iu.test(gap)&&!/формул|обознач|соответств|состав|это|является|записан/i.test(gap))continue;
    links.push({...n,gap});
   }
   links.sort((a,b)=>a.gap.length-b.gap.length);
   const n=links[0];if(!n||links[1]?.gap.length===n.gap.length)continue;
   const r=approved.get(n.material.id);if(!r)continue;
   const actual=m[0].replace(/\s/g,"");
   const start=Math.min(n.start,m.index),end=Math.max(n.end,m.index+m[0].length);
   const prefix=text.slice(0,start).split(/[,;]/).pop();
   if(/(?:^|\s)не\s|смес|наполн|содерж|примес|добавк|этикетк|торгов|предпол|цитир|ошибочн|в сочетании/i.test(prefix)||/^\s*(?:[+·]|в смеси|в качестве|как примес)/i.test(text.slice(end)))continue;
   if(actual!==r[1]&&!r[3]?.includes(actual))out.push({material:n.material,source:source(r[0]),actual,start,end});
  }
  return out;
 }
 function protocol(text){
  const tokens=words(text).map(w=>w.key);
  return window.StudioProtocols?.methods.find(p=>{
   const keys=words(p.title).map(w=>w.key);
   return keys.length>=3&&keys.every(k=>tokens.includes(k));
  });
 }
 return {mentions,pairs,approved,source,protocol,stem};
})();
