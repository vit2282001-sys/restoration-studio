"use strict";
// Use namespaced keys in the existing settings store. Backups of the register never include the profile.
window.StudioResearchStore=(()=>{
 async function op(name,action,value){
  const db=await portableDatabase();
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction("settings",action==="get"?"readonly":"readwrite");
    const store=tx.objectStore("settings"),key="research:"+name;
    const req=action==="put"?store.put(value,key):store[action](key);
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=()=>reject(tx.error);
   });
  }finally{db.close()}
 }
 function pdfDatabase(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open("studio-reference-texts",2);
   req.onupgradeneeded=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains("articles"))db.createObjectStore("articles");
    if(!db.objectStoreNames.contains("pdfs"))db.createObjectStore("pdfs",{keyPath:"id"});
   };
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
  });
 }
 async function texts(){
  const db=await pdfDatabase();
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction("pdfs"),req=tx.objectStore("pdfs").openCursor(),records=[];
    req.onsuccess=()=>{
     const c=req.result;
     if(!c)return;
     const {blob,...record}=c.value;
     if(blob instanceof Blob&&(record.textPages?.length||record.fullText)){
      if(record.pageSource!=="pdf")delete record.pageCount;
      records.push(record);
     }
     c.continue();
    };
    tx.oncomplete=()=>resolve(records);
    tx.onabort=()=>reject(tx.error);
   });
  }finally{db.close()}
 }
 const get=name=>op(name,"get"),put=(name,value)=>op(name,"put",value);
 return {get,put,remove:name=>op(name,"delete"),pdfDatabase,texts};
})();
