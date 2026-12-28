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
     const {blob,pdfBuffer,...record}=c.value;
     if((blob instanceof Blob||pdfBuffer instanceof ArrayBuffer)&&(record.textPages?.length||record.fullText)){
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
 async function notes(id){
  const db=await portableDatabase(),prefix="research:note:"+id+":";
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction("settings"),rows=[];
    const req=tx.objectStore("settings").openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"));
    req.onsuccess=()=>{
     const cursor=req.result;if(!cursor)return;
     const page=Number(cursor.key.slice(prefix.length));
     if(Number.isSafeInteger(page)&&page>0&&cursor.value)rows.push({page,text:cursor.value});
     cursor.continue()
    };
    tx.oncomplete=()=>resolve(rows.sort((a,b)=>a.page-b.page));
    tx.onabort=()=>reject(tx.error)
   })
  }finally{db.close()}
 }
 return {get,put,notes,remove:name=>op(name,"delete"),pdfDatabase,texts};
})();
