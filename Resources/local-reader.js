"use strict";
(()=>{
 // The local build loads its optional catalogue first. The public build needs no private assets.
 const L=window.StudioLocal ||= {items:[],links:[]};
 const first=STUDIO_OPEN_PDF_CATALOG;
 for(const p of first)p.group=p.domestic?"Академия имени Ильи Репина":p.publisher;
 const covered=new Set(L.items.map(p=>p.sha256));
 window.STUDIO_DOMESTIC=STUDIO_DOMESTIC.filter(p=>!covered.has(p.sha256));
 window.STUDIO_OPEN_PDF_CATALOG=[...L.items,...first];
 const withHash=new Map(L.links.filter(p=>p.expectedSha256).map(p=>[p.expectedSha256,p]));
 L.byHash=h=>withHash.get(h);
 L.asImported=p=>({title:p.title,author:p.author,year:p.year,source:p.sourceUrl,publisher:p.publisher,category:p.category,sourceUrl:p.sourceUrl,
    group:p.group,domestic:true,language:"ru",contents:p.contents,fullTextStatus:"downloaded",license:"Личный файл с сайта ГосНИИР",sourceId:p.id});
 // Curated legacy links with missing years may be sparse versions of an existing
 // publisher record. Match both title and exact URL, never the volume URL alone.
 const catalogue=[...STUDIO_OPEN_PDF_CATALOG,...L.links];
 const pending=STUDIO_RU_LINKS.filter(x=>{
  const hits=catalogue.filter(y=>y.sourceUrl===x.sourceUrl&&StudioEvidence.norm(y.title)===StudioEvidence.norm(x.title));
  if(hits.length!==1||!x.sourceUrl||x.year||x.doi||x.sha256||x.id)return true;
  const target=hits[0];
  target.legacyReferences=[...(target.legacyReferences||[]),x];
  return false;
 });
 window.STUDIO_RU_LINKS=[...pending,...L.links];
 for(const p of new Set([...STUDIO_OPEN_PDF_CATALOG,...STUDIO_RU_LINKS,...STUDIO_DOMESTIC])){
  const status=/не подтвержд|не удалось подтверд/i.test(p.note||"")?"Требует уточнения":p.sha256&&p.file?"Частично подтверждено":"Не проверено";
  p.verification=status;
  p.reviewHistory=[{status,date:p.lastChecked||null,sources:[p.sourceUrl,p.doi].filter(Boolean),scope:"Метаданные и доступность"}];
 }
 let loading;
 L.loadManaged=request=>loading||=(async()=>{
  const text=await request("libraryCatalog");if(!text)return;
  const data=JSON.parse(text),known=new Set(STUDIO_OPEN_PDF_CATALOG.map(x=>x.sha256));
  for(const p of data.items){
   if(!/^[a-f0-9]{64}$/.test(p.sha256)||!p.managed||p.textPages.length!==p.indexedPageCount)throw Error("Некорректный локальный индекс");
   if(known.has(p.sha256))continue;
   known.add(p.sha256);STUDIO_OPEN_PDF_CATALOG.push(p)
  }
  for(const p of data.links){
   if(p.expectedSha256)withHash.set(p.expectedSha256,p);
   L.links.push(p);STUDIO_RU_LINKS.push(p)
  }
  window.STUDIO_DOMESTIC=STUDIO_DOMESTIC.filter(p=>!known.has(p.sha256))
 })();
 let promise,ready=!L.items.length;
 L.attach=pages=>{
  for(const p of L.items){
   const rows=pages[p.id];
   if(!Array.isArray(rows)||rows.length!==p.indexedPageCount||
      rows.some((r,i)=>!Number.isInteger(r.page)||r.page<1||r.page>p.pageCount||!r.text?.trim()||i&&rows[i-1].page>=r.page))
    throw Error("Нарушена нумерация или полнота индекса PDF · "+p.title);
  }
  for(const p of L.items)p.textPages=pages[p.id];
  ready=true;
 };
 L.ensure=()=>{
  if(ready)return Promise.resolve();
  if(promise)return promise;
  promise=new Promise((resolve,reject)=>{
   const s=document.createElement("script");s.src="local-library/pages.js";
   function finish(){s.remove();if(ready)resolve();else{promise=null;reject(Error("Не удалось прочитать локальный индекс. Доступны названия и оглавления."))}}
   s.onerror=s.onload=finish;
   document.head.append(s);
  });
  return promise;
 };
})();
