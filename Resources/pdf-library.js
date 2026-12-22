"use strict";
(()=>{
 const text=v=>String(v??"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,2000);
 const normalize=v=>String(v??"").trim().toLocaleLowerCase().replace(/ё/g,"е").replace(/\s+/g," ");
 function normalizeMetadata(meta={},file={}){
  const n=Number.parseInt(meta.year,10),year=Number.isFinite(n)&&n>=1&&n<=2100?n:null;
  return {title:text(meta.title)||text(file.name||"PDF").replace(/\.pdf$/i,""),author:text(meta.author),year,publisher:text(meta.publisher),category:text(meta.category)||"Не указана",source:text(meta.source),tags:text(meta.tags)};
 }
 function validateFile(file){
  if(!file||!(file.type==="application/pdf"||/\.pdf$/i.test(file.name||"")))return "pdf";
  if(file.size>250*1024*1024)return "size";
  if(file.size<=0)return "empty";
  return "";
 }
 function normalizeRecord(record){
  const r={...record},meta=normalizeMetadata(r,r);
  return {...r,...meta,status:r.blob?"available":r.status||"missing",bookmarks:Array.isArray(r.bookmarks)?r.bookmarks:[],textPages:Array.isArray(r.textPages)?r.textPages:[],addedAt:r.addedAt||""};
 }
 function findDuplicate(items,hash){return hash?items.find(x=>x.id!=="pdf-ui-state"&&x.sha256===hash):null}
 function createRecord(file,meta={},hash="",stamp=Date.now(),salt="local"){
  return {id:"pdf-"+stamp+"-"+salt,...normalizeMetadata(meta,file),filename:file.name,size:file.size,sha256:hash,blob:file,addedAt:new Date(stamp).toISOString(),status:"available",bookmarks:[],textPages:[]};
 }
 function mergeMetadata(record,meta,file){
  const clean=normalizeMetadata(meta,file);
  for(const key of ["title","author","year","publisher","category","source","tags"]){
   const provided=Object.prototype.hasOwnProperty.call(meta,key)&&String(meta[key]??"").trim()!=="";
   if(provided&&clean[key]!==""&&clean[key]!==null)record[key]=clean[key];
  }
  return record;
 }
 const textIndex=new WeakMap();
 function indexed(item,source){
  let row=textIndex.get(item);
  if(!row||row.source!==source){
   row={source,value:normalize(source.replace(/(\p{L})[-\u00ad]\r?\n(?=\p{Ll})/gu,"$1").replace(/\u00ad/g,""))};
   textIndex.set(item,row);
  }
  return row.value;
 }
 function findTextHits(pages,query,limit=Infinity){
  const q=normalize(query);if(!q)return [];
  const terms=q.split(" ").filter(Boolean),hits=[];
  for(const item of pages||[]){
   const source=String(item.text||""),n=indexed(item,source);
   if(!terms.every(t=>n.includes(t)))continue;
   const hit=terms.find(t=>n.includes(t))||q,at=n.indexOf(hit),offset=Math.max(0,at-100);
   hits.push({page:Number(item.page)||null,text:(item.ocr?"OCR · сверить с оригиналом · ":"")+source.slice(offset,offset+320)});if(hits.length>=limit)break;
  }
  return hits;
 }
 function search(items,query){
  const q=normalize(query);if(!q)return items.map(x=>({...x,_hit:null}));
  const terms=q.split(" ").filter(Boolean),out=[];
  for(const raw of items){
   const rec=normalizeRecord(raw),meta=normalize([rec.title,rec.author,rec.publisher,rec.year,rec.category,rec.source,rec.tags,rec.filename,rec.doi,rec.group,rec.keywords,rec.license].join(" "));
   if(terms.every(t=>meta.includes(t))){out.push({...rec,_hit:{where:"metadata"}});continue}
   const toc=rec.contents?.find(s=>terms.every(t=>normalize(s).includes(t)));
   if(toc){out.push({...rec,_hit:{where:"contents",text:toc}});continue}
   const hit=findTextHits(rec.textPages,q,1)[0]||findTextHits(rec.fullText?[{page:0,text:rec.fullText}]:[],q)[0];if(hit)out.push({...rec,_hit:{where:rec.fullText&&!hit.page?"fulltext":"text",...hit}});
  }
  return out;
 }
 function pageCount(total,perPage){return total>0&&perPage>0?Math.ceil(total/perPage):0}
 window.StudioPdfLibrary={normalizeMetadata,validateFile,normalizeRecord,findDuplicate,createRecord,mergeMetadata,findTextHits,search,pageCount};
})();
