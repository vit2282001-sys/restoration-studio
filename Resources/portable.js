// Read only the main XML part. Embedded images never enter the text decoder.
async function readDocx(file,structured=false){
 const fail=()=>{throw Error(language==="en"?"Invalid or unsupported DOCX. Save a new DOCX in Word.":"Не удалось прочитать DOCX. Сохраните новую копию DOCX в Word.")};
 const read=async(start,count)=>{
  if(start<0||count<0||start+count>file.size)fail();
  return new DataView(await file.slice(start,start+count).arrayBuffer());
 };
 const tail=await read(Math.max(0,file.size-65557),Math.min(65557,file.size));
 let end=tail.byteLength-22;
 while(end>=0&&tail.getUint32(end,true)!==0x06054b50)end--;
 if(end<0)fail();
 const size=tail.getUint32(end+12,true);
 if(size>16000000)fail();
 const dir=await read(tail.getUint32(end+16,true),size);
 for(let p=0;p+46<=size;){
  if(dir.getUint32(p,true)!==0x02014b50)fail();
  const u=i=>dir.getUint16(p+i,true),v=i=>dir.getUint32(p+i,true);
  const name=new TextDecoder().decode(new Uint8Array(dir.buffer,p+46,u(28)));
  if(name==="word/document.xml"){
   if((u(8)&1)||![0,8].includes(u(10))||v(24)>32000000)fail();
   const h=await read(v(42),30);
   if(h.getUint32(0,true)!==0x04034b50)fail();
   const start=v(42)+30+h.getUint16(26,true)+h.getUint16(28,true);
   let stream=file.slice(start,start+v(20)).stream();
   if(u(10)===8)stream=stream.pipeThrough(new DecompressionStream("deflate-raw"));
   const reader=stream.getReader(),bytes=new Uint8Array(v(24));
   let offset=0;
   while(true){
    const {value,done}=await reader.read();if(done)break;
    if(value.length+offset>bytes.length){await reader.cancel();fail();}
    bytes.set(value,offset);offset+=value.length;
   }
   if(offset!==bytes.length)fail();
   const xml=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
   if(/<!DOCTYPE/i.test(xml))fail();
   const doc=new DOMParser().parseFromString(xml,"application/xml");
   if(doc.querySelector("parsererror")||doc.documentElement.localName!=="document")fail();
   const ns=doc.documentElement.namespaceURI,out=[];
   if(structured)return StudioWordReview.parse(doc,ns);
   for(const para of doc.getElementsByTagNameNS(ns,"p")){
    for(const node of para.getElementsByTagNameNS(ns,"*")){
     if(node.localName==="t")out.push(node.textContent);
     if(node.localName==="tab")out.push("\t");
     if(["br","cr"].includes(node.localName))out.push("\n");
    }
    out.push("\n");
   }
   return out.join("");
  }
  p+=46+u(28)+u(30)+u(32);
 }
 fail();
}
async function chooseDocument(){
 const f=await new Promise(resolve=>{
  const input=document.createElement("input");input.type="file";input.accept=".docx,.txt,.md";
  input.onchange=()=>resolve(input.files[0]);input.oncancel=()=>resolve(null);input.click();
 });
 if(!f)return null;
 if(!/\.(docx|txt|md)$/i.test(f.name)||f.size>(/\.docx$/i.test(f.name)?500000000:2000000))
  throw Error(language==="en"?"Use DOCX up to 500 MB or UTF-8 TXT/MD up to 2 MB.":"Выберите DOCX до 500 МБ или TXT/MD в UTF-8 до 2 МБ.");
 const text=/\.docx$/i.test(f.name)?await readDocx(f):new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer());
 if(text.length>1000000)throw Error(language==="en"?"Text exceeds one million characters.":"Текст превышает миллион символов.");
 return {text,name:f.name};
}
function portableDatabase(){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open("restoration-studio-1",2);
  open.onupgradeneeded=()=>{const db=open.result;if(!db.objectStoreNames.contains("records"))db.createObjectStore("records");if(!db.objectStoreNames.contains("settings"))db.createObjectStore("settings");};
  open.onerror=()=>reject(open.error);open.onsuccess=()=>resolve(open.result);
 });
}
async function portableRegistry(action,state){
 const db=await portableDatabase();
 return new Promise((resolve,reject)=>{
  const write=action==="save",tx=db.transaction("records",write?"readwrite":"readonly"),store=tx.objectStore("records");
  const op=write?store.put(state,"registry"):store.get("registry");
  tx.oncomplete=()=>{db.close();resolve(write?true:op.result||null)};
  tx.onabort=()=>{db.close();reject(tx.error)};
 });
}
async function portableTemplate(action,item){
 const db=await portableDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("settings",action==="templateLoad"?"readonly":"readwrite"),store=tx.objectStore("settings");
  const op=action==="templateLoad"?store.get("word-template"):action==="templateSave"?store.put(item,"word-template"):store.delete("word-template");
  tx.oncomplete=()=>{db.close();resolve(action==="templateLoad"?op.result||null:true)};
  tx.onabort=()=>{db.close();reject(tx.error)};
 });
}
