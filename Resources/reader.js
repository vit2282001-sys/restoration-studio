"use strict";
const Reader=(()=>{
 const q=s=>document.querySelector(s),view=q("#pdfViewer"),frame=q("#pdfFrame");
 const pane=document.createElement("article"),tools=document.createElement("div"),toc=document.createElement("select");
 pane.id="bookText";tools.className="row bookControls";pane.hidden=true;
 frame.before(pane);view.querySelector(".pdf-viewer-head").after(tools);
 const index=new Map(),offline=new Set(),native=()=>!!window.webkit?.messageHandlers?.restoration;
 const button=(label,fn)=>{const b=node("button",label,"btn small");b.type="button";b.onclick=async()=>{try{await fn()}catch(e){status(e.message)}};return b};
 const status=t=>q("#pdfReadStatus").textContent=t;
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const decode=b=>new TextDecoder().decode(b);
 const packed=b=>{let s="";for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
 let keepModal=false;
 let generation=0,trail=[],zoom=1,current=null,context=null,previous=0;
 function extract(html,base,images){
  const t=document.createElement("template");t.innerHTML=html;
  const root=t.content.querySelector("main.quire-page,article,main,[role=main],.article-content")||t.content;
  root.querySelectorAll("title,script,style,template,nav,footer,form,iframe,object,aside[role=navigation],noscript,.quire-contents-buttons").forEach(n=>n.remove());
  const out=document.createElement("div");
  const allowed="p h1 h2 h3 h4 h5 h6 em strong i b u br hr ul ol li dl dt dd blockquote table thead tbody tr th td figure figcaption sup sub pre code caption".split(" ");
  function copy(src,parent,depth){
   if(depth>90)return;
   for(const x of src.childNodes){
    if(x.nodeType===3){parent.append(document.createTextNode(x.data));continue}
    if(x.nodeType!==1)continue;
    let tag=x.localName;
    if(tag==="img"||tag==="image"){
     const path=x.getAttribute("src")||x.getAttribute("href")||x.getAttribute("xlink:href");
     const src=path&&images?.(path);
     if(src){const img=document.createElement("img");if(src.startsWith("https:")){img.dataset.remote=src;img.alt="Иллюстрация у издателя";}else img.src=src;img.alt=x.getAttribute("alt")||"";parent.append(img)}
     continue;
    }
    let dest=parent;
    if(allowed.includes(tag)||tag==="a"||x.id){
     dest=document.createElement(allowed.includes(tag)||tag==="a"?tag:"span");parent.append(dest);
     if(x.id)dest.dataset.anchor=x.id;
     if(tag==="td"||tag==="th"){dest.colSpan=Math.min(24,x.colSpan||1);dest.rowSpan=Math.min(100,x.rowSpan||1)}
     if(tag==="a"&&x.getAttribute("href"))try{
      const link=new URL(x.getAttribute("href"),base);
      if(link.origin==="https://epub.invalid"||link.hash&&link.href.split("#")[0]===base){
       dest.href="#";dest.dataset.jump=link.href;
      }else if(link.protocol==="https:"){dest.href=link.href;dest.target="_blank";dest.rel="noopener noreferrer"}
     }catch{}
    }
    copy(x,dest,depth+1);
    if(["p","h1","h2","h3","tr","li","br","div"].includes(tag))parent.append("\n");
   }
  }
  copy(root,out,0);
  return {html:out.innerHTML,text:out.textContent.replace(/[ \t]+/g," ").replace(/\n\s*\n/g,"\n").trim(),base};
 }
 function epub(data){
  const files=new Map();let total=0,count=0;
  const zip=new fflate.Unzip(f=>{
   if(++count>5000)throw Error("Слишком много файлов EPUB");
   if(!/\.(opf|xml|html?|xhtml|png|jpe?g|gif|webp)$/i.test(f.name))return;
   const chunks=[];let size=0;
   f.ondata=(err,b,end)=>{
    if(err)throw err;
    if((total+=b.length)>96000000||(size+=b.length)>18000000)throw Error("Превышен размер распаковки EPUB");
    chunks.push(b);
    if(end){const data=new Uint8Array(size);let off=0;for(const c of chunks){data.set(c,off);off+=c.length}files.set(f.name,data)}
   };f.start();
  });
  zip.register(fflate.UnzipInflate);
  for(let i=0;i<data.length;i+=8192)zip.push(data.subarray(i,i+8192),i+8192>=data.length);
  const xml=k=>new DOMParser().parseFromString(decode(files.get(k)),"application/xml");
  const path=xml("META-INF/container.xml").querySelector("rootfile")?.getAttribute("full-path");
  if(!path||!files.has(path))throw Error("Не найден пакет EPUB");
  const opf=xml(path),items=new Map([...opf.querySelectorAll("manifest item")].map(i=>[i.id,i.getAttribute("href")]));
  const pages=[];
  for(const ref of opf.querySelectorAll("spine itemref")){
   const url=new URL(items.get(ref.getAttribute("idref")),"https://epub.invalid/"+path);
   const key=decodeURIComponent(url.pathname.slice(1));
   if(!files.has(key))throw Error("Отсутствует глава "+key);
   const page=extract(decode(files.get(key)).replace(/^[\s\S]*?<body(?:\s[^>]*)?>/i,""),url.href,p=>{
    const k=decodeURIComponent(new URL(p,url).pathname.slice(1)),b=files.get(k),m=k.match(/\.(jpe?g|png|webp|gif)$/i);
    if(!b||!m)return "";
    if((total+=b.length)>150000000)throw Error("Слишком много иллюстраций");
    return "data:image/"+m[1].replace(/jpg/i,"jpeg")+";base64,"+packed(b)
   });
   pages.push({...page,page:pages.length+1,title:page.text.slice(0,65)||key});
  }
  if(!pages.length)throw Error("Пустое оглавление EPUB");
  return pages;
 }
 function jump(n){
  if(!current)return;
  showPdfPage(Math.min(current.pageCount||Infinity,Math.max(1,n)));
 }
 function selected(){return String(getSelection()).trim().slice(0,6000)}
 const position=()=>Number(q("#pdfPage").value)||1;
 function anchor(){return "quote:"+current.id+":"+position()}
 function mark(text,start=0){
  if(!text)return;
  const i=pane.textContent.indexOf(text,start);if(i<0)return;
  const walker=document.createTreeWalker(pane,NodeFilter.SHOW_TEXT),range=document.createRange();let n,offset=0;
  while(n=walker.nextNode()){
   if(offset<=i&&i<offset+n.length)range.setStart(n,i-offset);
   if(offset<i+text.length&&i+text.length<=offset+n.length){
    range.setEnd(n,i+text.length-offset);
    const m=document.createElement("mark");m.append(range.extractContents());range.insertNode(m);m.scrollIntoView({block:"center"});return;
   }
   offset+=n.length;
  }
 }
 function scrollKey(){return "studio.read.position:"+current.id+":"+previous}
 function remember(){
  if(!current?.format||!previous||pane.hidden)return;
  try{localStorage.setItem(scrollKey(),String(pane.scrollTop))}catch{}
 }
 function render(n,asText=false){
  if(current!==activePdfRecord)return false;
  if(previous&&previous!==n){remember();trail.push(previous)}previous=n;toc.value=String(n);
  const page=current.textPages?.find(x=>x.page===n);
  pane.hidden=!(current.format||asText);frame.hidden=!pane.hidden;
  if(pane.hidden)return false;
  pane.replaceChildren();
  if(page?.html)pane.innerHTML=page.html;
  else pane.append(node("pre",page?.text||"Текст этой страницы ещё не распознан."));
  pane.scrollTop=0;
  try{pane.scrollTop=Number(localStorage.getItem(scrollKey()))||0}catch{}
  status((current.format|| (page?.ocr?"OCR · сверить с оригиналом":"Текстовый индекс PDF"))+" · "+n+" / "+current.pageCount);
  const k=anchor();
  StudioResearchStore.get(k).then(rows=>{if(current&&k===anchor()&&!pane.hidden)for(const h of rows||[]){const exact=pane.textContent.slice(h.offset,h.offset+h.text.length)===h.text;
    const i=exact?h.offset-h.prefix.length:pane.textContent.indexOf(h.prefix+h.text);
    if(i>=0&&(exact||i===pane.textContent.lastIndexOf(h.prefix+h.text))){const y=pane.scrollTop;mark(h.text,i+h.prefix.length);pane.scrollTop=y}}});
  const term=current.format?"":q("#pdfFind").value.trim();
  if(term){const i=pane.textContent.toLowerCase().indexOf(term.toLowerCase());if(i>=0)mark(pane.textContent.slice(i,i+term.length))}
  return true;
 }
 pane.onclick=e=>{
  const a=e.target.closest("[data-jump]");if(!a)return;e.preventDefault();
  const url=new URL(a.dataset.jump),p=current.textPages.find(p=>p.base===url.href.split("#")[0]);
  if(p)jump(p.page);
  [...pane.querySelectorAll("[data-anchor]")].find(x=>x.dataset.anchor===decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
 };
 function scale(step){
  zoom=Math.min(3,Math.max(.7,zoom+step));pane.style.fontSize=zoom+"em";
  frame.style.zoom=zoom;
 }
 function begin(rec){
  remember();current=rec;previous=0;trail=[];zoom=1;scale(0);tools.replaceChildren();toc.replaceChildren();
  q("#pdfFind").placeholder="Поиск в публикации";
  q("#pdfPage").setAttribute("aria-label",rec.format?"Раздел":"Страница");q("#pdfPage").max=rec.pageCount||"";
  toc.add(new Option("Оглавление",""));
  for(const p of rec.format?rec.textPages:rec.contents||[])if(p.page)toc.add(new Option(p.page+" · "+(p.title||p.text.slice(0,60)),p.page));
  toc.onchange=()=>{if(toc.value)jump(+toc.value)};
  tools.append(button("Назад",()=>{const n=trail.pop();if(n){previous=0;jump(n)}else view.close()}),button("‹",()=>jump(position()-1)),button("›",()=>jump(position()+1)));
  if(toc.options.length>1)tools.append(toc);
  if(rec.format==="HTML"){
   const headings=node("select","");headings.add(new Option("По разделам",""));
   const tmp=document.createElement("template");tmp.innerHTML=rec.textPages[0].html;
   [...tmp.content.querySelectorAll("h1,h2,h3,h4")].forEach((el,i)=>headings.add(new Option(el.textContent.trim().slice(0,90),String(i))));
   headings.onchange=()=>{if(headings.value)pane.querySelectorAll("h1,h2,h3,h4")[Number(headings.value)]?.scrollIntoView()};
   if(headings.options.length>1)tools.append(headings);
  }
  tools.append(button("−",()=>scale(-.15)),button("+",()=>scale(.15)),button("На весь экран",()=>view.classList.toggle("wide")));
  if(!rec.format)tools.append(button("Страница / текст",()=>render(position(),pane.hidden)));
  tools.append(button("Выделить",async()=>{
   const text=selected();if(!text||pane.hidden){status("Выделите фрагмент в текстовом представлении");return}
   const k=anchor(),selection=getSelection();
   if(!selection.rangeCount||!pane.contains(selection.getRangeAt(0).startContainer))return;
   const before=document.createRange(),start=selection.getRangeAt(0);
   before.selectNodeContents(pane);before.setEnd(start.startContainer,start.startOffset);
   const i=before.toString().length;
   if(pane.textContent.slice(i,i+text.length)!==text){status("Выделите фрагмент внутри одного абзаца");return}
   const rows=await StudioResearchStore.get(k)||[];
   rows.push({text,offset:i,prefix:pane.textContent.slice(Math.max(0,i-40),i),base:rec.textPages.find(x=>x.page===position())?.base});
   await StudioResearchStore.put(k,rows);render(position(),true)
  }),button("Перевод",async()=>{
   const k="translation:"+anchor(),value=await libraryInput("Перевод пользователя · укажите источник",await StudioResearchStore.get(k)||"");
   if(value!==null){await StudioResearchStore.put(k,value);if(value){render(position(),true);pane.prepend(node("blockquote","Перевод пользователя · "+value))}}
  }));
  if(rec.managed&&native())tools.append(button("Миниатюры",async()=>{
   const start=Math.max(1,position()-2),imgs=await nativeRequest("readingThumbs",{hash:rec.sha256,start});
   if(current!==rec)return;
   const box=q("#pdfTextHits");box.replaceChildren();
   imgs.forEach((src,i)=>{const b=button(String(start+i),()=>{jump(start+i);box.replaceChildren()}),pic=document.createElement("img");pic.src="data:image/jpeg;base64,"+src;pic.style.width="68px";b.prepend(pic);box.append(b)});
  }));
  if(rec.blob)tools.append(button("Сохранить копию",async()=>{
   if(native())return nativeRequest("readingCopy",{format:rec.format==="HTML"?"html":rec.format==="EPUB"?"epub":rec.format?"txt":"pdf",data:packed(new Uint8Array(await rec.blob.arrayBuffer()))});
   const a=node("a","");a.href=URL.createObjectURL(rec.blob);a.download=rec.filename||rec.title;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}));
  if(rec.format==="HTML"&&rec.sourceUrl?.startsWith("https://www.getty.edu/"))tools.append(button("Иллюстрации с Getty",()=>{
   for(const img of pane.querySelectorAll("img[data-remote]")){img.referrerPolicy="no-referrer";img.loading="lazy";img.src=img.dataset.remote;img.onerror=()=>{img.alt="Иллюстрация недоступна"}}
  }));
  if(rec.originalFormat==="epub")tools.append(button("EPUB",()=>openBook(rec)));
  if(context)tools.append(button("Методика",()=>{keepModal=true;view.close();openProtocol(context)}),button("Связанные материалы",()=>{keepModal=true;view.close();related(context)}));
 }
 view.addEventListener("close",()=>{if(view.open)return;remember();if(context&&!keepModal&&modal.open)modal.close();keepModal=false;current=null;context=null;pane.replaceChildren();pane.hidden=true;frame.hidden=false;frame.removeAttribute("src");if(activePdfUrl.startsWith("blob:"))URL.revokeObjectURL(activePdfUrl);activePdfUrl="";activePdfRecord=null});
  // A locator is scoped to the exact edition. Never use a rendered EPUB screen number.
 async function at(loc,source){
  await ready;
  if(loc.web){
   if(!offline.has(loc.web))throw Error("Локальная копия раздела отсутствует. Доступна ссылка издателя.");
   const rec=await acquire({...source,url:loc.web});
   await pdfOpen(rec,1);
   const term=loc.section.trim().toLowerCase();
   const heading=[...pane.querySelectorAll("h1,h2,h3,h4,h5,h6,dt")].find(h=>h.textContent.trim().toLowerCase().startsWith(term));
   if(heading){heading.scrollIntoView({block:"start"});return}
   const offset=pane.textContent.toLowerCase().indexOf(term);
   if(offset>=0){mark(pane.textContent.slice(offset,offset+term.length),offset);return}
   status("Указатель не найден в этой версии. Открыта публикация.");return;
  }
  if(native())await StudioLocal.loadManaged(nativeRequest);
  const hits=STUDIO_OPEN_PDF_CATALOG.filter(p=>p.sha256===loc.sha256);
  if(hits.length!==1)throw Error("В библиотеке нет однозначной копии этого издания");
  const rec=hits[0];
  if(loc.epub){
   if(rec.originalFormat!=="epub"||rec.originalHash!==loc.epub.hash)throw Error("Не совпадает редакция EPUB");
   return openBook(rec,loc.epub.quote||"","",loc.epub.href);
  }
  if(!Number.isInteger(loc.pdf)||loc.pdf<1||loc.pdf>rec.pageCount)throw Error("Страница вне издания");
  await pdfOpen({...rec,bundled:true},loc.pdf);
  if(!view.open)throw Error(q("#pdfStatus").textContent||"Проверьте доступность файла");
 }
 async function openBook(rec,fragment="",title="",href=""){
  const data=bytes(await nativeRequest("libraryEpub",{hash:rec.originalHash})),pages=epub(data);
  const candidates=[...fragment.split("\n").map(x=>x.trim()).filter(x=>x.length>26&&x.includes(" ")).map(x=>x.slice(0,64)),title,fragment.slice(0,60)].filter(Boolean);
  const descriptions=pages.map(p=>normalize(p.text));
  const chapter=href&&new URL(href,"https://epub.invalid/");
  let start=chapter&&pages.find(p=>decodeURIComponent(new URL(p.base).pathname)===decodeURIComponent(chapter.pathname));
  if(chapter&&!start)throw Error("Глава отсутствует в этой редакции");
  if(!start)for(const key of candidates){
   const text=normalize(key);if(text.length<18)continue;
   const matches=pages.filter((p,i)=>descriptions[i].includes(text));
   if(matches.length===1){start=matches[0];fragment=key;break}
  }
  await pdfOpen({...rec,managed:false,localOnly:false,id:rec.originalHash,originalFormat:null,format:"EPUB",blob:new Blob([data],{type:"application/epub+zip"}),filename:rec.originalHash+".epub",textPages:pages,pageCount:pages.length},start?.page);
  if(chapter?.hash){
   const el=[...pane.querySelectorAll("[data-anchor]")].find(x=>x.dataset.anchor===decodeURIComponent(chapter.hash.slice(1)));
   if(el)el.scrollIntoView();else status("Якорь не найден. Открыта глава.");
  }
  if(start&&fragment){const i=pane.textContent.toLowerCase().indexOf(fragment.toLowerCase());if(i>=0)mark(pane.textContent.slice(i,i+fragment.length))}
  if(fragment&&!start)status("Фрагмент не найден однозначно. Используйте поиск по книге.");
 }
 function findText(){
  if(!current?.format)return false;
  const term=q("#pdfFind").value.trim().toLowerCase();
  if(!term)return false;
  const matches=[];
  for(const p of current.textPages){
   const el=document.createElement("template");
   if(p.html)el.innerHTML=p.html;
   const source=p.html?el.content.textContent:p.text;
   const lower=source.toLowerCase();
   for(let i=lower.indexOf(term);i>=0;i=lower.indexOf(term,i+term.length)){
    matches.push({page:p.page,start:i,word:source.slice(i,i+term.length)});
   }
  }
  const input=q("#pdfFind");
  if(!matches.length){status("Совпадений нет");return true}
  const index=input.dataset.last===term?(Number(input.dataset.step)+1)%matches.length:0;
  input.dataset.last=term;input.dataset.step=index;
  const hit=matches[index];jump(hit.page);mark(hit.word,hit.start);
  status("Совпадение "+(index+1)+" / "+matches.length+" · раздел "+hit.page);return true;
 }
 const idFor=r=>"article:"+keyOf(r);
 const mappings=new Map();
 function connectLibrary(){
  for(const r of records){
   if(!r.author||r.title.length<18)continue;
   const title=normalize(r.title).replace(/ +/g,"");
   const author=normalize(r.author).split(" ").find(t=>t.length>=4);
   if(!author)continue;
   const links=StudioProtocols.methods.filter(m=>{
    if(m.publication.url!==r.url||!normalize(m.publication.authors).includes(author))return false;
    const label=normalize(m.publication.title).replace(/ +/g,"");
    return (label.includes(title)||title.includes(label))&&m.refs.some(ref=>!StudioTreatments.web[ref]&&StudioTreatments.resolve(ref,STUDIO_OPEN_PDF_CATALOG).record);
   });
   if(links.length&&new Set(links.map(m=>m.source)).size===1)mappings.set(r,links[0]);
  }
 }
 const local=r=>mappings.has(r)||offline.has(r.url)||saved.has(keyOf(r));
 function htmlPage(data,url){
  const raw=decode(data),html=raw.includes("\uFFFD")?new TextDecoder("windows-1251").decode(data):raw;
  if(/captcha|just a moment\.\.\.|access denied/i.test(html.slice(0,1200)))throw Error("Издатель ограничил доступ");
  const page=extract(html,url,path=>{
   if(!url.startsWith("https://www.getty.edu/publications/conserving-canvas/")||!/^\/publications\/conserving-canvas\/iiif\/[a-zA-Z0-9_/-]+\.jpg$/.test(path))return "";
   return "https://www.getty.edu"+path;
  });
  if(page.text.length<450||!/<(?:article|main|p)\b/i.test(html)||/artistic-heritage-\d+\.aspx/.test(url))throw Error("Полный текст не обнаружен");
  return {...page,page:1};
 }
 async function acquire(r,save=false,limit=Infinity){
  await shelfReady;
  const k=keyOf(r),id=idFor(r);
  if(saved.has(k)){
   const raw=await StudioResearchStore.get(id);
   if(raw&&raw.text===saved.get(k))return raw.pdf?pdfTx("readonly",s=>s.get(raw.pdf)).then(restorePdfBlob):textRecord(r,[htmlPage(bytes(raw.raw),r.url)],"HTML",bytes(raw.raw));
   return textRecord(r,[{page:1,text:saved.get(k)}],"Локальный текст");
  }
  await ready;
  const cached=offline.has(r.url);
  const data=bytes(await nativeRequest(cached?"articleRead":"articleFetch",{url:r.url}));
  if(data.length>limit)throw Error("Недостаточно места по лимиту");
  if(decode(data.slice(0,5))==="%PDF-"){
   const hash=await digest(data),prev=(await pdfAll()).find(p=>p.sha256===hash);
   let record=prev;
   if(!record){
    const index=await nativeRequest("articleIndexPDF",{data:packed(data)});
    if(index.sha256!==hash)throw Error("Нарушена целостность PDF");
    record={id:"article-"+hash,title:r.title,author:r.author,sourceUrl:r.url,source:r.source,year:r.year,filename:hash+".pdf",size:data.length,sha256:hash,blob:new Blob([data],{type:"application/pdf"}),textPages:index.pages,pageCount:index.pageCount,indexedPageCount:index.pages.length,preview:index.preview,fullTextStatus:"downloaded",pageSource:"pdf"};
   }
   if(save){if(!prev)await pdfPut(record);const text=record.textPages.map(p=>p.text).join("\n");await StudioResearchStore.put(id,{pdf:record.id,text});await storeText(k,text)}
   return record;
  }
  const page=htmlPage(data,r.url);
  if(!cached&&!r.url.startsWith("https://www.getty.edu/publications/conserving-canvas/")){
   const tokens=normalize(r.title).split(" ").filter(t=>t.length>=5);
   if(tokens.length&&!tokens.some(term=>normalize(page.text).includes(term)))throw Error("Текст не удалось сопоставить с заголовком");
  }
  if(save&&!cached){
   await StudioResearchStore.put(id,{text:page.text,raw:packed(data)});
   await storeText(k,page.text);
  }
  return textRecord(r,[page],"HTML",data);
 }
 function textRecord(r,pages,format,data){
  return {id:idFor(r),title:r.title,source:r.source,author:r.author,sourceUrl:r.url,format,textPages:pages,pageCount:pages.length,filename:r.title+(data?".html":".txt"),blob:new Blob([data||pages[0].text],{type:data?"text/html":"text/plain"})};
 }
 async function article(r,save=false,ctx=null){
  if(mappings.has(r)&&!ctx&&!saved.has(keyOf(r)))return method(mappings.get(r));
  const ticket=++generation;
  const msg=q("#msg");msg.textContent=local(r)?"Открываю локальную копию…":"Получаю публикацию…";
  try{
   const rec=await acquire(r,save);
   if(ticket!==generation)return;
   if(save)search();
   msg.textContent="";context=ctx;await pdfOpen(rec);
   if(ctx&&rec.format==="HTML"){
    const anchor=ctx.fragment;
    if(anchor){
     const key=pane.textContent.indexOf(anchor);
     if(key>=0)mark(anchor,key);
    }
   }
   if(!local(r))tools.append(button("Скачать в библиотеку",async()=>{
    if(rec.format==="HTML"){
     const text=rec.textPages[0].text;
     await StudioResearchStore.put(idFor(r),{text,raw:packed(new Uint8Array(await rec.blob.arrayBuffer()))});await storeText(keyOf(r),text)
    }else{await pdfPut(rec);const text=rec.textPages.map(p=>p.text).join("\n");await StudioResearchStore.put(idFor(r),{pdf:rec.id,text});await storeText(keyOf(r),text)}
    status("Сохранено в библиотеке");search()
   }));
   return true;
  }catch(e){
   const error="Не удалось открыть публикацию · "+e.message;msg.textContent=error;
   if(modal.open)q("#reading").prepend(node("p",error,"negative"));
   else{q("#readTitle").textContent=r.title;q("#reading").replaceChildren(node("p",error));scienceLink(q("#reading"),{title:"Сайт издателя",url:r.url});modal.showModal()}
   return false;
  }
 }
 function related(r){
  const body=q("#reading");body.replaceChildren();q("#readTitle").textContent=r.title;
  tabs(r);methodSection(body,"Материалы",r.material);
  for(const id of r.materials){const m=resolveMaterial(id);if(m)body.append(button(m.name,()=>{openMaterial(m);q("#reading").prepend(button("К методике",()=>related(r)))}))}
  for(const c of [...protocols.changes,...protocols.cases].filter(x=>x.method===r.id))methodSection(body,c.author||"Документированный случай",c.text||c.title);
  for(const other of protocols.methods.filter(x=>x!==r&&(x.task===r.task||x.source===r.source)))body.append(button(other.publication.year+" · "+other.title,()=>method(other)));
  body.scrollTop=0;
 }
 function tabs(r){
  const row=node("div","","row methodTabs");
  row.append(button("Статья",()=>method(r)),button("Методика",()=>openProtocol(r)),button("Связанные материалы",()=>related(r)));
  const editions=protocols.methods.filter(x=>x!==r&&x.task===r.task&&x.source!==r.source);
  if(editions.length){
   const sel=node("select","");sel.add(new Option("Другие публикации и редакции",""));
   for(const m of editions)sel.add(new Option(m.publication.year+" · "+m.title,m.id));
   sel.onchange=()=>{const m=editions.find(m=>m.id===sel.value);if(m)method(m)};row.append(sel);
  }
  q("#reading").prepend(row);
 }
 async function method(r){
  openProtocol(r);
  const ticket=++generation;
  try{
   if(native())await StudioLocal.loadManaged(nativeRequest);
   if(ticket!==generation||!modal.open)return;
   const web=records.find(x=>x.url===r.publication.url&&["article","poster","material"].includes(x.type));
   if(web&&r.publication.access==="HTML"&&(native()||local(web)))return article(web,false,r);
   const ref=r.refs.find(x=>!treatments.web[x]);
   if(!ref)throw Error("Доступна ссылка издателя");
   const {record,page}=treatments.resolve(ref,STUDIO_OPEN_PDF_CATALOG);
   if(!record)throw Error("Нет однозначной локальной копии");
   context=r;
   if(record.originalFormat==="epub"){
    const target=record.textPages.find(x=>x.page===page)?.text||"";
    await openBook(record,target,r.publication.title);
    tools.append(button("Текстовая копия PDF",()=>pdfOpen({...record,bundled:true},page)));
   }else await pdfOpen({...record,bundled:true},page);
   if(!view.open)throw Error(q("#pdfStatus").textContent||"Файл недоступен");
  }catch(e){context=null;q("#reading .methodTabs")?.after(node("small","Статья · "+e.message,"sub"))}
 }
 function batchControls(){
  const cfgKey="reader:acquisition";
  let running=false,stop=false;
  const panel=disclosure(q("#personal"),"Пакетное получение");
  const auto=document.createElement("input"),limit=document.createElement("input"),info=node("p","","sub");
  auto.type="checkbox";limit.type="number";limit.min="1";limit.max="4096";limit.value="100";
  limit.style.width="6em";
  const label=node("label"," При открытии библиотеки · Getty и доступные проверенные PDF");label.prepend(auto);
  const persist=()=>StudioResearchStore.put(cfgKey,{auto:auto.checked,limit:Number(limit.value)});
  const halt=button("Остановить",()=>{stop=true});halt.hidden=true;
  const run=async()=>{
   if(running)return;
   if(!limit.checkValidity()||!limit.value){info.textContent="Лимит от 1 до 4096 МБ";return}
   running=true;stop=false;halt.hidden=false;
   let added=0,skipped=0,errors=[],used=0;
   try{
    await Promise.all([ready,shelfReady,StudioLocal.loadManaged(nativeRequest)]);
    const cap=Math.floor(Number(limit.value)*1048576);
    const ledger=await StudioResearchStore.get("reader:batchSizes")||{};
    used=Object.values(ledger).reduce((a,b)=>a+b,0);
    const list=records.filter(r=>r.url.startsWith("https://www.getty.edu/publications/conserving-canvas/"));
    const existing=await pdfAll();
    for(const r of [...list,...STUDIO_DOMESTIC]){
     if(stop)break;
     const key=r.url||r.id;
     if(r.url&&local(r)||r.domestic&&existing.some(x=>x.sha256===r.sha256)){skipped++;continue}
     info.textContent="Получение · "+r.title;
     try{
      const room=cap-used;
      if(room<=0||r.domestic&&(!r.size||r.size>room)){skipped++;continue}
      const record=r.domestic?(await downloadOpenCandidate({...r,verified:true,pdfUrl:r.publisherPdfUrl},new AbortController().signal,{bytes:0,items:[r],done:[],errors:[],cancelled:new Set(),index:1})).record:await acquire(r,true,room);
      if(!record?.blob){skipped++;continue}
      const size=record.blob.size;
      ledger[key]=size;used+=size;added++;await StudioResearchStore.put("reader:batchSizes",ledger);
     }catch(e){errors.push(r.title+" · "+e.message)}
     await new Promise(resolve=>setTimeout(resolve,750));
    }
   }finally{
    halt.hidden=true;running=false;search();
    info.textContent=(stop?"Остановлено. ":"")+"Добавлено "+added+" · пропущено "+skipped+" · файлы очереди "+pdfHumanSize(used)+" · ошибок "+errors.length+" "+errors.join(" / ");
   }
  };
  panel.append(label,node("span"," Лимит исходных файлов очереди, МБ "),limit,button("Получить",run),halt,info);
  auto.onchange=()=>{if(!auto.checked)stop=true;persist()};
  limit.onchange=()=>{if(limit.checkValidity()&&limit.value)persist()};
  StudioResearchStore.get(cfgKey).then(cfg=>{if(cfg){limit.value=cfg.limit;auto.checked=cfg.auto;if(cfg.auto)run().catch(e=>info.textContent=e.message)}});
 }
 document.addEventListener("DOMContentLoaded",()=>{
  if(native())batchControls();
  const file=document.createElement("input");
  file.type="file";file.accept=".txt,.epub,.html,.htm";file.hidden=true;
  file.onchange=async()=>{
   const f=file.files[0];file.value="";if(!f)return;
   try{
    if(f.size>64000000)throw Error("Файл больше 64 МБ");
    const data=new Uint8Array(await f.arrayBuffer()),format=/\.epub$/i.test(f.name)?"EPUB":/\.html?$/i.test(f.name)?"HTML":"TXT";
    const pages=format==="EPUB"?epub(data):[format==="HTML"?{...extract(decode(data),"https://epub.invalid/local"),page:1}:{text:decode(data),page:1}];
    const id=await digest(data);
    await pdfOpen({format,id,title:f.name,filename:f.name,blob:f,textPages:pages,pageCount:pages.length,source:"Личный файл"});
   }catch(e){q("#msg").textContent=e.message}
  };
  q("#personal").append(button("Открыть EPUB, HTML, TXT",()=>file.click()),file);
 });
 async function source(doi,page){
  try{
   if(native())await StudioLocal.loadManaged(nativeRequest);
   const item=STUDIO_OPEN_PDF_CATALOG.find(x=>x.doi===doi||x.sourceUrl===doi);
   if(!item)throw Error("Файл отсутствует в библиотеке. Используйте ссылку издателя.");
   await pdfOpen({...item,bundled:true},page);
   if(!view.open)throw Error(q("#pdfStatus").textContent);
  }catch(e){q("#reading").prepend(node("p",e.message,"negative"));q("#reading").scrollTop=0}
 }
 const ready=new Promise(resolve=>document.addEventListener("DOMContentLoaded",resolve,{once:true})).then(async()=>{
  if(!native())return;
  try{
   const urls=await nativeRequest("articleIndex");
   await StudioLocal.loadManaged(nativeRequest);
   connectLibrary();
   for(const u of urls)offline.add(u);
   if(!urls.length&&mappings.size&&["publications","shelf"].includes(modeKey))search();
   if(urls.length){
    if(["publications","shelf"].includes(modeKey))search();
    const data=JSON.parse(await nativeRequest("articleSearch"));
    for(const [u,text] of Object.entries(data))if(offline.has(u))index.set(u,normalize(text));
    if(q("#q").value&&["publications","shelf"].includes(modeKey))search();
   }
  }catch(e){q("#msg").textContent=e.message}
 });
 return {at,source,findText,indexPDF:data=>nativeRequest("articleIndexPDF",{data:packed(data)}),index,begin,render,selected,article,openBook,method,tabs,offline,local,extract,epub,htmlPage,acquire,ready};
})();
