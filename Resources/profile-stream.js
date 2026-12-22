"use strict";
// Each frame is independent of path names. A row is committed only after its attachments.
window.ProfileStream=(()=>{
 const chunk=384*1024,stores=["settings","articles","pdfs"];
 const dbFor=name=>name==="settings"?portableDatabase():StudioResearchStore.pdfDatabase();
 function tx(db,name,operation,write=false){
  return new Promise((resolve,reject)=>{
   const t=db.transaction(name,write?"readwrite":"readonly"),req=operation(t.objectStore(name));
   t.oncomplete=()=>resolve(req.result);t.onabort=()=>reject(t.error||Error("IndexedDB"))
  })
 }
 function encode(value,bins){
  if(value instanceof Blob||value instanceof ArrayBuffer||value instanceof Uint8Array){
   const blob=value instanceof Blob?value:new Blob([value]);
   bins.push(blob);
   return ["b",bins.length-1,value instanceof Blob?"blob":value instanceof Uint8Array?"bytes":"buffer",blob.type]
  }
  if(value===undefined)return ["u"];
  if(value===null||["number","boolean","string"].includes(typeof value))return ["v",value];
  if(Array.isArray(value))return ["a",value.map(x=>encode(x,bins))];
  if(Object.getPrototypeOf(value)!==Object.prototype)throw Error("Неподдерживаемый тип записи");
  return ["o",Object.entries(value).map(([k,x])=>[k,encode(x,bins)])]
 }
 async function decode([tag,v,type,mime],bins){
  if(tag==="v"&&(v===null||["number","boolean","string"].includes(typeof v)))return v;
  if(tag==="u")return undefined;
  if(tag==="b"&&bins[v]){
   const blob=new Blob(bins[v],{type:mime});
   if(type==="blob")return blob;
   const bytes=await blob.arrayBuffer();return type==="bytes"?new Uint8Array(bytes):bytes
  }
  if(tag==="a")return Promise.all(v.map(x=>decode(x,bins)));
  if(tag==="o")return Object.fromEntries(await Promise.all(v.map(async([k,x])=>[k,await decode(x,bins)])));
  throw Error("Некорректная запись")
 }
 function base64(bytes){
  let s="";
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s)
 }
 async function* exportRows(){
  let count=0;
  for(const name of stores){
   const db=await dbFor(name);
   try{
    const keys=await tx(db,name,s=>s.getAllKeys());
    for(const key of keys){
     const row=await tx(db,name,s=>s.get(key));
     if(row===undefined)throw Error("Запись изменилась во время копирования");
     const bins=[],json=JSON.stringify(encode(row,bins));
     yield ["row",name,key,bins.map(b=>b.size)];
     for(let i=0;i<json.length;i+=65536)yield ["json",json.slice(i,i+65536)];
     for(const [i,b] of bins.entries())for(let j=0;j<b.size;j+=chunk)
      yield ["bin",i,base64(new Uint8Array(await b.slice(j,j+chunk).arrayBuffer()))];
     yield ["commit"];count++
    }
    if(JSON.stringify(keys)!==JSON.stringify(await tx(db,name,s=>s.getAllKeys())))throw Error("Состав хранилища изменился")
   }finally{db.close()}
  }
  yield ["end",count]
 }
 let stream,current,total=0,ended=false;
 async function accept(frame){
  const [op,a,b,c]=JSON.parse(frame);
  if(ended)throw Error("Лишние данные");
  if(op==="row"&&!current&&stores.includes(a)&&Array.isArray(c)){
   current={name:a,key:b,sizes:c,bins:c.map(()=>[]),text:[]};return
  }
  if(op==="end"&&!current&&a===total){ended=true;return}
  if(!current)throw Error("Нарушена структура копии");
  const {name,key,bins,sizes,text}=current;
  if(op==="json"){text.push(a);return}
  if(op==="bin"){bins[a].push(new Blob([Uint8Array.from(atob(b),x=>x.charCodeAt(0))]));return}
  if(op!=="commit"||bins.some((parts,i)=>parts.reduce((n,p)=>n+p.size,0)!==sizes[i]))throw Error("Повреждено вложение");
  const row=await decode(JSON.parse(text.join("")),bins),db=await dbFor(name);
  try{
   if(name==="pdfs"&&row.id!==key)throw Error("Неверный идентификатор");
   await tx(db,name,s=>s.keyPath?s.add(row):s.add(row,key),true);
   const read=await tx(db,name,s=>s.get(key)),copies=[];
   if(JSON.stringify(encode(read,copies))!==text.join("")||copies.length!==bins.length)throw Error("Проверка записи не пройдена");
   for(const [i,blob] of copies.entries()){
    if(blob.size!==sizes[i])throw Error("Размер вложения изменился");
    let offset=0;
    for(const part of bins[i]){
     const bytes=new Uint8Array(await blob.slice(offset,offset+part.size).arrayBuffer()),original=new Uint8Array(await part.arrayBuffer());
     if(bytes.length!==original.length||bytes.some((x,j)=>x!==original[j]))throw Error("Ошибка проверки вложения");
     offset+=part.size
    }
   }
  }finally{db.close()}
  total++;current=null
 }
 return {start(){stream=exportRows()},async next(){const r=await stream.next();return r.done?"":JSON.stringify(r.value)},
  close(){return stream?.return()},accept,complete:()=>ended}
})();
