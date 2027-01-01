"use strict";
window.StudioWorkspace=(()=>{
 const E=window.StudioEvidence,S=window.StudioScholar,db=window.StudioResearchStore;
 const specialties=["Станковая живопись","Монументальная живопись","Иконопись","Графика","Бумага и архивные документы","Деревянная скульптура","Камень","Металл","Керамика","Стекло","Текстиль","Археологические материалы","Декоративно-прикладное искусство","Современное искусство","Превентивная консервация","Научные исследования"];
 const defaults=()=>({specialties:[],interests:[],materials:[],methods:[],languages:["ru","en"],sources:[],personal:true,auto:true,ai:false});
 let profile=defaults(),archive=[],monitor={items:[],history:[]},saved=[],setup=false,loading=false;
 let docId="",draft="",report=null,remote=[],networkInfo="",category="all",day="",fileStage="finished",importing=false,importInfo="";
 const link=(url,title)=>/^https:\/\//.test(url)?'<a class="link" rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+esc(title)+' ↗</a>':"";
 const action=(id,label,primary=false,value="")=>button(label,"ri-"+id,primary?"btn primary":"btn small",'data-key="'+esc(value)+'"');
 const banner=(name,summary,tools="")=>'<header class="ri-head"><div><small>RESTORATION STUDIO 2.7.0　 /　 SCIENTIFIC VALIDATION</small><h2>'+name+'</h2><p>'+esc(summary)+'</p></div><div class="flex">'+tools+'</div></header>';
 const tags=xs=>xs.map(t=>'<span class="ri-tag">'+esc(t)+'</span>').join("");
 const page=body=>'<div class="ri">'+body+'</div>';
 const fieldList=(name,label,placeholder)=>'<label>'+label+'<input id="ri-'+name+'" maxlength="600" placeholder="'+placeholder+'" value="'+esc(profile[name].join(", "))+'"></label>';
 const checks=(name,options)=>Object.entries(options).map(([v,l])=>'<label class="ri-check"><input type="checkbox" name="'+name+'" value="'+esc(v)+'" '+(profile[name].includes(v)?"checked":"")+'>'+esc(l)+'</label>').join("");
 const toggle=(id,label)=>'<label class="ri-check"><input type="checkbox" id="ri-'+id+'" '+(profile[id]?"checked":"")+'>'+label+'</label>';
 function profilePage(){
  return page(banner(setup?"Настройте рабочее пространство":"Профессиональный профиль","Выбор можно изменить в настройках. Регистрация не требуется.",setup?action("skip","Пропустить"):"")+
   '<section class="panel"><h3>Специализации</h3><div class="ri-options">'+checks("specialties",Object.fromEntries(specialties.map(x=>[x,x])))+'</div></section>'+
   '<section class="panel"><h3>Приоритеты поиска</h3><div class="ri-grid">'+fieldList("interests","Интересы через запятую","Стратиграфия, история искусства")+fieldList("materials","Материалы","Холст, левкас")+fieldList("methods","Методы","XRF, FTIR")+fieldList("languages","Языки литературы","ru, en, it")+'</div><h4>Предпочитаемые источники</h4><div class="ri-options">'+checks("sources",S.providers)+'</div></section>'+
   '<section class="panel"><h3>Данные на этом устройстве</h3>'+toggle("personal","Учитывать профиль, паспорта и архив при сортировке")+toggle("auto","Ежедневно проверять научные каталоги по общей теме реставрации")+
   (native?toggle("ai","Разрешить показ команды OpenAI с отдельным подтверждением отправки"):"")+
   '<p class="muted">Автоматический запрос общий для всех. Документы и профиль остаются на устройстве. После сохранения можно добавить папку с паспортами.</p>'+
   '<div class="flex">'+action("save","Сохранить профиль",true)+action("saveArchive","Сохранить и импортировать архив")+(setup?"":action("clear","Очистить профиль"))+'</div></section>');
 }
 function draftHints(){
  if(!profile.personal||!archive.length)return "";
  const headings=E.unique(archive.flatMap(x=>x.sections)).slice(0,7);
  const terms=E.unique(archive.flatMap(x=>x.terms)).slice(0,15);
  return '<details class="panel ri"><summary>Подсказки из локального архива</summary><p>Проверьте полноту описания по структуре прошлых паспортов. Термины ниже служат напоминанием. Условия и результаты проверяйте заново для каждого объекта.</p>'+
    tags(terms)+(headings.length?'<p>'+esc(headings.join(" · "))+'</p>':"")+'</details>';
 }
 function settingsBlock(){
  return '<section class="panel ri"><h3>Scientific Validation</h3><div class="flex">'+button("Профессиональный профиль","nav","btn",'data-id="profile"')+button("Архив паспортов","nav","btn",'data-id="archive"')+'</div>'+
   '<details><summary>Доступ к научным каталогам</summary><p>Ключи и контактный адрес используются только до закрытия окна. Адрес передаётся Unpaywall по кнопке проверки DOI.</p><div class="ri-grid">'+
   [["openalex","OpenAlex · ключ по желанию"],["core","CORE · ключ API"],["email","Unpaywall · email"]].map(([key,title])=>'<label>'+title+'<input type="'+(key==="email"?"email":"password")+'" autocomplete="off" id="key-'+key+'" placeholder="'+(S.credentials[key]?"Задан для сеанса":"Не задан")+'"></label>').join("")+'</div><div class="flex">'+action("keys","Применить для сеанса")+action("forgetKeys","Забыть ключи")+'</div></details></section>';
 }
 function archivePage(){
  return page(banner("Архив паспортов","Индекс хранит термины и выдержки на этом устройстве. Прошлые решения служат только для подбора литературы.")+
   '<section class="panel"><div class="flex"><select id="ri-stage"><option value="finished">Завершённые работы</option><option value="working" '+(fileStage==="working"?"selected":"")+'>В работе</option></select>'+action("files","Выбрать документы",true)+action("folder","Импортировать папку")+
   '</div><p class="muted">DOCX, TXT, MD'+(native?", DOC, RTF, PDF":window.studioPdfText?", PDF":" · PDF доступен в настольной сборке")+' · до 32 МБ на файл. Оригиналы остаются на месте.</p><div id="ri-import" role="status">'+esc(importInfo)+'</div></section>'+
   '<h3>В индексе · '+archive.length+'</h3>'+archive.map(x=>'<article class="panel"><div class="section-title"><h3>'+esc(x.name)+'</h3>'+action("remove","Убрать из индекса",false,x.sha256)+'</div><p>'+(x.stage==="finished"?"Завершено":"В работе")+'</p>'+tags(x.terms)+
    '<details><summary>Структура, операции и исследования</summary>'+[x.sections,x.operations,x.studies,x.references].map((xs,i)=>'<h4>'+["Разделы","Упоминания операций","Исследования","Ссылки из документа"][i]+'</h4>'+esc(xs.join(" · ")||"Не обнаружены")).join("")+'</details></article>').join(""));
 }
 function base64(bytes){
  let raw="";
  for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(raw);
 }
 async function read(file){
  if(file.size>32*1024*1024)throw Error("Файл больше 32 МБ");
  const ext=file.name.split(".").pop().toLowerCase();
  if(ext==="docx")return readDocx(file);
  if(["txt","md"].includes(ext))return new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
  if(ext==="pdf"&&window.studioPdfText)return (await window.studioPdfText(file)).pages.map(x=>x.text).join("\n");
  if(native&&["doc","rtf","pdf"].includes(ext))return rawCall("archiveText",{ext,data:base64(new Uint8Array(await file.arrayBuffer()))});
  throw Error("Формат недоступен в этой сборке");
 }
 async function indexFiles(files,stage){
  if(importing)return;
  importing=true;
  const errors=[];let added=0,skipped=0;
  try{
   for(const [i,file] of files.entries()){
    const current=$("#ri-import");
    if(current)current.textContent=(i+1)+" / "+files.length+" · "+file.name;
    try{
     if(!/\.(docx?|rtf|txt|md|pdf)$/i.test(file.name)){skipped++;continue}
     const text=await read(file);
     if(!text.trim())throw Error("Нет извлекаемого текста. Для сканов требуется OCR.");
     if(text.length>2000000)throw Error("Текст больше 2 млн знаков");
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,"0")).join("");
     if(archive.some(x=>x.sha256===hash)){skipped++;continue}
     const rec=E.archive(file.name,text,hash,stage);
     await db.put("archive",[...archive,rec]);
     archive.push(rec);added++;
    }catch(error){errors.push(file.name+" — "+error.message)}
   }
  }finally{
   importing=false;importInfo="Добавлено "+added+" · пропущено "+skipped+" · ошибок "+errors.length+" "+errors.join(" / ");
   if(view==="archive")render();else toast(importInfo);
  }
 }
 function docText(d){
  const fields=Object.entries(d.form||{}).flatMap(([k,value])=>{
   const values=Array.isArray(value)?value.flat(3):[value];
   const header=k==="plan"?"План работ · ":["work","workRows"].includes(k)?"Выполнено · ":"";
   return values.filter(x=>typeof x==="string"&&x.trim()).map(x=>header+x);
  });
  return [d.title,d.sourceText,d.notes,...fields].filter(Boolean).join("\n");
 }
 function select(d){
  runId++;origin=null;docId=d?.id||"";draft=d?docText(d):"";report=null;remote=[];networkInfo="";
 }
 let origin=null,limit=12;
 const available=hit=>hit.page&&/^[a-z0-9_-]+$/i.test(hit.record.id||"")&&report.localIDs.has(hit.record.id);
 async function excerpt(doc,input){
  const start=input.selectionStart,end=input.selectionEnd;
  if(start===end)return toast("Выделите фрагмент в поле паспорта.");
  const field=wordingFields(doc).find(f=>f.selector&&$(f.selector)===input);
  if(!field)return toast("Выберите поле паспорта.");
  select(doc);origin={selector:field.selector,label:field.label,start,end,key:field.key};
  draft=input.value.slice(start,end);nav("review");
  try{await review(false)}catch(e){toast(e.message)}
 }
 function back(){
  const target=origin,d=getDoc(docId);if(!d)return;
  view=d.id;tab="form";render();
  if(!target)return;
  const input=$(target.selector);
  if(!input)return;
  for(let el=input.closest("details");el;el=el.parentElement?.closest("details"))el.open=true;
  input.focus();input.scrollIntoView({block:"center"});
  if(input.value.slice(target.start,target.end)===draft)input.setSelectionRange(target.start,target.end);
 }
 function parallels(){
  const items=new Map();
  for(const {material:m} of ReviewMaterials.mentions(draft))items.set(m.id,m);
  const related=PassportSpace.topics(draft,origin?.key);
  const methods=StudioProtocols.methods.filter(m=>related.includes(m.op)||m.materials.some(id=>items.has(id)));
  return '<div class="flex">'+[...items.values()].map(m=>action("material",m.name,false,m.id)).join("")+
   (methods.length?'<details><summary>Методики по теме · '+methods.length+'</summary>'+methods.map(m=>action("protocol",m.title,false,m.id)).join("")+'</details>':"")+'</div>';
 }
 function resultList(doc){
  const groups=report.publications;
  const logs=(doc?.reviewLog||[]).filter(x=>x.scope==="literature");
  const stale=logs.some(x=>x.location===report.location&&x.version!==report.version);
  function card(hit,address){
   const record=hit.record;
   const commands=available(hit)?action("page","Открыть источник",false,address):"";
   const decisions=!doc?"":hit.entries.map((entry,j)=>{
    const id=address+"-"+j,info=ReviewLedger.citationEntry(doc,entry,hit,report.version,report.location);
    const last=logs.find(x=>x.key===info.key);
    const status=last?.status==="Отменено"?null:last;
    return '<div class="ri-task"><small>'+esc([origin?.label,entry.label,entry.layer,entry.status].filter(Boolean).join(" · "))+'</small><p>'+esc(entry.fragment)+'</p>'+
      (status?'<strong>'+esc(status.status)+'</strong> '+esc(status.comment)+' ':"")+
      '<div class="flex">'+(status?action("decision","Отменить",false,id+"|Отменено"):
      action("decision","Отметить рассмотренным",false,id+"|Рассмотрено")+action("decision","Отклонить совпадение",false,id+"|Отклонено"))+
      '<details><summary>Добавить комментарий</summary><textarea rows="2" maxlength="1800" id="conclusion-'+id+'">'+esc(status?.comment)+'</textarea>'+action("decision","Сохранить комментарий",false,id+"|"+(status?.status||"Комментарий"))+'</details></div></div>';
   }).join("");
   return '<div class="ri-excerpt"><b>'+esc(hit.type)+'</b> · '+esc(hit.nearby.join(", "))+'<blockquote>'+esc(hit.quote)+'</blockquote>'+
    '<div class="flex">'+commands+(doc?action("collect","Сохранить ссылку",false,address)+action("associate","Связать с записью…",false,address):"")+'</div>'+decisions+'</div>';
  }
  return '<section class="panel"><div class="section-title"><h3>Публикации · '+groups.length+'</h3>'+
   action("online","Искать в научных каталогах")+'</div><small>Внешний запрос · art conservation '+esc(E.keywords(report.entities).slice(0,2).join(" "))+'</small><div id="ri-network" role="status">'+esc(networkInfo)+'</div>'+
   (stale?'<p>Были решения по другой редакции. Нужна повторная сверка.</p>':"")+
   (groups.length?'<p>Совпадение терминов не устанавливает состав или технику произведения.</p>':'<p>В доступных текстах совпадений не найдено.</p>')+
   parallels()+'</section>'+groups.slice(0,limit).map(({record:r,excerpts:h},i)=>
    '<article class="panel ri-result"><h3>'+esc(r.title)+'</h3><p class="muted">'+esc([r.author,r.publisher,r.edition,r.year,E.doi(r.doi)].filter(Boolean).join(" · "))+" "+link(E.source(r),"Издатель")+'</p>'+
    card(h[0],i+"-0")+(h.length>1?'<details><summary>Другие фрагменты · '+(h.length-1)+'</summary>'+h.slice(1).map((x,j)=>card(x,i+"-"+(j+1))).join("")+'</details>':"")+'</article>').join("")+
    (groups.length>limit?action("moreMatches","Показать ещё"):"")+
    (remote.length?'<h3>Результаты каталогов · '+remote.length+'</h3>'+remote.map(p=>publication({p,why:["Поиск по терминам паспорта"]})).join(""):"");
 }
 function reviewPage(){
  const d=getDoc(docId);
  return page('<header class="ri-head"><h2>Литература по фрагменту</h2>'+(d?action("back","К паспорту"):"")+'</header>'+
    '<section class="panel"><select id="ri-doc" aria-label="Паспорт"><option value="">Отдельный текст</option>'+state.documents.map(x=>'<option value="'+esc(x.id)+'" '+(docId===x.id?"selected":"")+'>'+esc(x.title)+'</option>').join("")+'</select>'+
    '<p>'+esc(origin?.label||"")+'</p><textarea id="ri-text" rows="3" placeholder="Выделенный фрагмент или текст для поиска">'+esc(draft)+'</textarea>'+
    (d&&archiveFor(d)&&!origin?action("whole","Прочитать все части"):"")+
    '<div class="flex">'+action("review","Сверить с библиотекой",true)+action("read","Открыть файл")+
    (/подрамник/iu.test(draft)?action("stretcher","О подрамнике"):"")+
    (report?action("export","Автоматическая подборка · Word"):"")+'</div></section>'+(report?resultList(d):""));
 }
 function exportReview(lines){
  return call("export",{filename:"Рецензия специалиста.docx",docx:true,text:base64(word(lines))});
 }
 function word(lines=E.lines(report)){
  const xml=s=>esc(s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,""));
  const paragraphs=lines.map((text,i)=>'<w:p><w:r><w:rPr><w:sz w:val="'+(i===0?36:22)+'"/></w:rPr><w:t xml:space="preserve">'+xml(text)+'</w:t></w:r></w:p>').join("");
  return packWord({
   "[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   "_rels/.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
   "word/document.xml":'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'</w:body></w:document>'
  });
 }
 function publication({p,why}){
  const key=S.key(p),has=saved.some(x=>S.key(x)===key);
  return '<article class="panel ri-post"><small>'+esc([p.source||p.publisher,p.date||p.year||"Дата не указана",p.language].filter(Boolean).join(" · "))+'</small><h3>'+esc(p.title)+'</h3>'+
   '<p class="muted">'+esc([p.author||"Автор не указан",p.doi&&"DOI "+p.doi].filter(Boolean).join(" · "))+'</p>'+
   '<p>'+esc(p.abstract?"По аннотации · "+p.abstract.slice(0,440)+(p.abstract.length>440?"…":""):p.summary||"Аннотация не предоставлена. Доступно библиографическое описание.")+'</p>'+
   tags(E.unique([p.category,...E.extract([p.title,p.abstract].join(" ")).map(x=>x.label)].filter(Boolean)).slice(0,5))+
   '<p class="muted">'+esc(why.join(" · "))+'</p><div class="flex">'+link(p.sourceUrl,"Оригинал")+action("bookmark",has?"Убрать из сохранённых":"Сохранить ссылку",false,key)+
   (p.doi&&S.credentials.email?action("oa","Проверить Unpaywall",false,key):"")+
   '<span class="muted">'+(p.localOnly?"PDF на этом Mac":p.availability?esc(p.availability):p.fullTextStatus==="bundled"?"PDF в комплекте":p.fullTextStatus==="on-request"?"PDF по запросу":p.oa?"Открытый доступ по данным каталога · PDF не загружен":"Доступ к полному тексту не подтверждён")+'</span></div></article>';
 }
 const domestic=()=>[...STUDIO_OPEN_PDF_CATALOG.filter(p=>p.domestic),...STUDIO_DOMESTIC,...STUDIO_RU_LINKS];
 const cleanLink=({textPages,preview,file,contents,...p})=>p;
 const feedTopics={"":"Все направления",canvas:"canvas lining",surface:"varnish removal",paint:"paint consolidation",wood:"wooden panel",loss:"inpainting",modern:"modern painting"};
 const localTopics={canvas:/холст|дублиров|canvas|lining/i,surface:/лак|покрыти|varnish|surface/i,paint:/укрепл|красочн|paint|consolidat/i,wood:/дерев|доск|панел|wood|panel/i,loss:/утрат|тониров|inpaint|loss/i,modern:/современн|modern|contemporary/i};
 const feedSources={all:"Все доступные API",...S.providers,local:"Только фонд и Getty"};
 const defaultsFeed={interval:1,topic:"",source:"all",paused:false};
 let queueLimit=25,feed={...defaultsFeed},queue=[],events=[],scanning=false;
 const reading=()=>StudioReadingList.map(x=>({title:x.title,author:x.author,source:"Getty · Conserving Canvas",year:2023,issue:String(x.chapter),sourceUrl:"https://www.getty.edu"+x.path,keywords:x.keywords,availability:"HTML · глава "+x.chapter}));
 function feedOptions(id,values){
  return '<select id="feed-'+id+'" aria-label="'+({interval:"Интервал",topic:"Направление",source:"Источник"})[id]+'">'+Object.entries(values).map(([k,v])=>'<option value="'+k+'" '+(String(feed[id])===k?'selected':'')+'>'+esc(v)+'</option>').join("")+'</select>';
 }
 function queuePanel(){
  const pending=queue.filter(x=>x.state==="Ожидает").length;
  return '<section class="panel"><div class="flex">'+feedOptions("source",feedSources)+feedOptions("topic",feedTopics)+feedOptions("interval",{1:"Каждый день",7:"Раз в неделю",30:"Раз в 30 дней"})+action("pause",feed.paused?"Продолжить":"Пауза")+action("retry","Повторить недоступные")+'</div>'+
   '<p role="status">'+(feed.paused?"Приостановлено":scanning?"Индексация кандидатов":"В очереди")+" · "+pending+" · Кандидаты на проверку · "+queue.filter(x=>x.state==="На рассмотрение").length+'</p>'+
   '<details><summary>Очередь и научные фрагменты · '+queue.length+'</summary>'+queue.slice().sort((a,b)=>Number(!!b.hits?.length)-Number(!!a.hits?.length)).slice(0,queueLimit).map(x=>'<details><summary>'+esc(x.state+" · "+x.title)+'</summary><p>'+esc([x.author,x.year,x.doi,x.reason].filter(Boolean).join(" · "))+'</p>'+link(x.url,"Публикация")+(x.hits||[]).map(h=>'<p>'+esc("Позиция "+h.page+" · "+h.labels.join(", ")+" · "+h.text)+'</p>').join("")+action("reject",x.state==="Отклонено"?"Вернуть":"Отклонить",false,x.key)+'</details>').join("")+(queue.length>queueLimit?action("queueMore","Ещё записи"):"")+'</details>'+
   '<details><summary>История запусков и ошибок</summary>'+events.map(x=>'<p>'+esc(x)+'</p>').join("")+'</details>'+action("openlibrary","Поиск разрешённых PDF")+'</section>';
 }
 const recordEvent=async text=>{events.unshift(new Date().toLocaleString()+" · "+text);await db.put("feed-log",events)};
 async function scanFeed(){
  if(scanning||feed.paused)return;
  scanning=true;
  try{
   const sources=S.dedupe([...STUDIO_OPEN_PDF_CATALOG,...await db.texts(),...reading(),...monitor.items]);
   const byKey=new Map(queue.map(x=>[x.key,x]));
   const work=[];
   for(const p of sources){
    const key=S.key(p);if(!key)continue;
    const version=JSON.stringify([p.sha256,p.indexedPageCount,p.indexedAt,p.updatedAt,p.title,p.author,p.year,p.oa,p.sourceUrl,p.abstract]);
    const old=byKey.get(key);
    if(old?.state==="Отклонено"||old?.version===version&&old.state!=="Ожидает")continue;
    const item={key,version,title:p.title,author:p.author,year:p.year,doi:p.doi,url:p.openUrl||p.sourceUrl,state:"Ожидает"};
    byKey.set(key,item);work.push([p,item]);
   }
   queue=[...byKey.values()];await db.put("feed-queue",queue);
   let count=0;
   for(const [p,x] of work){
    if(feed.paused)break;
    if(x.state==="Отклонено")continue;
    const hits=[];
    const matching=p.doi?monitor.items.filter(other=>other.doi&&E.doi(other.doi)===E.doi(p.doi)):[];
    const mismatch=matching.some(m=>m.year&&p.year&&Number(m.year)!==Number(p.year)||m.title&&p.title&&E.norm(m.title)!==E.norm(p.title)||m.author&&p.author&&E.norm(m.author)!==E.norm(p.author));
    if(p.textPages?.length){
     for(const pg of p.textPages){
      const t=pg.text||"",i=t.search(/(?:склеив|укрепл|утоньш|дублиров|тониров|расчист|наносил|consolidat|lining|adhesive|inpaint)/iu);
      if(i<0||!/(?:состав|клей|раствор|гел[ья]|лак|resin|solvent|%)/iu.test(t))continue;
      const text=t.slice(Math.max(0,i-65),i+155);
      hits.push({page:pg.page,text,labels:E.unique(E.extract(text).map(e=>e.label))});
     }
     x.state=hits.length?"На рассмотрение":"Нет автоматических совпадений";
     x.reason="Автоотбор · "+p.textPages.length+" позиций. Требуется сверка с источником.";
    }else{
     x.state=p.oa||p.source==="Getty · Conserving Canvas"?"Проверить полный текст":"Нужен доступ";
     x.reason="Внешняя запись · локальный текст не проверен";
    }
    if(mismatch)x.reason+=" Есть расхождение метаданных при совпадении DOI. Сверить с издателем.";
    if(!p.year||!p.author)x.reason+=" Не хватает автора или года.";
    x.hits=hits;count++;
    if(count%10===0){await db.put("feed-queue",queue);await new Promise(resolve=>setTimeout(resolve,10))}
   }
   await db.put("feed-queue",queue);
   await recordEvent("Обработано "+count+" · без повторного анализа "+(sources.length-work.length));
  }finally{scanning=false;if(view==="monitor")render()}
 }
 function monitorPage(){
  const categories={all:"Все публикации",recommended:"По специализации",recent:"Новые публикации",ru:"Отечественные",world:"Международные",materials:"Материалы и технологии",methods:"Аналитические методы",diagnosis:"Диагностика",projects:"Мои проекты",saved:"Сохранённые"};
  const digest=monitor.history.find(x=>x.day===day);
  const local=[...reading(),...STUDIO_OPEN_PDF_CATALOG,...STUDIO_DOMESTIC,...STUDIO_RU_LINKS].map(cleanLink);
  const items=category==="saved"?saved:digest?monitor.items.filter(x=>S.inDigest(digest,x)):S.dedupe([...local,...monitor.items]);
  const projects=profile.personal?E.unique(state.documents.flatMap(d=>E.extract(docText(d)).filter(e=>e.status!=="отрицание").map(e=>e.label))):[];
  const previous=profile.personal?E.unique(archive.flatMap(x=>x.terms)):[];
  const excluded=new Set(queue.filter(x=>x.state==="Отклонено").map(x=>x.key));
  const results=items.filter(p=>!excluded.has(S.key(p))&&(!feed.topic||localTopics[feed.topic]?.test([p.title,p.abstract,p.keywords,p.category].join(" ")))).map(p=>S.rank(p,profile,projects,previous)).filter(r=>["all","saved"].includes(category)||r.tags.has(category)).sort((a,b)=>b.score-a.score||(b.p.year||0)-(a.p.year||0));
  const latest=digest||monitor.history[0];
  return page(banner("Научный мониторинг","Публикации и кандидаты на научную проверку",action("refresh",loading?"Проверяю…":"Обновить сейчас",true))+queuePanel()+
   '<section class="panel"><div class="flex"><select id="ri-day" aria-label="История сводок"><option value="">Вся лента и локальные источники</option>'+monitor.history.map(h=>'<option value="'+h.day+'" '+(day===h.day?"selected":"")+'>'+h.day+' · новых '+h.keys.length+'</option>').join("")+'</select>'+
    '<label><input id="ri-auto" type="checkbox" '+(profile.auto?"checked":"")+'> Автопоиск при открытой программе</label>'+button("Настроить профиль","nav","btn small",'data-id="profile"')+'</div>'+
    '<p class="muted" role="status">'+esc(loading?"Обновление каталогов…":latest?latest.day+" · впервые найдено "+latest.keys.length+" · "+latest.status.join(" / "):"Сводок пока нет. Локальная подборка доступна без сети.")+'</p>'+
    '<div class="flex">'+Object.entries(categories).map(([id,name])=>action("filter",name,id===category,id)).join("")+'</div></section>'+
    '<div class="ri-count">'+esc(categories[category])+' · '+results.length+'</div>'+results.slice(0,visible).map(publication).join("")+(results.length>visible?action("more","Показать ещё"):""));
 }
 let visible=20;
 async function refresh(force=false){
  if(loading||scanning||feed.paused||(!force&&(!profile.auto||(!navigator.onLine&&feed.source!=="local")||Date.now()-(feed.last||0)<feed.interval*86400000)))return;
  loading=true;if(view==="monitor")render();
  try{
   const result=feed.source==="local"?{items:[],status:["Локальная проверка"]}:await S.search([],{recent:true,force,cache:db,provider:feed.source,topic:feedTopics[feed.topic]});
   if(!result.status.length)result.status.push("Источник не настроен. Проверьте ключ API.");
   await recordEvent(result.status.join(" / "));
   if(feed.paused)return;
   feed.last=Date.now();await db.put("feed-settings",feed);
   const next=S.digest(monitor,result);
   const newest=new Map(result.items.map(p=>[S.key(p),p]));
   for(const p of next.items){
    const hit=newest.get(S.key(p));if(!hit)continue;
    const prior=monitor.items.find(x=>S.key(x)===S.key(p));
    const differences=["author","year","title"].filter(k=>prior?.[k]&&hit[k]&&E.norm(String(prior[k]))!==E.norm(String(hit[k])));
    if(differences.length)await recordEvent("Сверить "+(p.doi||p.title)+" · "+differences.join(", "));
    p.oa=!!p.openUrl||hit.oa;p.lastChecked=hit.lastChecked;
   }
   await db.put("monitor",next);monitor=next;await scanFeed();
   if(force){day="";category="all"}
  }catch(error){
   feed.last=Date.now();await recordEvent("Ошибка обработки · "+String(error.message).slice(0,180));throw error;
  }finally{loading=false;if(view==="monitor")render()}
 }
 async function start(){
  const old=await db.get("profile");
  profile={...defaults(),...old};
  archive=await db.get("archive")||[];
  monitor=await db.get("monitor")||monitor;
  feed={...defaultsFeed,...await db.get("feed-settings")};
  queue=await db.get("feed-queue")||[];events=await db.get("feed-log")||[];
  if(view==="monitor")render();
  saved=await db.get("saved")||[];
  if(!old&&view==="overview"){setup=true;nav("profile")}
  const check=()=>{if(!setup)refresh().catch(e=>toast(e.message))};
  window.addEventListener("online",check);
  setInterval(check,60000);
  check();
 }
 async function save(next){
  await db.put("profile",next);profile=next;
  setup=false;
  refresh().catch(e=>toast(e.message));
 }
 async function review(online,subject=""){
  const text=$("#ri-text").value;
  if(!text.trim())throw Error("Укажите текст паспорта");
  draft=text;const current=++runId;
  await StudioLocal.ensure();
  const known=new Set(STUDIO_OPEN_PDF_CATALOG.map(p=>p.sha256));
  const items=[...STUDIO_OPEN_PDF_CATALOG,...(await db.texts()).filter(p=>!p.sha256||!known.has(p.sha256))];
  let found=[],info="";
  if(online){
   const status=$("#ri-network");status.textContent="Поиск по терминам…";
   const result=await S.search(E.extract(text),{cache:db});
   found=result.items;info=result.status.join(" / ");
  }
  if(current!==runId||text!==draft||view!=="review")return;
  const context=profile.personal?E.unique(archive.flatMap(d=>d.terms)):[];
  const local=items.map(p=>S.rank(p,profile,[],context)).sort((a,b)=>b.score-a.score).map(x=>x.p);
  remote=found;networkInfo=info;
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  if(current!==runId||text!==draft||view!=="review")return;
  report=E.review(text,[...local,...remote],subject);
  report.localIDs=new Set(local.map(p=>p.id));
  report.version=base64(new Uint8Array(digest));report.location=origin?JSON.stringify(origin):"text";
  limit=12;render();
 }
 let runId=0;
 function choose(which){
  const input=document.createElement("input");input.type="file";input.multiple=which!=="read";
  if(which==="folder")input.webkitdirectory=true;else input.accept=".docx,.txt,.md,.rtf,.doc,.pdf";
  fileStage=$("#ri-stage")?.value||fileStage;
  input.onchange=async()=>{
   try{
    if(!input.files.length)return;
    if(which==="read"){const value=await read(input.files[0]);select(null);draft=value;if(view==="review")render()}
    else await indexFiles([...input.files],fileStage);
   }catch(e){toast(e.message)}
  };
  input.click();
 }
 async function handle(id,el){
  const k=el.dataset.key;
  if(id==="back")return back();
  if(id==="material")return PassportSpace.reference("materials",k);
  if(id==="protocol")return PassportSpace.reference("treatments",k);
  if(id==="moreMatches"){limit+=12;render();return}
  if(id==="stretcher")return review(false,"подрамник");
  if(["decision","page","collect","associate"].includes(id)){
   const [address,choice]=k.split("|"),[i,j,h]=address.split("-"),d=getDoc(docId);
   const hit=report?.publications[i]?.excerpts[j];
   if(!hit||$("#ri-text").value!==draft)throw Error("Повторите поиск");
   if(id==="page"&&available(hit))return PassportSpace.reference("library",hit.record.id,hit.page);
   if(!d)throw Error("Выберите паспорт");
   const citation=E.citation(hit.record);
   if(id==="collect"){
    const added=ReviewLedger.reference(d,{title:hit.record.title,articleID:available(hit)?hit.record.id:null,source:citation,page:hit.page,quote:hit.quote,fragment:hit.entries[0]?.fragment,publicationLocation:report.location});
    toast(added?"Ссылка сохранена":"Ссылка уже в подборке");return;
   }
   if(id==="associate")return linkPublication({citation,key:hit.record.id,page:hit.page,quote:hit.quote,doc:d.id});
   const comment=choice==="Отменено"?"":$("#conclusion-"+address).value.trim();
   ReviewLedger.bibliography(d,hit.entries[h],hit,report.version,choice,comment,report.location);
   const positions=[...document.querySelectorAll(".ri-result details")].map(x=>x.open),scroll=$("#main").scrollTop;
   render();document.querySelectorAll(".ri-result details").forEach((x,n)=>x.open=positions[n]);$("#main").scrollTop=scroll;
   return;
  }
  if(id==="from"){select(getDoc(k));return nav("review")}
  if(id==="skip"){await save(defaults());return nav("overview")}
  if(id==="save"||id==="saveArchive"){
   const next={...profile};
   for(const name of ["interests","materials","methods","languages"])next[name]=$("#ri-"+name).value.split(/[,;]+/).map(x=>x.trim()).filter(Boolean);
   for(const name of ["specialties","sources"])next[name]=[...document.querySelectorAll('#main input[name="'+name+'"]:checked')].map(x=>x.value);
   for(const name of ["personal","auto","ai"])next[name]=!!$("#ri-"+name)?.checked;
   await save(next);nav(id==="saveArchive"?"archive":"overview");return toast("Профиль сохранён");
  }
  if(id==="clear"&&confirm("Очистить профиль и отключить персонализацию? Индекс архива и библиотека сохранятся.")){
   await save({...defaults(),personal:false,auto:false});render();
  }
  if(id==="keys"||id==="forgetKeys"){
   for(const key of ["openalex","email","core"]){
    const value=$("#key-"+key).value.trim();
    if(id==="forgetKeys")delete S.credentials[key];else if(value)S.credentials[key]=value;
   }
   render();toast("Настройки сеанса обновлены");
  }
  if(["files","folder","read"].includes(id))return choose(id);
  if(id==="remove"&&!importing&&confirm("Удалить запись только из локального индекса?")){
   const rest=archive.filter(x=>x.sha256!==k);await db.put("archive",rest);archive=rest;render();
  }
  if(id==="whole"){
   const doc=getDoc(docId);
   if(doc.sourceBytes>8000000)throw Error("Для документа более 8 МБ выберите фрагмент.");
   const parts=[];let count=1;
   for(let index=0;index<count;index++){const part=await call("readExtract",{archiveID:doc.sourceArchiveID,index});parts.push(part.text);count=part.count}
   if(doc.id===docId){draft=parts.join("");report=null;render()}
  }
  if(id==="review"||id==="online")return review(id==="online");
  if(id==="export"&&report&&$("#ri-text").value===draft)return call("export",{filename:"Автоматическая подборка литературы.docx",docx:true,text:base64(word())});
  if(id==="filter"){category=k;visible=20;if(k==="saved")day="";render()}
  if(id==="more"){visible+=20;render()}
  if(id==="openlibrary"){
   nav("library");
   const frame=$("#referenceFrame");
   frame?.addEventListener("load",()=>frame.contentWindow.postMessage({kind:"open-licensed-library"},"*"),{once:true});
   return;
  }
  if(id==="queueMore"){queueLimit+=25;render();const box=$("#feed-source").closest("section").querySelector("details");box.open=true;return}
  if(id==="pause"){
   feed.paused=!feed.paused;await db.put("feed-settings",feed);render();
   if(!feed.paused&&!loading)return refresh(true);return;
  }
  if(id==="reject"){
   const x=queue.find(q=>q.key===k);if(!x)return;
   x.state=x.state==="Отклонено"?"Ожидает":"Отклонено";
   await db.put("feed-queue",queue);render();return;
  }
  if(id==="retry"){
   if(loading||feed.paused||scanning)return;
   for(const x of queue)if(x.state==="Нужен доступ"){
    x.state="Ожидает";
    // Only public records already returned by a provider can be rechecked externally.
    const publicItem=monitor.items.find(item=>item.provider&&item.doi&&S.key(item)===x.key);
    if(publicItem&&S.credentials.email&&feed.source!=="local"){
     try{
      const url=await S.unpaywall(publicItem);
      if(url){publicItem.oa=true;publicItem.openUrl=url}
     }catch(err){await recordEvent("Unpaywall · "+err.message)}
    }
    if(feed.paused)break;
   }
   return refresh(true);
  }
  if(id==="refresh")return refresh(true);
  if(["bookmark","oa"].includes(id)){
   const current=[...domestic(),...STUDIO_OPEN_PDF_CATALOG,...remote,...monitor.items,...saved].find(x=>S.key(x)===k);
   if(!current)return;
   if(id==="oa"){
    const url=await S.unpaywall(current);
    if(url){const a=document.createElement("a");a.href=url;a.textContent="Открытая версия ↗";a.target="_blank";a.rel="noopener noreferrer";el.replaceWith(a)}
    else toast("Открытая версия не найдена");
    return;
   }
   const next=saved.some(x=>S.key(x)===k)?saved.filter(x=>S.key(x)!==k):[cleanLink(current),...saved];
   await db.put("saved",next);saved=next;render();
  }
 }
 document.addEventListener("change",e=>{
  if(e.target.id==="ri-doc"){select(getDoc(e.target.value));render()}
  if(["feed-topic","feed-interval","feed-source"].includes(e.target.id)){
   const key=e.target.id.slice(5);feed[key]=key==="interval"?Number(e.target.value):e.target.value;
   db.put("feed-settings",feed).then(()=>{if(view==="monitor")render()}).catch(e=>toast(e.message));
  }
  if(e.target.id==="ri-auto")save({...profile,auto:e.target.checked}).catch(e=>toast(e.message));
  if(e.target.id==="ri-day"){day=e.target.value;category="all";visible=20;render()}
 });
 document.addEventListener("input",e=>{
  if(e.target.id==="ri-text"){
   origin=null;draft=e.target.value;
   if(report){report=null;remote=[];const pos=e.target.selectionStart;render();$("#ri-text").focus();$("#ri-text").setSelectionRange(pos,pos)}
  }
 });
 return {excerpt,exportReview,start,handle,draftHints,settingsBlock,aiAllowed:()=>profile.ai,views:{profile:profilePage,archive:archivePage,monitor:monitorPage,review:reviewPage}};
})();
