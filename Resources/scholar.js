"use strict";
window.StudioScholar = (() => {
 const E=window.StudioEvidence;
 const providers={crossref:"Crossref",openalex:"OpenAlex",doaj:"DOAJ",europepmc:"Europe PMC",core:"CORE"};
 const credentials={};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const limits=new Map(),chains=new Map();
 function request(url,read,options={}){
  const host=new URL(url).hostname;
  const task=(chains.get(host)||Promise.resolve()).catch(()=>{}).then(async()=>{
   for(let i=0;i<3;i++){
    const delay=(limits.get(host)||0)-Date.now();
    if(delay>5000)throw Error("Лимит запросов до "+new Date(limits.get(host)).toLocaleTimeString());
    if(delay>0)await wait(delay);
    if(options.signal?.aborted)throw new DOMException("Остановлено","AbortError");
    const controller=new AbortController(),abort=()=>controller.abort();
    options.signal?.addEventListener("abort",abort,{once:true});
    const timer=setTimeout(abort,options.timeout||12000);
    limits.set(host,Date.now()+(options.spacing??1100));
    try{
     const res=await (options.fetcher||fetch)(url,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:controller.signal,headers:options.headers});
     if(res.ok)return await read(res);
     const err=Object.assign(Error("HTTP "+res.status),{status:res.status});
     if([429,502,503,504].includes(res.status)){
      const retry=res.headers?.get("Retry-After");
      const ms=retry?(/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now()):0;
      limits.set(host,Date.now()+Math.max(ms||0,options.spacing??1100*2**i));
      if(ms>5000)err.stop=true;
     }else err.stop=true;
     throw err;
    }catch(error){
     if(options.signal?.aborted)throw new DOMException("Остановлено","AbortError");
     if(i===2||error.stop||error instanceof SyntaxError)throw controller.signal.aborted?Error("Тайм-аут"):error;
     if(!error.status)await wait(options.spacing??600*2**i);
    }finally{clearTimeout(timer);options.signal?.removeEventListener("abort",abort)}
   }
  });
  chains.set(host,task);
  return task;
 }
 const safe=url=>/^https:\/\/[^/\s]+\/\S+$/i.test(url||"")?url:"";
 const plain=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,5000);
 const authors=rows=>(rows||[]).map(x=>x.author?.display_name||x.name||[x.given,x.family].filter(Boolean).join(" ")).filter(Boolean).join(", ");
 function unpack(index){
  const words=[];
  for(const [w,ps] of Object.entries(index||{}))for(const p of ps)if(Number.isInteger(p)&&p>=0&&p<3000)words[p]=w;
  return words.join(" ");
 }
 function map(provider,w){
  let title,author,date,doi,url,abstract,publisher,language,oa;
  if(provider==="crossref"){
   title=w.title?.[0];author=authors(w.author);date=w.published?.["date-parts"]?.[0]?.join("-");
   doi=w.DOI;url=w.URL;abstract=w.abstract;publisher=w.publisher;language=w.language;
  }else if(provider==="openalex"){
   title=w.display_name;author=authors(w.authorships);date=w.publication_date||w.publication_year;doi=w.doi;
   url=w.primary_location?.landing_page_url||w.id;abstract=unpack(w.abstract_inverted_index);
   publisher=w.primary_location?.source?.display_name;language=w.language;oa=w.open_access?.is_oa;
  }else if(provider==="doaj"){
   const b=w.bibjson;title=b.title;author=authors(b.author);date=b.year;doi=b.identifier?.find(x=>x.type==="doi")?.id;
   url=b.link?.find(x=>x.type==="fulltext")?.url||"https://doaj.org/article/"+w.id;
   abstract=b.abstract;publisher=b.journal?.title;language=b.language?.[0];oa=true;
  }else if(provider==="core"){
   title=w.title;author=authors(w.authors);date=w.publishedDate||w.yearPublished;doi=w.doi;
   url="https://core.ac.uk/works/"+w.id;abstract=w.abstract;publisher=w.publisher;language=w.language?.code;oa=!!w.downloadUrl;
  }else{
   title=w.title;author=w.authorString;date=w.firstPublicationDate||w.pubYear;doi=w.doi;
   if(w.source&&w.id)url="https://europepmc.org/article/"+encodeURIComponent(w.source)+"/"+encodeURIComponent(w.id);
   abstract=w.abstractText;publisher=w.journalInfo?.journal?.title||w.journalTitle;language=w.language;oa=w.isOpenAccess==="Y";
  }
  doi=E.doi(doi);
  return {title:plain(title),author:plain(author),date:String(date||"").slice(0,10),year:Number(String(date||"").slice(0,4))||null,
   doi,sourceUrl:safe(url)||(doi?"https://doi.org/"+doi:""),publisher:plain(publisher),abstract:plain(abstract),
   language:String(language||"").slice(0,2).toLowerCase(),provider,source:providers[provider],oa:!!oa,lastChecked:today()};
 }
 // Same year and title alone do not identify a publication. Keep the date, author and
 // issue in the fallback identity, even when an entire volume has just one landing page.
 function publicationKey(p){
  const doi=E.doi(p.doi);
  if(doi)return doi;
  const title=E.norm(p.title);
  if(!title)return "";
  const origin=p.sourceUrl||p.url||p.id||p.sha256||"";
  return JSON.stringify([origin,title,E.norm(p.author),p.year||"",p.issue||"",p.printedPages||""]);
 }
 function inDigest(d,p){
  const old=p.sourceUrl||p.id;
  return d.keys.includes(publicationKey(p))||!!old&&d.keys.includes(p.domestic?old+"#"+E.norm(p.title):old);
 }
 function dedupe(items){
  const out=[],byKey=new Map(),byHash=new Map();
  for(const p of items){
   const k=publicationKey(p);
   if(!p.title||!k)continue;
   const hash=p.sha256||p.expectedSha256;
   // A compilation may share one binary file across independently cited articles.
   const byFile=hash?byHash.get(hash):undefined;
   const candidate=out[byFile];
   const sameWork=candidate&&E.norm(candidate.title)===E.norm(p.title)&&
     !(E.doi(candidate.doi)&&E.doi(p.doi)&&E.doi(candidate.doi)!==E.doi(p.doi));
   const index=byKey.get(k)??(sameWork?byFile:undefined);
   if(index===undefined){byKey.set(k,out.length);if(hash)byHash.set(hash,out.length);out.push(p);continue}
   const old=out[index];
   const rich=x=>(x.file?8:0)+(x.localOnly?4:0)+(x.domestic?2:0)+(x.downloadUrl?1:0);
   const [primary,other]=rich(old)>=rich(p)?[old,p]:[p,old];
   const merged={...primary};
   for(const [field,value] of Object.entries(other))if(!["__proto__","constructor","prototype"].includes(field)&&(merged[field]==null||merged[field]===""))merged[field]=value;
   if(p.domestic||old.domestic||p.language==="ru"||old.language==="ru")merged.domestic=true;
   merged.keywords=E.unique([old.keywords,p.keywords].flat().filter(Boolean));
   merged.alternateSources=E.unique([old.alternateSources,p.alternateSources,p.sourceUrl,old.sourceUrl].flat().filter(Boolean));
   out[index]=merged;
   byKey.set(k,index);if(hash)byHash.set(hash,index);
  }
  return out;
 }
 const key=publicationKey;
 function query(provider,terms,recent){
  const text=terms.length?"art conservation "+terms.join(" "):"painting conservation cultural heritage";
  const since=new Date(Date.now()-365*86400000).toISOString().slice(0,10);
  const recentFilter=recent?{"filter":"from-pub-date:"+since}:{};
  if(provider==="crossref")return "https://api.crossref.org/works?"+new URLSearchParams({"query.bibliographic":text,rows:12,...recentFilter});
  if(provider==="openalex")return "https://api.openalex.org/works?"+new URLSearchParams({search:text,per_page:12,...(recent?{filter:"from_publication_date:"+since}:{}),...(credentials.openalex?{api_key:credentials.openalex}:{})});
  if(provider==="doaj")return "https://doaj.org/api/search/articles/"+encodeURIComponent('"'+(terms[0]||"cultural heritage")+'" AND conservation')+"?pageSize=12";
  if(provider==="core")return "https://api.core.ac.uk/v3/search/works/?"+new URLSearchParams({q:text,limit:10});
  const q='(TITLE_ABS:"cultural heritage" OR TITLE_ABS:"wall painting" OR TITLE_ABS:"painting conservation")'+terms.map(x=>' AND TITLE_ABS:"'+x+'"').join("")+(recent?" AND FIRST_PDATE:["+since+" TO 3000-01-01]":"");
  return "https://www.ebi.ac.uk/europepmc/webservices/rest/search?"+new URLSearchParams({query:q,pageSize:12,format:"json",resultType:"core"});
 }
 async function search(entities=[],{recent=false,force=false,fetcher,cache,provider="all",topic=""}={}){
  // Rebuild terms from known labels. Never send titles, excerpts, profile fields or filenames.
  const terms=["canvas lining","varnish removal","paint consolidation","wooden panel","inpainting","modern painting"].includes(topic)?[topic]:E.keywords(entities).slice(0,2);
  const results=await Promise.all(Object.keys(providers).filter(p=>(provider==="all"||p===provider)&&(p!=="core"||credentials.core)).map(async p=>{
   const id=["search",p,recent,...terms].join("|");
   try{
    const old=cache&&!force&&await cache.get(id);
    if(old&&Date.now()-old.at<6*3600000)return {items:old.items,provider:p,cached:true};
    const data=await request(query(p,terms,recent),r=>r.json(),{fetcher,headers:p==="core"?{Authorization:"Bearer "+credentials.core}:{}});
    const rows=data.message?.items||data.results||data.resultList?.result;
    if(!Array.isArray(rows))throw Error("Неизвестный формат ответа");
    const items=rows.map(w=>map(p,w)).filter(x=>x.sourceUrl&&x.title);
    if(cache)await cache.put(id,{items,at:Date.now()});
    return {items,provider:p};
   }catch(error){return {items:[],provider:p,error:error.status?"HTTP "+error.status:error.name==="TypeError"?"Сеть или политика доступа браузера":error.message}}
  }));
  return {items:dedupe(results.flatMap(r=>r.items)),status:results.map(r=>providers[r.provider]+" · "+(r.error||r.items.length+(r.cached?" (кэш)":""))),ok:results.some(r=>!r.error),terms};
 }
 async function unpaywall(item){
  if(!credentials.email||!E.doi(item.doi))throw Error("Укажите контактный адрес Unpaywall и выберите публикацию с DOI.");
  const url="https://api.unpaywall.org/v2/"+E.doi(item.doi)+"?"+new URLSearchParams({email:credentials.email});
  const result=await request(url,r=>r.json());
  return safe(result.best_oa_location?.url_for_landing_page)||safe(result.best_oa_location?.url);
 }
 function today(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
 function digest(prev,result,day=today()){
  const items=dedupe([...(prev.items||[]),...result.items]);
  const seen=new Set((prev.items||[]).map(key));
  const fresh=items.filter(x=>!seen.has(key(x))).map(key);
  const earlier=(prev.history||[]).find(x=>x.day===day);
  const entry={day,keys:E.unique([...(earlier?.keys||[]),...fresh]),status:result.status};
  return {items,history:[entry,...(prev.history||[]).filter(x=>x.day!==day)],lastDay:day,status:result.status};
 }
 function rank(p,profile,projects=[],archive=[]){
  const body=[p.title,p.abstract,p.category,p.keywords].join(" "),words=E.norm(body);
  const entities=E.extract(body),terms=new Set(entities.map(x=>x.label));
  const why=[],tags=new Set([/^ru(?:s|[-_].*)?$/i.test(p.language)||p.domestic?"ru":"world"]);
  let score=0;
  if(p.year>=new Date().getFullYear()-1&&p.year<=new Date().getFullYear()){score++;tags.add("recent")}
  for(const e of entities){
   if(["material","pigment","binder","technique","treatment","operation"].includes(e.kind))tags.add("materials");
   if(e.kind==="method")tags.add("methods");
   if(["damage","condition"].includes(e.kind))tags.add("diagnosis");
  }
  if(profile.personal!==false){
   const add=(name,values,weight,tag)=>{
    const matches=E.unique((values||[]).filter(x=>x&&(terms.has(x)||words.includes(E.norm(x))||E.extract(x).some(e=>terms.has(e.label)))));
    if(matches.length){score+=weight;why.push(name+" · "+matches.slice(0,3).join(", "));tags.add(tag)}
   };
   add("Специализация",profile.specialties,5,"recommended");
   add("Интересы",profile.interests,3,"recommended");
   add("Материалы",profile.materials,4,"recommended");
   add("Методы",profile.methods,4,"recommended");
   add("Проекты",projects,6,"projects");
   add("Архив",archive,2,"projects");
   if(profile.languages?.includes(p.language)){score++;why.push("Язык · "+p.language)}
   if(profile.sources?.includes(p.provider)){score++;why.push("Источник · "+p.source)}
  }
  if(!why.length)why.push(tags.has("recent")?"Публикация текущего или предыдущего года":"Общая подборка по реставрации");
  return {p,score,why,tags};
 }
 return {providers,credentials,request,search,unpaywall,rank,digest,today,map,key,dedupe,inDigest};
})();
