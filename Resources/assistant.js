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
 b(say("Открыть замечания","View findings")+" · "+openIssues(d).length,"deskIssues","btn secondary")+
 (s.useText?'<div style="margin:12px 0">'+b(say("Проверить весь паспорт","Review entire report"),"deskFull","btn primary")+'<p class="note">'+say("Замечания сохраняются в паспорте. Локальная модель различает план, наблюдения и выполненные действия. Выводы требуют сверки.","Findings are saved with this report. Review the offline classifier’s suggestions.")+'</p></div>':"")+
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
function classifyRecord(text){
 const scores=deskModel.bias.slice();
 let hits=0;
 for(const word of new Set(text.toLowerCase().match(/[а-яё]+/gu)||[])){
  const w=deskModel.words[word];if(!w)continue;
  hits++;w.forEach((v,i)=>scores[i]+=v);
 }
 const [a,b]=scores.slice().sort((x,y)=>y-x);
 return hits&&a-b>=deskModel.margin?deskModel.labels[scores.indexOf(a)]:"unknown";
}
function deskState(){
 return {groups:new Map(),section:"",line:0,number:0};
}
function deskRead(s,text){
 for(const raw of text.split(/\r?\n/)){
  s.line++;
  const line=raw.trim();if(!line)continue;
  const heading=line.replace(/^\d{1,2}[. )]+/,"").toLowerCase();
  if(/^(результаты (провед[её]нных|реставрации|работ)|итоги работ|состояние после|итоги и приложения)/u.test(heading))s.section="result";
  else if(/^(проведение реставрационных мероприятий|журнал работ|ход реставрации|выполненные операции)/u.test(heading))s.section="journal";
  else if(/^(программа |план работ|предлагаемые мероприятия)/u.test(heading))s.section="plan";
  else if(/^(состояние (памятника|произведения) (при|до)|описание сохранности|сохранность до)/u.test(heading))s.section="condition";
  else if(/^поле карточки$/u.test(heading))s.section="";
  else if(/^(рекомендации|приложени|наблюдения за|заключение реставрационного|изменения программы|решение совета|отклонения от программы|фотофиксация до)/u.test(heading))s.section="";
  function add(rule,category,title,reason,pos,len,change=""){
   let g=s.groups.get(rule);
   if(!g){g={rule,category,title,reason,examples:[],count:0};s.groups.set(rule,g)}
   g.count++;
   if(g.examples.length>=20)return;
   const start=Math.max(0,pos-40),end=Math.min(line.length,pos+Math.min(len,120)+40);
   const excerpt=(start?"…":"")+line.slice(start,end)+(end<line.length?"…":"");
   const sample="Строка "+s.line+" · «"+excerpt+"»"+(change?" → «"+change+"»":"");
   if(!g.examples.includes(sample))g.examples.push(sample);
  }
  for(const sentence of line.matchAll(/[^.!?;]+/gu)){
   const t=sentence[0].split(" — ").at(-1).trim();
   if(!t||!s.section)continue;
   const type=classifyRecord(t),p=sentence.index+sentence[0].lastIndexOf(t);
   if(["journal","result"].includes(s.section)&&type==="plan"&&/планируется|предстоит|запланировано|будет (провед|выполн)|намечено/iu.test(t)&&!/(?:^|\s)не\s|ранее|отмен|отлож/iu.test(t))
    add("future-"+s.section,categories[2],"Будущее время в разделе «"+(s.section==="journal"?"Ход работ":"Результаты")+"»","Сверьте с журналом. Если это план, отделите его от выполненных операций. Результат указывайте только при наличии записи.",p,t.length);
   if(s.section==="plan"&&type==="done"&&/выполнен|провед[её]?н|завершен/iu.test(t)&&!/(?:^|\s)не\s|после|ранее|будет|были|при условии/iu.test(t))
    add("past",categories[2],"В программе описано выполненное действие","Уточните, это предварительная проба, основание для выбора метода или запись о ходе работ. Сверьте дату и раздел.",p,t.length);
   if(s.section==="condition"&&type==="condition"&&/утрат|трещин|осыпани|шелушени|отставани/iu.test(t)&&!/[0-9]|слева|справа|вверху|внизу|верхн|нижн|право|лево|центр|угл|кромк|по всей|вдоль|на фоне|в зоне|в области|по периметру|картограмм/iu.test(line))
    add("location",categories[1],"Уточнить локализацию повреждения","Проверьте соседние строки и схему. Если привязки нет, укажите участок и распространённость по данным осмотра.",p,t.length);
  }
  for(const [re,cat,title,reason] of [
   [/кое-где|в плохом состоянии|сильно поврежд[а-яё]*/iu,1,"Общая оценка сохранности","Уточните наблюдаемые признаки повреждения и затронутый слой."],
   [/привести в порядок|подкрасить|замазать|починить/iu,0,"Уточнить название операции","Укажите документированную операцию, её цель и участок."],
   [/первоначальный вид полностью восстановлен|полностью восстановлен первоначальный вид|как нов[а-яё]+/iu,2,"Обоснование вывода о результате","Укажите основание сравнения, наблюдаемые изменения и оставшиеся особенности."]
  ]){
   const m=line.match(re);if(m)add(title,categories[cat],title,reason,m.index,m[0].length);
  }
  for(const [re,to,kind,reason] of edRules){
   for(const m of line.matchAll(re)){
    const value=edValue(m,to);
    if(value===m[0])continue;
    const cat=kind==="Терминология"?0:kind==="Обоснование"?2:3;
    add(re.source,categories[cat],kind+" · "+reason.split(".")[0],reason,m.index,m[0].length,value);
   }
  }
 }
}
function recordReview(d,s,draft){
 const scope=draft?"Карточка":"Паспорт",lines=[],fresh=[];
 const prev=d.issues.filter(i=>i.autoScope===scope);
 let added=0;
 for(const g of s.groups.values()){
  const body=g.examples.join("\n")+(g.count>20?"\nПоказаны первые 20 из "+g.count:"");
  let i=prev.find(x=>x.autoRule===g.rule&&x.status!=="closed")||prev.find(x=>x.autoRule===g.rule&&x.lastSample===body);
  if(!i){
   i={id:uid(),autoScope:scope,autoRule:g.rule,category:g.category,title:g.title,priority:"normal",status:"open",action:g.reason,resolution:""};
   added++;
  }
  if(!i.evidence||i.evidence===i.lastSample)i.evidence=body;
  i.lastSample=body;i.absent=false;
  fresh.push(i);
  lines.push(g.title+" ("+g.count+")"+(i.status==="closed"?" · проверено":"")+"\n"+g.examples.slice(0,2).join("\n"));
 }
 for(const i of prev)if(!fresh.includes(i))i.absent=true;
 d.issues=[...fresh,...d.issues.filter(i=>!fresh.includes(i))];
 const summary=scope+" · строк "+s.line+" · групп замечаний "+fresh.length+" · новых "+added;
 audit(d,summary);persist();
 return [summary,...lines,lines.length?"Подробности и решения — в разделе «Замечания». Нумерация по строкам извлечённого текста.":"Совпадений с правилами нет. Полноту документа проверьте вручную."].join("\n\n");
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
  s.turns.push({role:"user",text:draft?"Сверка полей карточки":"Сверка всего паспорта"},{role:"assistant",model:"Локальная сверка",text:recordReview(d,data,draft)});
  assistantNotice="Сверка завершена. Замечания обновлены. Статус паспорта сохранён.";done=true;
 }catch(e){assistantNotice="Проверка не завершена. "+e.message}
 finally{assistantBusy="";job.finish(done?"done":stopped?"cancel":"fail");if(done||view==="assistant")render()}
}
function deskDraftText(d){
 const headings={condition:"Описание сохранности",support:"Описание сохранности",paint:"Описание сохранности",ground:"Описание сохранности",plan:"План работ",work:"Журнал работ",after:"Итоги работ"};
 return templateFields().map(([k])=>[headings[k]||"Поле карточки",valueFor(d,k)]).filter(x=>x[1].trim()).map(x=>x.join("\n")).join("\n");
}
const deskModel={"labels":["condition","done","other","plan"],"bias":[-395,-566,-58,-618],"words":{"будет":[-195,-884,-254,903],"в":[99,-160,-365,77],"вероятно":[-756,-108,928,-88],"видна":[357,-81,-227,-66],"видны":[370,-85,-235,-69],"возможно":[-254,-159,508,-129],"выполнена":[-172,1120,-300,-671],"выполнено":[-53,1410,-1322,-147],"выполнены":[-204,897,-183,-184],"выполнить":[-21,-172,-694,862],"выявлены":[696,-159,-443,-129],"грунта":[-70,-100,-10,-109],"дальнейшем":[-136,-521,0,263],"данных":[-130,-81,260,-66],"деформации":[696,-159,-443,-129],"для":[-172,-108,344,-88],"до":[-130,-81,492,-298],"живописи":[-47,-67,-7,-73],"завершена":[-170,674,-374,0],"завершено":[-38,1742,-1432,-277],"заметно":[696,-159,-443,-129],"заметны":[696,-159,-443,-129],"запланировано":[-36,-152,-1365,1547],"зафиксированы":[696,-159,-443,-129],"зоне":[-204,417,-183,-73],"имеются":[353,-81,-224,-66],"исследование":[-495,-167,575,19],"исследования":[-254,792,-443,-129],"история":[-485,-303,967,-247],"картограмма":[-172,537,-300,-88],"красочного":[-35,-50,-5,-55],"лакового":[-35,-50,-5,-55],"левкаса":[-70,-100,-10,-109],"масляной":[-23,-34,-3,-37],"материалы":[-172,-108,344,-88],"мелкие":[17,-4,-11,-3],"местами":[353,-81,-224,-66],"на":[357,-81,-227,-66],"наблюдается":[1055,-108,-884,-88],"наблюдаются":[440,-56,-183,-113],"намечено":[-36,-152,-1365,1547],"необходимо":[-18,0,-694,795],"нет":[-130,-81,260,-66],"о":[-130,-81,260,-66],"обнаружено":[696,-159,-443,-129],"обнаружены":[353,-81,-224,-66],"обследование":[-282,-780,-443,947],"обследования":[-254,-159,508,-129],"обследовать":[-254,0,-443,768],"описание":[-485,-303,967,-247],"осмотр":[-496,-37,528,-56],"основы":[-70,-100,-10,-109],"осыпание":[696,-159,-443,-129],"отмечено":[696,-159,-443,-129],"отставание":[299,-215,44,-175],"паволоки":[-70,-100,-10,-109],"планируем":[-229,0,-443,707],"планируется":[-136,-521,-1322,1667],"поверхности":[357,-81,-227,-66],"повреждение":[-254,-159,508,-129],"повреждений":[-172,537,-300,-88],"повреждения":[696,-159,-443,-129],"покрытия":[-35,-50,-5,-55],"получены":[-172,537,-300,-88],"потёртости":[696,-159,-443,-129],"предлагается":[-21,-172,-694,862],"предполагается":[-35,-269,-1322,1616],"предстоит":[-254,-480,-443,879],"предусмотрена":[-172,-691,-300,1140],"прежней":[353,-81,-224,-66],"пробы":[-204,417,-183,-73],"проведена":[-183,664,-398,93],"проведено":[-40,1484,-1322,-169],"проведены":[-254,792,-443,-129],"проведён":[-35,1542,-1322,-196],"провести":[-18,-480,-694,906],"произведён":[-35,1542,-1322,-196],"раскрытия":[-130,-81,492,-298],"расслоение":[696,-159,-443,-129],"расчистка":[-348,921,-519,-306],"расчистки":[353,-81,-224,-66],"результаты":[-254,-159,508,-129],"сделаны":[-172,537,-300,-88],"следует":[-130,-81,-459,653],"следы":[353,-81,-224,-66],"слоя":[-35,-50,-5,-55],"снимки":[-345,1073,-600,-175],"составлена":[-172,537,-300,-88],"состояние":[-261,-163,33,355],"состоянии":[-130,-81,260,-66],"состояния":[-254,-159,508,-129],"схема":[-254,-159,508,-129],"съёмка":[-142,-104,-254,663],"темперной":[-23,-34,-3,-37],"толще":[440,-56,-183,-113],"трещина":[357,-81,-227,-66],"трещины":[440,-56,-183,-113],"укрепление":[-491,27,528,-85],"укрепления":[-172,-108,344,-88],"уточнить":[-130,-81,-459,653],"утраты":[1075,-246,-684,-200],"фотографии":[-485,-303,967,-247],"фотофиксация":[-345,429,-600,469],"фрагмент":[-485,-303,967,-247],"шелушение":[696,-159,-443,-129]},"margin":420};
