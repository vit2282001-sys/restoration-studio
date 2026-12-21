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
  try{
   while(queue.index<queue.items.length&&!queue.paused){
    const index=queue.index,item=queue.items[index],controller=new AbortController();queue.controller=controller;
    if(window.StudioResearchStore)await StudioResearchStore.put("pendingPDF",queue.items.slice(index).map(x=>x.id));
    try{const result=await worker(item,controller.signal,queue);queue.done.push({item,result});queue.index=index+1}
    catch(error){
     if(queue.paused&&error?.name==="AbortError")break;
     queue.errors.push({item,error:String(error?.message||error)});queue.index=index+1;
    }finally{if(queue.controller===controller)queue.controller=null}
   }
   if(window.StudioResearchStore&&queue.index===queue.items.length)await StudioResearchStore.remove("pendingPDF");
  }finally{queue.running=false;queue.controller=null}
  return queue;
 }
 window.StudioOpenLibrary={categories,queryFor,licenseFrom,pdfUrl,validPdf,duplicate,createQueue,pause,run};
})();
