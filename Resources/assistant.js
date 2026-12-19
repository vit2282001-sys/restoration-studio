"use strict";
// Sessions never enter the registry, JSON backups, or the report history.
const say=(ru,en)=>language==="en"?en:ru;
const sessions=new Map();
let assistantBusy="", stopped=false, assistantNotice="";
function session(id=assistantDoc){
 if(!sessions.has(id))sessions.set(id,{turns:[],draft:"",part:null,page:0,useText:true});
 return sessions.get(id);
}
function selectReport(id,part=null){
 if(assistantBusy)throw Error(say("Дождитесь завершения операции.","Wait for the current operation."));
 assistantDoc=id;assistantNotice="";
 const s=session();
 if(part||s.part){s.part=part;s.page=0;s.useText=true;}
 nav("assistant");
}
function textPage(){
 const s=session(),d=getDoc(assistantDoc);
 const part=s.part&&d&&s.part.archiveID===d.sourceArchiveID?s.part:null;
 const full=String(part?.text??d?.sourceText??"");
 const count=Math.max(1,Math.ceil(full.length/4600));
 s.page=Math.min(count-1,Math.max(0,s.page));
 let start=s.page*4600,end=start+4600;
 const low=i=>full.charCodeAt(i)>=0xdc00&&full.charCodeAt(i)<=0xdfff;
 if(low(start))start--;if(low(end))end--;
 return {count,text:full.slice(start,end),part};
}
function localContext(){
 const d=getDoc(assistantDoc);if(!d)return "";
 const p=textPage(),s=session();
 const meta=[d.title,d.subtitle,d.year,physical[d.physical][0],stages[d.stage][0],
  ...openIssues(d).slice(0,6).map(i=>i.title)].filter(Boolean).join(" · ").slice(0,700);
 return meta+(s.useText&&p.text?"\n"+p.text:"");
}
function transcript(context=false,draft=false){
 const s=session(),rows=s.turns.map(t=>(t.role==="user"?say("Вы","You"):t.model)+"\n"+t.text);
 if(draft&&s.draft.trim())rows.push(say("Запрос","Question")+"\n"+s.draft.trim());
 if(context&&localContext())rows.unshift(say("Контекст паспорта","Report context")+"\n"+localContext());
 return rows.join("\n\n");
}
function openLog(){
 const dlg=$("#modal"),s=session();
 $("#modalBody").innerHTML='<h3>'+say("Журнал для передачи","Share transcript")+'</h3><p>'+
 say("Проверьте цитаты, имена и номера. Удалите лишнее перед копированием. Приложение ничего не отправляет.",
 "Review quotes, names and IDs. Remove private details before copying. Nothing is sent automatically.")+'</p>'+
 '<textarea id="logText" spellcheck="false" style="width:100%;height:32vh" aria-label="Log">'+esc(transcript())+'</textarea>'+
 '<div class="flex">'+(s.draft.trim()?button(say("Добавить запрос","Append draft"),"appendDraft","btn small"):"")+
 (localContext()?button(say("Добавить контекст","Append context"),"appendContext","btn small"):"")+'</div>'+
 '<div id="logStatus" role="status" class="note"></div><div class="modal-actions">'+button(L("Закрыть"),"closeLog")+
 button(L("Сохранить TXT"),"saveLog")+button(say("Скопировать лог","Copy log"),"copyLog","btn primary")+'</div>';
 $("#modalForm").onsubmit=e=>e.preventDefault();
 dlg.showModal();$("#logText").focus();
}
async function logAction(a,el){
 const box=$("#logText"),status=$("#logStatus");
 if(a==="closeLog")return $("#modal").close();
 if(a==="appendContext"||a==="appendDraft"){
  const entry=a==="appendContext"?localContext():session().draft;
  box.value+=(box.value?"\n\n":"")+entry;el.disabled=true;status.textContent="";return;
 }
 try{
  must(box.value,say("Добавьте запрос или текст для передачи.","Add a question or text first."));
  if(a==="saveLog"){
   if(await call("export",{filename:"Restoration-Studio-log.txt",text:box.value}))status.textContent=say("TXT сохранён.","TXT saved.");
  }else{
   await call("copy",{text:box.value});
   status.textContent=say("Скопировано. Текст помещён в буфер обмена.","Copied. Paste manually into the chat of your choice.");
  }
 }catch(e){box.focus();box.select();status.textContent=e.message+" · "+say("Можно скопировать выделение вручную.","You can copy the selection manually.");}
}
function assistant(){
 const s=session(),d=getDoc(assistantDoc),page=textPage(),busy=assistantBusy||edBusy;
 const dis=busy?"disabled":"",b=(label,action,style="btn small")=>button(label,action,style,dis);
 const log=s.turns.map(t=>'<div class="chat-msg '+t.role+'"><b>'+esc(t.role==="user"?say("Вы","You"):t.model)+'</b>'+esc(t.text)+'</div>').join("");
 return header(say("Встроенная проверка · без сети","Built-in offline review"),say("Локальный помощник","Local assistant"),say("У каждого паспорта свой журнал. Он доступен до закрытия приложения.","Each report has a separate review log until you close the app."))+
 '<div class="chat-grid"><section class="panel"><div class="section-title"><h3>'+say("Журнал проверки","Review log")+'</h3>'+b(say("Очистить журнал","Clear log"),"clearChat","btn flat small")+'</div>'+
 '<div class="chat-log" id="chatLog">'+(log||'<div class="empty">'+say("Выберите паспорт для проверки или найдите термин в справочнике.","Search a term or select a report.")+'</div>')+'</div>'+
 '<div class="chat-composer"><textarea spellcheck="false" id="question" maxlength="1600" '+dis+' placeholder="'+say("Поиск · например, «кракелюр» или «кромки»","Search Russian terms")+'">'+esc(s.draft)+'</textarea>'+
 '<p class="note" role="status">'+esc(assistantNotice)+'</p><div class="chat-actions">'+button(say("Журнал и копирование","Review and copy log"),"openLog","btn secondary")+
 (assistantBusy?button(L("Остановить"),"stopLocal","btn danger"):b(say("Найти в справочнике","Search glossary"),"deskQuery","btn primary"))+'</div></div>'+
 '<p class="note">'+say("Поиск по справочным карточкам. Совпадение по теме не подтверждает применение материала.","Topic matches do not establish which material was used.")+'</p></section>'+
 '<aside><section class="panel"><h3>'+say("Контекст","Context")+'</h3><select style="width:100%" aria-label="Report" id="assistantDoc" '+dis+'><option value="">'+L("Без паспорта")+'</option>'+
 state.documents.map(v=>'<option value="'+esc(v.id)+'" '+(v.id===assistantDoc?"selected":"")+'>'+esc(v.title)+'</option>').join("")+'</select>'+
 (d?'<p><label><input type="checkbox" id="useText" '+(s.useText?"checked ":"")+dis+'> '+say("Включить текст","Include text")+'</label></p>'+
 (s.useText?'<div style="margin:12px 0">'+b(say("Проверить весь паспорт","Review entire report"),"deskFull","btn primary")+'<p class="note">'+say("Обрабатывается весь импортированный текст. Стрелки переключают только предпросмотр.","Full text is reviewed. Arrows only change the preview.")+'</p></div>':"")+
 (archiveFor(d)?'<p class="notice">' +(page.part?say("Часть ","Part ")+(page.part.index+1):say("Только начало. Другую часть выберите в «Источнике».","Beginning only. Choose another part in Source."))+'</p>':"")+
 (s.useText&&page.count>1?'<div class="flex">'+b("←","prevPage")+say("Фрагмент ","Excerpt ")+(s.page+1)+" / "+page.count+b("→","nextPage")+'</div>':"")+
 '<details><summary>'+say("Проверить контекст","Review context")+'</summary><pre class="prompt-preview">'+esc(localContext())+'</pre></details>':"")+'</section>'+
 '<section class="panel"><h3>'+say("Справочник реставратора","Conservation glossary")+'</h3><p>'+deskCards.length+say(" тем · "," topics · ")+Object.keys(deskRefs).length+say(" источников"," sources")+'</p>'+b(say("Темы и источники","Topics and sources"),"browseDesk","btn secondary")+'<div style="margin-top:12px">'+deskCards.map(([name,,note,id])=>'<details style="margin:8px 0"><summary style="cursor:pointer">'+esc(name)+'</summary><p>'+esc(note)+'</p><small style="overflow-wrap:anywhere">'+esc(deskRefs[id].join(" · "))+'</small></details>').join("")+'</div></section></aside></div>';
}
async function assistantAction(a,el){
 if(a==="openLog")return openLog();
 if(["appendDraft","appendContext","saveLog","copyLog","closeLog"].includes(a))return logAction(a,el);
 if(a==="stopLocal"){stopped=true;return;}
 if(assistantBusy||edBusy)return;
 if(a==="clearChat"){
  modal(say("Очистить журнал","Clear log"),say("Поисковые запросы и результаты будут удалены. Паспорт останется без изменений.","This chat and draft will be removed. Your report will remain unchanged."),"",()=>{sessions.delete(assistantDoc);assistantNotice="";render();});
  const submit=document.querySelector("#modalBody button[type=submit]");if(submit)submit.textContent=say("Очистить журнал","Clear log");
  return;
 }
 const s=session();
 if(a==="prevPage"||a==="nextPage"){s.page+=a==="nextPage"?1:-1;render();return;}
}
document.addEventListener("change",e=>{
 const t=e.target;
 if(t.id==="assistantDoc")selectReport(t.value);
 if(t.id==="useText"){session().useText=t.checked;render();}
});

// Read the complete stored source, independently of the fragment shown in chat.
async function* allSource(d,template){
 if(template){yield template;return;}
 if(!archiveFor(d)){
  if(d.sourceBytes>400000)throw Error(say("В копии есть только начало. Импортируйте оригинал.","Only a preview is available. Import the original."));
  yield d.sourceText||"";return;
 }
 const archiveID=d.sourceArchiveID;
 let count=1;
 for(let index=0;index<count;index++){
  const part=await call("readExtract",{archiveID,index});
  if(!part||part.index!==index||!Number.isSafeInteger(part.count)||part.count<=index||
    (index&&count!==part.count)||typeof part.text!=="string"||!part.text.length||
    (d.sourceBytes&&part.bytes!==d.sourceBytes))throw Error(say("Не удалось прочитать все части.","Incomplete archive."));
  count=part.count;yield part.text;
 }
}
// Russian conservation desk. Original annotations, offline character n-gram retrieval.
// No remote requests, no generation, no automatic changes to the report.
const deskRefs={
 M:["Русский музей · работы за 2015 год","https://rusmuseum.ru/restoration/news/year-2015/news-2015-12-04-rest-best-restoration-2015/"],
 B:["Музей артиллерии · реставрация картины «Полевой караул…»","https://museum-artillery.ru/assets/files/tom-4soxran-web.pdf#page=296"],
 G:["Canadian Conservation Institute · Notes 10/11, глоссарий","https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/condition-reporting-paintings-glossary.html"],
 E:["Canadian Conservation Institute · Notes 10/7, обследование","https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/condition-reporting-paintings-examination-techniques.html"],
 R:["Русский музей · работы за 2019 год","https://rusmuseum.ru/restoration/news/year-2020/news-2020-01-19-rest-best-restoration-2019/"],
 A:["AIC · Guidelines for Practice, Documentation","https://www.culturalheritage.org/conservation-at-work/uphold-professional-standards/code"]
};
const deskCards=[
 ["Потёртость","истирание абразивное повреждение протёртость истончение abrasion","Зафиксируйте площадь, направление следов и видимый нижележащий слой. Отдельно укажите основания для вывода о механизме повреждения.","G",/пот[её]ртост|истиран|прот[её]ртост/iu],
 ["Поверхностные наслоения","наслоения отложения скопления accretion","Опишите, как выглядят отложения, где они расположены и перекрывают ли фактуру. Не определяйте состав только по цвету.","G",/наслоени|отложени[еяй]/iu],
 ["Связующее","связующего пигмент связующая среда binder","Компонент, объединяющий частицы пигмента в красочном слое. Указывая вид связующего, приведите основание определения.","G",/связующ/iu],
 ["Побеление","белесость белёсость побеление blanching","Укажите участок и вид изменения прозрачности или цвета. По визуальному признаку не всегда можно установить, какой слой затронут.","G",/бел[её]сост|побелени/iu],
 ["Расслоение","адгезия разделение слоёв отслоение cleavage","Разделение по границе двух слоёв. Обозначьте границу, если она различима, и видимые признаки нарушения связи.","G",/расслоен|отслоен/iu],
 ["Меление","меление порошение chalking","Рыхлый порошкообразный характер поверхности отличайте от слоя осевшей пыли. Укажите, на чём основано наблюдение.","G",/мелени[еяюий]|порошени/iu],
 ["Чашеобразная деформация","края ячеек приподняты чашеобразный кракелюр cupping","Края фрагментов живописи приподняты относительно середины. Опишите форму и участок отдельно от оценки прочности связи.","G",/чашеобразн/iu],
 ["Вмятина","локальное углубление вдавленность dent","Отметьте сторону осмотра, контур, размеры и изменение рельефа. Причину указывайте только при наличии данных.","G",/вмятин|вдавленност/iu],
 ["Порез","разрез ровные края основы cut","Охарактеризуйте края и направление повреждения, длину и расположение. Если механизм неясен, используйте нейтральное описание разрыва.","G",/порез[а-яё]*|разрез холста/iu],
 ["Дублирование холста","дублировка дублировочный холст lining дублирование основы","Опишите наличие второй основы, характер её соединения с авторской и границы. Локальное усиление опишите отдельно.","G",/дублиров(?:ание|ка|ан[а-яё]+)\s+(?:основ|холст)|дублировочн/iu],
 ["Импасто","пастозная живопись пастозность рельеф мазка impasto","Рельеф, образованный толщиной красочного слоя. Отделяйте авторскую фактуру мазка от поздних деформаций.","G",/импасто|пастозн/iu],
 ["Имприматура","цветная подготовка imprimatura","Тонкий цветной слой подготовки поверх грунта. Уточните, различим ли отдельный слой и каким исследованием это установлено.","G",/имприматур/iu],
 ["Лессировка","лессировочный прозрачный красочный слой glaze","Тонкий просвечивающий слой краски, изменяющий восприятие нижнего тона. Укажите участок и основание атрибуции слоя.","G",/лессиров/iu],
 ["Поздняя запись","записи перепись поновление overpaint","Отметьте, перекрывает ли поздний слой сохранившуюся авторскую живопись. Для спорной атрибуции приведите признаки и степень уверенности.","G",/поздн[а-яё]*\s+запис|поновлени|перепис[ьи]/iu],
 ["Оборотная защита","задник защита оборота backing board","Опишите защитный щит, его материал, крепления и зазоры, если они доступны осмотру. Укажите, какие участки оборота закрыты.","G",/задник|защит[а-яё]* оборот|оборотн[а-яё]* защит/iu],
 ["Клинья подрамника","клинки клинышки ключи подрамника key","Зафиксируйте наличие и состояние клиньев по углам и соединениям. Не делайте вывод о натяжении по наличию клиньев.","G",/клинь[ея]|клинк[иа]|клинышк/iu],

 ["Поливинилбутираль","ПВБ поливинилбутираля раствор полимер","В публикации Русского музея так обозначен полимер ПВБ, использованный для местного укрепления. Для записи об укреплении проверьте по журналу материал, концентрацию, растворитель и участок.","M",/(?:^|[^а-яё])пвб(?![а-яё])|поливинилбутирал/iu],
 ["Микалентная бумага","микалентной бумаги микалентную микалентка заклейка профилактическая","В музейном описании бумага применена для профилактической заклейки. Для конкретной работы указывайте материал, назначение и участок по журналу.","B",/микалентн[а-яё]*\s+бумаг/iu],
 ["Шелушение и утраты","отставание чешуйки приподнятые края отслоение осыпь красочного слоя грунта","При шелушении материал ещё может находиться на месте. Для утраты укажите, какой слой отсутствует и какой обнажён, если это видно.","G",/шелушен|осып[ьи]|отслоен/iu],
 ["Кракелюр","трещины сетка кракелюра трещин растрескивание","Опишите рисунок, направление и раскрытие трещин, состояние краёв и локализацию. По одной сетке трещин нельзя установить причину.","G",/кракелюр|трещин/iu],
 ["Деформации холста","фалды провисание натяжение волнистость натяжка","Укажите участок, сторону, характер и момент обнаружения. Отдельно опишите натяжение основы и изменение её формы.","R",/деформац|провисан|фалд/iu],
 ["Кромки","кромок кромкам холст дублирование кромок раздублировка нити","Различайте авторские и реставрационные кромки. Уточните сторону, протяжённость и повреждения. Дублирование кромок само по себе не подтверждает дублирование всей основы.","R",/кром(?:к|ок)/iu],
 ["Подрамник","планки крестовина клинья шиповые соединения скосы","Отдельно опишите конструкцию, состояние соединений и наблюдаемые повреждения. Причины замены обоснуйте фактическими дефектами.","R",/подрамник/iu],
 ["Грунт","адгезия связь с основой расслоение красочный слой грунта","Уточните границу нарушения связи между слоями. Если она не установлена, ограничьтесь видимыми признаками.","G",/грунт/iu],
 ["Лак и поверхностные загрязнения","покровный слой потемнение пожелтение лака матовость помутнение загрязнения","Фиксируйте отдельно наблюдаемое изменение блеска, цвета и отложения на поверхности. Если наличие лака не установлено, не приписывайте ему изменение цвета.","E",/лаков|покровн|загрязнен/iu],
 ["Тонировки","тонирование восполнение утрат запись пропись ретушь","Различайте восполнение цвета утраты и вмешательство поверх сохранившейся живописи. Запишите границы и метод по документации.","G",/тониров|ретуш/iu],
 ["Описание сохранности","размеры повреждения локализация состояние осмотр до реставрации","Укажите сторону, участок, слой, вид и распространённость дефекта. Если причина предположительна, отделите её от наблюдения.","E",/сохранност/iu],
 ["Программа работ","цель обоснование метода исследования пробы выбор вмешательства","Свяжите дефект, цель, обоснование метода и ограничения. Отдельно укажите решение о согласовании, если оно документировано.","A",/программ/iu],
 ["Журнал и результаты","выполненные операции даты материалы концентрация выводы итоги реставрации","По датированным записям сопоставьте методы, участки и применённые материалы с результатами осмотра. Отделяйте выполненные операции от запланированных.","A",/журнал|результат/iu],
 ["Профилактическая заклейка","заклеивание микалентная бумага удаление заклейки","В записи укажите назначение заклейки, участок, материал и состав по журналу. Выполнение и удаление фиксируются раздельно.","B",/заклейк/iu]
];
function deskGrams(text){
 const features=new Set();
 for(const word of text.toLowerCase().replace(/ё/g,"е").match(/[а-яa-z0-9]{3,}/g)||[]){
  const w="^"+word+"$";
  for(let i=0;i<w.length-2;i++)features.add(w.slice(i,i+3));
 }
 return features;
}
const deskVectors=deskCards.map(c=>deskGrams(c[0]+" "+c[1]));
const deskWeights=new Map();
for(const vec of deskVectors)for(const g of vec)deskWeights.set(g,(deskWeights.get(g)||0)+1);
for(const [g,n] of deskWeights)deskWeights.set(g,Math.log((deskCards.length+1)/(n+1))+1);
function deskSearch(query){
 const title=query.trim().toLowerCase().replace(/ё/g,"е");
 const hit=deskCards.findIndex(c=>c[0].toLowerCase().replace(/ё/g,"е")===title);
 if(hit>=0)return [hit];
 const q=deskGrams(query);
 const weight=s=>Array.from(s).reduce((a,g)=>a+(deskWeights.get(g)||2)**2,0);
 const total=weight(q);
 if(!total)return [];
 return deskVectors.map((vec,i)=>{
  const shared=Array.from(q).filter(g=>vec.has(g));
  const score=weight(shared)/Math.sqrt(total*weight(vec));
  const exact=deskCards[i][4].test(query)||deskCards[i][0].toLowerCase()===query.trim().toLowerCase();
  const words=(deskCards[i][0]+" "+deskCards[i][1]).toLowerCase().replace(/ё/g,"е").split(/[^а-яa-z]+/);
  const related=(query.toLowerCase().replace(/ё/g,"е").match(/[а-яa-z]{3,}/g)||[]).some(a=>words.some(b=>a===b||a.length>=5&&b.startsWith(a.slice(0,5))));
  return {i,rank:exact?1+score:score,match:exact||(related&&shared.length>=4&&score>=0.19)};
 }).filter(x=>x.match).sort((a,b)=>b.rank-a.rank).slice(0,3).map(x=>x.i);
}
function deskSources(ids){
 return [...new Set(ids)].map(id=>"["+id+"] "+deskRefs[id].join("\n")).join("\n");
}
function deskAnswer(query){
 const selected=deskSearch(query).map(i=>deskCards[i]);
 if(!selected.length)return "Надёжного совпадения в справочнике нет. Проверьте первоисточник или уточните термин.\n\nТемы · "+deskCards.map(c=>c[0]).join(", ");
 return "Близкие темы справочника\n\n"+selected.map(([title,,note,id])=>title+" ["+id+"]\n"+note).join("\n\n")+"\n\n"+deskSources(selected.map(c=>c[3]));
}
function deskState(){
 return {terms:new Set(),seen:new Set(),items:[],count:0,section:"",line:0,number:0,links:new Map()};
}
function deskRead(s,text){
 const add=(quote,reason,ref="E",kind="Сверить")=>{
  const key=quote+"|"+reason;
  if(s.seen.has(key))return;
  s.count++;
  if(s.items.length>=60)return;
  s.seen.add(key);
  s.items.push({line:s.line,quote,reason,ref,kind});
 };
 for(const raw of text.split(/\r?\n/)){
  s.line++;
  const line=raw.trim();if(!line)continue;
  const heading=line.replace(/^\d{1,2}[. )]+/,"").toLowerCase();
  if(/^(результаты (провед[её]нных|реставрации|работ)|итоги работ|состояние после|итоги и приложения)/u.test(heading)){s.section="result";s.results=true}
  else if(/^(проведение реставрационных мероприятий|журнал работ|ход реставрации)/u.test(heading))s.section="journal";
  else if(/^(программа |план работ|предлагаемые мероприятия)/u.test(heading))s.section="plan";
  else if(/^(рекомендации|приложени|наблюдения за|заключение реставрационного|состояние памятника при|изменения программы)/u.test(heading))s.section="";
 for(let i=0;i<deskCards.length;i++)if(deskCards[i][4].test(line)){
   s.terms.add(i);
   if(s.section&&deskCards[i][3]!=="A"){
    const hits=s.links.get(i)||{};
    hits[s.section]??=s.line;s.links.set(i,hits);
   }
  }
  if(s.section==="journal"&&/планируется|предстоит|будет выполнен/iu.test(line))add(line.slice(0,135),"Будущее время в журнале. Сверьте, описана ли выполненная операция или только намерение.","A");
  const checks=[
   [/кое-где|местами|в плохом состоянии|сильно поврежд[а-яё]*/iu,"Проверьте, указаны ли слой, участок и характер повреждения в этом или соседнем предложении.","E"],
   [/привести в порядок|подкрасить|замазать|починить/iu,"Назовите документированную операцию и участок. Проверьте, совпадает ли термин с характером вмешательства.","A"],
   [/первоначальный вид полностью восстановлен|полностью восстановлен первоначальный вид|как нов[а-яё]+/iu,"Сверьте основание для сравнения с первоначальным видом. Укажите наблюдаемые изменения и сохранившиеся особенности.","A"]
  ];
  for(const [re,reason,ref] of checks){
   const match=line.match(re);if(!match)continue;
   add(match[0],reason,ref);
  }
  if(s.items.length<60){
   for(const [re,to,kind,reason] of edRules){
    const m=line.match(new RegExp(re.source,re.flags.replace("g","")));if(!m)continue;
    const change=to.replace(/\$(\d)/g,(_,n)=>m[Number(n)]||"");
    if(m[0]!==change)add(m[0],reason+(change?" Вариант «"+change+"».":""),"",kind);
   }
  }
 }
}
function deskReport(s){
 const refs=[],out=["Проверено символов · "+s.number+"   |   Строк · "+s.line];
 const links=[];
 for(const [i,h] of s.links){
  const found=[["plan","программа"],["journal","журнал"],["result","результаты"]].filter(([key])=>h[key]).map(([key,title])=>title+" · строка "+h[key]);
  if(found.length>1)links.push(deskCards[i][0]+" — "+found.join(", "));
 }
 if(links.length)out.push("Темы в разных разделах · первые упоминания, для ручного сравнения\n"+links.join("\n"));
 out.push(s.count?"Замечания для сверки"+(s.count>60?" · показаны первые 60":""):"По встроенным правилам замечаний нет. Это не подтверждает полноту документа.");
 for(const x of s.items){
  if(x.ref)refs.push(x.ref);
  out.push(x.kind+" · строка "+x.line+" · «"+x.quote+"»\n"+x.reason+(x.ref?" ["+x.ref+"]":""));
 }
 if(s.terms.size)out.push("Темы справочника в тексте\n"+[...s.terms].sort((a,b)=>a-b).map(i=>{
  const [title,,,id]=deskCards[i];refs.push(id);return "• "+title+" ["+id+"]";
 }).join("\n"));
 out.push("Номера строк относятся к извлечённому тексту. Графические элементы, подписи и фактическое состояние объекта требуют отдельной проверки.");
 if(refs.length)out.push(deskSources(refs));
 return out.join("\n\n");
}
const deskName="Справочник реставратора";
function askDesk(){
 const s=session(),q=s.draft.trim();
 if(assistantBusy||edBusy)return;
 const text=q?deskAnswer(q):"Темы · "+deskCards.map(c=>c[0]).join(", ")+"\n\n"+deskSources(Object.keys(deskRefs));
 s.turns.push({role:"user",text:q||"Содержание справочника"},{role:"assistant",model:deskName,text});
 s.draft="";assistantNotice="Поиск выполнен на устройстве.";render();
}
async function scanDesk(d,draft=false){
 if(!d||assistantBusy||edBusy||sourceBusy)throw Error("Выберите паспорт и дождитесь завершения операции.");
 const template=draft?deskDraftText(d):"";
 if(draft&&!template.trim())throw Error("Сначала заполните карточку.");
 if(!draft&&!session(d.id).useText)throw Error("Сначала включите текст.");
 if(view!=="assistant"||assistantDoc!==d.id)selectReport(d.id);
 const s=session(d.id),source=d.sourceText,id=d.sourceArchiveID;
 const bytes=!draft&&archiveFor(d)?d.sourceBytes:0,total=bytes||(template||source||"").length;
 const job=beginTask("whole"),data=deskState();
 let received=0,tail="",done=false,last=Date.now();
 assistantBusy="desk";stopped=false;assistantNotice="Сверка с локальным справочником…";render();
 function check(){
  if(stopped)throw Error("Остановлено.");
  if(getDoc(d.id)!==d||d.sourceText!==source||d.sourceArchiveID!==id||(draft&&template!==deskDraftText(d)))throw Error("Данные изменились. Запустите проверку заново.");
 }
 try{
  for await(const part of allSource(d,template)){
   check();
   if(unreadable(part))throw Error("Не удалось прочитать текст. Обновите источник.");
   received+=bytes?new TextEncoder().encode(part).length:part.length;
   data.number+=part.length;
   for(let pos=0;pos<part.length;pos+=24000){
    const block=tail+part.slice(pos,pos+24000);
    const cut=block.lastIndexOf("\n");
    if(cut>=0)deskRead(data,block.slice(0,cut));
    tail=block.slice(cut+1);
    if(tail.length>96000){deskRead(data,tail.slice(0,-256));data.line--;tail=tail.slice(-256)}
    if(Date.now()-last>60){
     job.count(bytes?received:data.number-part.length+Math.min(pos+24000,part.length),total);
     await new Promise(resolve=>setTimeout(resolve,0));check();last=Date.now();
    }
   }
  }
  check();if(tail)deskRead(data,tail);
  if(!received||(!bytes&&!String(template||source||"").trim())||(total&&total!==received))throw Error("Нужен полный текст. Импортируйте оригинал.");
  s.turns.push({role:"user",text:draft?"Сверка полей карточки":"Сверка всего паспорта"},{role:"assistant",model:deskName,text:deskReport(data)});
  assistantNotice="Проверка завершена на устройстве. Статусы не менялись.";done=true;
 }catch(e){assistantNotice="Проверка не завершена. "+e.message}
 finally{assistantBusy="";job.finish(done?"done":stopped?"cancel":"fail");if(view==="assistant")render()}
}
function deskDraftText(d){
 return templateFields().map(([k,label])=>[label,valueFor(d,k)]).filter(x=>x[1].trim()).map(x=>x.join(" — ")).join("\n");
}
