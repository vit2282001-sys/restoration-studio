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
 function createQueue(items){return {items:items.slice(),index:0,paused:false,running:false,controller:null,bytes:0,done:[],errors:[]};}
 function pause(queue){queue.paused=true;queue.controller?.abort();}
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
    if(window.StudioResearchStore)await StudioResearchStore.put("pendingPDF",queue.items.slice(index).map(x=>x.id));
    const entry=queue.journal?.find(x=>x.id===item.id),before=queue.bytes;
    queue.stage=async status=>{
     if(entry){entry.status=status;entry.received=queue.bytes-before;await persist()}
    };
    if(entry){entry.attempts++;entry.lastAttempt=new Date().toISOString();entry.error=null;await queue.stage("downloading")}
    try{
     const result=await worker(item,controller.signal,queue);
     if(entry)entry.hash=result?.record?.sha256||null;
     await queue.stage("complete");
     queue.done.push({item,result});queue.index=index+1
    }
    catch(error){
     if(queue.paused&&error?.name==="AbortError"){await queue.stage("paused");break}
     if(entry)entry.error=String(error?.message||error);
     await queue.stage(/429|503|offline|network/i.test(entry?.error)?"unavailable":"failed");
     queue.errors.push({item,error:String(error?.message||error)});queue.index=index+1;
    }finally{if(queue.controller===controller)queue.controller=null}
   }
   if(window.StudioResearchStore&&queue.index===queue.items.length){
    const ids=queue.journal.filter(x=>x.status!=="complete").map(x=>x.id);
    if(ids.length)await store.put("pendingPDF",ids);else await store.remove("pendingPDF")
   }
  }finally{queue.running=false;queue.controller=null}
  return queue;
 }
 window.StudioOpenLibrary={categories,queryFor,licenseFrom,pdfUrl,validPdf,duplicate,createQueue,pause,run};
})();
