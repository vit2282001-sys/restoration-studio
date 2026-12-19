"use strict";
addEventListener("hashchange",()=>location.reload());
const [language,mode,platform]= (window.studioReferenceSettings || location.hash.slice(1)).split("/");
const $=q=>document.querySelector(q);
document.documentElement.lang=say("ru","en");
document.documentElement.dataset.theme=["dark","light"].includes(mode)?mode:"system";
const topics=[
 ["Холст и основа","Canvas and support",/холст|кром|подрам|основ[ауые]|прорыв|разрыв|дублиров|canvas|lining|stretcher|tear |strainer|panel|support|wood|древес|доск/],
 ["Иконы и темпера","Icons and tempera",/темпер[аныоу]|икон|паволок|левкас|древнерус|tempera(?!ture)|icon |gesso|egg |gilding|золоч/],
 ["Масляная живопись","Oil painting",/маслян|масл[ао]|oil | oil$|oil paint|олиф/],
 ["Клеи и полимеры","Adhesives and polymers",/кле[иейяюв]|смол|фунори|пвб|поливинил|акрил|полимер|gelatin|gel |resin|adhesive|glue|polymer|isinglass|funori|beva|paraloid|aquazol|cellulose|acrylic/],
 ["Краски и грунты","Paints and grounds",/пигмент|краск|связующ|красочн|грунт|левкас|краплак|pigment|paint media|colour|color|ground|gesso|binder|glaze|blue|азурит/],
 ["Расчистка и лак","Cleaning and varnish",/расчист|очист|удалени|загрязн|запис|раскрыти|лак[иаоуе ]|олиф|cleaning|varnish|solvent|overpaint|removal/],
 ["Методики","Treatment methods",/метод|укреп|тониров|дублир|расчист|устран|скле|восполн|прорыв|ремонт|treatment|consolidat|lining|cleaning|mending|repair|retouch|method|intervention/],
 ["Исследования","Examination",/исслед|анализ|рентген|спектр|фотограф|эксперт|микроскоп|изучен|технологи|инфракрас|ультрафиол|investigat|examin|technical|analys|infrared|spectro|x ray|imaging|study|studies/],
 ["Сохранность и учёт","Condition and records",/сохранност|документ|паспорт|поврежд|картограмм|осып|шелуш|кракелюр|трещин|condition|documentation|damage|crack|deteriorat/],
 ["Хранение","Preventive care",/хранени|светов|влажност|микроклимат|плеснев|защит|storage|handling|emergency|travel|framing|display|environment|humid|wrapping|backing/]
];
const groups=[
 "холст canvas canvases","кромк кромок tacking margin selvage","подрамник stretcher strainer","дублиров дублир lining relining","клей клеи клея клеев клеем glue adhesive","осетров sturgeon isinglass","кроли rabbitskin","пвб поливинилбутирал pvb","левкас gesso","грунт ground gesso","темпер темпера tempera","яичн egg","икон icon","масл oil","льня linseed","пигмент pigment","связующ binder medium","смол resin","акрил acrylic","лак лака лаков лаком лаки varnish","запис overpaint","укреплен consolidat","разрыв прорыв tear mending","расчист очистк cleaning","трещин кракелюр craquelure crack","рентген radiograph","инфракрасн infrared","спектр spectro","тониров retouch inpaint","позолот золоч gild","воск wax","паралоид paraloid","фунори funori","сохранност condition","исследован examination investigation","реставрац restoration conservation","основ support","деформац deformation","влажност humidity","древес wood","растворител solvent","хранени storage","загрязн dirt","красочн paint","документац documentation","желатин gelatin","шпонк batten","заклейк facing","шелушен flaking","льнян linseed","кролич rabbit","утрат loss"
].map(s=>s.split(" "));
const normalize=s=>s.toLowerCase().replace(/ё/g,"е").replace(/й/g,"◆").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/◆/g,"й").replace(/[^a-zа-я0-9]+/g," ").trim();
const stems=s=>s.length>5?s.replace(/иями$|ого$|ыми$|ами$|иях$|ией$|ой$|ов$|ая$|ые$|ый$|ий$|ом$|ах$|ам$|ях$|ям$|ую$|ие$|ия$|ии$|а$|е$|ы$|у$|я$|и$/u,""):s;
function variants(word){
 const root=stems(word);
 const variants=new Set([word,root]);
 if(word.length>2)for(const set of groups)if(set.some(k=>word===k||root===k||k.length>=4&&word.startsWith(k)))for(const k of set)variants.add(k);
 return [...variants].filter(Boolean);
}
const notes=[
 ["the thread-by-thread","Стыковка нитей при разрыве холста. Авторы сопоставляют клеевые системы, включая осетровый клей с пшеничным крахмалом, и исследуют влияние длины волокон целлюлозы на соединение.","Thread repair. The authors compare adhesive systems including sturgeon glue and wheat starch paste, and study how cellulose fibre length affects the joint."],
 ["demystifying mist","Метод дублирования mist-lining. Отдельно разобраны выбор ткани, нанесение акрилового клея и его активация. При чтении различайте прочность на сдвиг и на отслаивание.","Mist-lining involves selecting a lining fabric, applying an acrylic adhesive and activating it. Compare shear resistance with peel strength."],
 ["научно-исследовательская документация","На примере иконы «Богоматерь Неопалимая Купина» показана связь между картированием авторской живописи и решением о раскрытии. Особое внимание уделено разновременным надписям.","This icon case study links the mapping of original paint to decisions about removing later interventions. It also discusses inscriptions from different periods."],
 ["n10/1 cleaning paintings:","Поверхностная грязь и изменение лака могут сходным образом снижать читаемость изображения. Памятка разбирает риски применения воды и растворителей для разных слоёв картины.","Surface dirt and changes in varnish can both obscure an image. This note considers how water and solvents may affect different layers."],
 ["egg tempera ·","Связующим служит желток, белок или цельное яйцо. Для записи конкретного состава укажите источник определения.","The medium may be yolk, egg white or whole egg. Record the evidence for the specific medium identified."],
 ["gesso ·","Традиционный жёсткий белый грунт встречается в темперной живописи и золочении. Для уточнения состава проверьте вид наполнителя и связующего.","A traditional hard white ground used in tempera and gilding. Check evidence for the filler and binder separately."],
 ["linseed oil ·","Высыхающее масло из семян льна. Для конкретного объекта уточните, на чём основано определение вида масла.","A drying oil derived from flax seeds. Specify the basis for identifying it in a particular object."],
 ["sturgeon glue ·","Водорастворимый рыбий клей. В журнале раздельно укажите происхождение материала, способ приготовления и концентрацию по рабочей записи.","Water-soluble fish glue. Record the origin, preparation and concentration from treatment records."],
 ["paraloid b-72 ·","Торговое название термопластичной акриловой смолы. При описании реставрационного материала важны индекс марки и состав рабочего раствора.","A thermoplastic acrylic resin sold under a trade name. Record the grade and working solution separately."],
 ["funori ·","Экстракт морских водорослей, применяемый в том числе для укрепления рыхлых слоёв. Область применения зависит от конкретного объекта и результатов проб.","A seaweed extract used, among other applications, for consolidating friable media. Suitability depends on the object and test results."]
];
const types={note:say("Локальная заметка","Offline note"),article:say("Публикация","Publication"),volume:say("В сборнике","In a volume"),index:say("В указателе","Index entry"),material:say("Материал","Material"),poster:say("Постер","Poster")};
const records=[...deskCards.map(([title,tags,text,key])=>["ru",title,"",deskRefs[key][0],deskRefs[key][1],"note",text,tags]),...catalog].map(([lang,title,author,source,url,type,body="",tags=""])=>{
 const note=notes.find(n=>title.toLowerCase().startsWith(n[0])||title.toLowerCase().includes("и "+n[0])&&n[0].startsWith("научно"));
 const detail=body||(note?say(note[1],note[2]):"");
 const name=normalize(title),publisher=source.split(" · ")[0],content=normalize([name,detail,tags].join(" "));
 return {lang,title,author,source,url,type,detail,name,publisher,search:normalize([content,source,author].join(" ")),subjects:topics.flatMap((t,i)=>t[2].test(content)?[String(i)]:[])};
});
function node(tag,text,cls){
 const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;
}
function options(id,first,items){
 const select=$(id);select.setAttribute("aria-label",first);select.add(new Option(first,""));
 for(const [key,value] of items)select.add(new Option(value,key));
}
options("#lang",say("Оба языка","Both languages"),[["ru","Русский"],["en","English"]]);
options("#kind",say("Все типы","All types"),Object.entries(types));
options("#topic",say("Все темы","All topics"),topics.map(([ru,en],i)=>[i,say(ru,en)]));
options("#publisher",say("Все источники","All sources"),[...new Set(records.map(r=>r.publisher))].sort().map(v=>[v,v]));
document.title=$("h1").textContent=say("Справочник реставратора","Conservation reference");
$("#close").textContent=say("Закрыть","Close");$("#close").hidden=platform==="mac";$("#close").onclick=()=>window.close();
$("#q").placeholder=say("Термин, материал или автор на русском или английском","Term, material or author in English or Russian");
$("#q").setAttribute("aria-label",$("#q").placeholder);
$("#clear").textContent=say("Сбросить","Reset");
$("#prev").textContent=say("← Назад","← Previous");$("#next").textContent=say("Далее →","Next →");
const external=a=>{a.rel="noopener noreferrer";if(platform!=="mac")a.target="_blank";return a};
const outside=external($("#outside"));outside.textContent=say("Искать запрос в Google Академии ↗","Search this query in Google Scholar ↗");
function clearFilters(){
 for(const el of document.querySelectorAll("select,#q"))el.value="";
}
for(const pair of [["Осетровый клей","Sturgeon glue"],["Левкас","Gesso"],["Дублирование","Lining"],["Темпера","Tempera"],["Лак","Varnish"],["Кракелюр","Craquelure"]]){
 const el=node("button",say(...pair));el.onclick=()=>{clearFilters();$("#q").value=el.textContent;search()};$(".suggestions").append(el);
}
const guides=[
["Описание сохранности по слоям","Обследование • основа • грунт • живопись • покрытие",
`Состояние произведения фиксируют на определённую дату и до конкретного этапа вмешательства. Начните с условий осмотра. Отметьте, доступны ли оборот и кромки, закрывает ли рама часть изображения, какие виды освещения использованы. Запись «осмотр ограничен фальцем рамы» объясняет пределы наблюдения и позволяет вернуться к недоступным участкам после изменения условий.

Для каждого дефекта полезно последовательно ответить на четыре вопроса. Где находится участок, какой слой затронут, что именно видно и какова протяжённость явления? Единичное повреждение удобно привязать к двум краям, группу — к участку изображения с отсылкой к картограмме. Уточните, ведётся ли отсчёт по лицевой стороне или по обороту. Стороны на зеркально ориентированных фотографиях легко перепутать.

При осмотре холста опишите плоскость полотна, натяжение, характер переплетения и повреждения нитей в доступных местах. На жёсткой основе отдельно фиксируют устройство щита, стыки, следы креплений, трещины и коробление. В зоне утраты двигайтесь от видимой поверхности к обнажённому слою. Если дно утраты закрыто загрязнением или поздним восполнением, пределы наблюдения указывают прямо.

Для красочного слоя разделите признаки фактуры и нарушения сохранности. Высокий гребень мазка может быть частью живописной техники. О степени его сохранности судят по форме вершины, непрерывности краски и другим доступным признакам. У покрытия опишите прозрачность, блеск и равномерность. Причины обнаруженных изменений приводят отдельно со ссылкой на основание.

Формулировка для заполнения по результатам осмотра — «На [участке] в пределах [слоя] наблюдается [признак]. Границы [характер границ]. Размеры [измерение]. См. [снимок или схему]». Заполните только подтверждённые части.`, "N10/7 "],
["Прорыв холста и обоснование стыкового соединения","Разрыв • кромки • нити основы и утка • стыковка",
`До описания способа соединения уточните геометрию разрыва. Отметьте направление относительно основы и утка, число ответвлений, положение краёв в плоскости и по высоте. Длину линии повреждения и габариты охватывающего её участка фиксируют раздельно. Для разрыва сложной формы особенно полезна схема с привязкой к общему виду.

Оборот позволяет оценить состояние нитей и наличие прежних укреплений. На лицевой стороне осматривают прилегающие участки грунта и красочного слоя. Сопоставьте зоны, где сохранились оба конца разорванной нити, с местами утраты ткани. Утрата фрагмента холста меняет задачу вмешательства. Поэтому в программе следует разделить соединение сохранившихся нитей и восполнение отсутствующего участка.

Стыковое соединение предполагает работу с концами разорванных нитей. Обоснование метода должно объяснять, какие особенности конкретного прорыва позволяют рассматривать такой вариант, какое изменение ожидается и какие ограничения создают деформации, локальная жёсткость и состояние прилегающей живописи. Материал соединения выбирают по результатам согласованных проб. В паспорт переносят фактически применённый состав по рабочей записи.

При оценке результата проверьте непрерывность рисунка переплетения, рельеф стыка в скользящем свете и состояние прилегающей живописи. Если оценка проведена до окончательной натяжки, укажите это условие. Наблюдения после изменения натяжения относятся к другому моменту и требуют своей даты.`, "The Thread-by-Thread"],
["Разграничение поверхностных загрязнений и изменений лака","Поверхность • прозрачность • расчистка • пробные участки",
`Снижение читаемости изображения может сопровождать несколько процессов одновременно. На покрытии могут лежать поверхностные наслоения, сама плёнка может утратить прозрачность, а цвет видимого участка может зависеть от поздних красочных нанесений. Начальное описание должно сохранять эти варианты до появления достаточных оснований для вывода.

Сопоставьте доступные наблюдения в рассеянном и скользящем свете. Запишите распределение матовых и блестящих участков, положение частиц относительно углублений фактуры, наличие резких границ и связь с краями рамы. Если имеются снимки люминесценции, укажите условия съёмки и наблюдаемый рисунок. Для определения материала нужны дополнительные основания.

При документировании проб разграничьте поставленные задачи. Удаление поверхностных загрязнений, уменьшение толщины покрытия и удаление поздних записей затрагивают разные уровни структуры. Для каждой согласованной пробы нужны обозначение на схеме, исходное состояние, фактическое воздействие, результат после стабилизации внешнего вида и замеченные нежелательные изменения. Участки с отличающейся фактурой или историей вмешательств оценивают отдельно.

В итоговой записи укажите границы обработанной зоны и сохранённые особенности. Если природа помутнения осталась неясной, это самостоятельный результат наблюдения. Изменение насыщенности цвета после пробы само по себе не доказывает удаление конкретного вещества.`, "N10/1 "],
["Документирование раскрытия темперной живописи","Икона • левкас • паволока • поновление • запись",
`При работе с многослойным памятником привяжите каждое наблюдение к конкретному участку. Выделите основу, доступные участки паволоки и левкаса, красочные нанесения, покрытия и поздние вмешательства. Последовательность слоёв в одной точке может отличаться от соседней. Для сравнения удобно присваивать пробным участкам постоянные номера и сохранять их на всех последующих схемах.

Разделите описание видимого слоя и вывод о его происхождении. Если под верхней краской виден фрагмент более раннего изображения, зафиксируйте характер границы и его положение. Для атрибуции слоя как авторского приведите основания. Особенно тщательно отмечают надписи, следы изменения рисунка и участки совпадения контуров разновременных изображений.

В программе раскрытия укажите, какие вопросы должны разрешить исследования и где требуется дополнительное согласование. В журнале отметьте установленную последовательность слоёв, степень сохранности нижнего изображения и границы фактически проведённой работы. Оставленные участки поздней живописи описывают с указанием оснований решения, когда они документированы.

Для итоговой сверки сопоставьте общий вид, детали, картограммы и записи по каждому номеру участка. Отдельно укажите зоны, на которых работы остановлены или не проводились. Состояние открытой живописи и предположения о закрытых фрагментах должны оставаться различимыми.`, "Реставрация и научно-исследовательская документация"],
["Сопоставление программы, журнала и результата","Паспорт • обоснование • выполненные операции • контроль",
`Начните с пары «наблюдение и цель». Для каждого мероприятия найдите описание признака, вызвавшего необходимость его рассмотрения. Укажите ожидаемое изменение и способ, которым его можно оценить. Например, при локальной деформации полезно сопоставить форму и границы участка на снимках, выполненных с одинаковым направлением света.

В программе сохраняют намерение и условия принятия решения. В журнале приводят действия, для которых есть запись, и отдельно фиксируют результат проб. Удачная проба на ограниченном участке подтверждает только объём этой пробы. Для распространения решения на другой участок требуется собственная запись.

Если способ вмешательства изменился, сопоставьте первоначальное предложение, выявленные обстоятельства, решение и фактическую операцию. Дату согласования и реквизиты протокола указывают по документу. Отсутствие найденного протокола оставляет вопрос открытым.

В результатах опишите наблюдаемое состояние на дату контрольного осмотра. Если во время работ возникла повторная деформация, найдите последующую запись о её состоянии. При отсутствии такой записи корректно оставить вопрос для уточнения. В конце проверьте, можно ли проследить каждое утверждение о результате до записи, фотографии, схемы или протокола.`, "N10/6 "]
];

const dictionary=lexicon.map(([title,en,alt,detail])=>({title,en,alt,detail,name:normalize(title+" "+en+" "+alt),search:normalize([title,en,alt,detail].join(" ")),subjects:[]}));
const readingList=guides.map(([title,tags,detail,ref])=>({title,detail,name:normalize(title),search:normalize([title,tags,detail].join(" ")),url:records.find(r=>r.title.startsWith(ref)).url,subjects:[]}));
let modeKey="publications",onlineRecord=null;
const saved=new Map(),searchable=new Map(),keyOf=r=>r.url+"|"+r.title;
const dbPromise=new Promise((resolve,reject)=>{
 const req=indexedDB.open("studio-reference-texts",1);
 req.onupgradeneeded=()=>req.result.createObjectStore("articles");
 req.onsuccess=()=>resolve(req.result);
 req.onerror=()=>reject(req.error);
});
async function storeText(key,value){
 const db=await dbPromise;
 await new Promise((ok,fail)=>{
  const tx=db.transaction("articles","readwrite"),s=tx.objectStore("articles");
  if(value)s.put(value,key);else s.delete(key);
  tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);
 });
 if(value)saved.set(key,value);else saved.delete(key);searchable.delete(key);
}
dbPromise.then(db=>{
 const req=db.transaction("articles").objectStore("articles").openCursor();
 req.onsuccess=()=>{const c=req.result;if(c){saved.set(c.key,c.value);c.continue()}else search()};
}).catch(()=>{$("#msg").textContent=say("Хранилище недоступно.","Storage unavailable.")});
const modal=$("#reader");
$("#dismiss").onclick=()=>modal.close();
function openText(r,initial=null){
 const key=keyOf(r),body=$("#reading"),current=saved.get(key);
 $("#readTitle").textContent=r.title;body.replaceChildren();
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 const bar=node("div","","row"),msg=node("p","","sub");
 if(current&&initial===null){
  const edit=node("button",say("Изменить","Edit"),"btn small"),remove=node("button",say("Удалить копию","Remove copy"),"btn small");
  edit.onclick=()=>openText(r,current);
  remove.onclick=()=>{remove.textContent=say("Подтвердить удаление","Confirm removal");remove.onclick=async()=>{try{await storeText(key,"");modal.close();search()}catch{msg.textContent=say("Не удалено","Removal failed")}}};
  bar.append(edit,remove);body.append(bar,msg,node("pre",current));return;
 }
 const input=node("textarea","");input.value=initial||"";input.placeholder=say("Вставьте текст для личного чтения","Paste text for personal reading");
 const save=node("button",say("Сохранить на устройстве","Save on device"),"btn primary");
 save.onclick=async()=>{
  const text=input.value.trim();
  if(!text||text.length>3000000){msg.textContent=say("Введите текст до 3 млн знаков.","Enter up to 3 million characters.");return}
  save.disabled=true;
  try{await storeText(key,text);search();if(modal.open&&body.contains(input))openText(r)}
  catch{msg.textContent=say("Не сохранено. Проверьте доступ к локальному хранилищу.","Local storage unavailable.")}
  finally{save.disabled=false}
 };
 if(platform!=="mac"){
  const file=node("input","");file.type="file";file.accept=".txt,.html,.htm";
  file.onchange=async()=>{
   try{
    const f=file.files[0];if(!f)return;if(f.size>10000000)throw Error();
    let text=await f.text();
    if(/\.html?$/i.test(f.name)){
     const template=document.createElement("template");template.innerHTML=text;
     const root=template.content.querySelector("article,main")||template.content;
     root.querySelectorAll("script,style,iframe,nav,footer,noscript").forEach(n=>n.remove());
     root.querySelectorAll("p,li,h1,h2,h3,br").forEach(n=>n.after("\n"));
     text=root.textContent;
    }
    input.value=text.trim();
   }catch{msg.textContent=say("Нужен TXT или HTML до 10 МБ.","Choose TXT or HTML up to 10 MB.")}
  };
  bar.append(file);
 }
 bar.append(save);body.append(input,bar,msg);input.focus();
}
window.receiveReading=text=>{if(onlineRecord&&typeof text==="string")openText(onlineRecord,text)};
for(const [id,ru,en] of [["publications","Каталог","Catalogue"],["words","Словарь","Dictionary"],["guides","Методики","Guides"],["shelf","Мои тексты","My texts"]]){
 const button=$("#"+id);button.textContent=say(ru,en);
 button.onclick=()=>{
  modeKey=id;clearFilters();
  for(const tab of document.querySelectorAll("#modes button"))tab.classList.toggle("active",tab===button);
  $(".tools").hidden=$(".suggestions").hidden=id==="words"||id==="guides";
  $("#q").placeholder=id==="words"?say("Термин или формулировка","Search Russian terms or English equivalents"):say("Название, автор, ключевые слова","Title, author, keywords");
  search();$("#q").focus();
 };
}

let page=0,results=[];
const perPage=16;
function savedIndex(r){const k=keyOf(r);if(!searchable.has(k))searchable.set(k,normalize(saved.get(k)));return searchable.get(k)}
function search(){
 page=0;
 const query=$("#q").value.trim(),full=normalize(query),terms=full?full.split(" ").map(variants):[];
 const [lang,kind,topic,pub]=["#lang","#kind","#topic","#publisher"].map(k=>$(k).value);
 outside.hidden=!full||modeKey!=="publications";
 if(full)outside.href="https://scholar.google.com/scholar?q="+encodeURIComponent(query+" "+say("реставрация живописи","painting conservation"));
 else outside.removeAttribute("href");
 results=[];
 const list=modeKey==="guides"?readingList:modeKey==="words"?dictionary:modeKey==="shelf"?records.filter(r=>saved.has(keyOf(r))):records;
 for(const r of list){
  if(lang&&r.lang!==lang||kind&&r.type!==kind||pub&&r.publisher!==pub||topic&&!r.subjects.includes(topic))continue;
  const match=(s,w)=>w.length<4?(" "+s+" ").includes(" "+w+" "):s.includes(w);
  if(!terms.every(set=>set.some(w=>match(r.search,w)||modeKey==="shelf"&&match(savedIndex(r),w))))continue;
  let rank=(r.detail?3:0)+(full&&r.name.includes(full)?30:0)+(r.type==="article"?1:0);
  for(const set of terms)if(set.some(w=>match(r.name,w)))rank+=5;
  results.push({r,rank});
 }
 results.sort((a,b)=>b.rank-a.rank);
 renderPage();
}
function renderPage(){
 $("#clip").hidden=true;$("#msg").textContent="";
 const out=$("#results");out.replaceChildren();
 $("#count").textContent=say("Найдено ","Matches ")+results.length+" / "+(modeKey==="guides"?readingList.length:modeKey==="words"?dictionary.length:modeKey==="shelf"?saved.size:records.length);
 if(!results.length)out.append(node("p",modeKey==="shelf"&&!saved.size?say("В каталоге нажмите «Добавить текст».","Choose Add text in the catalogue."):say("Снимите часть фильтров или введите основу слова.","Try fewer filters or part of a word.")));
 for(const {r} of results.slice(page*perPage,(page+1)*perPage)){
  if(modeKey==="guides"){
   const entry=node("article","","lex"),read=node("button",say("Читать","Read"),"btn primary small");
   read.onclick=()=>{
    $("#readTitle").textContent=r.title;
    const link=external(node("a",say("Дополнительная литература","Further reading"),"btn secondary"));link.href=r.url;
    $("#reading").replaceChildren(node("pre",r.detail),link);modal.showModal();modal.scrollTop=0;
   };
   entry.append(node("h2",r.title),node("p",r.detail.split(". ")[0]+"."),read);out.append(entry);continue;
  }
  if(modeKey==="words"){
   const entry=node("article","","lex");
   entry.append(node("span",r.en,"sub"),node("h2",r.title),node("p",r.alt.split("|").join(" · "),"alt"),node("p",r.detail));
   out.append(entry);continue;
  }
  const card=node("article",""),head=node("div","","row");
  head.append(node("span",r.lang.toUpperCase()+" · "+types[r.type],"tag"),node("span",r.source,"sub"));
  card.append(head,node("h2",r.title));
  if(r.author)card.append(node("p",r.author,"sub"));
  if(r.detail)card.append(node("p",r.detail));
  const links=node("div","","row");
  const label=r.type==="volume"?say("Открыть сборник","Open volume"):r.type==="index"?say("К указателю","Open index"):say("К источнику","Open source");
  const a=external(node("a",label+" ↗","btn small primary"));a.href=r.url;
  const copy=node("button",say("Копировать ссылку","Copy reference"),"btn small");
  copy.onclick=async()=>{
   const value=[r.author,r.title,r.source,r.url].filter(Boolean).join("\n");
   try{await navigator.clipboard.writeText(value);copy.textContent=say("Скопировано","Copied")}
   catch{const box=$("#clip");box.hidden=false;box.value=value;box.focus();box.select();$("#msg").textContent=say("Скопируйте выделенную запись вручную.","Copy the selected reference manually.")}
  };
  if(r.type!=="note"){
   const read=node("button",saved.has(keyOf(r))?say("Читать","Read"):say("Добавить текст","Add text"),"btn small");
   read.onclick=()=>openText(r);
   links.append(read);
   if(platform==="mac"&&["article","material","poster"].includes(r.type)){
    const online=node("a",say("Читать онлайн","Read online"),"btn small primary");
    online.href=r.url+"#studio-read";
    online.addEventListener("click",()=>{onlineRecord=r});
    links.prepend(online);
   }
  }
  links.append(a,copy);card.append(links);out.append(card);
 }
 $("#prev").disabled=!page;$("#next").disabled=(page+1)*perPage>=results.length;
 $("#page").textContent=results.length?(page+1)+" / "+Math.ceil(results.length/perPage):"";
}
for(const id of ["prev","next"])$("#"+id).onclick=()=>{page+=id==="prev"?-1:1;renderPage();$("#count").scrollIntoView()};
$("#clear").onclick=()=>{clearFilters();search();$("#q").focus()};
$("#q").oninput=search;for(const el of document.querySelectorAll("select"))el.onchange=search;
search();
