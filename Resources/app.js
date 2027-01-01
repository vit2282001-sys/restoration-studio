"use strict";
const $=s=>document.querySelector(s), clone=o=>JSON.parse(JSON.stringify(o));
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const physical={not_started:["Не начата","gray"],research:["Предреставрационное изучение","amber"],in_progress:["В процессе","amber"],paused:["Приостановлена","amber"],completed:["Завершена","green"],unknown:["Не подтверждено","gray"]};
const stages={draft:["Черновик","amber"],revision:["На доработке","amber"],pre_signature:["На согласовании","blue"],signed:["Подписан","green"],unknown:["Не подтверждено","gray"]};
const milestones={confirmed:["Подтверждено","green"],documented:["Описано в паспорте","blue"],partial:["Частично","amber"],planned:["Запланировано","gray"],unknown:["Не подтверждено","gray"]};
const priorities={critical:["Критично","red"],high:["Важно","amber"],normal:["Редактура","gray"]};
const issueStatuses={open:["Открыто","amber"],working:["В процессе","blue"],closed:["Проверено","green"]};
const categories=["Терминология","Описание сохранности","Обоснование мероприятий","Оформление"];
const seed=clone(window.RESTORATION_SEED);
let state=clone(seed), view="overview", tab="issues", query="", docFilter="all", issueFilter="all", statusFilter="unresolved", assistantDoc="", saveFault=false, ready=false;
const native=!!window.webkit?.messageHandlers?.restoration;
let sourceChunk=null, sourceBusy=false;
const pending=new Map();
window.nativeReply=(id,reply)=>{const p=pending.get(id);if(!p)return;pending.delete(id);clearTimeout(p.timer);if(reply.ok)p.resolve(reply.value);else p.reject(new Error(reply.error||L("Ошибка приложения")));};
function rawCall(action,payload={}){
 if(native){return new Promise((resolve,reject)=>{let id=uid();let timer=setTimeout(()=>{pending.delete(id);reject(new Error(L("Превышено время ожидания")));},action==="profileBackup"||action==="profileRestore"?86400000:action==="onlineReview"?600000:["importSource","refreshSource"].includes(action)?1800000:120000);pending.set(id,{resolve,reject,timer});window.webkit.messageHandlers.restoration.postMessage({id,action,payload});});}
 return browserCall(action,payload);
}
async function browserCall(action,p){
 if(action==="importSource")return chooseDocument();
 if(typeof indexedDB!=="undefined"&&["load","save"].includes(action))return portableRegistry(action,p.state);
 if(typeof indexedDB!=="undefined"&&["templateLoad","templateSave","templateClear"].includes(action))return portableTemplate(action,p);
 if(action==="load"){const x=localStorage.getItem("restoration-studio-community-v1");return x?JSON.parse(x):null;}

 if(action==="save"){localStorage.setItem("restoration-studio-community-v1",JSON.stringify(p.state));return true;}
 if(action==="copy"){await navigator.clipboard.writeText(p.text);return true;}

 if(action==="export"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([(p.docx||p.binary)?Uint8Array.from(atob(p.text),x=>x.charCodeAt(0)):p.text],{type:p.binary?"application/octet-stream":p.docx?"application/vnd.openxmlformats-officedocument.wordprocessingml.document":"text/plain;charset=utf-8"}));a.download=p.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return true;}
 if(action==="importBackup")return new Promise((resolve,reject)=>{let i=document.createElement("input");i.type="file";i.accept=action==="importBackup"?".json":".txt,.md";i.onchange=async()=>{try{resolve(i.files?.[0]?{name:i.files[0].name,text:await i.files[0].text()}:null)}catch(e){reject(e)}};i.oncancel=()=>resolve(null);i.click();});
 throw new Error(L("Эта функция доступна в собранном приложении macOS."));
}
// File permissions are machine-specific and must never come from imported JSON.
function portableField(key,value){
 return ["sourceBookmark","sourceFileName","sourceLink","sourceArchiveID"].includes(key)?undefined:value;
}
function validate(s){
 if(s&&typeof s==="object"){delete s.editorModel;delete s.localEnabled;}
 if(!s||s.schema!==1||!Array.isArray(s.documents))throw new Error(L("Неверный формат резервной копии."));
 if(s.documents.length>500)throw new Error(L("Слишком много документов."));
 const ids=new Set();
 for(const d of s.documents){
  if(typeof d.id!=="string"||ids.has(d.id)||typeof d.title!=="string"||!d.title.trim()||typeof d.physical!=="string"||!Object.hasOwn(physical,d.physical)||typeof d.stage!=="string"||!Object.hasOwn(stages,d.stage)||!Array.isArray(d.issues)||!Array.isArray(d.checks)||!Array.isArray(d.milestones)||!Array.isArray(d.audit))throw new Error(L("Некорректная запись паспорта."));
  if(d.operationInfo!==undefined&&(!Array.isArray(d.operationInfo)||new Set(d.operationInfo.map(m=>m?.id)).size!==d.operationInfo.length||d.operationInfo.some(m=>!m||["title","trial","sources"].some(k=>m[k]!=null&&(typeof m[k]!=="string"||m[k].length>40000))||!(Number.isSafeInteger(m.id)||typeof m.id==="string"&&/^[a-zA-Z0-9-]+$/.test(m.id))||["plan","research"].some(k=>m[k]!=null&&(!Array.isArray(m[k])||m[k].some(x=>typeof x!=="string"))))))throw Error("Некорректные связи операций");
  if(d.reviewHistory!==undefined&&(!Array.isArray(d.reviewHistory)||d.reviewHistory.some(h=>!h||[h.before,h.after,h.selector,h.original,h.current].some(x=>typeof x!=="string"||x.length>40000))))throw Error("Некорректная история правок.");
  window.ReviewLedger?.validate(d);
  if(d.reviewDecisions!==undefined&&(!Array.isArray(d.reviewDecisions)||d.reviewDecisions.some(h=>!h||typeof h.key!=="string"||typeof h.comment!=="string")))throw Error("Некорректные решения рецензента.");
  if(d.form!==undefined&&(!d.form||typeof d.form!=="object"||Array.isArray(d.form)||Object.entries(d.form).some(([k,x])=>{
   if(k==="albumRows")return !Array.isArray(x)||x.some(r=>!Array.isArray(r)||r.length!==4||r.some(v=>typeof v!=="string"||v.length>40000));
   if(k==="albumReferences")return !Array.isArray(x)||x.some(r=>!r||!Number.isInteger(r.index)||r.index< -1||r.index===-1&&!Object.values(conditionLabels).some(([key])=>key===r.field)||[r.last,r.id,r.book].some(v=>typeof v!=="string"||!v||v.length>40000));
   const cols=k.endsWith("Rows")&&grids[k.slice(0,-4)]?.[1];
   if(cols)return !Array.isArray(x)||!x.length||x.some(row=>!Array.isArray(row)||(row.length!==cols.length&&!(k==="workRows"&&row.length===2))||row.some(v=>typeof v!=="string"||v.length>40000));
   return typeof x!=="string"||x.length>40000;
  })))throw Error(say("Некорректный шаблон.","Invalid report template."));
  if(d.sourceArchiveID!==undefined&&d.sourceArchiveID!==""&&!/^[a-f0-9]{64}$/.test(d.sourceArchiveID))throw new Error(L("Некорректная ссылка на полный текст."));
  if(d.sourceBytes!==undefined&&(!Number.isSafeInteger(d.sourceBytes)||d.sourceBytes<0||d.sourceBytes>1e9))throw new Error(L("Некорректный размер текста."));
  if(d.sourceBookmark!==undefined&&(typeof d.sourceBookmark!=="string"||d.sourceBookmark.length>280000))throw new Error(L("Некорректная привязка оригинала."));
  ids.add(d.id); const issueIds=new Set(),checkIds=new Set();
  for(const i of d.issues){if(typeof i.id!=="string"||issueIds.has(i.id)||!categories.includes(i.category)||!priorities[i.priority]||!issueStatuses[i.status]||typeof i.title!=="string")throw new Error(L("Некорректное замечание."));issueIds.add(i.id);}
  for(const c of d.checks){if(typeof c.id!=="string"||checkIds.has(c.id)||typeof c.text!=="string"||typeof c.done!=="boolean")throw new Error(L("Некорректный пункт проверки."));checkIds.add(c.id);}
  for(const m of d.milestones)if(!milestones[m.status]||typeof m.label!=="string")throw new Error(L("Некорректный этап."));
 }
 return s;
}
function toast(text){let t=$("#toast");t.textContent=text;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),4200);}
function audit(d,action){d.audit.unshift({time:new Date().toISOString(),action});}
let saveQueue=Promise.resolve();
function persist(){const snap=clone(state);saveQueue=saveQueue.catch(()=>{}).then(()=>rawCall("save",{state:snap})).then(()=>{saveFault=false;const el=$("#saveLabel");if(el)el.textContent=(native?L("✓ Сохранено на Mac"):language==="en"?"✓ Saved in browser":"✓ Сохранено в браузере");}).catch(e=>{saveFault=true;const el=$("#saveLabel");if(el)el.textContent=L("! Ошибка сохранения");toast(L("Не сохранено: ")+e.message);});}
function update(){persist();render();}
function getDoc(id=view){return state.documents.find(d=>d.id===id);}
function openIssues(d){return d.issues.filter(i=>i.status!=="closed");}
function progress(d){return d.checks.length?Math.round(d.checks.filter(c=>c.done).length/d.checks.length*100):0;}
function chip(x){return '<span class="chip '+esc(x[1])+'">'+esc(L(x[0]))+'</span>';}
function opts(mapping,chosen){return Object.entries(mapping).map(([v,label])=>'<option value="'+esc(v)+'" '+(chosen===v?"selected":"")+'>'+esc(Array.isArray(label)?L(label[0]):label)+'</option>').join("");}
function button(label,action,style="btn",attrs=""){if(!native&&["openWord","bindWord","refreshSource","openDataFolder","ed-word"].includes(action))return "";return '<button class="'+style+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';}
function header(eyebrow,title,subtitle,actions=""){
 const show=eyebrow===L("Паспорт")||eyebrow===L("Научный редактор")||title===L("Научный редактор");
 return '<header class="header"><div><h2>'+esc(title)+'</h2>'+(show&&subtitle?'<p>'+esc(subtitle)+'</p>':"")+'</div><div class="actions">'+actions+'</div></header>';
}
function navRow(id,icon,name,count=""){return '<button aria-label="'+esc(name)+'" title="'+esc(name)+'" class="nav-row '+(view===id?"active":"")+'" data-action="nav" data-id="'+esc(id)+'"><span class="icon">'+icon+'</span><span class="name">'+esc(name)+'</span>'+(count!==""?'<span class="count">'+esc(count)+'</span>':"")+'</button>';}
let passportQuery="", passportsCollapsed=true;
function renderSide(){const count=state.documents.reduce((n,d)=>n+openIssues(d).length,0);
 const section=(title,rows)=>L('<div class="nav-group"><span class="nav-label">'+title+'</span><nav class="nav">')+rows+'</nav></div>';
 const work=navRow("overview","▤",say("Главная панель","Dashboard"),state.documents.length)+navRow("allIssues","◉",L("Замечания"),count)+navRow("editor","✎",L("Научный редактор"))+navRow("assistant","✧",say("Проверка отдельных текстов","Standalone text review"))+navRow("archive","▧",say("Архив паспортов","Project archive"))+navRow("profile","◎",say("Профиль","Profile"));
 return '<button id="mainMenu" aria-label="Меню" title="Меню">☰</button><div class="side-menu">'+L('<div class="brand"><div class="brand-mark">Р</div><div><h1>Restoration<br>Studio</h1><small>Research workspace</small></div></div>')+section(say("Рабочее пространство","Workspace"),work)+section(say("Материалы","Materials"),navRow("materials","◈",say("Каталог материалов","Materials catalogue")))+section(say("Научные исследования","Scientific research"),navRow("methods","⌕",say("Методы научных исследований","Research methods"))+navRow("review","≡",say("Литература по фрагменту","Find literature"))+navRow("monitor","◷",say("Научный мониторинг","Research feed")))+section(say("Реставрация и консервация","Conservation"),navRow("treatments","◇",say("Методики реставрации и консервации","Conservation treatments")))+section(say("Библиотека","Library"),navRow("library","▥",say("Публикации и PDF","Publications and PDFs")))+
 '</div><section class="side-docs'+(passportsCollapsed?' is-collapsed':'')+'"><div class="passport-header">'+
 '<button type="button" id="passportToggle" class="passport-toggle" aria-expanded="'+!passportsCollapsed+'" aria-controls="passportBody">'+esc(say("Паспорта объектов","Object passports"))+'</button>'+
 '<button type="button" class="passport-add" data-action="addDoc" aria-label="'+esc(say("Добавить паспорт","Add passport"))+'" title="'+esc(say("Добавить паспорт","Add passport"))+'">+</button></div>'+
 '<div id="passportBody"'+(passportsCollapsed?' hidden':'')+'>'+
 '<input type="search" id="passportSearch" aria-label="'+esc(say("Поиск по паспортам","Search passports"))+'" placeholder="'+esc(say("Поиск по паспортам","Search passports"))+'" value="'+esc(passportQuery)+'">'+
 '<nav id="passportList" class="nav" aria-label="'+esc(say("Список паспортов","Passport list"))+'">'+state.documents.map(d=>'<button class="nav-row doc '+(view===d.id?"active":"")+'" data-action="nav" data-id="'+esc(d.id)+'" title="'+esc(d.title)+'"><span class="dot '+(d.physical==="completed"?"completed":"")+'"></span><span class="name">'+esc(d.title)+'</span><span class="count">'+openIssues(d).length+'</span></button>').join("")+
 '<p id="passportEmpty" role="status" hidden>'+esc(say("Паспорта не найдены","No passports found"))+'</p></nav></div></section>'+
 '<div class="sidebar-bottom">'+navRow("settings","⚙",L("Настройки и резервные копии"))+'<div class="saved" id="saveLabel">'+(saveFault?L("! Ошибка сохранения"):ready?L("✓ Локальные данные"):L("Загрузка…"))+'</div></div>';}
function metric(n,label,sub,extra=""){return '<div class="metric '+extra+'"><div class="big">'+esc(n)+'</div><div class="label">'+esc(label)+'</div><div class="sub">'+esc(sub)+'</div></div>';}
function renderOverview(){
 if(!state.documents.length)return header("Restoration Studio",L("Реестр паспортов"),L("Начните с карточки произведения."))+
 L('<section class="panel"><div class="actions">')+'<button class="btn" data-op="import">Создать из DOCX</button>'+button(L("Создать первый паспорт"),"addDoc","btn primary")+button(L("Восстановить из копии"),"importBackup","btn secondary")+'</div></section>';
 const docs=state.documents, completion=docs.filter(d=>d.physical==="completed").length, critical=docs.flatMap(d=>openIssues(d)).filter(i=>i.priority==="critical").length, signed=docs.filter(d=>d.stage==="signed").length;
 const filtered=docs.filter(d=>(docFilter==="all"||d.stage===docFilter)&&[d.title,d.subtitle,d.inventory,d.sourceName].join(" ").toLowerCase().includes(query.toLowerCase()));
 const rows=filtered.map(d=>'<tr class="clickable" tabindex="0" data-action="nav" data-id="'+esc(d.id)+'"><td><button class="link doc-title" data-action="nav" data-id="'+esc(d.id)+'">'+esc(d.title)+'</button><span class="secondary-text">'+esc(d.subtitle)+'</span></td><td>'+chip(physical[d.physical])+'</td><td>'+chip(stages[d.stage])+'</td><td>'+openIssues(d).length+'</td></tr>').join("");
 const criticalList=docs.flatMap(d=>openIssues(d).filter(i=>i.priority==="critical").map(i=>({d,i}))).slice(0,7);
 return header(L("Контроль готовности"),L("Реестр паспортов"),"",button(L("+ Новый паспорт"),"addDoc","btn primary")+button(L("Экспорт отчёта"),"exportReport"))+
 '<div class="cards">'+metric(docs.length,L("Паспорта"),L("В рабочем реестре"))+metric(completion,L("Работы завершены"),"")+metric(critical,L("Критичные замечания"),L("Требуют проверки"),"attention")+metric(signed,L("Подписано"),"")+'</div>'+
 L('<div class="panel flush"><div class="table-top"><div class="section-title" style="margin:0"><h3>Готовность документов</h3></div><div class="actions"><input id="query" class="input-search" type="search" placeholder="Поиск паспортов" value="')+esc(query)+L('"><select id="docFilter" aria-label="Статус паспорта"><option value="all">Все статусы</option>')+opts(stages,docFilter)+L('</select></div></div><div class="table-wrap"><table class="table"><thead><tr><th>Произведение</th><th>Реставрация</th><th>Документ</th><th>Открыто</th></tr></thead><tbody>')+rows+'</tbody></table>'+(rows?"":L('<div class="empty">Документы не найдены.</div>'))+'</div></div>'+
 L('<div class="panel"><div class="section-title"><h3>Критичные замечания</h3>')+button(L("Все замечания →"),"allIssues","btn flat small")+'</div>'+criticalList.map(({d,i})=>'<div class="issue-row"><div><button class="link issue-name" data-action="revealIssue" data-id="'+esc(d.id)+'" data-issue="'+esc(i.id)+'">'+esc(i.title)+'</button><small>'+esc(d.title)+' · '+esc(L(i.category))+'</small></div>'+chip(priorities[i.priority])+'</div>').join("")+(criticalList.length?"":L('<div class="empty">Нет открытых критичных замечаний.</div>'))+'</div>';
}
function issueHTML(d,i,all=false){return '<article class="issue-card" id="issue-'+esc(i.id)+'"><div class="issue-top"><div class="flex">'+chip(priorities[i.priority])+'<span class="tiny muted">'+esc(L(i.category))+(i.autoScope?" · "+esc(i.autoScope)+(i.absent?say(" · при повторной сверке не найдено"," · no longer detected"):""):"")+(all?" · "+esc(d.title):"")+'</span></div><div class="flex">'+chip(issueStatuses[i.status])+button("Методики","issueProtocols","btn small",'data-id="'+esc(d.id)+'" data-issue="'+esc(i.id)+'"')+button(L("Изменить"),"editIssue","btn small",'data-id="'+esc(d.id)+'" data-issue="'+esc(i.id)+'"')+'</div></div><h4 style="margin:9px 0">'+esc(i.title)+L('</h4><div class="issue-details"><div class="detail-text"><label>Основание</label><p>')+esc(i.evidence)+(i.lastSample&&i.lastSample!==i.evidence?"<br>"+esc(i.lastSample):"")+L('</p></div><div class="detail-text"><label>Что исправить / проверить</label><p>')+esc(i.action)+'</p></div></div>'+(i.resolution?L('<div class="detail-text resolved" style="margin-top:8px"><label>Подтверждение / комментарий</label><p>')+esc(i.resolution)+'</p></div>':"")+'</article>';}
function issueList(docs,all=false){
 let list=docs.flatMap(d=>d.issues.map(i=>({d,i}))).filter(({i})=>(issueFilter==="all"||i.category===issueFilter)&&(statusFilter==="all"||statusFilter==="unresolved"&&i.status!=="closed"||statusFilter===i.status));
 return L('<div class="filters"><select id="issueFilter"><option value="all">Все категории</option>')+categories.map(c=>'<option value="'+esc(c)+'" '+(issueFilter===c?"selected":"")+'>'+esc(L(c))+'</option>').join("")+'</select><select id="statusFilter"><option value="unresolved" '+(statusFilter==="unresolved"?"selected":"")+L('>Открытые и в процессе</option><option value="all" ')+(statusFilter==="all"?"selected":"")+L('>Все состояния</option>')+opts(issueStatuses,statusFilter)+'</select>'+(all?"":button(L("+ Замечание"),"addIssue","btn small",'data-id="'+esc(docs[0].id)+'"'))+'</div>'+
 '<div class="panel">'+(list.length?list.map(({i,d})=>issueHTML(d,i,all)).join(""):L('<div class="empty">Нет замечаний по выбранному фильтру.</div>'))+'</div>';
}
function formatBytes(n){return n<1000?n+L(" Б"):n<1000000?(n/1000).toFixed(1)+L(" КБ"):(n/1000000).toFixed(1)+L(" МБ");}
function archiveFor(d){return typeof d.sourceArchiveID==="string"&&/^[a-f0-9]{64}$/.test(d.sourceArchiveID);}
function chunkFor(d){return sourceChunk?.docId===d.id&&sourceChunk?.archiveID===d.sourceArchiveID?sourceChunk:null;}
function unreadable(text){
 const sample=String(text||"").slice(0,65536);
 return (sample.match(/[\x00-\x08\x0e-\x1f\ufffd]/g)||[]).length>Math.max(2,sample.length/200);
}
function renderSource(d){
 if(unreadable(d.sourceText))return L('<div class="panel"><h3>Нужно заново прочитать оригинал</h3><p class="notice">В старой копии текста обнаружены служебные символы. Выберите исходный файл Word. Сохранённые проверки и подпись останутся на месте.</p><p>')+esc(d.sourceName)+'</p><div class="flex">'+(d.sourceBookmark?button(L("Прочитать заново"),"refreshSource","btn primary",sourceBusy?"disabled":""):"")+button(L("Выбрать оригинал"),"importSource","btn",sourceBusy?"disabled":"")+'</div></div>';

 const archive=archiveFor(d), current=chunkFor(d);
 const fileName=d.sourceFileName||L("Оригинал пока не привязан");
 const busy=sourceBusy?"disabled":"";
 const buttons=button(sourceBusy?L("Импорт…"):L("Импорт файла"),"importSource","btn small",busy)+button(L("Открыть в Word"),"openWord","btn secondary small",busy)+button(L("Привязать оригинал"),"bindWord","btn small",busy)+(d.sourceBookmark?button(L("Обновить из файла"),"refreshSource","btn primary small",busy):"");
 const sourceInfo=!native?"":L('<div class="note">Файл: ')+esc(d.sourceName||L("Источник не выбран"))+L(' · Оригинал: ')+esc(fileName)+(d.sourceBytes!==undefined?L(' · Извлечено: ')+esc(formatBytes(d.sourceBytes)):"")+'</div>';
 let content="";
 if(archive){
  let label=current?L("Часть ")+(current.index+1)+L(" из ")+current.count:L("Начало текста");
  let text=current?current.text:d.sourceText;
  content=L('<div class="notice"><strong>Полный текст сохранён отдельно на Mac.</strong> Здесь отображается ')+esc(label.toLowerCase())+L('. Остальные части доступны без повторного импорта. Для изменения оригинала используйте Word.</div>')+
   '<div class="flex space-between" style="margin:12px 0"><span class="field-label">'+esc(label)+'</span><div class="actions">'+(current&&current.index>0?button(L("← Предыдущая"),"readChunk","btn small", 'data-index="'+(current.index-1)+'"'):"")+(current&&current.index+1<current.count?button(L("Следующая →"),"readChunk","btn small",'data-index="'+(current.index+1)+'"'):!current?button(L("Читать по частям"),"readChunk","btn primary small",'data-index="0"'):"")+(current?'<input id="chunkNumber" type="number" min="1" max="'+current.count+'" value="'+(current.index+1)+L('" aria-label="Номер части" style="width:84px">')+button(L("Перейти"),"jumpChunk","btn small")+button(L("В редактор"),"ed-chunk","btn small")+button(say("К проверке","Review"),"askChunk","btn small"):"")+button(L("Экспорт полного TXT"),"exportExtract","btn small")+'</div></div>'+
   L('<textarea id="sourceEdit" readonly class="source-text" style="width:100%;height:420px;max-height:520px" aria-label="Часть текста">')+esc(text||"")+'</textarea>';
 }else{
   content=(d.sourceBytes>400000?L('<p class="notice">В резервной копии есть только начало документа. Импортируйте исходный файл для работы с полным текстом.</p>'):'')+L('<textarea id="sourceEdit" class="source-text" style="width:100%;height:420px;max-height:520px" aria-label="Текст паспорта">')+esc(d.sourceText||"")+'</textarea><div class="actions" style="margin-top:9px">'+button(L("Сохранить текст"),"saveSource","btn primary small")+'</div>';
 }
 return L('<div class="panel"><div class="section-title"><h3>Источник паспорта</h3></div><div class="actions" style="justify-content:flex-start;margin-bottom:12px">')+buttons+'</div>'+sourceInfo+ '<details><summary>'+say("Форматы и обновление","Formats and refresh")+'</summary><p class="note">'+(native?say("DOC, DOCX, RTF, TXT и MD до 500 МБ. После сохранения в Word выберите «Обновить из файла».","DOC, DOCX, RTF, TXT or MD up to 500 MB. Refresh after saving in Word."):say("DOCX, TXT или MD. Для DOC сохраните копию в формате DOCX в Word.","DOCX, TXT or MD. Save DOC as DOCX in Word."))+'</p></details>' + (d.sourceMethod?'<p class="note">'+esc(d.sourceMethod)+'</p>':"")+'<div class="separator"></div>'+content+'</div>';
}
const statusFields={physical,stage:stages};
const statusTitle=k=>k==="physical"?say("Реставрация","Treatment"):say("Документация","Documentation");
function statusControls(d){
 return '<div class="passport-status">'+Object.entries(statusFields).map(([k,map])=>{
  const legacy=d[k]==="unknown"?'<option value="unknown" disabled selected>'+esc(L(map.unknown[0]))+'</option>':"";
  const choices=Object.fromEntries(Object.entries(map).filter(([id])=>id!=="unknown"));
  return '<label>'+statusTitle(k)+'<select data-passport-status="'+k+'" data-doc-id="'+esc(d.id)+'">'+legacy+opts(choices,d[k])+'</select></label>';
 }).join("")+'</div>';
}
function changeStatus(d,k,value){
 if(!d||!Object.hasOwn(statusFields,k))return;
 const map=statusFields[k],from=d[k];
 if(from===value||value==="unknown"||!Object.hasOwn(map,value))return;
 d[k]=value;
 if(k==="stage")delete d.signedSourceChanged;
 const action=statusTitle(k)+" · "+L(map[from][0])+" → "+L(map[value][0]);
 d.audit.unshift({time:new Date().toISOString(),action,field:k,from,to:value,statusId:uid()});
 persist();
}
function auditList(d){
 const legacy=d.statusEvidence&&d.statusEvidence!=="Новый паспорт: этапы пока не подтверждены."?
  '<div class="audit"><b>'+say("Ранее указанное основание","Previous status evidence")+'</b><br>'+esc(d.statusEvidence)+'</div>':"";
 return d.audit.map(a=>{
  const note=a.statusComment?'<p>'+esc(a.statusComment)+'</p>':a.statusId?button(say("Комментарий","Comment"),"statusNote","btn flat small",'data-entry="'+esc(a.statusId)+'"'):"";
  return '<div class="audit"><b>'+esc(new Date(a.time).toLocaleString(language==="en"?"en-GB":"ru-RU"))+'</b><br>'+esc(a.action)+note+'</div>';
 }).join("")+legacy||L('<div class="empty">Пользовательские изменения ещё не внесены.</div>');
}
function renderDoc(d){
 const checkCount=d.checks.filter(c=>c.done).length;
 const tabs={photos:"Фотографии и картограммы",laboratory:say("Исследования и вложения","Studies and files"),form:say("Рабочий паспорт","Working report"),issues:L("Замечания"),checks:L("Чек-лист"),source:L("Источник"),audit:L("История")};
 let body="";
 if(tab==="form")body=draftPanel(d);
 if(tab==="photos")body='<section id="photoDesk" class="panel">Загрузка фотографий…</section>';
 if(tab==="issues")body=button("Рецензия рабочего паспорта","reviewPassport","btn secondary")+button("Проверить копию DOCX","reviewFile","btn secondary")+issueList([d]);
 if(tab==="checks"){body='<details class="panel optional-checks"><summary>'+L("Чек-лист")+' · <span data-check-count>'+checkCount+'</span> / '+d.checks.length+'</summary>';
 let last=""; for(let c of d.checks){if(c.group!==last){last=c.group;body+='<div class="check-group">'+esc(L(c.group))+'</div>';}body+='<div class="check-item '+(c.done?"done":"")+'"><input type="checkbox" aria-label="'+esc(L(c.text))+'" id="check-'+esc(c.id)+'" data-check="'+esc(c.id)+'" '+(c.done?"checked":"")+'><label for="check-'+esc(c.id)+'"><span>'+esc(L(c.text))+'</span>'+(c.evidence?L('<div class="evidence">Основание: ')+esc(c.evidence)+'</div>':"")+'</label></div>';}
 body+='</details>';}
 if(tab==="laboratory")body='<section class="panel"><h3>Результаты исследований</h3><form id="lab-form"><p>Метод или вид документа</p><input required name="title" maxlength="160"><p>Точка отбора, слой</p><input name="location"><p>Прибор, режим и условия измерения</p><input name="instrument"><p>Заключение и автор</p><textarea name="comment"></textarea><p>Спектр, карта, фотография или протокол</p><input type="file" name="attachment"><button class="btn primary">Сохранить</button></form><p>Вложения хранятся на устройстве отдельно от экспорта паспорта.</p><div id="lab-list"></div></section>';
 if(tab==="source")body=renderSource(d);
 if(tab==="audit")body=L('<div class="panel"><div class="section-title"><h3>Журнал изменений</h3></div>')+'<div id="auditEntries">'+auditList(d)+'</div></div>';
 return header(L("Паспорт"),d.title,[d.subtitle,d.year,d.inventory].filter(Boolean).join(" · "),button(L("Открыть в Word"),"openWord","btn secondary") + button(L("Научный редактор"),"ed-enter","btn")+button("Поиск литературы","ri-from","btn",'data-key="'+esc(d.id)+'"')+button(say("Изменить реквизиты","Edit details"),"editDoc","btn")+button(say("Отдельная проверка текста","Standalone text review"),"askDoc","btn"))+
 statusControls(d)+'<div id="statusRisk">'+(d.signedSourceChanged&&d.stage==="signed"?'<p class="notice">'+say("Источник изменён после отметки о подписи. Сверьте редакцию.","Source changed after signing. Check the revision.")+'</p>':"")+'</div><details class="report-progress"><summary>'+say("Этапы и рабочая запись","Stages and notes")+'</summary>'+
 L('<div class="layout2"><div class="panel"><div class="section-title"><h3>Этапы реставрации и оформления</h3>')+button(L("Править"),"editMilestones","btn small")+'</div>'+d.milestones.map(m=>'<div class="milestone"><strong>'+esc(L(m.label))+'</strong>'+chip(milestones[m.status])+'<p>'+esc(m.evidence==="Не подтверждено."?L(m.evidence):m.evidence)+'</p></div>').join("")+'</div>'+
 '<div class="panel"><label class="field-label" for="docNotes">'+L("Рабочая запись")+'</label><textarea id="docNotes" style="width:100%">'+esc(d.notes)+'</textarea><div class="actions" style="margin-top:8px">'+button(L("Сохранить запись"),"saveNotes","btn small")+'</div></div></div>'+
 '</details><nav class="tabs report-tabs">'+Object.entries(tabs).map(([k,v])=>'<button class="tab '+(tab===k?"active":"")+'" data-action="tab" data-id="'+k+'">'+v+(k==="issues"?" ("+openIssues(d).length+")":"")+'</button>').join("")+'</nav>'+body;
}
function renderReference(section="home"){const platform=native?"embedded-mac":"embedded-windows";return '<iframe id="referenceFrame" title="'+esc(say("Материалы, исследования и библиотека","Materials, research and library"))+'" src="reference.html#'+language+'/'+theme+'/'+platform+'/'+section+'" loading="eager"></iframe>'; }
let activeProfile="2.7.0 Preview";
function settings(){return header(L("Приложение"),L("Настройки"),say("Реестр и проверка текста работают локально.","The register and text review run locally."))+(native||/Electron/.test(globalThis.navigator?.userAgent)?"<p>Профиль · "+esc(activeProfile)+"</p>":"")+preferencesPanel()+(native?'<div class="panel"><h3>'+say("Полная копия профиля macOS","Full macOS profile backup")+'</h3><p>'+say("Выберите папку назначения. Копия содержит личные данные и связанные оригиналы без шифрования. Восстанавливайте только собственные копии в новый профиль. Для переноса требуется macOS 14 или новее.","Choose a destination folder. Private data and linked originals are stored unencrypted. Restore only trusted copies into a new profile. Requires macOS 14 or later.")+'</p><div class="flex">'+button(say("Создать копию","Back up"),"profileBackup","btn primary")+button(say("Восстановить отдельно","Restore separately"),"profileRestore","btn")+button(say("Открыть профиль","Open profile"),"profileOpen","btn")+'</div></div>':"")+(window.StudioWorkspace?.settingsBlock()||"")+
 templatePanel()+
 '<section class="panel"><label><input id="completionToggle" type="checkbox" '+(state.completionOff?"":"checked")+'> '+say("Подсказки при наборе","Writing suggestions")+'</label><span class="tiny muted"> · '+say("Tab — вставить, Esc — скрыть","Tab to accept, Esc to dismiss")+'</span></section>'+
 L('<div class="panel"><div class="section-title"><h3>Резервные копии</h3></div><p class="muted">JSON включает короткие тексты, начальные фрагменты больших документов, замечания, чек-листы и историю. Фотографии и картограммы входят в ZIP «Все проекты и вложения» и в полную копию профиля. JSON их не содержит. Импорт заменяет локальный реестр после подтверждения. Экспорт отчёта создаёт Markdown.</p><div class="flex">')+button("Проекты и вложения","projectsZip","btn")+button("Все проекты и локальные PDF","fullZip","btn")+button("Восстановить ZIP","restoreZip","btn")+button(L("Экспорт JSON"),"exportBackup","btn primary")+button(L("Импорт JSON"),"importBackup","btn")+button(L("Папка данных"),"openDataFolder","btn")+button(L("Экспорт отчёта"),"exportReport","btn")+'</div></div>';}

function refreshPassportFilter(){
 const list=$("#passportList");
 if(!list?.querySelectorAll)return;
 const terms=passportQuery.toLocaleLowerCase().replace(/ё/g,"е").trim().split(/\s+/);
 let matches=0;
 for(const row of list.querySelectorAll(".doc")){
  const title=row.title.toLocaleLowerCase().replace(/ё/g,"е");
  row.hidden=!terms.every(term=>title.includes(term));
  if(!row.hidden)matches++;
 }
 $("#passportEmpty").hidden=matches!==0;
}
function renderSidebar(){
 const menuScroll=$(".side-menu")?.scrollTop||0,listScroll=$("#passportList")?.scrollTop||0;
 $("#sidebar").innerHTML=renderSide();
 const collapse=()=>{$(".shell").classList.remove("menu-open");$("#mainMenu").setAttribute?.("aria-expanded","false")};
 collapse();$("#mainMenu").onclick=()=>$("#mainMenu").setAttribute("aria-expanded",String($(".shell").classList.toggle("menu-open")));
 refreshPassportFilter();
 const menu=$(".side-menu"),list=$("#passportList"),search=$("#passportSearch"),toggle=$("#passportToggle");
 if(menu)menu.scrollTop=menuScroll;
 if(list)list.scrollTop=listScroll;
 if(search)search.oninput=()=>{passportQuery=search.value;refreshPassportFilter();list.scrollTop=0};
 if(toggle)toggle.onclick=()=>{
  passportsCollapsed=!passportsCollapsed;
  toggle.setAttribute("aria-expanded",String(!passportsCollapsed));
  $("#passportBody").hidden=passportsCollapsed;
  $(".side-docs").classList.toggle("is-collapsed",passportsCollapsed);
 };
}
function render(){if($("#modal")?.open&&$("#modal").classList.contains("review-side"))$("#modal").close();window.PhotoDesk?.close();renderSidebar();let html;if(view==="overview")html=renderOverview();else if(view==="allIssues")html=header(L("Контроль качества"),L("Замечания"),L("Редактируйте формулировки и фиксируйте фактические основания закрытия."))+issueList(state.documents,true);else if(view==="editor")html=edRender();else if(view==="assistant")html=assistant();else if(view==="settings")html=settings();else if(Object.hasOwn(window.StudioWorkspace?.views||{},view))html=window.StudioWorkspace.views[view]();else if((["materials","methods","library"].includes(view)||view==="treatments"))html=renderReference(view);else {const d=getDoc();html=d?renderDoc(d):renderOverview();}$("#main").innerHTML=html;
 if(getDoc()&&tab==="form"){window.PassportSpace?.mount(getDoc());window.PassportEditor?.mount(getDoc())}
 if(getDoc()&&["photos","form","issues","laboratory"].includes(tab))window.PhotoDesk?.mount(getDoc()).catch(e=>toast(e.message));
 if(tab==="laboratory"&&getDoc()&&$("#lab-form"))showLabs(getDoc()).catch(e=>toast(e.message));$("#main").classList?.toggle?.("reference-main",(["materials","methods","library"].includes(view)||view==="treatments"));
 if(!native&&document.querySelectorAll){

  if(view==="settings"){
   const info=document.querySelector('[data-action="exportBackup"]')?.closest(".panel")?.querySelector("p");
   if(info)info.textContent=language==="en"?"Your register is stored in this browser profile. Export JSON before clearing browser data or moving computers. Import replaces all records.":"Реестр хранится в этом профиле браузера. Перед очисткой данных или переносом на другой компьютер экспортируйте JSON. Импорт заменяет весь реестр.";
  }

 }if(view==="assistant"){const log=$("#chatLog");if(log)log.scrollTop=log.scrollHeight;}}
function nav(id){view=id;tab="issues";issueFilter="all";statusFilter="unresolved";render();$("#main").scrollTop=0;}
function modal(title,desc,fields,submit,side=false){
 const dialog=$("#modal");dialog.wordingRun=null;
 if(dialog.open&&dialog.classList.contains("review-side")&&!side){dialog.reviewCleanup?.();dialog.close()}
 dialog.classList.toggle("review-side",side);
 $("#modalBody").innerHTML='<h3>'+esc(title)+'</h3><div class="modal-scroll">'+(desc?'<p>'+esc(desc)+'</p>':"")+fields+L('</div><div class="modal-actions"><button type="button" class="btn" id="cancelModal">Отмена</button><button type="submit" class="btn primary">Сохранить</button></div>');if(!dialog.open){if(side)dialog.show();else dialog.showModal()}
 $("#cancelModal").onclick=()=>dialog.close();
 $("#modalForm").onsubmit=async e=>{e.preventDefault();let fd=Object.fromEntries(new FormData(e.target).entries());try{if(await submit(fd)!==false)dialog.close();}catch(err){toast(err.message);}};
}
const field=(label,name,value="",type="text",required=false)=>'<div class="field"><label class="field-label" for="fld_'+name+'">'+esc(label)+'</label><input id="fld_'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(required?"required":"")+'></div>';
const area=(label,name,value="",required=false)=>'<div class="field"><label class="field-label" for="fld_'+name+'">'+esc(label)+'</label><textarea id="fld_'+name+'" name="'+name+'" '+(required?"required":"")+'>'+esc(value)+'</textarea></div>';
const selectField=(label,name,mapping,value)=>'<div class="field"><label class="field-label" for="fld_'+name+'">'+esc(label)+'</label><select id="fld_'+name+'" name="'+name+'">'+opts(mapping,value)+'</select></div>';
const must=(s,msg)=>{if(!String(s||"").trim())throw new Error(msg);};
function newDoc(){modal(say("Новая картина","New painting"),"",field(L("Название / рабочее название"),"title","", "text",true)+field(L("Автор / уточнение"),"subtitle")+field(L("Датировка"),"year")+field(L("Инвентарный номер"),"inventory")+["museum","owner","materials","technique","size","conservator"].map(k=>{const [,ru,en]=draftFields.find(x=>x[0]===k);return field(say(ru,en),k)}).join("")+area(say("Состояние при поступлении","Initial condition"),"condition"),f=>{
 must(f.title,L("Введите название."));if(Object.values(f).some(v=>v.length>40000))throw Error("До 40 000 символов в одном поле.");let base=window.NEW_TEMPLATE;let d={id:uid(),title:f.title.trim(),subtitle:f.subtitle,year:f.year,inventory:f.inventory,sourceName:"",sourceLink:"",sourceText:"",physical:"not_started",stage:"draft",statusEvidence:"",notes:"",issues:[],checks:base.checks.map(c=>({...c,done:false,evidence:""})),milestones:base.milestones.map(m=>({label:m.label,status:"unknown",evidence:"Не подтверждено."})),audit:[]};d.form=Object.fromEntries(Object.entries(f).filter(([k])=>!keysForCard.includes(k)));state.documents.push(d);audit(d,L("Создан паспорт"));view=d.id;tab="form";update();});}
function editDoc(d){modal(say("Реквизиты","Details"),"",field(L("Название"),"title",d.title,"text",true)+field(L("Автор / сведения"),"subtitle",d.subtitle)+field(L("Датировка"),"year",d.year)+field(L("Инвентарный номер"),"inventory",d.inventory),f=>{
 must(f.title,L("Введите название."));Object.assign(d,f);audit(d,say("Изменены реквизиты","Details updated"));update();});}
function editIssue(d,i){modal(L("Замечание"),"",field(L("Краткое название"),"title",i.title,"text",true)+selectField(L("Категория"),"category",Object.fromEntries(categories.map(c=>[c,L(c)])),i.category)+selectField(L("Приоритет"),"priority",priorities,i.priority)+area(L("Основание"),"evidence",i.evidence)+area(L("Действие"),"action",i.action)+selectField(L("Статус"),"status",issueStatuses,i.status)+area(L("Подтверждение / комментарий"),"resolution",i.resolution),f=>{
 must(f.title,L("Введите название."));
 Object.assign(i,f);audit(d,L("Замечание: ")+i.title+" — "+issueStatuses[i.status][0]);update();});}
function addIssue(d){modal(L("Новое замечание"),"",field(L("Название"),"title","","text",true)+selectField(L("Категория"),"category",Object.fromEntries(categories.map(c=>[c,L(c)])),categories[0])+selectField(L("Приоритет"),"priority",priorities,"high")+area(L("Раздел / наблюдение"),"evidence","")+area(L("Что исправить"),"action",""),f=>{
must(f.title,L("Введите название."));d.issues.push({id:uid(),...f,status:"open",resolution:""});audit(d,L("Добавлено замечание: ")+f.title);update();});}
function editMilestones(d){modal(L("Этапы"),"",d.milestones.map((m,i)=>'<div class="detail-text" style="margin-bottom:10px"><strong>'+esc(L(m.label))+'</strong>'+selectField(L("Статус"),"s"+i,milestones,m.status)+area(L("Фактическое основание"),"e"+i,m.evidence)+'</div>').join(""),f=>{
 d.milestones=d.milestones.map((m,i)=>({...m,status:f["s"+i],evidence:f["e"+i]}));audit(d,L("Уточнены этапы"));update();});}
function reviseSource(d,newText,newName,force=false){
 const repair=unreadable(d.sourceText);
 if(!force&&newText===d.sourceText&&(!newName||newName===d.sourceName))return false;
 if(d.stage==="signed"){
  const warning=say("Источник изменён после отметки о подписи. Сверьте редакцию.","Source changed after signing. Check the revision.");
  audit(d,warning);d.signedSourceChanged=true;
 }
 d.sourceText=newText;d.sourceFingerprint="";d.sourceArchiveID="";delete d.sourceBytes;delete d.sourceMethod;if(newName){d.sourceName=newName;d.sourceLink="";}
 audit(d,repair?L("Повторное извлечение после ошибки чтения. Сверьте документ с оригиналом. Сохранены прежние проверки."):say("Источник обновлён. Отметки сохранены.","Source updated. Checks retained."));return true;
}
function applySourceImport(d,res){
 if(!res||typeof res.text!=="string"||typeof res.name!=="string")throw new Error(L("Не получен текст документа."));
 if(unreadable(res.text))throw Error(L("Получен нечитаемый текст. Выберите копию DOCX из Word."));
 const sameHash=!!res.fingerprint&&d.sourceFingerprint===res.fingerprint&&d.sourceName===res.name;
 const archiveChanged=!!res.fingerprint&&!!d.sourceFingerprint&&res.fingerprint!==d.sourceFingerprint;
 const changed=sameHash?false:reviseSource(d,res.text,res.name,archiveChanged);
 d.sourceName=res.name;d.sourceText=res.text;
 d.sourceLink="";
 d.sourceFingerprint=res.fingerprint||"";
 d.sourceArchiveID=res.archiveID||"";
 if(Number.isSafeInteger(res.bytes))d.sourceBytes=res.bytes;else delete d.sourceBytes;
 d.sourceMethod=res.method||"";
 if(res.bookmark){d.sourceBookmark=res.bookmark;d.sourceFileName=res.name;}
 else {delete d.sourceBookmark;delete d.sourceFileName;}
 if(sourceChunk?.docId===d.id)sourceChunk=null;

 return changed;
}
async function runImport(d,refresh=false){
 if(sourceBusy)return;
 if(refresh&&!d.sourceBookmark)throw new Error(L("Сначала привяжите оригинал."));
 const job=beginTask(refresh?"refreshSource":"importSource");sourceBusy=true;render();
 try{
  const res=await call(refresh?"refreshSource":"importSource",refresh?{bookmark:d.sourceBookmark}:{});
  if(!res){job.finish("cancel");return;}
  if(getDoc(d.id)!==d)throw new Error(L("Реестр был заменён во время импорта. Повторите операцию."));
  if(unreadable(res.text))throw Error(L("Получен нечитаемый текст. Запись сохранена без изменений."));
  if(!res.text.trim()&&!res.archiveID){
   if(res.bookmark){d.sourceBookmark=res.bookmark;d.sourceFileName=res.name;}
   audit(d,L("Текст не обнаружен в ")+res.name+L("; сохранён прежний текст и чек-лист."));
   update();toast(L("Текст не обнаружен. Прежний текст и чек-лист не изменены."));return;
  }
  const changed=applySourceImport(d,res);
  if(editorId===d.id&&!edBusy&&edText===edBefore)edReset(d);
  update();
  toast(changed?L("Источник обновлён."): say("Текст не изменился.","Text unchanged."));
 }catch(e){job.finish("fail");throw e;}finally{job.finish();sourceBusy=false;render();}
}
async function bindWord(d){
 const src=await call("chooseWord");
 if(!src)return false;
 d.sourceBookmark=src.bookmark;d.sourceFileName=src.name;
 audit(d,L("Привязан оригинал для Microsoft Word: ")+src.name);
 update();return true;
}
async function openWord(d){
 if(sourceBusy)throw new Error(L("Дождитесь окончания импорта."));
 if(!d.sourceBookmark||!/\.(docx?|rtf)$/i.test(d.sourceFileName||"")){
  if(!await bindWord(d))return;
 }
 await call("openWord",{bookmark:d.sourceBookmark});
}
function toggleCheck(c,d,el){
 c.done=el.checked;
 audit(d,(c.done?L("Проверено: "):L("Отметка снята: "))+c.text+(c.evidence?" — "+c.evidence:""));
 if(!c.done){c.evidence="";el.closest(".check-item").querySelector(".evidence")?.remove()}
 el.closest(".check-item").classList.toggle("done",c.done);
 $("[data-check-count]").textContent=d.checks.filter(row=>row.done).length;
 persist();
}
function report(){let out=L("# Контроль готовности реставрационных паспортов\n\nДата экспорта: ")+new Date().toLocaleDateString((language==="en"?"en-GB":"ru-RU"))+L("\n\n| Паспорт | Реставрация | Документ | Проверено | Открыто |\n| --- | --- | --- | --- | --- |\n");const pipe=s=>String(s||"").replace(/[|\n]/g," ");for(let d of state.documents){out+="| "+[d.title,physical[d.physical][0],stages[d.stage][0],d.checks.filter(c=>c.done).length+"/"+d.checks.length,openIssues(d).length].map(pipe).join(" | ")+" |\n";}for(let d of state.documents){out+="\n## "+d.title+"\n\n"+(d.statusEvidence?say("Ранее указанное основание · ","Previous evidence · ")+d.statusEvidence:"")+L("\n\nИсточник: ")+d.sourceName+L("\n\n### Этапы\n")+d.milestones.map(m=>"- "+m.label+" — "+milestones[m.status][0]+": "+m.evidence).join("\n")+L("\n\n### Замечания\n")+d.issues.map(i=>"- **"+issueStatuses[i.status][0]+" / "+i.category+" / "+priorities[i.priority][0]+": "+i.title+L("**\n  - Основание: ")+i.evidence+L("\n  - Действие: ")+i.action+(i.resolution?L("\n  - Подтверждение: ")+i.resolution:"")).join("\n")+L("\n\n### Чек-лист\n")+d.checks.map(c=>"- ["+(c.done?"x":" ")+"] "+c.text+(c.evidence?" — "+c.evidence:"")).join("\n")+"\n\nРабочая запись: "+(d.notes||"—")+"\n";}return out;}
async function exportFile(filename,text){if(await call("export",{filename,text}))toast(L("Экспорт сохранён."));}

function labEncode(buffer){
 const bytes=new Uint8Array(buffer);let s="";
 for(let n=0;n<bytes.length;n+=8192)s+=String.fromCharCode(...bytes.subarray(n,n+8192));
 return btoa(s)
}
const labKey=d=>"lab:"+d.id;
async function addLab(d,data){
 const db=window.StudioResearchStore,key=labKey(d);
 const file=data.attachment;
 const entry={...data,id:uid(),time:new Date().toISOString()};
 if(!file?.name)delete entry.attachment;
 else entry.attachment={name:file.name,bytes:await file.arrayBuffer()};
 await db.put(key,[entry,...(await db.get(key)||[])]);
 audit(d,"Исследование · "+data.title);persist()
}
async function confirmDiagnostic(data){
 const choices=[];
 for(const doc of state.documents)for(const sample of ReviewLedger.research(doc,await StudioResearchStore.get(labKey(doc))))choices.push({doc,sample});
 if(!choices.length)return toast("Сначала зарегистрируйте лабораторную пробу в паспорте");
 const options=choices.map(({doc,sample},index)=>'<option value="'+index+'">'+esc(doc.title+" · "+sample.title+" · "+(sample.location||sample.time||""))+'</option>').join("");
 modal("Гипотеза · прикрепление к пробе","Проверьте признаки и выбранную пробу. Результат не является идентификацией.",
  '<label>Паспорт и проба<select name="target" required style="width:100%"><option value="">Выбрать…</option>'+options+'</select></label><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(data.summary)+'</p>'+
  area("Комментарий специалиста","note","")+'<label><input type="checkbox" name="confirmed" required> Подтверждаю прикрепление гипотезы</label>',async f=>{
   if(!f.confirmed||!f.target)throw Error("Укажите пробу и подтвердите выбор");
   const {doc,sample}=choices[Number(f.target)],key=labKey(doc);
   const rows=await StudioResearchStore.get(key)||[],target=rows.find(r=>r.id===sample.id);
   if(!target||!state.documents.includes(doc))throw Error("Проба изменилась");
   (target.hypotheses??=[]).push({materialId:data.id,summary:data.summary,note:f.note,time:new Date().toISOString()});
   await StudioResearchStore.put(key,rows);audit(doc,"Предварительная диагностика · "+sample.title);persist();toast("Гипотеза прикреплена к пробе");
  });
}
async function showLabs(d){
 const form=$("#lab-form"),list=$("#lab-list");
 form.onsubmit=async e=>{
  e.preventDefault();form.querySelector("button").disabled=true;
  try{await addLab(d,Object.fromEntries(new FormData(form)));if(form.isConnected)render()}
  catch(err){toast(err.message);form.querySelector("button").disabled=false}
 };
 const rows=await StudioResearchStore.get(labKey(d))||[];
 ReviewLedger.show(d,list,rows);
 for(const row of ReviewLedger.research(d,rows)){
  const p=document.createElement("p");
  p.textContent=[row.time,row.title,row.location,row.instrument,row.fragment,row.status,row.source,row.page&&"стр. "+row.page,row.quote,row.limits,row.publicationTarget?.label,row.comment].filter(Boolean).join(" · ");
  if(!ReviewLedger.kind(d,row)||ReviewLedger.kind(d,row)==="lab"){
   const copy=document.createElement("button");copy.className="btn";copy.textContent="В таблицу исследований";
   copy.onclick=()=>{
    const result=[row.location,row.fragment,row.status,row.limits,row.comment].filter(Boolean).join("\n");
    modal("Исследование в паспорте","Проверьте формулировку и подпишите результат. Вложение останется в журнале.",
     grids.research[1].map((label,i)=>area(label,"c"+i,[[row.title,row.instrument].filter(Boolean).join(" · "),result,row.source||"",""][i])).join(""),fd=>{
      const list=records(d,"research").filter(x=>x.some(s=>s.trim()));
      const entry=grids.research[1].map((_,i)=>fd["c"+i]);
      if(!entry.some(s=>s.trim()))throw Error("Пустая запись.");
      d.form={...d.form,researchRows:[...list,entry]};persist();toast("Добавлено в раздел 6б");
     });
   };
   p.append(copy);
  }
  if(row.contextRef&&window.PassportSpace)p.append(PassportSpace.openSaved(row.contextRef));
  for(const h of row.hypotheses||[]){
   const box=document.createElement("details"),head=document.createElement("summary"),text=document.createElement("div");
   head.textContent="Гипотеза · "+h.summary.split("\n")[0].replace(/^Гипотеза · /,"");
   text.style.whiteSpace="pre-wrap";text.textContent=[h.summary,h.note,h.time].filter(Boolean).join("\n");
   box.append(head,text);p.append(box);
  }
  if(row.publicationKey){
   const open=document.createElement("button");open.className="btn";open.textContent="К публикации";
   open.onclick=async()=>{await StudioResearchStore.put("desk",{...await StudioResearchStore.get("desk"),path:[],filter:"",returnKey:row.publicationKey,returnPage:row.page,offset:0,scroll:0});nav("library")};p.append(open)
  }
  if(row.attachment){
   const b=document.createElement("button");b.className="btn";b.textContent="Сохранить копию · "+row.attachment.name;
   b.onclick=async()=>{try{await call("export",{filename:row.attachment.name.replace(/[\\/]/g,"_"),binary:true,text:labEncode(row.attachment.bytes)})}catch(e){toast(e.message)}};
   p.append(b)
  }
  p.dataset.photoRecord="lab:"+row.id;list.append(p);window.PhotoDesk?.backlinks(d,p)
 }
}
function zipCrc32(bytes){
 let crc=0xffffffff;
 for(const b of bytes){
  crc^=b;
  for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 return (crc^0xffffffff)>>>0;
}
function zipJoin(parts){
 const n=parts.reduce((a,b)=>a+b.length,0),out=new Uint8Array(n);let offset=0;
 for(const p of parts){out.set(p,offset);offset+=p.length}
 return out;
}
function zipPack(entries,blob=false){
 const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;
 for(const entry of entries){
  const name=enc.encode(entry.name),data=entry.data instanceof Uint8Array?entry.data:new Uint8Array(entry.data);
  if(data.length>0xffffffff||offset>0xffffffff)throw Error("zip-size");
  const crc=zipCrc32(data),lh=new Uint8Array(30+name.length),lv=new DataView(lh.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);
  lv.setUint16(8,0,true);lv.setUint16(10,0,true);lv.setUint16(12,0,true);
  lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);
  lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);lh.set(name,30);
  locals.push(lh,data);
  const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);
  cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint16(12,0,true);cv.setUint16(14,0,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);
  cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);
  cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);
  ch.set(name,46);centrals.push(ch);offset+=lh.length+data.length;
 }
 const central=zipJoin(centrals),local={length:offset},end=new Uint8Array(22),v=new DataView(end.buffer);
 v.setUint32(0,0x06054b50,true);v.setUint16(4,0,true);v.setUint16(6,0,true);
 v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);
 v.setUint32(12,central.length,true);v.setUint32(16,local.length,true);v.setUint16(20,0,true);
 if(entries.length>65535||offset+central.length+22>0xffffffff)throw Error("Архив превышает предел ZIP32");
 return blob?new Blob([...locals,central,end],{type:"application/zip"}):zipJoin([...locals,central,end]);
}
function zipUnpack(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),dec=new TextDecoder();
 let eocd=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50){eocd=i;break}
 if(eocd<0)throw Error("zip-eocd");
 const count=view.getUint16(eocd+10,true),centralOffset=view.getUint32(eocd+16,true),files=new Map();let p=centralOffset;
 for(let i=0;i<count;i++){
  if(view.getUint32(p,true)!==0x02014b50)throw Error("zip-central");
  const method=view.getUint16(p+10,true),crc=view.getUint32(p+16,true),size=view.getUint32(p+20,true);
  const nameLen=view.getUint16(p+28,true),extraLen=view.getUint16(p+30,true),commentLen=view.getUint16(p+32,true),localOffset=view.getUint32(p+42,true);
  const name=dec.decode(bytes.slice(p+46,p+46+nameLen));
  if(method!==0)throw Error("zip-compression");
  if(view.getUint32(localOffset,true)!==0x04034b50)throw Error("zip-local");
  const localName=view.getUint16(localOffset+26,true),localExtra=view.getUint16(localOffset+28,true);
  const dataStart=localOffset+30+localName+localExtra,data=bytes.subarray(dataStart,dataStart+size);
  if(data.length!==size||zipCrc32(data)!==crc)throw Error("zip-checksum");
  files.set(name,data);p+=46+nameLen+extraLen+commentLen;
 }
 return files;
}

async function storeRows(db,name,rows){
 try{return await new Promise((ok,fail)=>{
  const tx=db.transaction(name,rows?"readwrite":"readonly"),s=tx.objectStore(name);
  if(rows){for(const [k,v] of rows)s.keyPath?s.add(v):s.add(v,k)}
  const keys=s.getAllKeys(),vals=s.getAll();
  tx.oncomplete=()=>ok(keys.result.map((k,i)=>[k,vals.result[i]]));tx.onabort=()=>fail(tx.error)
 })}finally{db.close()}
}
async function projectArchive(full,blob=false,one=null,withForm=true){
 await window.PhotoDesk?.flush();
 let records=await storeRows(await portableDatabase(),"settings");
 const originalForms=records.find(([k])=>k==="word-template")?.[1];
 records=records.filter(([k])=>k!=="word-template");
 if(one){
  const hashes=new Set((records.find(([k])=>k==="research:photos:"+one.id)?.[1]||[]).map(x=>x.hash));
  records=records.filter(([k])=>["research:lab:","research:photos:","research:albums:"].some(prefix=>k===prefix+one.id)||k.startsWith("research:original:")&&hashes.has(k.slice(18)));
 }
 const entries=[];
 await window.PhotoDesk?.archive(records,entries);
 const content={schema:"studio.workspace.1",projects:JSON.parse(JSON.stringify(one?{schema:1,documents:[one]}:state,portableField)),records,full};
 const active=formFile?.id;
 if(one&&withForm&&!active)throw Error("Бланк Word не выбран. Выберите бланк или снимите флажок включения формы.");
 if(withForm){
  const lib=originalForms?.items&&!native?originalForms:wordLibrary;
  content.forms={items:one?availableForms().filter(x=>x.id===active):[...lib.items],active:active||lib.active};
  if(active==="base"&&standardBlank&&!content.forms.items.some(x=>x.id==="base"))content.forms.items.push(standardBlank);
 }
 for(const [k,rows] of records)if(String(k).startsWith("research:lab:"))for(const row of rows)if(row.attachment){
  const key="attachments/"+entries.length;
  entries.push({name:key,data:row.attachment.bytes});row.attachment.bytes=key
 }
 if(full){
  content.bundled=STUDIO_OPEN_PDF_CATALOG.filter(p=>!p.managed).map(p=>[p.id,p.sha256]);
  content.articles=await storeRows(await StudioResearchStore.pdfDatabase(),"articles");
  const rows=await storeRows(await StudioResearchStore.pdfDatabase(),"pdfs");
  for(const p of STUDIO_OPEN_PDF_CATALOG.filter(p=>p.managed)){
   if(rows.some(([id,x])=>x.sha256===p.sha256&&x.blob))continue;
   const {managed,localOnly,...meta}=p;
   rows.push([p.id,{...meta,blob:new Blob([Uint8Array.from(atob(await rawCall("libraryFile",{hash:p.sha256})),x=>x.charCodeAt(0))],{type:"application/pdf"})}])
  }
  for(const [,p] of rows)if(p.blob){
   const key="pdf/"+entries.length;entries.push({name:key,data:await p.blob.arrayBuffer()});p.blob=key
  }
  content.pdf=rows
 }
 entries.push({name:"workspace.json",data:new TextEncoder().encode(JSON.stringify(content))});
 return zipPack(entries,blob)
}
async function restoreProjects(bytes){
 const files=zipUnpack(bytes),get=k=>{if(!files.has(k))throw Error("Неполная копия");return files.get(k)};
 const data=JSON.parse(new TextDecoder().decode(get("workspace.json")),portableField);
 if(data.schema!=="studio.workspace.1"||state.documents.length)throw Error("Для восстановления нужен пустой реестр и архив Studio");
 const next=validate(data.projects);
 const stored=data.forms||data.records.find(([k])=>k==="word-template")?.[1];
 const lib=stored?.data?{active:"legacy",items:[{...stored,id:"legacy"}]}:stored;
 data.records=data.records.filter(([k])=>k!=="word-template");
 let incoming=null;
 if(lib?.items?.length){
  if(wordLibrary.items.length)throw Error("В профиле уже есть шаблоны. Выберите пустой профиль.");
  for(const item of lib.items){
   if(typeof item.id!=="string"||typeof item.name!=="string")throw Error("Некорректный шаблон");
   const checked=await decodeTemplate(item);
   if(item.id==="base"&&!checked.fixed)throw Error("Основная форма не совпадает");
  }
  incoming={active:lib.active,items:lib.items.filter(x=>!standardBlank||x.id!=="base")};
  if(!availableForms(incoming).some(x=>x.id===incoming.active))throw Error("Отсутствует активный шаблон Word");
 }
 const existing=new Map(await storeRows(await portableDatabase(),"settings"));
 await window.PhotoDesk?.restore(data.records,get,existing);
 const settings=data.records.filter(([k])=>!existing.has(k));
 if(data.records.some(([k])=>String(k).startsWith("research:lab:")&&existing.has(k)))throw Error("Конфликт исследований");
 for(const [k,rows] of settings)if(String(k).startsWith("research:lab:"))for(const row of rows)if(row.attachment)row.attachment.bytes=get(row.attachment.bytes).slice().buffer;
 if(data.full){
  for(const [id,hash] of data.bundled||[])if(!STUDIO_OPEN_PDF_CATALOG.some(p=>p.id===id&&p.sha256===hash))throw Error("Несовместимый встроенный каталог PDF");
  const used=await storeRows(await StudioResearchStore.pdfDatabase(),"pdfs");
  if(used.length||(await storeRows(await StudioResearchStore.pdfDatabase(),"articles")).length)throw Error("Для полной копии требуется пустая PDF-библиотека");
  for(const [id,p] of data.pdf){
   if(id!==p.id)throw Error("Ошибка ID");
   if(p.blob){
    const raw=get(p.blob),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),b=>b.toString(16).padStart(2,"0")).join("");
    if(!new TextDecoder().decode(raw.slice(0,512)).includes("%PDF-")||p.sha256&&hash!==p.sha256)throw Error("Повреждение PDF");
    p.blob=new Blob([raw],{type:"application/pdf"})
   }
  }
  await storeRows(await StudioResearchStore.pdfDatabase(),"pdfs",data.pdf);
  if(data.articles)await storeRows(await StudioResearchStore.pdfDatabase(),"articles",data.articles)
 }
 await storeRows(await portableDatabase(),"settings",settings);
 if(incoming){
  if(native)await rawCall("formsWrite",incoming);else await call("templateSave",incoming);
  await restoreTemplate();
 }
 await call("save",{state:next});state=next;render();
 if(!incoming)toast("Архив без бланка Word. Проверьте шаблон в настройках.")
}
if(typeof window.addEventListener==="function")window.addEventListener("message",e=>{
 if(e.data?.kind==="diagnostic-result"&&e.source&&e.source===$("#referenceFrame")?.contentWindow&&typeof e.data.summary==="string"&&e.data.summary.length<9000&&studioMaterials.records.some(r=>r.id===e.data.id)){
  confirmDiagnostic(e.data).catch(err=>toast(err.message));return;
 }
 if(e.data?.kind==="reference-section"&&e.source&&e.source===$("#referenceFrame")?.contentWindow&&["materials","methods","library","treatments"].includes(view)){
  const id=e.data.id;
  if(["micro","research","materials","treatments","pdfs","shelf","publications"].includes(id)){
   view=["research","micro"].includes(id)?"methods":["materials","treatments"].includes(id)?id:"library";renderSidebar();
  }
  return;
 }
 if(e.source&&e.source===$("#referenceFrame")?.contentWindow&&e.data?.kind==="bibliography"&&["ris","bib"].includes(e.data.format)&&typeof e.data.text==="string")return exportFile("Restoration-Studio."+e.data.format,e.data.text);
 if(e.source!==$("#referenceFrame")?.contentWindow||e.data?.kind!=="link-study"||typeof e.data.citation!=="string")return;
 if(!state.documents.length)return toast("Сначала создайте паспорт");
 linkPublication(e.data).catch(error=>toast(error.message));

});


async function linkPublication(publication){
 const targets=new Map(), docs=Object.fromEntries(state.documents.map(d=>[d.id,d.title]));
 const targetsByDoc=new Map();
 for(const doc of state.documents){
  const choices=[["","Без конкретного объекта"]];
  const add=(label,target)=>{
   const id=String(targets.size+1);
   targets.set(id,{...target,doc:doc.id,label});
   choices.push([id,label]);
  };
  for(const [index,stage] of doc.milestones.entries()){
   add("Этап · "+stage.label,{kind:"milestone",index,stageLabel:stage.label});
  }
  for(const lab of ReviewLedger.research(doc,await StudioResearchStore.get(labKey(doc)))){
   if(!lab.publicationKey)add("Исследование · "+lab.title,{kind:"laboratory",id:lab.id||null,time:lab.time});
  }
  targetsByDoc.set(doc.id,choices);
 }
 modal("Подборка источников паспорта",publication.citation.slice(0,150),
  selectField("Паспорт","doc",docs,"")+selectField("Связь","relation",Object.fromEntries(["Произведение","Паспорт","Материал","Проба","Метод","Мероприятие","Заключение"].map(x=>[x,x])),"Паспорт")+
  selectField("Исследование или этап","target",{"":"Без конкретного объекта"},"")+field(publication.format?("Раздел · "+publication.format):"Страница PDF","page",String(publication.page||""),"number")+area("Комментарий","comment",""),async f=>{
   const doc=getDoc(f.doc);
   const target=f.target?targets.get(f.target):null;
   if(!doc||(f.target&&target?.doc!==doc.id))throw Error("Выберите объект выбранного паспорта");
   const key=String(publication.key||"").slice(0,10000),page=f.page?Number(f.page):null;
   if(page!==null&&(!Number.isSafeInteger(page)||page<1))throw Error("Проверьте страницу");
   const type=target?.kind==="milestone"?"Мероприятие":target?.kind==="laboratory"?"Исследование":f.relation;
   const added=ReviewLedger.reference(doc,{title:"Публикация · "+type,publicationKey:key,publicationFormat:publication.format||"PDF",publicationLocation:publication.location||"",publicationTarget:target,source:publication.citation.slice(0,4000),comment:f.comment,page,quote:String(publication.quote||"").slice(0,4000)});
   if(added&&key)await StudioResearchStore.put("libraryLinks",[...(await StudioResearchStore.get("libraryLinks")||[]),{key,page,doc:doc.id,title:doc.title,type,target,comment:f.comment}]);
   toast("Публикация прикреплена")
  });
 const docSelect=$("#fld_doc"),targetSelect=$("#fld_target");
 const refresh=()=>targetSelect.replaceChildren(...(targetsByDoc.get(docSelect.value)||[]).map(([id,label])=>new Option(label,id)));
 if(publication.doc&&getDoc(publication.doc))docSelect.value=publication.doc;else if(getDoc())docSelect.value=getDoc().id;
 docSelect.addEventListener("change",refresh);
 refresh();
}


async function doAction(a,el){
 if(a.startsWith("ri-"))return window.StudioWorkspace.handle(a.slice(3),el);
 if(a==="photoLinks")return PhotoDesk.jump(getDoc(),el.dataset.record);
 if(a==="browseDesk"){session().draft="";return askDesk()}
 if(a==="deskQuery")return askDesk();
 if(a==="deskIssues")return nav(assistantDoc);
 if(a==="deskFull")return scanDesk(getDoc(assistantDoc));
 if(a==="deskDraft")return scanDesk(getDoc(),true);
 if(a==="autoForm")return autoForm(getDoc());
 if(a==="loadForm"||a==="configureTemplate")return loadForm(null);
 if(a==="mapForm")return mapForm(null);
 if(a==="pickForm")return saveLibrary(wordLibrary.items,el.dataset.key);
 if(a==="blankPreview")return previewWord(null,a);
 if(a==="forgetForm"){
  if(!formFile||formFile.id==="base"||!confirm("Удалить сохранённую копию бланка?"))return;
  const items=wordLibrary.items.filter(x=>x.id!==formFile.id);
  return saveLibrary(items,standardBlank?.id||items[0]?.id||"");
 }
 if(a==="workTrial")return trialEntry(getDoc());
 if(a==="reviewFile")return StudioWordReview.open();
 if(a==="reviewPassport"){tab="form";render();return reviewPanel(getDoc())}
 if(a==="offlineForm")return reviewPanel(getDoc());
 if(a==="onlineForm"&&native&&window.StudioWorkspace?.aiAllowed())return onlineDraft(getDoc());
 if(["wordForm","pdfForm","viewWord"].includes(a))return previewWord(getDoc(),a);
 if(["openLog","copyLog","saveLog","closeLog","appendDraft","appendContext","stopLocal","clearChat","nextPage","prevPage"].includes(a))return assistantAction(a,el);
 const id=el.dataset.id,d=getDoc(id||view),i=d?.issues.find(i=>i.id===el.dataset.issue);
 if(a.startsWith("ed-"))return edAction(a.slice(3),el);
 switch(a){
 case "nav":
  nav(id);break;
 case "allIssues":case "settings":case "assistant":nav(a);break;
 case "tab":tab=id;render();break;
 case "addDoc":newDoc();break;
 case "editDoc":editDoc(d);break;
 case "statusNote":{
  const entry=d.audit.find(item=>item.statusId===el.dataset.entry);
  if(!entry||entry.statusComment)break;
  modal(entry.action,"",area(say("Комментарий","Comment"),"comment"),f=>{
   if(!f.comment.trim()||entry.statusComment)return;
   entry.statusComment=f.comment.trim();entry.commentTime=new Date().toISOString();
   persist();$("#auditEntries").innerHTML=auditList(d);
  });
  break;
 }
 case "editMilestones":editMilestones(d);break;
 case "issueProtocols":{
  const terms=(i.title+" "+i.evidence).toLowerCase().match(/[а-яё]{5,}/g)||[];
  const score=r=>terms.filter(t=>(r.title+" "+r.base+" "+r.damage).toLowerCase().includes(t.slice(0,5))).length;
  const rows=[...StudioProtocols.methods].sort((a,b)=>score(b)-score(a));
  modal("Методики · "+i.title,"Сначала показаны текстовые совпадения. Выбор открывает источник.",'<select name="protocol" required style="width:100%">'+rows.map(r=>'<option value="'+r.id+'">'+esc(r.title+" · "+r.publication.authors)+'</option>').join("")+'</select>',f=>{ $("#modal").close();PassportSpace.reference("treatments",f.protocol);return false });
  $("#modalForm button[type=submit]").textContent="Открыть";break;
 }
 case "editIssue":editIssue(d,i);break;
 case "addIssue":addIssue(d);break;
 case "revealIssue":nav(id);tab="issues";render();setTimeout(()=>document.getElementById("issue-"+el.dataset.issue)?.scrollIntoView({block:"start"}),30);break;
 case "saveNotes":d.notes=$("#docNotes").value;audit(d,L("Рабочая запись обновлена"));update();break;
 case "saveSource":if(archiveFor(d))throw new Error(L("Изменяйте полный текст через Word."));if(reviseSource(d,$("#sourceEdit").value)){update();toast(L("Текст сохранён. Проверьте новую редакцию."));}else toast(L("Изменений нет."));break;
 case "importSource":await runImport(d);break;
 case "refreshSource":await runImport(d,true);break;
 case "bindWord":if(await bindWord(d))toast(L("Оригинал привязан. Можно открыть его в Word."));break;
 case "openWord":await openWord(d);break;
 case "readChunk":case "jumpChunk":{let archiveID=d.sourceArchiveID;let index=a==="jumpChunk"?Number($("#chunkNumber").value)-1:Number(el.dataset.index);if(!Number.isInteger(index)||index<0||(a==="jumpChunk"&&index>=(chunkFor(d)?.count??0)))throw new Error(L("Укажите существующий номер части."));let part=await call("readExtract",{archiveID,index});if(d.sourceArchiveID!==archiveID)break;sourceChunk={...part,docId:d.id,archiveID};if(view===d.id&&tab==="source")render();break;}
 case "askChunk":{let part=chunkFor(d);if(!part)throw new Error(L("Выберите часть текста."));selectReport(d.id,{...part});break;}
 case "exportExtract":if(await call("exportExtract",{archiveID:d.sourceArchiveID,filename:(d.sourceName||L("Паспорт")).replace(/\.[^.]+$/,"")+L("_полный_текст.txt")}))toast(L("Полный текст экспортирован."));break;
 case "profileBackup":case "profileRestore":case "profileOpen":{
  if(!ready||sourceBusy||assistantBusy||edBusy)throw Error("Дождитесь завершения текущей операции");
  await window.PhotoDesk?.flush();await saveQueue;if(saveFault)throw Error("Сначала сохраните изменения");
  const message=await rawCall(a);
  if(message)toast(message);
  break
 }
 case "openDataFolder":await call("openDataFolder");break;

 case "askDoc":selectReport(d.id);break;

 case "exportReport":await exportFile(L("Реставрационные_паспорта.md"),report());break;
 case "projectsZip":case "fullZip":{
  const archive=await projectArchive(a==="fullZip",true,el?.singleDoc,el?.includeForm!==false);
  if(!native){
   const link=document.createElement("a");link.download=a+".zip";link.href=URL.createObjectURL(archive);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);break
  }
  if(!await rawCall("archiveStart",{size:archive.size}))break;
  try{
   for(let pos=0;pos<archive.size;pos+=2097152)await rawCall("archivePart",{chunk:labEncode(await archive.slice(pos,pos+2097152).arrayBuffer())});
   await rawCall("archiveFinish");toast("Копия сохранена")
  }catch(e){await rawCall("archiveCancel");throw e}
  break
 }
 case "restoreZip":{
  const input=document.createElement("input");input.type="file";input.accept=".zip";
  input.onchange=async()=>{try{if(input.files[0]&&confirm("Восстановить в пустой профиль?"))await restoreProjects(new Uint8Array(await input.files[0].arrayBuffer()))}catch(err){toast(err.message)}};input.click();break
 }
 case "exportBackup":await exportFile(L("Реставрация_резервная_копия.json"),JSON.stringify(state,portableField,2));break;
 case "importBackup":{if(edBusy||assistantBusy)throw Error(L("Сначала остановите проверку."));let res=await call("importBackup");if(!res)break;let s;try{s=validate(JSON.parse(res.text,portableField));}catch(e){beginTask("importBackup").finish("fail");throw e;}modal(L("Заменить реестр?"),L("Резервная копия содержит ")+s.documents.length+L(" паспортов. Текущие записи будут заменены; рекомендуем сначала экспортировать их."),"",()=>{state=s;edReset(null);sourceChunk=null;assistantExcerpt=null;ready=true;view="overview";assistantDoc="";sessions.clear();assistantNotice="";update();toast(L("Резервная копия восстановлена."));});break;}
 }
}
document.addEventListener("click",e=>{let b=e.target.closest("[data-action]");if(!b||b.disabled)return;e.preventDefault();doAction(b.dataset.action,b).catch(err=>toast(err.message));});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("tr[data-action]")){e.target.click();}});
document.addEventListener("input",e=>{if(e.target.id==="question")session().draft=e.target.value;if(e.target.id==="query"){query=e.target.value;const cursor=e.target.selectionStart;render();$("#query")?.focus();try{$("#query")?.setSelectionRange(cursor,cursor);}catch{}}});
document.addEventListener("change",e=>{const el=e.target;if(el.dataset.passportStatus){
 const d=getDoc();
 if(!d||el.dataset.docId!==d.id)return;
 changeStatus(d,el.dataset.passportStatus,el.value);
 el.querySelector('option[disabled]')?.remove();
 if(el.dataset.passportStatus==="stage")$("#statusRisk").replaceChildren();
 else $("#passportList .active .dot")?.classList.toggle("completed",d.physical==="completed");
 if(tab==="audit")$("#auditEntries").innerHTML=auditList(d);
 return;
}if(el.id==="docFilter"){docFilter=el.value;render();}if(el.id==="issueFilter"){issueFilter=el.value;render();}if(el.id==="statusFilter"){statusFilter=el.value;render();}if(el.dataset.check){let d=getDoc(),c=d?.checks.find(c=>c.id===el.dataset.check);if(c){toggleCheck(c,d,el);}}});
let editorId="", editorPart=null, edBusy=false, edStop=false, edMessage="", edResults=[], edText="", edBefore="", edKey="", edUndo=[], edFilter="Все";
const edTerms=()=>Array.isArray(state.editorTerms)?state.editorTerms.filter(x=>typeof x?.from==="string"&&x.from.trim()&&typeof x.to==="string"):[];
const edRules=[
 [/кракелюрр|кракелюрыы/giu,"кракелюр","Терминология","Проверьте написание термина."],
 [/реставрацонн/giu,"реставрационн","Орфография","Проверьте пропущенную букву."],
 [/выявлено утраты/giu,"выявлены утраты","Грамматика","Проверьте согласование с существительным."],
 [/TiО[2₂]|CaCО[3₃]|Н2O|H2О/gu,"","Терминология","В формуле смешаны латинские и кириллические обозначения. Сверьте запись с протоколом."],
 [/(?:PVA|ПВА)\s*\(поливинил\)/giu,"","Терминология","Сверьте расшифровку сокращения с маркировкой материала."],
 [/пред[ \t]+(реставрационн[а-яё]*)/giu,"пред$1","Орфография","Первая часть слова пишется слитно."],
 [/мелко[ \t]+(ячеист[а-яё]*)/giu,"мелко$1","Орфография","Сложное прилагательное пишется слитно."],
 [/длинной(?=\s+\d)/giu,"длиной","Орфография","При указании протяжённости используется «длиной»."],
 [/в следствии(?=\s+ослаблен)/giu,"вследствие","Орфография","Причинный предлог пишется слитно."],
 [/ала-прима/giu,"алла прима","Терминология","Проверьте также основания для определения техники."],
 [/торчащие нити/giu,"выступающие свободные концы нитей холста","Терминология","При описании среза кромки уточните характер повреждения."],
 [/грунт плохо держится/giu,"наблюдается ослабление связи грунта с основой","Терминология","Уточните границу расслоения по наблюдениям."],
 [/площадью\s*=?\s*(\d+(?:[.,]\d+)?)\s*[хx×]\s*(\d+(?:[.,]\d+)?)\s*(мм|см)(?![²2а-я])/giu,"размером $1 × $2 $3","Размеры","Указаны два линейных размера. Площадь требует квадратных единиц."],
 [/(\d+(?:[.,]\d+)?(?:[ \t]*[хx×][ \t]*\d+(?:[.,]\d+)?)?)(мм|см|нм)(?![а-я])/giu,"$1 $2","Размеры","Отделите единицу от числа пробелом."],
 [/[ \t]+([,;])/g,"$1","Пунктуация","Перед знаком препинания пробел не нужен."],
 [/([а-яё])([,;])([а-яё])/giu,"$1$2 $3","Пунктуация","После знака нужен пробел."],
 [/([а-яё]),?\s+но\s+(ослаблен|нарушен)/giu,"$1, но $2","Пунктуация","Проверьте запятую перед противительным союзом."],
 [/([а-яё]{4,})[ \t]+\1(?![а-яё])/giu,"$1","Стиль","Возможный повтор слова."],
 [/добавить хим формулы|описать количество гвоздевых проколов/giu,"","Оформление","Черновая пометка. Сверьте данные с оригиналом и протоколом."],
 [/все повреждения[^.\n]{0,120}от механических воздействий/giu,"","Обоснование","Проверьте, подтверждена ли причина каждого повреждения."]
];
function edValue(m,to){
 let value=to.replace(/\$(\d)/g,(_,n)=>m[Number(n)]||"");
 if(/^[А-ЯЁ]/.test(m[0])&&value)value=value[0].toUpperCase()+value.slice(1);
 if(value&&JSON.stringify(m[0].match(/\d+(?:[.,]\d+)?/g)||[])!==JSON.stringify(value.match(/\d+(?:[.,]\d+)?/g)||[]))return "";
 return value;
}
function edScan(text){
 const rows=[], seen=new Set();
 const add=(start,quote,replacement,kind,reason)=>{
 if(!quote||quote===replacement||seen.has(start+"|"+quote)||rows.length>=500)return;
 if(JSON.stringify(quote.match(/\d+(?:[.,]\d+)?/g)||[])!==JSON.stringify(replacement.match(/\d+(?:[.,]\d+)?/g)||[]))replacement="";
 seen.add(start+"|"+quote);rows.push({start,quote,replacement,kind,reason,origin:"Правила"});
 };
 for(const t of edTerms()){
 let i=0;while((i=text.indexOf(t.from,i))>=0&&rows.length<500){add(i,t.from,t.to,"Словарь","Ваша сохранённая формулировка.");i+=t.from.length;}
 }
 for(const [re,to,k,r] of edRules){
 for(const m of text.matchAll(re)){
 if(rows.length>=500)break;
 const value=edValue(m,to);
 add(m.index,m[0],value,k,r);
 }}
 return rows.sort((a,b)=>a.start-b.start);
}
function edReset(d,part=null){
 editorId=d?.id||"";editorPart=part;edBefore=unreadable(d?.sourceText)?"":(part?.text??d?.sourceText??"");edText=edBefore;edKey=d?.sourceFingerprint||"";edResults=[];edUndo=[];edMessage="";edFilter="Все";
}
function edReplace(i){
 let x=edResults[i];if(!x||!x.replacement||edText.slice(x.start,x.start+x.quote.length)!==x.quote)throw Error(L("Обновите проверку."));
 edUndo.push({text:edText,rows:edResults.slice()});if(edUndo.length>15)edUndo.shift();
 let end=x.start+x.quote.length,delta=x.replacement.length-x.quote.length;
 edText=edText.slice(0,x.start)+x.replacement+edText.slice(end);
 edResults=edResults.filter(y=>y.start>=end||y.start+y.quote.length<=x.start).map(y=>y.start>=end?{...y,start:y.start+delta}:y);
 edMessage=L("Правка принята в черновик. Оригинал Word без изменений.");
}
function edRender(){
 const docs=state.documents;if(!docs.length)return header(L("Научный редактор"),L("Добавьте паспорт"),L("Выберите «Новый паспорт» в реестре."));
 if(!editorId||!getDoc(editorId))edReset(docs[0]);
 if(unreadable(getDoc(editorId)?.sourceText))return header(L("Научный редактор"),L("Текст требует повторного чтения"),L("Откройте паспорт и обновите источник."),button(L("Перейти к источнику"),"ed-repair","btn primary"))+'<select id="edDoc">'+opts(Object.fromEntries(docs.map(v=>[v.id,v.title])),editorId)+'</select>';
 const d=getDoc(editorId), disabled=(edBusy||assistantBusy)?"disabled":"";
 const b=(t,a,style="btn small",attrs="")=>button(t,"ed-"+a,style,disabled+" "+attrs);
 const terms=edTerms();
 const filtered=edResults.map((x,i)=>({...x,i})).filter(x=>edFilter==="Все"||x.origin===edFilter);
 return header(L("Реставрация живописи"),L("Научный редактор"),L("Правки применяются к отдельному черновику. Скопируйте результат в Word или сохраните в TXT."),b(L("Открыть в Word"),"word"))+
 L('<div class="panel"><div class="flex space-between"><select aria-label="Паспорт" id="edDoc" ')+disabled+'>'+opts(Object.fromEntries(docs.map(v=>[v.id,v.title])),d.id)+'</select><div class="flex">'+b(L("Проверить по правилам"),"rules","btn secondary")+(edBusy?button(L("Остановить"),"ed-stop","btn danger"):"")+'</div></div>'+
 (archiveFor(d)?L('<p class="notice">Проверяется ')+(editorPart?L('часть ')+(editorPart.index+1)+L(' из ')+editorPart.count:L('только начало большого документа'))+L('. Выберите другую часть во вкладке «Источник» и нажмите «В редактор».</p>'):"")+
 '<p role="status" class="note">'+esc(edMessage||say("Правила и личный словарь работают локально.","Rules and personal dictionary work offline."))+'</p>'+
 L('<textarea spellcheck="true" lang="ru" id="edText" aria-label="Черновик" style="width:100%;height:210px" ')+(edBusy?"readonly":"")+'>'+esc(edText)+'</textarea><div class="flex space-between"><div class="flex">'+b(L("Отменить правку"),"undo","btn small",edUndo.length?"":"disabled")+b(L("Вернуть исходный текст"),"reset")+'</div><div class="flex">'+b(L("Копировать"),"copy")+b(L("Сохранить TXT"),"export")+L('</div></div><p class="note">Черновик хранится до смены паспорта или закрытия приложения. Сохраните его перед выходом.</p></div>')+
 '<details class="panel"><summary>'+say("Личный словарь","Personal dictionary")+'</summary><div class="section-title"><h3>'+L("Мои формулировки")+'</h3>'+b(L("+ Добавить"),"term")+'</div>'+
 (terms.map((t,i)=>'<div class="issue-row"><span>'+esc(t.from)+' → '+esc(t.to)+'</span><div class="flex">'+b(L("Изменить"),"term","btn small",'data-n="'+i+'"')+b(L("Удалить"),"remove","btn small danger",'data-n="'+i+'"')+'</div></div>').join("")||L('<span class="note">Сохранённые пары будут предлагаться при точном совпадении в любом паспорте.</span>'))+'</details>'+
 L('<div class="panel"><div class="section-title"><h3>Замечания · ')+edResults.length+L('</h3><select id="edFilter" aria-label="Источник замечаний">')+opts({"Все":L("Все"),"Правила":L("Правила"),"Словарь":say("Словарь","Dictionary")},edFilter)+'</select></div>'+
 filtered.slice(0,60).map(x=>{
 const attr='data-n="'+x.i+'"';
 return '<article class="issue-card"><div class="flex space-between">'+chip([x.kind,"blue"])+'<small>'+esc(L(x.origin))+'</small></div><p style="overflow-wrap:anywhere">'+esc(edText.slice(Math.max(0,x.start-42),x.start))+'<mark>'+esc(x.quote)+'</mark>'+esc(edText.slice(x.start+x.quote.length,x.start+x.quote.length+42))+'</p>'+(x.replacement?'<div class="detail-text resolved">→ '+esc(x.replacement)+'</div>':"")+'<p>'+esc(L(x.reason))+'</p><div class="flex">'+(x.replacement?b(L("Принять"),"accept","btn primary small",attr)+b(L("Запомнить"),"remember","btn small",attr):"")+b(L("Отклонить"),"reject","btn small",attr)+b(L("Показать в тексте"),"locate","btn flat small",attr)+'</div></article>';
 }).join("")+(filtered.length>60?L('<p>Показаны первые 60. По мере разбора появятся остальные.</p>'):"")+'</div>';
}
function edRefresh(){if(view==="editor")render();}
async function edAction(a,el){
 if(assistantBusy)throw Error(say("Сначала остановите проверку.","Stop the review first."));
 const n=Number(el.dataset.n),d=getDoc(editorId),row=edResults[n];
 if(a==="repair"){view=editorId;tab="source";render();return;}
 if(a==="stop"){edStop=true;return;}
 if(edBusy){toast(L("Дождитесь окончания проверки или остановите её."));return;}
 if(a==="enter"||a==="chunk"){
 const doc=getDoc();if(!doc)return;
 if(editorId!==doc.id||a==="chunk"||edKey!==(doc.sourceFingerprint||"")||(!editorPart&&doc.sourceText!==edBefore))edReset(doc,a==="chunk"?chunkFor(doc):null);
 nav("editor");return;
 }
 if(a==="word"){await openWord(d);return;}
 if(a==="copy"){await call("copy",{text:edText});toast(L("Черновик скопирован."));return;}
 if(a==="export"){await exportFile(d.title+L(" — редактура.txt"),edText);return;}
 if(a==="locate"){let t=$("#edText");t.focus();t.setSelectionRange(row.start,row.start+row.quote.length);return;}
 if(a==="term"||a==="remember"){
 const edit=a==="term"&&Number.isInteger(n),t=edit?edTerms()[n]:a==="remember"?{from:row.quote,to:row.replacement}:{};
 modal(L("Формулировка"),L("Предлагать замену при точном совпадении."),field(L("Исходное выражение"),"from",t.from,"text",true)+field(L("Вариант"),"to",t.to,"text",true),f=>{
 const from=f.from.trim(),to=f.to.trim();if(!from||!to||from===to)throw Error(L("Введите два разных выражения."));
 let terms=edTerms();if(edit)terms.splice(n,1);state.editorTerms=[...terms.filter(y=>y.from!==from),{from,to}];update();});return;
 }
 if(a==="remove"){state.editorTerms=edTerms().filter((_,i)=>i!==n);update();return;}
 if(a==="accept")edReplace(n);
 if(a==="reject")edResults.splice(n,1);
 if(a==="reset")edReset(d,editorPart);
 if(a==="undo"&&edUndo.length){let last=edUndo.pop();edText=last.text;edResults=last.rows;edMessage=L("Правка отменена.");}
 if(a==="rules"){
 must(edText,L("Импортируйте документ или вставьте текст."));
 const scan=beginTask("rules");
 edBusy=true;edStop=false;edRefresh();
 try{
  if(typeof requestAnimationFrame==="function")await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(edStop){scan.finish("cancel");return;}
  edFilter="Все";edResults=edScan(edText).concat(window.StudioReview?.compact(edText)||[]);scan.finish();
 }catch(e){scan.finish("fail");throw e;}finally{edBusy=false;edRefresh();}
 edMessage=L("По правилам найдено ")+edResults.length+(edResults.length>=500?L(" (лимит за один проход)."):".");
 }
 edRefresh();
}
document.addEventListener("input",e=>{
 if(e.target.id==="edText"){edText=e.target.value;edResults=[];edUndo=[];edMessage=L("Текст изменён. Запустите проверку заново.");const panel=$("#edText").closest(".panel").parentElement.lastElementChild;if(panel?.classList.contains("panel"))panel.textContent=edMessage;}
});
document.addEventListener("change",e=>{
 let t=e.target;if(t.id==="edDoc"){edReset(getDoc(t.value));render();}
 if(t.id==="edFilter"){edFilter=t.value;render();}
});
// Draft fields are separate from the imported text, evidence, and signature status.
const formSections=[
 ["Паспортные данные","Object details",[
  ["museum","Учреждение реставрации","Institution"],["department","Подразделение / мастерская","Department"],["repository","Место хранения","Repository"],["education","Образовательная организация","School"],["client","Заказчик","Client"],["staff","Участники · должность и ФИО, каждый с новой строки","Participants"],["owner","Владелец","Owner"],["record","Номер паспорта","Report number"],["act","Акт приёма и дата","Intake record and date"],
  ["materials","Материал, основа","Material and support"],["size","Размеры с единицами измерения","Dimensions with units"],["conservator","Реставратор","Conservator"],["supervisor","Руководитель","Supervisor"]]],
 ["Описание произведения","Description",[
  ["image","Композиция, сюжет, колорит","Composition, subject, palette"],["marks","Подписи, надписи, маркировки","Inscriptions and markings"],["history","Бытование и прежние вмешательства","Provenance and previous treatments"]]],
 ["Сохранность до реставрации","Condition before treatment",[
  ["support","Подрамник, основа и кромки","Stretcher, support and edges"],["ground","Грунт и связь с основой","Ground and adhesion"],["paint","Красочный слой, локализация и размеры повреждений","Paint layer, damage location and extent"],["varnish","Покровный слой и загрязнения","Coating and surface deposits"]]],
 ["Исследования и программа","Examination and proposal",[
  ["research","Метод, участок, результаты проб и ссылки на протоколы","Methods, test areas, results and records"],["rationale","Дефект, цель вмешательства и обоснование метода","Damage, treatment goal and rationale"],["plan","Предлагаемые мероприятия","Proposed treatment"],["approval","Решение совета и согласованные изменения","Approvals and revisions"]]],
 ["Ход реставрации","Treatment record",[
  ["work","Выполненные операции. Участок, состав, концентрация, режим, результат, исполнитель","Completed work only. Date, site, materials, concentration, method, result, conservator"],["deviation","Отклонения от программы и причины","Changes and reasons"]]],
 ["Итоги и приложения","Outcome and attachments",[
  ["after","Состояние после работ и оставшиеся особенности","Condition after treatment and remaining issues"],["photos","Фотофиксация до, в процессе и после. Номера и подписи","Before, during and after photographs. IDs and captions"],["storage","Рекомендации по хранению и экспонированию","Storage and display recommendations"],["returnAct","Акт возврата и дата","Return record and date"]]]
];
const grids={
 research:[3,["Вид исследования","Описание и результат","Место хранения, № и дата заключения","Исполнитель, должность"]],
 work:[4,["Описание операции","Даты начала и окончания","Материалы","Рецептура","Исполнитель","Руководитель"]],
 photos:[5,["Дата","Наименование и условия выполнения","Количество","Место хранения и архивный №"]],
 observations:[7,["Дата осмотра","Состояние памятника","Должность, Ф. И. О."]]
};
const additional=[
 [["arrival","Дата поступления","Date received"],["kind","Характер памятника","Object type"],["kindCode","Вид памятника, №","Type code"],["accession","№ по книге поступления","Accession number"],["technique","Техника исполнения","Technique"],["notes","Примечания к каталожным данным","Catalogue notes"],["basis","Основание для реставрации","Reason for treatment"]],
 [],
 [["frame","Рама","Frame"],["condition","Общее заключение о состоянии","Condition summary"]],
 [["protocol","Задание, протокол и дата","Assignment and minutes"],["special","Особые условия","Special conditions"]],
 [],
 [["decision","Заключение совета, протокол и дата","Council decision and minutes"],["appendix","Приложения","Appendices"],["recipient","Получатель памятника","Recipient"],["copies","Передача копий паспорта","Report copies"],["observations","Наблюдения после реставрации","Subsequent inspections"]]
];
// Fixed coordinates apply only to the fingerprinted local blank.
const conditionLabels={
 32:["stretcher","Подрамник"],33:["stretcherText","Надписи на подрамнике"],34:["stickers","Наклейки"],
 35:["stretcherDamage","Повреждения подрамника"],36:["stretcherDirt","Загрязнения подрамника"],37:["stretcherSummary","Заключение о подрамнике"],
 38:["support","Основа"],39:["supportDamage","Повреждения основы"],40:["edges","Кромки"],41:["edgeDamage","Повреждения кромок"],
 42:["supportText","Надписи на основе"],43:["supportDirt","Загрязнения основы"],44:["supportSummary","Заключение об основе"],
 45:["ground","Грунт"],46:["groundDamage","Повреждения грунта"],47:["groundLoss","Утраты грунта"],
 48:["paint","Красочный слой"],49:["paintDamage","Повреждения красочного слоя"],50:["paintLoss","Утраты красочного слоя"],
 51:["paintRepair","Прежние вмешательства в красочный слой"],52:["overpaint","Записи"],53:["signature","Подпись и дата"],
 54:["varnish","Защитное покрытие"],55:["coatingDamage","Повреждения покрытия"],56:["coatingRepair","Вмешательства в покрытие"],57:["deposits","Поверхностные загрязнения"]
};
function model14(parts,d){
 const path="word/document.xml",doc=new DOMParser().parseFromString(new TextDecoder().decode(parts[path]),"application/xml");
 const ns=doc.documentElement.namespaceURI;
 const all=(e,k)=>Array.from(e.getElementsByTagNameNS(ns,k));
 const children=(e,k)=>Array.from(e.children).filter(x=>x.localName===k);
 const b=Array.from(all(doc,"body")[0].children),cell=(i,r,c)=>children(children(b[i],"tr")[r],"tc")[c];
 const create=k=>doc.createElementNS(ns,"w:"+k);
 const v=k=>valueFor(d,k).trim(),join=(...keys)=>keys.map(v).filter(Boolean).join("\n");
 function write(p,text,replace=false){
  if(!text)return;
  const seed=children(p,"r").find(x=>all(x,"t").length)||children(p,"r")[0];
  const rp=children(p,"pPr")[0]?.getElementsByTagNameNS(ns,"rPr")[0]||seed?.getElementsByTagNameNS(ns,"rPr")[0];
  if(replace)children(p,"r").forEach(x=>x.remove());
  else for(const t of all(p,"t").reverse()){
   t.textContent=t.textContent.trimEnd();
   if(t.textContent)break;
  }
  let current=p;
  for(const [i,line] of text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").split(/\r\n?|\n/).entries()){
   if(i){
    const next=create("p"),props=children(p,"pPr")[0]?.cloneNode(true);
    if(props){for(const k of ["numPr","keepNext"])all(props,k).forEach(x=>x.remove());next.append(props)}
    current.after(next);current=next;
   }
   const run=create("r"),t=create("t");
   const font=rp?.cloneNode(true)||create("rPr");
   for(const name of ["b","i","color"])all(font,name).forEach(x=>x.remove());
   const black=create("color");black.setAttributeNS(ns,"w:val","000000");font.prepend(black);
   run.append(font);
   t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
   t.textContent=(!i&&!replace&&p.textContent.trim()?" ":"")+line;
   run.append(t);current.append(run);
  }
 }
 for(const idx of [27,30,31,59,62,67,70,83,88,91,95,100,106,112,118,123]){
  const props=children(b[idx],"pPr")[0];
  if(props&&!all(props,"keepNext").length){
   const keep=create("keepNext"),style=children(props,"pStyle")[0];
   if(style)style.after(keep);else props.prepend(keep);
  }
 }
 const put=(c,s)=>write(children(c,"p").at(-1),s);
 for(const [r,c,k] of [[2,0,"arrival"],[2,1,"kindCode"],[1,2,"accession"],[4,2,"inventory"]])put(cell(0,r,c),v(k));
 put(cell(12,1,0),v("kind"));
 ["title","subtitle","year","materials","technique","size"].forEach((k,i)=>put(cell(19,i,0),v(k)));
 put(cell(19,5,1),v("notes"));
 for(const idx of [27,112])if(!d.keepFormBreaks)all(b[idx],"pageBreakBefore").forEach(n=>n.remove());
 for(const idx of [3,8,9])b[idx].remove();
 const institution=[v("museum"),v("department"),v("education"),v("client")&&"Заказчик · "+v("client")].filter(Boolean).join("\n");
 if(institution)write(b[7],institution,true);
 const team=[v("supervisor")&&["Руководитель работ",v("supervisor")],v("conservator")&&["Реставратор",v("conservator")],
 ...v("staff").split("\n").filter(x=>x.trim()).map(x=>{const m=x.match(/^(.+?)\s*[·:]\s*(.+)$/);return m?[m[1],m[2]]:["Исполнитель",x]})].filter(Boolean);
 const sampleRole=children(b[120],"tr").at(-1);
 children(b[120],"tr").forEach(n=>n.remove());
 for(const [role,name] of team.length?team:[["Исполнитель",""]]){
  const tr=sampleRole.cloneNode(true);b[120].append(tr);
  children(tr,"tc").forEach((c,j)=>{
   const [p,...extra]=children(c,"p");extra.forEach(x=>x.remove());
   children(p,"r").forEach(x=>x.remove());write(p,[role,"",name][j],true);
  });
 }
 if(v("record"))write(b[6],"№ "+v("record"));
 write(b[15],join("repository","owner"));write(b[22],v("basis"));
 write(b[24],v("transferDate")&&"Памятник передан в реставрацию "+v("transferDate"),true);
 write(b[25],v("act")&&"Акт о передаче "+v("act"),true);
 write(b[28],join("image","marks","history"));
 write(b[31],v("frame")&&"\nРама: "+v("frame"));
 for(const [i,[k]] of Object.entries(conditionLabels))write(b[i],v(k));
 write(b[63],v("condition"));write(b[65],v("examiner"));
 write(b[68],v("rationale")||"Обоснование программы",true);
 write(b[79],"Утверждение программы",true);
 write(b[84],"Согласование изменений",true);
 if(v("decision"))b[101].remove();
 write(b[69],v("protocol")&&"Протокол: "+v("protocol"),true);
 const steps=v("plan")?v("plan").split(/\r?\n/):[];
 const proto=b[72].cloneNode(true);
 let last=b[71];
 for(const p of b.slice(72,77))p.remove();
 for(const step of steps){
  const p=proto.cloneNode(true);last.after(p);last=p;
  if(/^\s*(?:\d+[.)]|[•–-])\s|^\s*$/.test(step))all(p,"numPr").forEach(x=>x.remove());
  write(p,step,true);
 }
 b[77].remove();write(b[78],v("special"));write(b[79],v("approval")&&"\n"+v("approval"));
 write(b[83],v("deviation")&&"\n"+v("deviation"));
 write(b[96],v("after"));write(b[102],v("decision"));write(b[107],v("storage"));
 for(const [i,k,label] of [[108,"humidity","Относительная влажность: "],[109,"temperature","Температура воздуха: "],[114,"recipient","После реставрации памятник передан в "],[115,"returnAct","Акт о передаче "],[116,"copies","Копии паспорта переданы в "]]){
  if(v(k)){
   const prefix=k==="copies"&&/передан/i.test(v(k))?"Копии паспорта ":k==="humidity"&&/влажност/i.test(v(k))?"":label;
   write(b[i],prefix+v(k),true);
  }
 }
 write(b[113],v("appendix"));
 for(const [i,start,key] of [[61,1,"research"],[89,2,"work"],[93,2,"photos"],[125,1,"observations"]]){
  const rawRows=records(d,key);
  const rows=rawRows.filter((row,i)=>row.some(s=>s.trim())||key==="work"&&["title","trial","sources"].some(k=>d.operationInfo?.[i]?.[k]));
  if(!rows.length){
   // The clean blank reserves three tall empty inspection rows. Retain a writable row.
   if(key==="observations")children(b[i],"tr").slice(start+1).forEach(r=>r.remove());
   continue;
  }
  const old=children(b[i],"tr"),sample=old[start];
  old.slice(start).forEach(r=>r.remove());
  for(const header of old.slice(0,start)){
   let props=children(header,"trPr")[0];
   if(!props){props=create("trPr");header.prepend(props)}
   if(!all(props,"tblHeader").length)props.append(create("tblHeader"));
  }
  rows.forEach((row,n)=>{
   const tr=sample.cloneNode(true),cells=children(tr,"tc");
   all(tr,"cantSplit").forEach(x=>x.remove());
   if(row.join("").length<420&&row.join("").split("\n").length<8){
    let props=children(tr,"trPr")[0];
    if(!props){props=create("trPr");tr.prepend(props)}
    props.prepend(create("cantSplit"));
   }
   const m=key==="work"?d.operationInfo?.[rawRows.indexOf(row)]||{}:{};
   const values=key==="work"?[[m.title,row[0],m.trial&&"Пробы: "+m.trial,m.sources&&"Источники: "+m.sources,...row.slice(2,4).map((s,j)=>s&&["Материалы: ","Рецептура: "][j]+s)].filter(Boolean).join("\n"),row[1],
    [row[5]&&"Руководитель: "+row[5],row[4]&&"Исполнитель: "+row[4]].filter(Boolean).join("\n")]:row.slice();
   if(key!=="observations")values.unshift((n+1)+".");
   cells.forEach((c,j)=>{
    const [p,...extra]=children(c,"p");extra.forEach(x=>x.remove());
    if(values[j])write(p,values[j],true);
    else children(p,"r").forEach(x=>x.remove());
   });
   b[i].append(tr);
  });
 }
 return {...parts,[path]:new XMLSerializer().serializeToString(doc)};
}

additional[0].push(["transferDate","Дата передачи в реставрацию","Transfer date"]);
additional[5].push(["humidity","Относительная влажность","Relative humidity"],["temperature","Температура воздуха","Air temperature"]);
formSections[2][2]=Object.values(conditionLabels).map(([k,label])=>[k,label,formSections[2][2].find(x=>x[0]===k)?.[2]||label]);
additional[2].push(["examiner","Дата осмотра и исполнитель","Examiner and date"]);
additional.forEach((items,i)=>formSections[i][2].push(...items));
function records(d,key){
 const cols=grids[key][1],saved=d.form?.[key+"Rows"];
 if(Array.isArray(saved))return saved.map(row=>cols.map((_,i)=>typeof row?.[i]==="string"?row[i]:""));
 const row=cols.map(()=>"");
 row[key==="research"||key==="photos"?1:0]=formValue(d,key);
 return [row];
}
function trialEntry(d){
 const rows=records(d,"work");
 modal("Реставрационная проба","Самостоятельная запись в журнале работ",'<label>Вид испытания<select name="kind">'+StudioReview.trials.map(t=>'<option>'+esc(t)+'</option>').join("")+'</select></label>'+
 field("Номер или обозначение","number")+field("Участок","site")+field("Дата","date")+area("Материалы","materials")+area("Состав и условия","recipe")+area("Наблюдения и результат","result","",true),f=>{
  if(getDoc()!==d||JSON.stringify(rows)!==JSON.stringify(records(d,"work")))throw Error("Журнал изменился");
  const text=[f.kind,f.number,f.site,f.result].filter(Boolean).join(" · ");
  if([text,f.date,f.materials,f.recipe].some(v=>v.length>40000))throw Error("Поле слишком длинное");
  if(rows.length===1&&!rows[0].some(Boolean)&&!d.operationInfo?.[0])rows.pop();
  rows.push([text,f.date,f.materials,f.recipe,"",""]);
  d.form={...d.form,workRows:rows};audit(d,"Запись реставрационной пробы");update();
 });
}
function gridEditor(d,k){
 if(window.PassportEditor)return PassportEditor.editor(d,k);
 const labels=grids[k][1];
 return '<div style="overflow:auto"><table class="passport-table" style="width:100%"><thead><tr>'+labels.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+
 records(d,k).map((row,i)=>'<tr>'+row.map((v,j)=>'<td data-label="'+esc(labels[j])+'"><textarea maxlength="40000" style="width:100%;min-width:100px" rows="4" aria-label="'+labels[j]+' '+(i+1)+'" data-grid="'+k+'" data-row="'+i+'" data-col="'+j+'">'+esc(v)+'</textarea></td>').join("")+'</tr>').join("")+
 '</tbody></table><button type="button" class="btn secondary" data-more="'+k+'">'+say("+ Строка","+ Row")+'</button>'+(k==="work"?button("+ Реставрационная проба","workTrial","btn secondary"):"")+'</div>';
}
document.addEventListener("input",e=>{
 const k=e.target.dataset?.grid,d=getDoc();
 if(!Object.hasOwn(grids,k)||!d||tab!=="form")return;
 const rows=records(d,k);
 rows[+e.target.dataset.row][+e.target.dataset.col]=e.target.value;
 d.form={...d.form,[k+"Rows"]:rows};persist();
});
document.addEventListener("click",e=>{
 const k=e.target.dataset?.more,d=getDoc();
 if(!Object.hasOwn(grids,k)||!d||tab!=="form")return;
 if(window.PassportEditor)return PassportEditor.reorder(d,e.target,k,"add");
 const rows=records(d,k);
 rows.push(grids[k][1].map(()=>""));
 d.form={...d.form,[k+"Rows"]:rows};persist();
 const box=e.target.parentElement;
 box.innerHTML=gridEditor(d,k).replace(/^<div[^>]*>|<\/div>$/g,"");
 box.querySelector('[data-row="'+(rows.length-1)+'"]').focus();
});
const draftFields=formSections.flatMap(section=>section[2]);
const identity=d=>[[say("Название","Title"),d.title],[say("Автор / атрибуция","Artist / attribution"),d.subtitle],[say("Датировка","Date"),d.year],[say("Инвентарный номер","Inventory number"),d.inventory]];
const formValue=(d,k)=>typeof d.form?.[k]==="string"?d.form[k]:"";
const missing=()=>say("[уточнить]","[to verify]");
function draftRows(d){
 const rows=[["title",say("Реставрационный паспорт","Conservation report")],["draft",say("РАБОЧИЙ ЧЕРНОВИК · СТАНКОВАЯ ЖИВОПИСЬ","WORKING DRAFT · EASEL PAINTING")]];
 formSections.forEach(([ru,en,fields],i)=>{
  rows.push(["heading",(i+1)+". "+say(ru,en)]);
  if(!i)for(const [label,value] of identity(d))rows.push(["field",label,value||missing()]);
  for(const [key,r,e] of fields)if(Object.hasOwn(grids,key)){
    rows.push(["heading",say(r,e)]);
    records(d,key).forEach((row,n)=>{if(row.some(v=>v.trim()))rows.push(["field",String(n+1),row.map((v,j)=>grids[key][1][j]+" — "+(v||missing())).join(" / ")]);});
   }else rows.push(["field",say(r,e),formValue(d,key).trim()||missing()]);
 });
 rows.push(["heading",say("Подписи","Signatures")],["line",say("Реставратор","Conservator")+" __________________   "+say("Дата","Date")+" __________"],
 ["line",say("Руководитель","Supervisor")+" __________________   "+say("Дата","Date")+" __________"]);
 return rows;
}
const draftText=d=>draftRows(d).map(r=>r.slice(1).join(" — ")).join("\n\n");
function suggestions(d){
 const found={},aliases={technique:"техника исполнения",accession:"№ по книге поступления",kind:"характер памятника",museum:"организация|музей|учреждение",owner:"владелец|собственник",record:"номер паспорта|паспорт №",materials:"материал и техника|материалы и техника|техника и материал",size:"размеры|размер произведения|размеры произведения",conservator:"реставратор|художник-реставратор",supervisor:"руководитель|научный руководитель"};
 for(const [key,pattern] of Object.entries(aliases)){
  if(formValue(d,key).trim())continue;
  const re=new RegExp("^[ \\t]*(?:"+pattern+")[ ]*(?::[ \\t]*|\\t+)([^\\r\\n\\t]{1,180})[ ]*$","gimu");
  const values=[...new Set(Array.from((d.sourceText||"").slice(0,30000).matchAll(re),m=>m[1].trim()).filter(x=>/[а-яёa-z0-9]/iu.test(x)))];
  if(values.length===1)found[key]=values[0];
 }
 return found;
}
function draftPanel(d){
 const suggested=suggestions(d);
 return '<section class="panel"><details class="blank-info"><summary>'+say("Бланк и сведения об объекте","Template and object details")+'</summary><p class="note">'+
 (formFile?say("Используется сохранённый бланк:","Saved template in use:"):say("Шаблон Word настраивается один раз в разделе «Настройки».","Set up the Word template once in Settings."))+'</p>'+
 '<div class="flex">'+(formFile?'<b>'+esc(formFile.name)+'</b>'+button(say("Настройки шаблона","Template settings"),"settings","btn secondary"):button(say("Открыть настройки","Open settings"),"settings","btn secondary"))+'</div>'+
 '<div class="pref-grid">'+identity(d).map(([k,v])=>'<div><span class="field-label">'+esc(k)+'</span><br>'+esc(v||missing())+'</div>').join("")+'</div>'+
 '</details><div class="flex passport-tools"><button class="btn" data-op="import">Создать из DOCX</button><button class="btn" data-op="preset">Реквизиты организации</button><button class="btn" data-op="project">Архив произведения</button>'+
 (Object.keys(suggested).length?button(say("Из источника","From source")+" · "+Object.keys(suggested).length,"autoForm","btn secondary"):"")+
 button(say("Сверить со справочником","Check against glossary"),"deskDraft","btn secondary")+button(say("Проверить паспорт","Review passport"),"offlineForm","btn secondary")+
 (native&&window.StudioWorkspace?.aiAllowed()?button(say("Анализ OpenAI…","OpenAI review…"),"onlineForm","btn secondary"):"")+
 button("Просмотр","viewWord")+button("DOCX","wordForm","btn primary")+(native?button("PDF","pdfForm"):"")+'</div>'+
 (window.StudioWorkspace?.draftHints()||"")+
 formSections.map(([r,e,fields],i)=>'<details class="form-section" '+(!i?"open":"")+'><summary>'+(i+1)+'. '+say(r,e)+'</summary><div class="'+(!i?"pref-grid":"")+'">'+fields.map(([key,ru,en])=>Object.hasOwn(grids,key)?'<h4>'+say(ru,en)+'</h4>'+gridEditor(d,key):'<label class="form-line">'+say(ru,en)+'<textarea rows="'+(i?2:1)+'" maxlength="40000" data-form="'+key+'">'+esc(formValue(d,key))+'</textarea>' +'</label>').join("")+'</div></details>').join("")+
 '<p class="note">'+say("Проверьте бланк перед экспортом. Его текст, подписи и изображения сохранятся.","Export saves a copy. Existing text and images are retained. Use a clean blank form.")+'</p></section>';
}
function autoForm(d){
 const fields=Object.entries(suggestions(d));
 modal(say("Реквизиты из источника","Source details"),say("Отметьте только проверенные значения. Поиск выполняется в начале текста.","Select verified values only. The beginning of the text is searched."),fields.map(([k,val])=>{
  const [,ru,en]=draftFields.find(f=>f[0]===k);
  return '<p><label><input type="checkbox" name="'+k+'"> <b>'+say(ru,en)+'</b> · '+esc(val)+'</label></p>';
 }).join(""),selected=>{
  d.form={...d.form};for(const [k,v] of fields)if(selected[k]&&!formValue(d,k).trim())d.form[k]=v;
  update();
 });
}
document.addEventListener("input",e=>{
 const key=e.target.dataset?.form,d=getDoc();
 if(!key||!d||tab!=="form"||!draftFields.some(f=>f[0]===key))return;
 d.form={...d.form,[key]:e.target.value};persist();
});

// Minimal OOXML package, stored ZIP entries with CRC-32. No macros or external relationships.
function packWord(parts){
 const enc=new TextEncoder(),chunks=[],directory=[];
 const u16=n=>new Uint8Array([n,n>>>8]),u32=n=>new Uint8Array([n,n>>>8,n>>>16,n>>>24]);
 let offset=0;
 for(const [path,xml] of Object.entries(parts)){
  const name=enc.encode(path),data=typeof xml==="string"?enc.encode(xml):xml;let crc=-1;
  for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  const common=[u16(20),u16(2048),u16(0),u16(0),u16(33),u32(~crc),u32(data.length),u32(data.length),u16(name.length),u16(0)];
  chunks.push(u32(0x04034b50),...common,name,data);
  directory.push(u32(0x02014b50),u16(20),...common,u16(0),u16(0),u16(0),u32(0),u32(offset),name);
  offset+=30+name.length+data.length;
 }
 const count=Object.keys(parts).length;
 chunks.push(...directory,u32(0x06054b50),u32(0),u16(count),u16(count),u32(directory.reduce((n,a)=>n+a.length,0)),u32(offset),u16(0));
 const out=new Uint8Array(chunks.reduce((n,a)=>n+a.length,0));let pos=0;
 for(const a of chunks){out.set(a,pos);pos+=a.length;}
 return out;
}
// A session template is never written to the register or included in backups.
let formFile=null;
const keysForCard=["title","subtitle","year","inventory"];
const labelsForCard=["Название","Автор","Датировка","Инвентарный номер"];
const templateFields=()=>[...keysForCard.map((k,i)=>[k,labelsForCard[i],["Title","Artist","Year","Inventory number"][i]]),...draftFields];
function normalizeLabel(s){return s.toLowerCase().replace(/^\s*\d+[.)]\s*/,"").replace(/[^a-zа-яё0-9]/giu,"")}
function keyFor(s){
 const id=normalizeLabel(s);
 const names={наименование:"title",названиепроизведения:"title",наименованиепамятника:"title",названиекартины:"title",авторпроизведения:"subtitle",author:"subtitle",год:"year",времясоздания:"year",датасоздания:"year",годсоздания:"year",инв:"inventory",инвномер:"inventory",инвентарный:"inventory",размеры:"size",размер:"size",материал:"materials",основа:"materials",материалы:"materials",техника:"technique",музей:"museum",описание:"image",сохранность:"condition",состояние:"condition",программа:"plan",исследования:"research",работы:"work",иллюстрации:"photos",результаты:"after",хранение:"storage",исполнитель:"conservator"};
 return Object.hasOwn(names,id)?names[id]:templateFields().find(row=>row.some(v=>normalizeLabel(v)===id))?.[0]||"";
}
function valueFor(d,k){
 if(keysForCard.includes(k))return String(d[k]??"");
 if(Object.hasOwn(grids,k))return records(d,k).map(row=>row.filter(v=>v.trim()).join(" · ")).filter(Boolean).join("\n");
 return formValue(d,k);
}
async function unpackForm(bytes,source=false){
 const fail=()=>{throw Error("Нужен обычный DOCX без пароля, макросов и встроенных программ.")};
 if(bytes.length>(source?220:24)*1024*1024||bytes.length<22)fail();
 const a=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),u=i=>a.getUint16(i,true),v=i=>a.getUint32(i,true);
 let end=bytes.length-22;
 while(end>=0&&v(end)!==0x06054b50)end--;
 if(end<0||u(end+10)>1500)fail();
 const parts=Object.create(null),decoder=new TextDecoder("utf-8",{fatal:true});
 let pos=v(end+16),total=0;
 for(let i=0;i<u(end+10);i++){
  if(v(pos)!==0x02014b50||u(pos+8)&1)fail();
  const method=u(pos+10),len=v(pos+20),n=v(pos+24),h=v(pos+42);
  const name=decoder.decode(bytes.subarray(pos+46,pos+46+u(pos+28)));
  if(!name||name in parts||/^(\/|.*\\)|(^|\/)\.\.(\/|$)|vbaProject|activeX|embeddings\/|_xmlsignatures/i.test(name)||v(h)!==0x04034b50)fail();
  const start=h+30+u(h+26)+u(h+28);
  if((total+=n)>(source?320000000:48000000)||start+len>bytes.length||![0,8].includes(method))fail();
  let data=bytes.subarray(start,start+len);
  if(method===8&&n){
   const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
   data=new Uint8Array(n);let off=0;
   while(true){const {value,done}=await reader.read();if(done)break;
    if(off+value.length>n){await reader.cancel();fail()}data.set(value,off);off+=value.length}
   if(off!==n)fail();
  }else if(!n)data=new Uint8Array();
  if(data.length!==n)fail();
  let crc=-1;for(const byte of data){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  if((~crc>>>0)!==v(pos+16))fail();
  if(/\.(rels|xml)$/i.test(name)){
   const content=decoder.decode(data);
   if(/<!DOCTYPE|<!ENTITY/i.test(content))fail();
   if(/\.rels$/i.test(name)){
    const rel=new DOMParser().parseFromString(content,"application/xml");
    if(rel.querySelector("parsererror")||Array.from(rel.getElementsByTagNameNS("*","Relationship")).some(x=>
     x.getAttribute("TargetMode")==="External"&&!x.getAttribute("Type")?.endsWith("/hyperlink")))fail();
   }
  }
  parts[name]=data;
  pos+=46+u(pos+28)+u(pos+30)+u(pos+32);
 }
 if(!parts["word/document.xml"]||!parts["[Content_Types].xml"]||!parts["_rels/.rels"]||/macroEnabled/i.test(decoder.decode(parts["[Content_Types].xml"])))fail();
 return parts;
}
function scanForm(parts,d=null,choices=[]){
 const slots=[],output={...parts};
 for(const [path,data] of Object.entries(parts)){
  if(!/^word\/(document|header\d+|footer\d+)\.xml$/.test(path))continue;
  const xml=new TextDecoder("utf-8",{fatal:true}).decode(data);
  if(/<!DOCTYPE/i.test(xml))throw Error("Недопустимый XML");
  const doc=new DOMParser().parseFromString(xml,"application/xml"),ns=doc.documentElement.namespaceURI;
  if(doc.querySelector("parsererror")||!ns||!ns.includes("wordprocessingml"))throw Error("Проверьте формат DOCX");
  const all=(e,k)=>Array.from(e.getElementsByTagNameNS(ns,k));
  const texts=e=>all(e,"t").map(x=>x.textContent).join("");
  const tables=all(doc,"tbl"),repeats=new Map();
  for(const para of all(doc,"p")){
   const nodes=all(para,"t").filter(t=>t.closest("p")===para);
   const full=nodes.map(t=>t.textContent).join("");
   const spans=[];let offset=0;
   for(const node of nodes){spans.push({node,start:offset,end:offset+node.textContent.length});offset+=node.textContent.length}
   const cell=para.closest("tc"),row=cell?.closest("tr"),table=row?.closest("tbl");
   const cells=row?Array.from(row.children).filter(x=>x.localName==="tc"):[];
   const col=cells.indexOf(cell),left=col>0?texts(cells[col-1]).trim():"";
   const rowIndex=table?all(table,"tr").indexOf(row):-1;
   const above=rowIndex>0?all(all(table,"tr")[0],"tc")[col]:null;
   const label=left||(above?texts(above):"");
   const where=table?"Табл. "+(tables.indexOf(table)+1)+" · "+(rowIndex+1)+" × "+(col+1)+" · ":"";
   const edits=[];
   function slot(start,end,caption,guess,prefix=""){
    if(slots.length>=800)throw Error("Более 800 полей. Используйте сокращённый бланк.");
    const index=slots.length;
    const repeat=row&&!all(row,"vMerge").length&&!all(row,"tbl").length&&!all(row,"drawing").length&&!all(row,"bookmarkStart").length?path+":"+tables.indexOf(table)+":"+rowIndex:"";
    slots.push({caption:where+caption.slice(0,95),guess,repeat});
    if(!d)return;
    const k=choices[index];
    if(k?.includes(":")){
     if(!repeat||full.trim()!==full.slice(start,end).trim()||all(row,"p").indexOf(para)<0)throw Error("Для повторения нужна отдельная пустая ячейка или отдельная метка.");
     if(!repeats.has(row))repeats.set(row,[]);
     repeats.get(row).push([all(row,"p").indexOf(para),k]);return;
    }
    const value=k?valueFor(d,k):"";
    if(k&&!value.trim()&&full.slice(start,end).startsWith("{{"))edits.push({start,end,value:""});
    if(value.trim())edits.push({start,end,value:prefix+value});
   }
   for(const m of full.matchAll(/\{\{([^{}\n]{1,90})\}\}|_{3,}/g)){
    const before=full.slice(0,m.index).split(/_{3,}/).pop().trim();
    const hint=m[1]||before||label;
    slot(m.index,m.index+m[0].length,hint||"Пустая строка",keyFor(hint));
   }
   if(!/[{}]|_{3,}/.test(full)){
    if(!full.trim()&&cell&&!all(cell,"tbl").length&&all(cell,"p")[0]===para&&!texts(cell).trim()&&!all(cell,"drawing").length&&!all(cell,"vMerge").length){
     slot(0,0,label||"Пустая ячейка",keyFor(left));
    }else if(full.trim()&&(/[:：]\s*$/.test(full)||/«\s*»/.test(full)||keyFor(full)&&!cell)){
     const at=full.includes("»")?full.lastIndexOf("»"):full.length;
     slot(at,at,full,keyFor(full),at===full.length?" ":"");
    }
   }
   for(const {start,end,value} of edits.reverse()){
    let first=spans.find(x=>x.end>start)||spans.at(-1);
    if(!first){
     const r=doc.createElementNS(ns,"w:r"),t=doc.createElementNS(ns,"w:t");r.append(t);para.append(r);first={node:t,start:0,end:0};
    }
    const clean=value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,"");
    for(const x of spans)if(x!==first&&x.start<end&&x.end>start)x.node.textContent=x.node.textContent.slice(Math.max(0,end-x.start));
    const t=first.node,s=t.textContent;
    t.textContent=s.slice(0,start-first.start)+clean+s.slice(Math.max(0,end-first.start));
    t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
   }
   if(edits.length)for(const t of all(para,"t")){
    const lines=t.textContent.split(/\r?\n/);if(lines.length<2)continue;
    t.textContent=lines.shift();let prev=t;
    for(const l of lines){const n=t.cloneNode(false);n.textContent=l;prev.after(doc.createElementNS(ns,"w:br"),n);prev=n}
   }
  }
  for(const [row,fields] of repeats){
   const key=fields[0][1].split(":")[0];
   const list=records(d,key).filter(r=>r.some(x=>x.trim()));
   if(!list.length)list.push([]);
   for(const values of list){
    const tr=row.cloneNode(true);
    for(const [index,k] of fields){
     const p=all(tr,"p")[index],runs=all(p,"r");
     let r=runs[0];
     if(!r){r=doc.createElementNS(ns,"w:r");p.append(r)}
     all(p,"t").forEach(t=>t.remove());
     (values[+k.split(":")[1]]||"").split(/\r?\n/).forEach((line,i)=>{
      if(i)r.append(doc.createElementNS(ns,"w:br"));
      const t=doc.createElementNS(ns,"w:t");t.textContent=line;
      t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");r.append(t);
     });
    }
    row.before(tr);
   }
   row.remove();
  }
  if(d)output[path]=new XMLSerializer().serializeToString(doc);
 }
 return {slots,output};
}
async function chooseForm(){
 if(native){const res=await call("chooseForm");if(!res)return;return {name:res.name,bytes:Uint8Array.from(atob(res.data),c=>c.charCodeAt(0))}}
 const file=await new Promise(resolve=>{const el=document.createElement("input");el.type="file";el.accept=".docx";el.onchange=()=>resolve(el.files[0]);el.oncancel=()=>resolve();el.click()});
 if(!file)return;
 if(file.size>24*1024*1024)throw Error("Шаблон больше 24 МБ");
 return {name:file.name,bytes:new Uint8Array(await file.arrayBuffer())};
}
async function loadForm(d){
 const file=await chooseForm();if(!file)return;
 const job=beginTask("load");
 try{
 const parts=await unpackForm(file.bytes),{slots}=scanForm(parts);
 if(await fixedForm(file.bytes)){
  job.finish();
  if(standardBlank)return saveLibrary(wordLibrary.items,"base");
  const item={id:uid(),name:file.name,data:encodedWord(file.bytes)};
  return saveLibrary([...wordLibrary.items,item],item.id);
 }
 if(!slots.length)throw Error("Добавьте в Word метки {{Название}}, {{Автор}}, {{Год}} или пустые ячейки таблицы.");
 const selected={name:file.name,parts,slots,choices:slots.map(x=>x.guess),bytes:file.bytes};
 job.finish();mapForm(d,selected);
 }catch(e){job.finish("fail");throw e}
}
function mapForm(d,tpl=formFile){
 if(!tpl||tpl.fixed)throw Error("Сначала выберите пользовательский бланк DOCX.");

 const html=field("Название формы и организация","formName",tpl.name,"text",true)+tpl.slots.map(({caption},i)=>'<label class="form-line">'+esc(caption)+'<select data-mapping="'+i+'" name="m'+i+'"><option value="">Оставить как есть</option>'+mappingFields().filter(([k])=>!k.includes(":")||tpl.slots[i].repeat).map(([k,ru,en])=>'<option value="'+k+'" '+(tpl.choices[i]===k?"selected":"")+'>'+esc(say(ru,en))+'</option>').join("")+'</select><small id="sample'+i+'"></small></label>').join("");
 modal("Поля бланка · "+tpl.name,"Сверьте соответствия. Незаполненные значения оставят исходный текст на месте. Проверьте, что в бланке нет данных другой картины.",html,async fd=>{
  const choices=tpl.slots.map((_,i)=>fd["m"+i]||"");
  checkMapping({...tpl,choices});
  scanForm(tpl.parts,{form:{}},choices);
  const item={id:tpl.id||uid(),name:fd.formName.trim()||tpl.name,choices,data:encodedWord(tpl.bytes)};
  await saveLibrary([...wordLibrary.items.filter(x=>x.id!==item.id),item],item.id);
  if(!d)toast(say("Шаблон и сопоставление сохранены на этом устройстве.","Template and field mapping saved on this device."));
 });
 for(const el of document.querySelectorAll("[data-mapping]")){
  el.onchange=()=>$("#sample"+el.dataset.mapping).textContent=el.value&&d?valueFor(d,el.value).slice(0,120)||"Нет данных":"";
  el.onchange();
 }
}
function wordDraft(d){return packWord(wordParts(d))}
function wordParts(d){
 if(!formFile)throw Error("Загрузите свой бланк Word.");
 if(formFile.fixed)return model14(formFile.parts,d);
 checkMapping(formFile);
 return scanForm(formFile.parts,d,formFile.choices).output;
}
function wordingFields(doc){
 const sections=[];
 for(const [ru,en,fields] of formSections){
  for(const [key,fieldRu,fieldEn] of fields){
   const label=say(fieldRu,fieldEn),section=say(ru,en);
   if(Object.hasOwn(grids,key)){
    records(doc,key).forEach((row,i)=>row.forEach((text,j)=>{
     sections.push({key,row:i,col:j,section,label:label+" · "+(i+1)+" · "+grids[key][1][j],text,
      selector:'[data-grid="'+key+'"][data-row="'+i+'"][data-col="'+j+'"]'});
    }));
   }else sections.push({key,section,label,text:valueFor(doc,key),selector:'[data-form="'+key+'"]'});
  }
 }
 return sections;
}

function editorialReview(fields,doc,context){
 fields=fields.filter(f=>f.key!=="header"&&(!f.role||f.role==="content"));
 const tips=[], sections=new Set();
 let characters=0;
 const rules=[
  [/в плохом состоянии|сильно поврежд[её]н[а-я]*|местами|кое-где|многочисленные дефекты/giu,
   "Фрагмент не сообщает локализацию или масштаб повреждения.","[Дефект] на [слой и участок], размеры или распространённость [по наблюдениям]."],
  [/очевидно|несомненно|вызван[аоы]? |из-за |в результате воздействия/giu,
   "Проверьте основание причинного вывода.","Наблюдается [признак]. Возможная причина — [гипотеза], основание — [данные]."],
  [/привести в порядок|подправить|подкрасить|замазать|починить/giu,
   "Назовите профессиональную операцию и её границы.","Выполнено [название операции] на [участок и границы]."],
  [/восстановлен первоначальный вид|полностью восстановлен[аоы]?|как нов[а-я]+/giu,
   "Утверждение об исходном виде требует доказательств.","После работ отмечено [наблюдаемое изменение], сохраняются [особенности]."]
 ];
 const byKey=key=>fields.filter(f=>f.key===key&&f.text.trim());
 const add=(field,quote,reason,replacement="",start=0)=>tips.push({field,quote,reason,replacement,start});
 for(const field of fields){
  if(!field.text.trim())continue;
  sections.add(field.section);
  characters+=field.text.length;
  for(const item of edScan(field.text))tips.push({...item,field});
  for(const [rule,reason,replacement] of rules){
   for(const match of field.text.matchAll(rule)){
    const before=field.text.slice(Math.max(0,match.index-90),match.index);
    if(/(?:^|\s)не\s*$/i.test(before)||/«[^»]*$/.test(before))continue;
    add(field,match[0],reason,replacement,match.index);
   }
  }
 }
 const programs=byKey("plan"),plan=programs.find(f=>StudioReview.actions(f.text).length);
 const grounds=fields.some(f=>/^(?:rationale|condition|supportDamage|paintDamage|groundDamage|coatingDamage|paintLoss|groundLoss|research|basis)$/.test(f.key)&&/[а-яё]{4}/iu.test(f.text));
 if(plan&&!grounds&&!programs.some(f=>/в связи|из-за|для |с целью|обоснован|ввиду|по результатам|вследствие|утрат|поврежден/i.test(f.text))){
  add(plan,plan.text.slice(0,120),"Сверьте основание программы с осмотром","Сопоставьте конкретный пункт с наблюдением, протоколом или заданием.");
  tips.at(-1).code="grounds";
 }
 const {tips:checks,all}=StudioReview.analyze(fields,doc,context);
 const seen=new Set(),out=[];
 for(const t of [...checks,...tips]){
  const id=JSON.stringify([t.field.selector,t.field.index,t.field.label,t.start,t.reason,t.related?.field.selector,t.related?.start,t.related?.text,t.source?.id,t.source?.page]);
  if(seen.has(id))continue;
  seen.add(id);
  if(t.type==null){
   t.type=/Словарь|Терминология/.test(t.kind)?3:t.kind&&t.kind!=="Стиль"?4:5;
   t.severity="Редакционное";t.proof="Правило";
   if(!t.origin||t.kind==="Терминология"||t.kind==="Обоснование"){t.advice=t.replacement;t.replacement=""}
   if(t.kind==="Обоснование"||/основани|причин|доказательств/i.test(t.reason)){t.type=2;t.severity="Существенное";t.proof="Требует проверки"}
  }
  t.channel=StudioReview.channel(t);out.push(t);
 }
 return {tips:out,all,sections:sections.size,characters};
}

async function reviewPanel(doc){
 if(!doc)return;
 const fields=wordingFields(doc),archiveID=doc.sourceArchiveID,source=doc.sourceText,form=doc.form;
 const dialog=$("#modal");
 const show=(title,desc,html="")=>{
  modal(title,desc,html,()=>{},true);
  $("#cancelModal").hidden=true;
  $("#modalForm").querySelector('[type=submit]').textContent="Закрыть";
 };
 show("Проверка паспорта","Читаю содержательные поля и сохранённый текст оригинала.");
 const run={};
 dialog.wordingRun=run;
 const active=()=>dialog.open&&dialog.wordingRun===run&&getDoc()===doc&&tab==="form"
  &&doc.sourceArchiveID===archiveID&&doc.sourceText===source;
 const addSource=(text,index)=>fields.push({section:"Источник паспорта",label:index===null?"Источник паспорта":"Источник · часть "+(index+1),text,index,selector:"#sourceEdit"});
 let result;
 try{
  if(archiveFor(doc)){
   let count=1;
   for(let index=0;index<count;index++){
    const part=await call("readExtract",{archiveID,index});
    if(!active())return;
    if(typeof part?.text!=="string"||!Number.isSafeInteger(part.count)||part.count<=index||unreadable(part.text))throw Error("Часть исходника недоступна");
    count=part.count;
    addSource(part.text,index);
   }
  }else if(source){
   if(unreadable(source))throw Error("Повторно прочитайте оригинал");
   addSource(source,null);
  }
  const [photos,labs]=await Promise.all(["photos:"+doc.id,labKey(doc)].map(k=>StudioResearchStore.get(k)));
  for(const l of ReviewLedger.research(doc,labs)){
   const text=[l.instrument,l.fragment,l.comment].filter(Boolean).join(". ");
   if(text)fields.push({key:"labEntry",section:"Исследования и вложения",label:l.title||"Проба",text,index:l.id});
  }
  result=editorialReview(fields,doc,{photos,labs:ReviewLedger.research(doc,labs)});
 }catch(error){
  if(active()){$("#modalBody h3").textContent="Ошибка анализа";$("#modalBody p").textContent=error.message;}
  return;
 }
 if(!active())return;
 if(doc.form!==form)return reviewPanel(doc);
 const {tips,sections,characters}=result;
 $("#modalBody h3").textContent=characters?"Проверка паспорта":"Нет текста для проверки";
 $("#modalBody p").textContent="Разделов: "+sections+" · Символов: "+characters+" · Замечаний: "+tips.length;
 const findings=document.createElement("div");
 findings.className="review-content";
 const changed=()=>{
  if(!active())return;
  findings.dataset.stale="true";
  $("#modalBody p").textContent="Текст изменён. Нужна повторная сверка.";
 };
 const main=$("#main");
 dialog.reviewCleanup?.();
 main.addEventListener("input",changed);
 const escape=e=>{if(e.key==="Escape"&&active()&&!document.querySelector("dialog:modal"))dialog.close()};
 document.addEventListener("keydown",escape);
 dialog.reviewCleanup=()=>{main.removeEventListener("input",changed);document.removeEventListener("keydown",escape)};
 dialog.addEventListener("close",()=>{if(!dialog.open&&dialog.wordingRun===run)dialog.reviewCleanup?.()},{once:true});
 reviewControls(findings,doc,result,active,()=>reviewPanel(doc));
 findings.onclick=async event=>{
  const button=event.target.closest("[data-wording-index]");
  if(!button||!active())return;
  if(findings.dataset.stale)return;
  const tip=tips[Number(button.dataset.wordingIndex)],peer=button.hasAttribute("data-peer");
  const {field,start}=peer?tip.related:tip,quote=peer?tip.related.text:tip.quote;
  if(field.key==="labEntry"){dialog.close();tab="laboratory";render();return}
  try{
   if(Number.isInteger(field.index)){
    const part=await call("readExtract",{archiveID,index:field.index});
    if(!active())return;
    sourceChunk={...part,docId:doc.id,archiveID};
   }
   if(field.selector==="#sourceEdit"||matchMedia("(max-width:900px)").matches)dialog.close();
   if(field.selector==="#sourceEdit"){tab="source";render();}
   const input=$(field.selector);
   for(let group=input?.closest("details");group;group=group.parentElement?.closest("details"))group.open=true;
   if(input){
    input.focus();
    input.scrollIntoView({block:"center"});
    const offset=input.value.slice(start,start+quote.length)===quote?start:input.value.indexOf(quote);
    if(offset>=0)input.setSelectionRange(offset,offset+quote.length);
   }
  }catch(error){toast(error.message);}
 };
 $("#modalBody .modal-scroll").append(findings);
}

function onlineDraft(d){
 const body=templateFields().map(([k,label])=>[label,valueFor(d,k)]).filter(x=>x[1].trim()).map(x=>x.join(" — ")).join("\n\n");
 modal("Анализ OpenAI","Будет отправлен только текст ниже. Удалите персональные и служебные сведения. Требуется отдельный оплачиваемый API. Файл Word и ключ в реестр не записываются.",area("Текст для проверки","content",body,true)+'<p class="note">После нажатия «Продолжить» Mac запросит ключ и подтверждение отправки.</p>',({content})=>{
  if(content.length>60000)throw Error("Оставьте до 60 000 символов.");
  const submit=$("#modalForm").querySelector('[type=submit]');
  submit.disabled=true;submit.textContent="Ожидание…";
  const dialog=$("#modal");$("#cancelModal").hidden=true;
  const lock=e=>e.preventDefault();dialog.addEventListener("cancel",lock);
  const unlock=()=>{dialog.removeEventListener("cancel",lock);submit.disabled=false;submit.textContent="Продолжить";$("#cancelModal").hidden=false};
  call("onlineReview",{content}).then(answer=>{
   unlock();if(!answer)return;
   dialog.close();
   modal("OpenAI · "+d.title,"Ответ модели требует сверки. Текст паспорта не изменён.",'<div style="white-space:pre-wrap">'+esc(answer)+'</div>',()=>{});
   $("#cancelModal").hidden=true;$("#modalForm").querySelector('[type=submit]').textContent="Закрыть";
  }).catch(e=>{unlock();toast(e.message)});
  return false;
 });
 $("#fld_content").style.height="36vh";$("#modalForm").querySelector('[type=submit]').textContent="Продолжить";
}
let wordLibrary={items:[],active:""},standardBlank=null;
const encodedWord=data=>{
 let raw="";
 for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384));
 return btoa(raw);
};
async function fixedForm(bytes){
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("")==="b9de603558ee5302d12c8e6de9786325c4dd3ada7a5f4b519837c5b784f5bf71";
}
async function decodeTemplate(item){
 if(!item)return null;
 const bytes=Uint8Array.from(atob(item.data),c=>c.charCodeAt(0)),parts=await unpackForm(bytes);
 if(await fixedForm(bytes))return {...item,bytes,parts,fixed:true};
 const {slots}=scanForm(parts);
 if(!slots.length||slots.length!==item.choices?.length)throw Error("Проверьте соответствия бланка.");
 return {...item,bytes,parts,slots,choices:item.choices.slice()};
}
function availableForms(lib=wordLibrary){return [...(standardBlank?[standardBlank]:[]),...lib.items]}
async function saveLibrary(items,active){
 const lib={items,active},next=await decodeTemplate(availableForms(lib).find(x=>x.id===active));
 if(native)await rawCall("formsWrite",lib);else await call("templateSave",lib);
 wordLibrary=lib;formFile=next;render();
}
async function restoreTemplate(){
 try{
  if(native){
   const data=await rawCall("standardBlank");
   if(data)standardBlank={id:"base",name:"Основная форма · 14 разделов",data};
  }
  const saved=(native&&await rawCall("formsRead"))||await call("templateLoad");
  if(saved?.items)wordLibrary=saved;
  else if(saved?.data)wordLibrary.items=[{...saved,id:"legacy"}];
  const list=availableForms();
  formFile=await decodeTemplate(list.find(x=>x.id===wordLibrary.active)||list[0]);
 }catch(e){toast("Не удалось открыть форму. "+e.message)}
}
function templatePanel(){
 return '<section class="panel" id="wordTemplateSettings"><h3>Шаблоны реставрационных паспортов</h3>'+
 availableForms().map(t=>'<div class="flex"><b>'+esc(t.name)+'</b>'+(t.id===formFile?.id?
 ' · Основной '+(t.id==="base"?"":button("Удалить","forgetForm","btn danger"))+(!formFile.fixed?button("Сопоставить поля","mapForm"):"")+button("Просмотр","blankPreview"):
 button("Сделать основным","pickForm","btn",'data-key="'+esc(t.id)+'"'))+'</div>').join("")+
 '<details><summary>Как настроить форму</summary><p class="note">Импортируйте пустую форму DOCX. Метки {{Название}}, подчёркивания и пустые ячейки можно связать с полями. Для таблицы назначьте столбцы одной повторяемой строки. Сохранённая копия остаётся на устройстве.</p></details>'+
 button("Добавить DOCX","configureTemplate","btn primary")+'</section>';
}
const groupNames={work:"Операции",research:"Исследования",photos:"Иллюстрации",observations:"Наблюдения"};
function mappingFields(){
 return [...templateFields(),...Object.entries(grids).flatMap(([k,[,labels]])=>labels.map((s,i)=>[k+":"+i,"↻ "+groupNames[k]+" · "+s,"↻ "+k+" · "+s]))];
}
function checkMapping(tpl){
 if(tpl.fixed)return;
 if(!tpl.choices.some(Boolean))throw Error("Назначьте хотя бы одно поле.");
 const groups=new Map();
 tpl.choices.forEach((key,i)=>{
  if(!key)return;
  if(!mappingFields().some(x=>x[0]===key))throw Error("Неизвестное поле "+key);
  if(!key.includes(":"))return;
  const slot=tpl.slots[i],group=key.split(":")[0];
  if(!slot.repeat||groups.has(slot.repeat)&&groups.get(slot.repeat)!==group)throw Error("Повторять можно простую строку одной таблицы без вертикального объединения и смешения разделов.");
  groups.set(slot.repeat,group);
 });
}
async function previewWord(d,action){
 if(!formFile)throw Error("Добавьте DOCX в настройках.");
 checkMapping(formFile);
 const required=["title","inventory","materials","size","condition","plan","work","after","conservator"];
 const gaps=d?templateFields().filter(([k])=>required.includes(k)&&!valueFor(d,k).trim()).map(x=>x[1]):[];
 const parts=d?wordParts(d):formFile.parts;
 const data=d?packWord(parts):formFile.bytes;
 const source=parts["word/document.xml"];
 const xml=typeof source==="string"?source:new TextDecoder().decode(source);
 const doc=new DOMParser().parseFromString(xml,"application/xml");
 const text=Array.from(doc.getElementsByTagNameNS("*","p"),p=>p.textContent).filter(s=>s.trim()).join("\n");
 const pdf=action==="pdfForm",preview=action==="blankPreview"||action==="viewWord";
 const info=gaps.length?"Проверить обязательные поля: "+gaps.join(", ")+". Пропуски можно оставить.":"";
 const omitted=d&&!formFile.fixed?templateFields().filter(([k])=>valueFor(d,k).trim()&&!formFile.choices.some(x=>x===k||x.startsWith(k+":"))).map(x=>x[1]):[];
 if(d&&!formFile.fixed){
  for(const [k,[,labels]] of Object.entries(grids)){
   if(formFile.choices.includes(k)||!formFile.choices.some(x=>x.startsWith(k+":")))continue;
   labels.forEach((name,i)=>{
    if(!formFile.choices.includes(k+":"+i)&&records(d,k).some(row=>row[i].trim()))omitted.push(name);
   });
  }
 }
 const unmapped=formFile.fixed?0:formFile.choices.filter(x=>!x).length;
 modal(formFile.name,info+(omitted.length?" Не включены в форму: "+omitted.join(", ")+".":"")+(unmapped?" Без назначения: "+unmapped+".":""),
 '<p class="note">Текст документа · разбиение на страницы зависит от редактора.</p><div style="max-height:48vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(text)+'</div><p role="status" id="wordStatus"></p>',async()=>{
  if(preview&&!native)return;
  const submit=$("#modalForm [type=submit]");
  submit.disabled=true;
  const status=$("#wordStatus");
  status.textContent=pdf||preview?"Подготовка страниц…":"Выбор места сохранения…";
  try{
  const filename=((d?.title||"Паспорт").replace(/[\\/:*?"<>|]/g,"-").slice(0,80)||"Report")+" — паспорт";
  const binary=encodedWord(data);
  if(pdf||preview){
   const result=await call("wordPDF",{text:binary,preview});
   if(!preview)await call("export",{filename:filename+".pdf",text:result,binary:true});
  }else await call("export",{filename:filename+".docx",text:binary,docx:true});
  }catch(e){status.textContent=e.message;return false}finally{submit.disabled=false}
 });
 $("#modalForm [type=submit]").textContent=preview?(native?"Открыть постранично":"Закрыть"):pdf?"Сохранить PDF":"Сохранить DOCX";
}
(async()=>{try{if(native)activeProfile=await rawCall("activeProfile");await loadPreferences();let saved=await call("load");if(saved)state=validate(saved);await restoreTemplate();if(native)try{await StudioLocal.loadManaged(rawCall)}catch(e){toast(e.message)}ready=true;render();window.StudioWorkspace?.start().catch(e=>toast(e.message));}catch(e){beginTask("load").finish("fail");$("#main").innerHTML=L('<div class="panel"><h2>Не удалось загрузить локальные данные</h2><p>')+esc(e.message)+L('</p><p>Файл не изменён. Сохраните его копию и при необходимости восстановите резервную копию.</p>')+button(L("Импорт JSON"),"importBackup","btn primary")+'</div>';$("#sidebar").innerHTML=L('<div class="brand"><div class="brand-mark">Р</div><div><h1>Реставрация живописи</h1></div></div>');}})();
