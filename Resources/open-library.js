"use strict";
(()=>{
 const categories=[
  {id:"pigments",ru:"Пигменты и красочные материалы",en:"Pigments and paint materials",terms:'TITLE_ABS:pigment OR TITLE_ABS:painting OR TITLE_ABS:paint OR TITLE_ABS:color OR TITLE_ABS:colour'},
  {id:"binders",ru:"Связующие, клеи и покрытия",en:"Binders, adhesives and coatings",terms:'TITLE_ABS:binder OR TITLE_ABS:adhesive OR TITLE_ABS:resin OR TITLE_ABS:oil OR TITLE_ABS:varnish'},
  {id:"methods",ru:"Методы анализа и диагностики",en:"Analysis and diagnostic methods",terms:'TITLE_ABS:spectroscopy OR TITLE_ABS:microscopy OR TITLE_ABS:analysis OR TITLE_ABS:imaging'},
  {id:"heritage",ru:"Реставрация и культурное наследие",en:"Conservation and cultural heritage",terms:'TITLE_ABS:conservation OR TITLE_ABS:heritage OR TITLE_ABS:archaeometry OR TITLE_ABS:artwork'}
 ];
 const cc=/^https?:\/\/creativecommons\.org\/(?:licenses\/by(?:-nc|-sa|-nc-sa)?|publicdomain\/zero)\/[1-4]\.0\/?$/i;
 function queryFor(ids){
  const selected=categories.filter(x=>ids.includes(x.id));
  if(!selected.length)throw Error("category");
  // Europe PMC's OPEN_ACCESS flag also returns papers that are merely free to read.
  // Narrow the live catalogue to Creative Commons records before checking the
  // full-text XML and applying the stricter redistribution allow-list below.
  return "OPEN_ACCESS:Y AND IN_EPMC:Y AND LICENSE:cc AND (TITLE_ABS:\"cultural heritage\" OR TITLE_ABS:\"painting conservation\" OR TITLE_ABS:\"art conservation\" OR TITLE_ABS:archaeometry) AND ("+selected.map(x=>"("+x.terms+")").join(" OR ")+")";
 }
 function licenseFrom(source){
  const match=String(source||"").match(/https?:\/\/creativecommons\.org\/(?:licenses\/by(?:-nc|-sa|-nc-sa)?|publicdomain\/zero)\/[1-4]\.0\/?/i);
  return match&&cc.test(match[0])?match[0]:null;
 }
 function pdfUrl(hit,id){
  const rows=hit?.fullTextUrlList?.fullTextUrl||[];
  const item=rows.find(x=>/pdf/i.test(x.documentStyle||"")&&/^https:\/\//i.test(x.url||""));
  return item?.url||"https://europepmc.org/articles/"+encodeURIComponent(id)+"?pdf=render";
 }
 function validPdf(bytes){
  if(!bytes||bytes.byteLength<5)return false;
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  return b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45;
 }
 function duplicate(items,item,hash){
  return items.find(x=>item.id&&(x.id===item.id||x.sourceId===item.id)||item.doi&&x.doi&&String(x.doi).toLowerCase().replace(/^https?:\/\/doi\.org\//,'')===String(item.doi).toLowerCase().replace(/^https?:\/\/doi\.org\//,'')||hash&&x.sha256===hash);
 }
 function createQueue(items){return {items:items.slice(),index:0,paused:false,running:false,controller:null,cancelled:new Set(),bytes:0,done:[],errors:[]};}
 function pause(queue){queue.paused=true;queue.controller?.abort();}
 function cancel(queue,ids){
  for(const id of ids)queue.cancelled.add(id);
  if(queue.cancelled.has(queue.items[queue.index]?.id))queue.controller?.abort()
 }
 async function run(queue,worker){
  if(queue.running)return queue;
  queue.paused=false;queue.running=true;
  const store=window.StudioResearchStore;
  const persist=async()=>{if(store)await store.put("downloadJournal",queue.journal)};
  try{
   if(store){
    const previous=await store.get("downloadJournal")||[];
    const remaining=queue.items.slice(queue.index);
    const ids=new Set(remaining.map(x=>x.id));
    queue.journal=previous.filter(x=>!ids.has(x.id));
    for(const x of remaining){
     const old=previous.find(y=>y.id===x.id);
     queue.journal.push({id:x.id,source:x.publisher||"Europe PMC",url:x.pdfUrl,size:x.size??null,
      expectedHash:x.sha256||null,attempts:old?.attempts||0,status:"waiting",received:0,partial:false,temp:null})
    }
    await persist()
   }
   while(queue.index<queue.items.length&&!queue.paused){
    const index=queue.index,item=queue.items[index],controller=new AbortController();queue.controller=controller;
    if(store)await store.put("pendingPDF",queue.journal.filter(x=>!queue.cancelled.has(x.id)&&!["complete","cancelled"].includes(x.status)).map(x=>x.id));
    const entry=queue.journal?.find(x=>x.id===item.id),before=queue.bytes;
    queue.stage=async status=>{
     if(entry){entry.status=status;entry.received=queue.bytes-before;await persist()}
    };
    if(queue.cancelled.has(item.id)){await queue.stage("cancelled");queue.index++;continue}
    if(entry){entry.attempts++;entry.lastAttempt=new Date().toISOString();entry.error=null;await queue.stage("downloading")}
    try{
     const result=await worker(item,controller.signal,queue);
     if(entry)entry.hash=result?.record?.sha256||null;
     await queue.stage("complete");
     queue.done.push({item,result});queue.index=index+1
    }
    catch(error){
     if(queue.cancelled.has(item.id)){await queue.stage("cancelled");queue.index++;continue}
     if(queue.paused&&error?.name==="AbortError"){await queue.stage("paused");break}
     if(entry)entry.error=String(error?.message||error);
     await queue.stage(/429|503|offline|network/i.test(entry?.error)?"unavailable":"failed");
     queue.errors.push({item,error:String(error?.message||error)});queue.index=index+1;
    }finally{if(queue.controller===controller)queue.controller=null}
   }
   if(window.StudioResearchStore&&queue.index===queue.items.length){
    const ids=queue.journal.filter(x=>!["complete","cancelled"].includes(x.status)).map(x=>x.id);
    if(ids.length)await store.put("pendingPDF",ids);else await store.remove("pendingPDF")
   }
  }finally{queue.running=false;queue.controller=null}
  return queue;
 }
 async function receive(url,id,signal,onBytes){
  const store=window.StudioResearchStore,key="partialPDF:"+id,max=100*1024*1024;
  let part=await store.get(key);
  if(part?.url!==url||!/^"[^"]+"$/.test(part?.tag)||!(part?.bytes instanceof Uint8Array)||part.bytes.length>=max)part=null;
  const headers={Accept:"application/pdf"};
  const reset=async()=>{
   part=null;delete headers.Range;delete headers["If-Range"];await store.remove(key)
  };
  function resume(){
   headers.Range="bytes="+part.bytes.length+"-";headers["If-Range"]=part.tag
  }
  if(part)resume();
  return window.StudioScholar.request(url,async r=>{
   const tag=r.headers.get("etag"),type=r.headers.get("content-type");
   if(type&&!/application\/pdf|application\/octet-stream/i.test(type))throw Error("Источник не вернул PDF");
   let total=Number(r.headers.get("content-length"))||0;
   if(r.status===206){
    const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(r.headers.get("content-range")||"");
    if(!part||tag!==part.tag||!m||+m[1]!==part.bytes.length||+m[2]+1!==+m[3]||+m[1]>+m[2]){
     await reset();throw Error("Изменился диапазон PDF")
    }
    total=+m[3]
   }else await reset();
   if(total>max)throw Error("PDF exceeds the 100 MB managed-download limit");
   const chunks=part?[part.bytes]:[];
   let size=part?.bytes.length||0;
   const reader=r.body?.getReader();
   try{
    while(true){
     const {done,value}=reader?await reader.read():{value:new Uint8Array(await r.arrayBuffer())};
     if(done)break;
     size+=value.length;
     if(size>max){await reader?.cancel();throw Error("PDF exceeds the 100 MB managed-download limit")}
     chunks.push(value);onBytes(value.length);if(!reader)break
    }
    if(total&&size!==total&&!r.headers.has("content-encoding"))throw Error("Неполный PDF")
   }catch(e){
    if(size>0&&size<total&&total<=max&&/^"[^"]+"$/.test(tag)&&!r.headers.has("content-encoding")&&(r.status===206||r.headers.get("accept-ranges")==="bytes")){
     part={url,tag,bytes:new Uint8Array(await new Blob(chunks).arrayBuffer())};
     await store.put(key,part);resume()
    }
    throw e
   }
   await reset();
   return new Uint8Array(await new Blob(chunks).arrayBuffer())
  },{signal,timeout:45000,headers,fetcher:async(u,opt)=>{
   try{
    const r=await fetch(u,opt);
    if(!part||r.status!==416)return r
   }catch(e){if(!part||opt.signal.aborted)throw e}
   await reset();throw Error("Повторное получение PDF с начала")
  }})
 }
 window.StudioOpenLibrary={receive,categories,queryFor,licenseFrom,pdfUrl,validPdf,duplicate,createQueue,pause,cancel,run};
})();
