"use strict";
addEventListener("hashchange",()=>location.reload());
const [language,mode,platform]=location.hash.slice(1).split("/");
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
$("#tip").textContent=say("Поиск по названиям, авторам, ключевым словам и заметкам работает без сети. Ссылки открывают сайт издателя. Доступность полных текстов зависит от источника.","Search titles, authors, keywords and notes offline. Links open publisher sites. Full text availability varies.");
$("#prev").textContent=say("← Назад","← Previous");$("#next").textContent=say("Далее →","Next →");
const external=a=>{a.rel="noopener noreferrer";if(platform!=="mac")a.target="_blank";return a};
const outside=external($("#outside"));outside.textContent=say("Искать запрос в Google Академии ↗","Search this query in Google Scholar ↗");
function clearFilters(){
 for(const el of document.querySelectorAll("select,#q"))el.value="";
}
for(const pair of [["Осетровый клей","Sturgeon glue"],["Левкас","Gesso"],["Дублирование","Lining"],["Темпера","Tempera"],["Лак","Varnish"],["Кракелюр","Craquelure"]]){
 const el=node("button",say(...pair));el.onclick=()=>{clearFilters();$("#q").value=el.textContent;search()};$(".suggestions").append(el);
}
let page=0,results=[];
const perPage=16;
function search(){
 page=0;
 const query=$("#q").value.trim(),full=normalize(query),terms=full?full.split(" ").map(variants):[];
 const [lang,kind,topic,pub]=["#lang","#kind","#topic","#publisher"].map(k=>$(k).value);
 outside.hidden=!full;
 if(full)outside.href="https://scholar.google.com/scholar?q="+encodeURIComponent(query+" "+say("реставрация живописи","painting conservation"));
 else outside.removeAttribute("href");
 results=[];
 for(const r of records){
  if(lang&&r.lang!==lang||kind&&r.type!==kind||pub&&r.publisher!==pub||topic&&!r.subjects.includes(topic))continue;
  const match=(s,w)=>w.length<4?(" "+s+" ").includes(" "+w+" "):s.includes(w);
  if(!terms.every(set=>set.some(w=>match(r.search,w))))continue;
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
 $("#count").textContent=say("Найдено ","Matches ")+results.length+" / "+records.length;
 if(!results.length)out.append(node("p",say("Снимите часть фильтров или введите основу слова.","Try fewer filters or part of a word.")));
 for(const {r} of results.slice(page*perPage,(page+1)*perPage)){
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
  links.append(a,copy);card.append(links);out.append(card);
 }
 $("#prev").disabled=!page;$("#next").disabled=(page+1)*perPage>=results.length;
 $("#page").textContent=results.length?(page+1)+" / "+Math.ceil(results.length/perPage):"";
}
for(const id of ["prev","next"])$("#"+id).onclick=()=>{page+=id==="prev"?-1:1;renderPage();$("#count").scrollIntoView()};
$("#clear").onclick=()=>{clearFilters();search();$("#q").focus()};
$("#q").oninput=search;for(const el of document.querySelectorAll("select"))el.onchange=search;
search();
