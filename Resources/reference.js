"use strict";
addEventListener("hashchange",()=>location.reload());
const [language,mode,platform,section,focusCard,reviewPage]= (window.studioReferenceSettings || location.hash.slice(1)).split("/");
const platformName=platform||"web";
const $=q=>document.querySelector(q);
document.documentElement.lang=say("ru","en");
document.documentElement.dataset.theme=["dark","light"].includes(mode)?mode:"system";
const topics=[
 ["Химия материалов","Materials chemistry",/хими|оксид|кислот|растворител|спирт|пигмент|полимер|гидролиз|окислен|хроматограф|chemistry|oxide|acid|solvent|alcohol|pigment|polymer|hydrolysis|oxidation|chromatograph/],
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
const mediaTypes=[
 ["oil","Станковая масляная живопись","Oil painting"],
 ["tempera","Станковая темперная живопись и икона","Tempera and icons"],
 ["mural","Монументальная и настенная живопись","Mural painting"],
 ["metal","Металл и металлические основы","Metal and metal supports"],
 ["paper","Бумага, графика и документы","Paper, prints and documents"],
 ["wood","Дерево и деревянная скульптура","Wood and wooden sculpture"],
 ["stone","Камень и штукатурка","Stone and plaster"],
 ["sculpture","Скульптура","Sculpture"],
 ["textile","Текстиль и тканые основы","Textiles"],
 ["ceramic","Керамика и стекло","Ceramics and glass"],
 ["photo","Фотоматериалы","Photographic materials"],
 ["leather","Кожа и пергамент","Leather and parchment"],
 ["architecture","Архитектура и исторические сооружения","Architecture and historic structures"],
 ["general","Общие вопросы и материалы","General conservation"],
 ["bone","Кость, рог и перламутр","Bone, horn and mother-of-pearl"],
 ["lacquer","Лаки и лаковые изделия","Lacquerware"],
 ["furniture","Мебель и предметы интерьера","Furniture and interiors"],
 ["book","Книги и переплёты","Books and bindings"],
 ["graphics","Графика и печатные произведения","Works on paper and prints"],
 ["archaeology","Археологические предметы","Archaeological objects"],
 ["ivory","Слоновая кость и резные материалы","Ivory and carved materials"],
 ["mixed","Смешанные материалы","Mixed-media objects"]
];
const mediaInfer=[
 ["oil",/маслян|масл\\s|oil paint|oil painting|станковой масляной/],
 ["tempera",/темпер|икон|левкас|паволок|tempera|icon/],
 ["mural",/настенн|монументаль|роспис|mural|wall painting/],
 ["metal",/металл|медн|бронз|желез|metal|copper|bronze/],
 ["paper",/бумаг|(?:^|[^а-яё])график|(?:^|[^а-яё])документ(?:ы|ов|ам|ах|а|у|ом)?(?:$|[^а-яё])|\bpaper\b|\bprint|manuscript/],
 ["wood",/дерев|доск|wood|panel painting/],
 ["stone",/камн|штукатур|stone|plaster/],
 ["sculpture",/скульптур|sculpture/],
 ["textile",/ткан|холст|текстил|canvas|textile/],
 ["ceramic",/керамик|стекл|ceramic|glass/],
 ["photo",/фотограф|photograph|negative|film/],
 ["leather",/пергамент|кож|parchment|leather/],
 ["architecture",/архитектур|(?:^|[^а-яё])здани|сооружен|architecture|building/],
 ["bone",/кость|костян|рог|перламутр|слоновая кость|bone|horn|mother.of.pearl|ivory/],
 ["lacquer",/лак[а-я ]{0,10}издел|лаков|восточн.*лак|lacquer/],
 ["furniture",/мебел|предмет.*интерьер|furniture/],
 ["book",/книг|переплет|переплёт|рукопис|book|binding|manuscript/],
 ["graphics",/график|эстамп|гравюр|литограф|print|engraving|graphic/],
 ["archaeology",/археолог|раскоп|archaeolog/],
 ["ivory",/слоновая кость|резн.*кость|ivory/],
 ["mixed",/смешанн.*материал|композит|mixed.media|composite/ ]
];
const groups=[
 "растворит solvent","хими chemistr","окислен oxidation","свинц lead","белил white","цинк zinc","кальци calcium","углерод carbon","гидролиз hydrolysis","желез iron","кислот acid","гипс gypsum","киновар vermilion cinnabar","хроматограф chromatograph","спирт alcohol","пчелин beeswax","смол resin","желатин gelatin","малахит malachite","азурит azurite","белк protein","казеин casein","ацетон acetone","полимер polymer","крахмал starch","целлюлоз cellulose","ультрамарин ultramarine","охра ochre",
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
const types={note:say("Локальная заметка","Offline note"),article:say("Публикация","Publication"),volume:say("В сборнике","In a volume"),index:say("В указателе","Index entry"),material:say("Материал","Material"),poster:say("Постер","Poster"),book:say("Книга / учебник","Book / textbook")};
const records=[...deskCards.map(([title,tags,text,key])=>["ru",title,"",deskRefs[key][0],deskRefs[key][1],"note",text,tags]),...catalog].map(([lang,title,author,source,url,type,body="",tags=""])=>{
 const note=notes.find(n=>title.toLowerCase().startsWith(n[0])||title.toLowerCase().includes("и "+n[0])&&n[0].startsWith("научно"));
 const detail=body||(note?say(note[1],note[2]):"");
 const name=normalize(title),publisher=source.split(" · ")[0],content=normalize([name,detail,tags].join(" "));
 const explicit=String(tags).split(/[,; ]+/).filter(Boolean);
 const medium=explicit.filter(x=>mediaTypes.some(m=>m[0]===x));
 for(const [key,rx] of mediaInfer)if(rx.test(content)&&!medium.includes(key))medium.push(key);
 if(!medium.length)medium.push("general");
 return {lang,title,author,source,url,type,detail,name,publisher,search:normalize([content,source,author].join(" ")),subjects:topics.flatMap((t,i)=>t[2].test(content)?[String(i)]:[]),medium};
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
options("#medium",say("Все виды памятников","All object types"),mediaTypes.map(([key,ru,en])=>[key,say(ru,en)]));
options("#publisher",say("Все источники","All sources"),[...new Set(records.map(r=>r.publisher))].sort().map(v=>[v,v]));
document.title=$("h1").textContent=say("Научная библиотека","Research library");
$("#close").textContent=say("Закрыть","Close");$("#close").hidden=platform==="mac"||platformName.startsWith("embedded");$("#close").onclick=()=>window.close();
$("#q").placeholder=say("Термин, материал или автор на русском или английском","Term, material or author in English or Russian");
$("#q").setAttribute("aria-label",$("#q").placeholder);
$("#clear").textContent=say("Сбросить","Reset");
$("#prev").textContent=say("← Назад","← Previous");$("#next").textContent=say("Далее →","Next →");
const external=a=>{a.rel="noopener noreferrer";if(platform!=="mac"||platformName.startsWith("embedded"))a.target="_blank";return a};
// Keep material filters synchronized with the actual reference taxonomy.
if(window.studioMaterials?.records){
 const select=$("#materialType"),groups=[...new Set(window.studioMaterials.records.map(r=>r.group))].sort((a,b)=>a.localeCompare(b,"ru"));
 select.replaceChildren(new Option(say("Все группы материалов","All material groups"),""),...groups.map(g=>new Option(g,g)));
}
const outside=external($("#outside"));outside.textContent=say("Искать запрос в Google Академии ↗","Search this query in Google Scholar ↗");
function clearFilters(){
 for(const el of document.querySelectorAll("#catalogTools select,#q,#materialTools select,#researchTools select,#treatmentTools select"))el.value=el.id==="materialSort"?"chronology":"";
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
if(section==="library")$("#pdfScope").value="desk";
try{if(localStorage.getItem("studio.pdf.layout")==="all")$("#pdfScope").value="all"}catch{}
let modeKey=section==="treatments"?"treatments":section==="materials"?"materials":section==="methods"?"research":section==="library"?"pdfs":"publications";
const customs=new Map(),saved=new Map(),searchable=new Map(),keyOf=r=>r.personal||r.url+"|"+r.title;
const dbPromise=window.StudioResearchStore.pdfDatabase();
async function storeText(key,value){
 const db=await dbPromise;
 await new Promise((ok,fail)=>{
  const tx=db.transaction("articles","readwrite"),s=tx.objectStore("articles");
  if(value)s.put(value,key);else s.delete(key);
  tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);
 });
 if(value)saved.set(key,value);else {saved.delete(key);customs.delete(key)};searchable.delete(key);
}
const shelfReady=dbPromise.then(db=>new Promise((resolve,reject)=>{
 const req=db.transaction("articles").objectStore("articles").openCursor();
 req.onsuccess=()=>{const c=req.result;if(c){restoreCopy(c.key,c.value);c.continue()}else {refreshSources();search();resolve(true)}};
 req.onerror=()=>reject(req.error);
})).catch(()=>{$("#msg").textContent=say("Хранилище недоступно.","Storage unavailable.")});
function allPapers(){return [...customs.values(),...records]}
function refreshSources(){
 const picker=$("#publisher"),old=picker.value;
 picker.length=1;
 for(const v of [...new Set(allPapers().map(r=>r.publisher))].sort())picker.add(new Option(v,v));
 picker.value=old;
}
function restoreCopy(key,text){
 if(key.startsWith("paper:")){
  try{
   const [lang,title,author,source,url,tags]=JSON.parse(key.slice(6));
   if(!/^https?:\/\//i.test(url)||![lang,title,author,source,url,tags,text].every(v=>typeof v==="string"))return;
   customs.set(key,{lang,title,author,source,url,type:"article",personal:key,publisher:source.split(" · ")[0],name:normalize(title),search:normalize([title,author,source,url,tags].join(" ")),detail:tags,subjects:[],medium:["general"]});
  }catch{return}
 }
 saved.set(key,text);
}
const modal=$("#reader");
$("#dismiss").onclick=()=>modal.close();
function openText(r,initial=null){
 const key=keyOf(r),body=$("#reading"),current=saved.get(key);
 $("#readTitle").textContent=r.title;body.replaceChildren();
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 const bar=node("div","","row"),msg=node("p","","sub");
 if(current&&initial===null){
  if(/^https:\/\/(ru|en)\.wiki(pedia|books)\.org\//.test(r.url)){
   const history=current.split("\n")[0].replace(/^.*?https:/,"https:");
   if(/^https:\/\/(ru|en)\.wiki(pedia|books)\.org\/w\/index.php\?curid=\d+&action=history$/.test(history)){
    const a=external(node("a",say("Авторы и история правок ↗","Authors and revisions ↗"),"btn small"));a.href=history;bar.append(a);
   }
  }
  const edit=node("button",say("Изменить","Edit"),"btn small"),remove=node("button",say("Удалить копию","Remove copy"),"btn small");
  edit.onclick=()=>openText(r,current);
  remove.onclick=()=>{remove.textContent=say("Подтвердить удаление","Confirm removal");remove.onclick=async()=>{try{await storeText(key,"");modal.close();search()}catch{msg.textContent=say("Не удалено","Removal failed")}}};
  bar.append(edit,remove);body.append(bar,msg,node("p",[r.author,r.source,r.url].join(" · "),"sub"),node("pre",current));return;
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

for(const [id,ru,en] of [["publications","Каталог","Catalogue"],["micro","Микрохимия","Spot tests"],["research","Методы научных исследований","Research methods"],["treatments","Методики реставрации и консервации","Conservation treatments"],["shelf","Мои тексты","My texts"],["pdfs","PDF-библиотека","PDF library"],["materials","Материалы и хронология","Materials & chronology"]]){
 const button=$("#"+id);button.textContent=say(ru,en);
 button.onclick=()=>{
  modeKey=id;if(parent!==window)parent.postMessage({kind:"reference-section",id},"*");clearFilters();$("#treatmentTools").hidden=id!=="treatments";
  for(const tab of document.querySelectorAll("#modes button"))tab.classList.toggle("active",tab===button);
  $("#personal").hidden=["micro","research","treatments","pdfs","materials"].includes(id);
  $("#catalogTools").hidden=$(".suggestions").hidden=$("#wikiTools").hidden=$("#pdfTools").hidden=$("#materialTools").hidden=$("#researchTools").hidden=["micro","research","treatments","pdfs","materials"].includes(id);
  $("#pdfTools").hidden=id!=="pdfs";$("#materialTools").hidden=id!=="materials";$("#researchTools").hidden=id!=="research";
  $("#q").placeholder=id==="micro"?"Реакция, компонент или материал":id==="treatments"?"Методика, повреждение, материал или автор":id==="research"?say("Название метода, материал, ограничения или источник","Method, material, limitation or source"):id==="pdfs"?say("Название, автор, источник, лицензия или текст PDF","Title, author, source, licence or PDF text"):id==="materials"?say("Пигмент, формула, метод анализа, грунт, волокно, порода дерева…","Pigment, formula, analysis method, ground, fibre, wood species…"):say("Название, автор, ключевые слова","Title, author, keywords");
  search();$("#q").focus();
 };
}
$("#openLibraryTitle").textContent=say("Загрузить открытую научную библиотеку","Download open scientific library");
const services=[["Europe PMC Open Access","https://europepmc.org/","connected"],["PMC Open Access subset","https://pmc.ncbi.nlm.nih.gov/tools/pmcaws/","catalog"],["DOAJ","https://doaj.org/","catalog"],["CORE","https://core.ac.uk/","catalog"],["OpenAlex","https://openalex.org/","catalog"]];
for(const [name,url,status] of services){const card=node("div","","open-source-card"),link=external(node("a",name+" ↗",""));link.href=url;card.append(link,node("small",status==="connected"?say("Подключён · лицензия проверяется","Connected · licence checked"):say("Внешний каталог · PDF не загружается","External catalogue · PDF download not connected")));$("#openSourceList").append(card)}
for(const c of window.StudioOpenLibrary.categories){const label=node("label",""),box=node("input","");box.type="checkbox";box.value=c.id;box.checked=true;label.append(box,node("span",language==="en"?c.en:c.ru));$("#openLibraryCategories").append(label)}
$("#methodGroup").replaceChildren(new Option(say("Все группы методов","All method groups"),""),...[
 ["composition",say("Определение состава","Composition analysis")],["structure",say("Структура и стратиграфия","Structure and stratigraphy")],["condition",say("Диагностика состояния","Condition diagnostics")],["monitoring",say("Мониторинг и контроль","Monitoring and control")]
].map(([value,label])=>new Option(label,value)));
for(const button of document.querySelectorAll("#modes button"))if(button.id===modeKey)button.classList.add("active");
$("#researchTools").hidden=modeKey!=="research";$("#materialTools").hidden=modeKey!=="materials";$("#pdfTools").hidden=modeKey!=="pdfs";
$("#catalogTools").hidden=$(".suggestions").hidden=$("#wikiTools").hidden=["micro","research","treatments","pdfs","materials"].includes(modeKey);
$("#personal").hidden=["micro","research","treatments","pdfs","materials"].includes(modeKey);
$("#treatmentTools").hidden=modeKey!=="treatments";
if(modeKey==="treatments")$("#q").placeholder="Методика, повреждение, материал или автор";
if(modeKey==="research")$("#q").placeholder=say("Название метода, материал, ограничения или источник","Method, material, limitation or source");
if(modeKey==="materials")$("#q").placeholder=say("Пигмент, формула, метод анализа, грунт, волокно, порода дерева…","Pigment, formula, analysis method, ground, fibre, wood species…");
if(modeKey==="pdfs")$("#q").placeholder=say("Название, автор, источник, лицензия или текст PDF","Title, author, source, licence or PDF text");


// Local PDF shelf: separate IndexedDB object store, leaving the existing article shelf intact.
let nativeSequence=0;const nativePending=new Map();
window.nativeReply=(id,result)=>{const pending=nativePending.get(id);if(!pending)return;nativePending.delete(id);if(result?.ok)pending.resolve(result.value);else pending.reject(Error(result?.error||"Ошибка нативной операции"))};
function nativeRequest(action,payload={}){
 return new Promise((resolve,reject)=>{
  const handler=window.webkit?.messageHandlers?.restoration;
  if(!handler){reject(Error("Нативная индексация доступна в установленной версии macOS. В браузере откройте PDF и используйте OCR/экспорт текста."));return}
  const id="ref-"+(++nativeSequence)+"-"+Date.now();nativePending.set(id,{resolve,reject});
  try{handler.postMessage({id,action,payload})}catch(e){nativePending.delete(id);reject(e)}
 });
}
const pdfStoreReady=dbPromise.then(db=>new Promise((resolve,reject)=>{
 if(!db.objectStoreNames.contains("pdfs")){reject(Error("PDF store unavailable"));return}
 const tx=db.transaction("pdfs"),req=tx.objectStore("pdfs").count();
 req.onsuccess=()=>resolve(true);req.onerror=()=>reject(req.error);
}));
function pdfTx(mode,action){
 return dbPromise.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction("pdfs",mode),store=tx.objectStore("pdfs");
  let req;
  try{req=action(store)}catch(e){reject(e);return}
  tx.oncomplete=()=>resolve(restorePdfBlob(req?.result));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 }));
}
function restorePdfBlob(r){
 if(r?.pdfBuffer instanceof ArrayBuffer){r.blob=new Blob([r.pdfBuffer],{type:"application/pdf"});delete r.pdfBuffer}
 return r;
}
const pdfAll=()=>pdfTx("readonly",s=>s.getAll()).then(items=>items.filter(x=>x.id!=="pdf-ui-state").map(x=>window.StudioPdfLibrary.normalizeRecord(restorePdfBlob(x))));
async function pdfPut(record){
 try{return await pdfTx("readwrite",s=>s.put(record))}
 catch(error){
  if(!(record.blob instanceof Blob)||record.blob.size>48*1024*1024||error?.name==="QuotaExceededError")throw error;
  const {blob,...rest}=record;
  const pdfBuffer=await blob.arrayBuffer();
  return pdfTx("readwrite",s=>s.put({...rest,pdfBuffer}));
 }
}
const pdfDelete=id=>pdfTx("readwrite",s=>s.delete(id));
async function pdfHash(blob){
 try{
  const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
 }catch{return ""}
}
const pdfHumanSize=n=>n<1024*1024?(n/1024).toFixed(0)+" КБ":(n/1024/1024).toFixed(1).replace(".",",")+" МБ";
async function importPdfFile(file,meta={}){
 const invalid=window.StudioPdfLibrary.validateFile(file);if(invalid)throw Error(invalid);
 if(!(await file.slice(0,512).text()).includes("%PDF-"))throw Error("pdf");
 const hash=await pdfHash(file),all=await pdfAll(),existing=window.StudioPdfLibrary.findDuplicate(all,hash);
 const bundled=window.StudioPdfLibrary.findDuplicate(STUDIO_OPEN_PDF_CATALOG,hash);
 if(bundled&&!existing)throw Error("Этот PDF уже есть в комплекте.");
 if(existing){existing.blob=file;existing.status="available";existing.size=file.size;existing.filename=file.name;window.StudioPdfLibrary.mergeMetadata(existing,meta,file);await pdfPut(existing);return existing}
 const rec=window.StudioPdfLibrary.createRecord(file,meta,hash,Date.now(),Math.random().toString(36).slice(2,9));
 rec.provenance={method:"local-import",sha256:hash,source:meta.source||"",checkedAt:new Date().toISOString()};
 const origin=localCollection.byHash(hash);
 if(origin){Object.assign(rec,localCollection.asImported(origin));window.StudioPdfLibrary.mergeMetadata(rec,meta,file)}
 const domestic=STUDIO_DOMESTIC.find(x=>x.sha256===hash);
 if(domestic)Object.assign(rec,{...domestic,id:rec.id,sourceId:domestic.id,fullTextStatus:"downloaded"});
 await pdfPut(rec);return rec;
}
function pdfDownload(rec){
 if(!rec.blob)return;
 const url=URL.createObjectURL(rec.blob),a=node("a","");a.href=url;a.download=rec.filename||"restoration-reference.pdf";
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
let activePdfRecord=null,activePdfUrl="",activePdfHits=[],activePdfHit=0,activePdfUiState=null;
async function getPdfUiState(){const found=await pdfTx("readonly",s=>s.get("pdf-ui-state"));return found||{id:"pdf-ui-state",history:{},bookmarks:{}}}
async function setPdfUiState(state){await pdfPut(state)}
async function pdfRemember(rec,page,opened=false){
 const state=activePdfUiState||await getPdfUiState(),old=state.history[rec.id]||{readCount:0};
 state.history[rec.id]={lastReadAt:new Date().toISOString(),lastPage:Number(page)||1,readCount:(old.readCount||0)+(opened?1:0)};
 activePdfUiState=state;await setPdfUiState(state);
}
function showPdfPage(page,remember=true){
 if(!activePdfRecord)return;
 const n=Math.max(1,Math.min(activePdfRecord.pageCount||Infinity,Math.floor(Number(page)||1)));$("#pdfPage").value=String(n);
 if(!Reader.render(n)){const source=activePdfUrl;$("#pdfFrame").src=source+(source.includes("#")?"&":"#")+"page="+n;}
 if(remember)pdfRemember(activePdfRecord,n).catch(e=>{$("#pdfReadStatus").textContent=e.message});
}
async function pdfOpen(rec,initialPage){
 if(rec.managed){
  try{
   const bytes=Uint8Array.from(atob(await nativeRequest("libraryFile",{hash:rec.sha256})),x=>x.charCodeAt(0));
   if(!bytes.length)throw Error("Файл отсутствует");
   rec={...rec,blob:new Blob([bytes],{type:"application/pdf"})}
  }catch(e){$("#pdfStatus").textContent=e.message;return}
 }else if(rec.localOnly){
  try{await StudioLocal.ensure();rec.textPages=STUDIO_OPEN_PDF_CATALOG.find(x=>x.id===rec.id).textPages}
  catch(e){$("#pdfStatus").textContent=e.message}
 }
 activePdfRecord=rec;Reader.begin(rec);activePdfUiState=await getPdfUiState();
 const history=activePdfUiState.history[rec.id]||{};
 const localHistory=rec.lastReadAt?rec:null;
 const lastPage=initialPage||history.lastPage||localHistory?.lastPage||1;
 $("#pdfReadTitle").textContent=rec.title;
 $("#pdfReadMeta").textContent=[rec.author,rec.year,rec.publisher||rec.source,rec.category].filter(Boolean).join(" · ");
 $("#pdfReadStatus").textContent=history.lastReadAt?say("Продолжить с последнего просмотра · страница ","Continue from last session · page ")+history.lastPage:"";
 $("#pdfFind").value="";delete $("#pdfFind").dataset.last;$("#pdfTextHits").replaceChildren();activePdfHits=[];activePdfHit=0;
 if(activePdfUrl.startsWith("blob:"))URL.revokeObjectURL(activePdfUrl);
 activePdfUrl=rec.blob?URL.createObjectURL(rec.blob):new URL(rec.file,location.href).href;
 if(!$("#pdfViewer").open)$("#pdfViewer").showModal();showPdfPage(lastPage,false);
 await pdfRemember(rec,lastPage,true);renderPdfHits();
}
function renderPdfHits(){
 const box=$("#pdfTextHits");box.replaceChildren();
 const bookmarks=activePdfUiState?.bookmarks?.[activePdfRecord?.id]||[];
 if(bookmarks.length){box.append(node("strong",say("Закладки: ","Bookmarks: "),"sub"));for(const mark of bookmarks){const button=node("button",say("Стр. ","Page ")+mark.page,"pdf-hit");button.onclick=()=>showPdfPage(mark.page);box.append(button)}}
 if(!activePdfHits.length){if($("#pdfFind").value.trim())box.append(node("p",say("Совпадений в доступном текстовом индексе нет. Для личного PDF сначала выполните индексацию.","No match in the available text index. Index a personal PDF first."),"sub"));return}
 for(const [i,hit] of activePdfHits.entries()){const button=node("button",hit.page?say("Стр. ","Page ")+hit.page+" · "+hit.text:say("Совпадение в тексте статьи · ","Article text match · ")+hit.text,"pdf-hit");button.onclick=()=>{activePdfHit=i;if(hit.page)showPdfPage(hit.page)};box.append(button)}
}
function searchOpenPdf(){
 if(Reader.findText())return;
 if(!activePdfRecord)return;
 activePdfHits=window.StudioPdfLibrary.findTextHits(activePdfRecord.textPages,$("#pdfFind").value);if(!activePdfHits.length&&activePdfRecord.fullText)activePdfHits=window.StudioPdfLibrary.findTextHits([{page:0,text:activePdfRecord.fullText}],$("#pdfFind").value);activePdfHit=0;renderPdfHits();
 if(activePdfHits.length){const hit=activePdfHits[0];if(hit.page)showPdfPage(hit.page);$("#pdfReadStatus").textContent=say("Страниц с найденным текстом · ","Matches: ")+activePdfHits.length+(hit.page?" · "+say("страница ","page ")+hit.page:say(" · текст статьи Europe PMC; номер страницы не определён"," · Europe PMC article text; page number unavailable"))}
}
$("#pdfDismiss").onclick=()=>{$("#pdfViewer").close();$("#pdfFrame").removeAttribute("src");if(activePdfUrl.startsWith("blob:"))URL.revokeObjectURL(activePdfUrl);activePdfUrl="";activePdfRecord=null};
$("#pdfFindNext").onclick=()=>{if(Reader.findText())return;if(!activePdfHits.length){searchOpenPdf();return}activePdfHit=(activePdfHit+1)%activePdfHits.length;const hit=activePdfHits[activePdfHit];if(hit.page)showPdfPage(hit.page);$("#pdfReadStatus").textContent=say("Совпадение ","Match ")+(activePdfHit+1)+" / "+activePdfHits.length+(hit.page?" · "+say("страница ","page ")+hit.page:" · текст статьи")};
$("#pdfFind").oninput=()=>{activePdfHits=[];activePdfHit=0;$("#pdfTextHits").replaceChildren();$("#pdfReadStatus").textContent=""};
$("#pdfFind").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();searchOpenPdf()}};
$("#pdfPage").onchange=()=>showPdfPage($("#pdfPage").value);
$("#pdfBookmark").onclick=async()=>{if(!activePdfRecord)return;const page=Math.max(1,Number($("#pdfPage").value)||1),state=activePdfUiState||await getPdfUiState(),rows=state.bookmarks[activePdfRecord.id]||[];if(!rows.some(x=>x.page===page))rows.push({page,createdAt:new Date().toISOString()});state.bookmarks[activePdfRecord.id]=rows;activePdfUiState=state;await setPdfUiState(state);$("#pdfReadStatus").textContent=say("Закладка сохранена · страница ","Bookmark saved · page ")+page;renderPdfHits()};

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
function zipPack(entries){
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
 const central=zipJoin(centrals),local=zipJoin(locals),end=new Uint8Array(22),v=new DataView(end.buffer);
 v.setUint32(0,0x06054b50,true);v.setUint16(4,0,true);v.setUint16(6,0,true);
 v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);
 v.setUint32(12,central.length,true);v.setUint32(16,local.length,true);v.setUint16(20,0,true);
 return zipJoin([local,central,end]);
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
  const dataStart=localOffset+30+localName+localExtra,data=bytes.slice(dataStart,dataStart+size);
  if(data.length!==size||zipCrc32(data)!==crc)throw Error("zip-checksum");
  files.set(name,data);p+=46+nameLen+extraLen+commentLen;
 }
 return files;
}
async function pdfBackupDownload(items){
 const manifest={schema:"restoration-studio-pdf-library",version:1,exportedAt:new Date().toISOString(),
  note:"Complete local PDF library backup. Each stored PDF is included with metadata and SHA-256 checksum.",
  items:items.map(({blob,...x})=>x)};
 const entries=[{name:"manifest.json",data:new TextEncoder().encode(JSON.stringify(manifest,null,2))}];
 for(const item of items)if(item.blob){
  const bytes=new Uint8Array(await item.blob.arrayBuffer());
  entries.push({name:"pdfs/"+item.id+".pdf",data:bytes});
 }
 const bytes=zipPack(entries),blob=new Blob([bytes],{type:"application/zip"});
 const url=URL.createObjectURL(blob),a=node("a","");a.href=url;a.download="restoration-studio-pdf-library-backup.zip";
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function pdfBackupRestore(file){
 const files=zipUnpack(new Uint8Array(await file.arrayBuffer()));
 const manifestBytes=files.get("manifest.json");if(!manifestBytes)throw Error("manifest");
 const data=JSON.parse(new TextDecoder().decode(manifestBytes));
 if(data.schema!=="restoration-studio-pdf-library"||!Array.isArray(data.items))throw Error("manifest");
 let n=0;
 for(const item of data.items){
  if(!item||typeof item.id!=="string"||typeof item.title!=="string")continue;
  const payload=files.get("pdfs/"+item.id+".pdf");
  let blob=null,status="missing";
  if(payload){
   blob=new Blob([payload],{type:"application/pdf"});
   const hash=await pdfHash(blob);
   if(item.sha256&&hash!==item.sha256)throw Error("checksum");
   status="available";
  }
  await pdfPut({...item,blob,status});
  n++;
 }
 return n;
}
async function pdfManifestRestore(file){
 const data=JSON.parse(await file.text());
 if(data.schema!=="restoration-studio-pdf-library"||!Array.isArray(data.items))throw Error("manifest");
 let n=0;const existing=await pdfAll();
 for(const item of data.items){
  if(!item||typeof item.id!=="string"||typeof item.title!=="string"||typeof item.filename!=="string")continue;
  const found=existing.find(x=>x.id===item.id||item.sha256&&x.sha256===item.sha256);
  if(found)continue;
  await pdfPut({...item,blob:null,status:"missing"});n++;
 }
 return n;
}
async function pdfRestoreFile(file){
 if(file.name.toLowerCase().endsWith(".zip"))return pdfBackupRestore(file);
 return pdfManifestRestore(file);
}
async function indexPdfRecord(rec){
 const status=$("#pdfStatus");status.textContent=say("Откройте исходный PDF для извлечения текста…","Select the source PDF to extract text…");
 try{
  let result;
  if(!platformName.includes("mac")&&window.studioPdfText&&rec.blob){result=await window.studioPdfText(rec.blob)}
  else {result=await nativeRequest("indexPDF");if(!result)return;
   if(rec.sha256&&result.sha256&&result.sha256!==rec.sha256)throw Error("Выбран другой PDF. Выберите тот же файл, который сохранён в библиотеке.");
   if(!rec.sha256&&(result.name!==rec.filename||result.fileSize!==rec.size))throw Error("Имя или размер выбранного файла не совпадает с записью библиотеки.");
   if(!rec.sha256)rec.sha256=result.sha256;
  }
  rec.pageSource="pdf";rec.preview=result.preview||rec.preview;rec.textPages=result.pages;rec.indexedAt=new Date().toISOString();rec.indexedPageCount=result.indexedPages??result.pages.length;rec.pageCount=result.pageCount;rec.textBytes=result.textBytes;
  await pdfPut(rec);status.textContent=say("Индекс построен: ","Index built: ")+rec.indexedPageCount+" "+say("страниц с текстом","text pages")+" / "+result.pageCount+(result.ocrPages?" · OCR: "+result.ocrPages:"");renderPdfLibrary();
 }catch(e){status.textContent=e.message||say("Не удалось проиндексировать PDF.","Could not index PDF.")}
}
let pdfTextTarget=null;
$("#pdfTextFile").onchange=async()=>{
 const file=$("#pdfTextFile").files?.[0];if(!file||!pdfTextTarget)return;
 try{
  if(file.size>20*1024*1024)throw Error("TXT больше 20 МБ.");
  const text=await file.text();if(!text.trim())throw Error("В TXT нет текста.");
  const parts=text.split("\f");pdfTextTarget.pageSource="txt";pdfTextTarget.textPages=parts.map((value,i)=>({page:i+1,text:value})).filter(x=>x.text.trim());
  pdfTextTarget.indexedAt=new Date().toISOString();pdfTextTarget.indexedPageCount=pdfTextTarget.textPages.length;pdfTextTarget.pageCount=pdfTextTarget.textPages.length;
  await pdfPut(pdfTextTarget);$("#pdfStatus").textContent=say("Текстовый слой добавлен: ","Text layer imported: ")+pdfTextTarget.textPages.length;pdfTextTarget=null;$("#pdfTextFile").value="";renderPdfLibrary();
 }catch(e){$("#pdfStatus").textContent=e.message||say("Не удалось прочитать TXT.","Could not read TXT.")}
};
function appendScienceNotes(card,rec){
 if(!window.webkit?.messageHandlers?.restoration||!rec.sha256)return;
 if(rec.originalHash){
  const reveal=node("button","Показать оригинал · "+rec.originalFormat.toUpperCase(),"btn small");
  reveal.onclick=async()=>{
   try{await nativeRequest("revealSource",{hash:rec.originalHash,ext:rec.originalFormat})}
   catch(e){reveal.textContent=e.message}
  };
  card.append(reveal);
 }
 const box=node("details","","local-contents science-notes"),body=node("div","");
 box.append(node("summary","Научные фрагменты · требуют проверки"),body);
 box.ontoggle=async()=>{
  if(!box.open||body.childNodes.length)return;
  body.textContent="Загрузка…";
  try{
   const rows=JSON.parse(await nativeRequest("scienceNotes",{hash:rec.sha256}));
   if(!rows.length){body.textContent="Нет извлечённых фрагментов";return}
   const filter=node("select",""),list=node("div","");
   filter.append(new Option("Все категории · "+rows.length,""));
   for(const tag of new Set(rows.flatMap(r=>r.categories)))filter.append(new Option(tag,tag));
   filter.onchange=()=>{
    list.replaceChildren();
    for(const r of rows){
     if(filter.value&&!r.categories.includes(filter.value))continue;
     const go=node("button",r.locator,"btn small");
     go.onclick=()=>pdfOpen(rec,r.page);
     const context=node("details","");
     context.append(node("summary","Контекст и понятия"),node("p",r.concepts.join(" · ")),
       node("p",[r.context[0],r.text,r.context[1]].filter(Boolean).join(" ")));
     list.append(go,node("p",[...r.categories,r.period,r.ocr?"OCR · сверить с изображением":"",r.compare?"Проверить расхождение с "+r.compare:""].filter(Boolean).join(" · "),"pdf-meta"),node("p",r.text),context);
    }
   };
   body.replaceChildren(filter,list);filter.onchange();
  }catch(e){body.textContent=e.message}
 };
 card.append(box);
}
function pdfCard(rec,hit,state){
 const card=node("article","","pdf-card"),icon=node("div","PDF","pdf-icon"),status=node("span",rec.localOnly?say("На этом Mac","On this Mac"):rec.bundled?say("В комплекте","Bundled"):rec.blob?say("На устройстве","On device"):say("Файл отсутствует","File missing"),"tag");
 if($("#pdfView").value==="visual"&&(rec.bundled||rec.blob)){
  const cover=node("div","","pdf-cover");cover.append(icon);
  if(rec.preview&&(rec.bundled||/^data:image\/jpeg;base64,/.test(rec.preview))){
   const img=node("img","");img.alt="Первая страница PDF";img.loading="lazy";
   img.onerror=()=>cover.replaceChildren(icon);img.src=rec.preview;cover.replaceChildren(img);
  }
  cover.onclick=()=>pdfOpen(rec,hit?.page);card.append(cover);if(rec.verification)card.append(scienceBadge(rec));
 }
 card.append(status,node("h2",rec.title));
 if(rec.author)card.append(node("p",rec.author,"pdf-meta"));
 card.append(node("p",[rec.year||(rec.localOnly?"Год не установлен":""),rec.publisher||rec.source].filter(Boolean).join(" · "),"pdf-meta"));
 if(rec.category)card.append(node("span",rec.category,"tag"));
 if(rec.printedPages)card.append(node("p","Страницы издания · "+rec.printedPages,"pdf-meta"));
 if(rec.bundled)card.append(node("span",rec.pageCount+" стр. PDF · "+pdfHumanSize(rec.size)+(rec.ocr?" · OCR":""),"pdf-meta"));
 if(rec.note)card.append(node("p",rec.note,"local-info"));
 if(rec.license)card.append(node("p",rec.license,"pdf-license"));
 if(rec.licenseUrl&&/^https:\/\/creativecommons.org\//.test(rec.licenseUrl)){const a=external(node("a","Условия лицензии ↗","pdf-meta"));a.href=rec.licenseUrl;card.append(a)}
 appendContents(card,rec,hit);
 appendScienceNotes(card,rec);
 if(rec.sourceUrl){const a=external(node("a",say("Страница публикации ↗","Article page ↗"),"pdf-meta"));a.href=rec.sourceUrl;card.append(a)}
 if(rec.publisherPdfUrl&&rec.publisherPdfUrl!==rec.sourceUrl){const a=external(node("a",say("PDF издателя ↗","Publisher PDF ↗"),"pdf-meta"));a.href=rec.publisherPdfUrl;card.append(a)}
 if(rec.doi)card.append(node("span","DOI "+rec.doi,"pdf-meta"));
 if(hit?.where==="fulltext")card.append(node("p",hit.text,"sub"));
 if(hit?.where==="text")card.append(node("p",say("Найдено в тексте · стр. ","Found in text · page ")+hit.page+" — "+hit.text,"sub"));
 else if(hit?.where==="metadata")card.append(node("p",say("Совпадение в метаданных","Metadata match"),"sub"));
 if(!rec.bundled&&rec.indexedAt)card.append(node("p",say("Индекс: ","Index: ")+(rec.indexedPageCount||0)+" / "+(rec.pageCount||0)+" "+say("страниц","pages"),"sub"));
 const last=state.history?.[rec.id];if(last?.lastReadAt)card.append(node("p",say("Последнее чтение: ","Last read: ")+new Date(last.lastReadAt).toLocaleDateString(language==="en"?"en-GB":"ru-RU")+" · "+say("страница ","page ")+last.lastPage,"sub"));
 const row=node("div","","row"),open=node("button",say("Открыть","Open"),"btn primary small");open.disabled=!rec.bundled&&!rec.blob;open.onclick=()=>pdfOpen(rec,hit?.page);row.append(open);
 if(rec.bundled&&!rec.localOnly){const dl=external(node("a",say("Сохранить копию PDF","Download PDF"),"btn small"));dl.href=rec.file;dl.download=rec.filename;row.append(dl)}
 else if(rec.bundled){ /* local reading only */ }else if(rec.blob){const dl=node("button",say("Экспортировать PDF","Export PDF"),"btn small");dl.onclick=()=>pdfDownload(rec);row.append(dl);
  if(platformName.includes("mac")||window.studioPdfText){const index=node("button",rec.indexedAt?say("Обновить индекс","Rebuild index"):say("Индексировать текст","Index text"),"btn small");index.onclick=()=>indexPdfRecord(rec);row.append(index)}
  const importText=node("button",say("Загрузить TXT-слой","Import TXT layer"),"btn small");importText.onclick=()=>{pdfTextTarget=rec;$("#pdfTextFile").click()};row.append(importText);
 }else row.append(node("span",say("Для поиска по полному тексту добавьте исходный PDF с сайта издателя.","Add the publisher's PDF to search its full text."),"sub"));
 if(!rec.bundled){const del=node("button",say("Удалить","Delete"),"btn small danger");del.onclick=async()=>{if(confirm(say("Удалить «"+rec.title+"» и его локальный PDF?","Delete “"+rec.title+"” and its local PDF?"))){await pdfDelete(rec.id);const state=await getPdfUiState();delete state.history[rec.id];delete state.bookmarks[rec.id];await setPdfUiState(state);renderPdfLibrary()}};row.append(del)}
 card.append(row);return card;
}
const localCollection=window.StudioLocal;
function appendContents(card,rec,hit){
 if(hit?.where==="contents")card.append(node("p","В оглавлении · "+hit.text,"local-hit"));
 if(!rec.contents?.length)return;
 const box=node("details","","local-contents");box.append(node("summary","Оглавление · "+rec.contents.length));
 box.ontoggle=()=>{
  if(box.open&&box.childElementCount===1)for(const t of rec.contents)box.append(node("p",t));
 };
 card.append(box);
}
function sourceCard(rec,hit){
 const card=node("article","","pdf-card"),row=node("div","","row");
 card.append(node("span",rec.availability||"Ссылка","tag"),node("h2",rec.title),node("p",[rec.author,rec.publisher,rec.year].filter(Boolean).join(" · "),"pdf-meta"));
 if(rec.expectedSize)card.append(node("p",pdfHumanSize(rec.expectedSize)+" · файл не загружен","pdf-meta"));
 appendContents(card,rec,hit);
 for(const [u,label] of [[rec.sourceUrl,"Источник ↗"],[rec.downloadUrl,"Открыть у издателя ↗"]]){
  if(!u||!/^https:\/\//.test(u))continue;
  const a=external(node("a",label,"btn small"));a.href=u;row.append(a);
 }
 card.append(row);return card;
}
function setChoices(id,list,label){
 const el=$(id),old=el.value;
 const values=[...new Set(list.filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru"));
 if(el.dataset.choices===JSON.stringify(values))return;
 el.dataset.choices=JSON.stringify(values);
 el.replaceChildren(new Option(label,""),...values.map(v=>new Option(v,v)));
 if(values.includes(old))el.value=old;
}
function resetPdfFacets(){
 $("#pdfTopic").value="";$("#pdfGroup").value="";
}
function localScope(scope){
 $("#pdfScope").value=scope;resetPdfFacets();$("#q").value="";search();
}
$("#pdfScope").addEventListener("change",resetPdfFacets,true);
$("#publisherList").onclick=()=>localScope("sources");
$("#publisherImport").onclick=()=>$("#fromPublisher").click();
async function* publisherFiles(inputs){
 for(const input of inputs){
  if(!/\.zip$/i.test(input.name)){
   if(/\.pdf$/i.test(input.name))yield input;
   continue
  }
  // Read only the central directory and one matching PDF at a time. Never extract paths.
  const read=async(offset,n)=>{
   if(offset<0||offset+n>input.size)throw Error("ZIP: границы файла");
   return new DataView(await input.slice(offset,offset+n).arrayBuffer())
  };
  const n=Math.min(input.size,65557),tail=await read(input.size-n,n);
  let end=n-22;
  while(end>=0&&tail.getUint32(end,true)!==0x06054b50)end--;
  if(end<0)throw Error("ZIP: нет оглавления");
  let pos=tail.getUint32(end+16,true);
  const count=tail.getUint16(end+10,true);
  if(count>10000||pos===0xffffffff)throw Error("Распакуйте ZIP64 и выберите папку");
  for(let i=0;i<count;i++){
   const c=await read(pos,46);
   if(c.getUint32(0,true)!==0x02014b50)throw Error("ZIP: оглавление");
   const len=c.getUint16(28,true),size=c.getUint32(24,true),packed=c.getUint32(20,true);
   const name=new TextDecoder().decode(await read(pos+46,len)).split(/[\\/]/).pop();
   pos+=46+len+c.getUint16(30,true)+c.getUint16(32,true);
   if(!/\.pdf$/i.test(name)||!size||size>330*1024*1024||!directory.publications.some(x=>x.expectedSize===size))continue;
   const offset=c.getUint32(42,true),local=await read(offset,30),method=c.getUint16(10,true);
   if(local.getUint32(0,true)!==0x04034b50||c.getUint16(8,true)&1||![0,8].includes(method))throw Error("ZIP: неподдерживаемый формат");
   const start=offset+30+local.getUint16(26,true)+local.getUint16(28,true);
   if(start+packed>input.size||packed>340*1024*1024)throw Error("ZIP: размер");
   let stream=input.slice(start,start+packed).stream();
   if(method===8)stream=stream.pipeThrough(new DecompressionStream("deflate-raw"));
   const reader=stream.getReader(),bytes=new Uint8Array(size);
   let used=0;
   while(true){
    const {done,value}=await reader.read();if(done)break;
    if(used+value.length>size){await reader.cancel();throw Error("ZIP: превышен размер")}
    bytes.set(value,used);used+=value.length
   }
   if(used!==size||zipCrc32(bytes)!==c.getUint32(16,true))throw Error("ZIP: CRC");
   yield new File([bytes],name,{type:"application/pdf"})
  }
 }
}
$("#publisherFolder").onchange=$("#fromPublisher").onchange=async e=>{
 const input=e.target,files=[...input.files];input.value="";
 if(!files.length)return;
 let added=0,existing=0;const issues=[],status=$("#pdfStatus");
 $("#publisherImport").disabled=true;
 try{
  let checked=0;
  for await(const file of publisherFiles(files)){
   status.textContent="Проверка PDF · "+(++checked);
   try{
    if(file.size>330*1024*1024||!file.size||!(await file.slice(0,512).text()).includes("%PDF-"))throw Error("не распознан PDF");
    const sha256=await pdfHash(file);
    if(!sha256)throw Error("Не удалось проверить SHA-256");
    let p=localCollection.byHash(sha256),match="sha256+size",index;
    if(!p){
     if(window.studioPdfText)index=await studioPdfText(file);
     else if(window.webkit?.messageHandlers?.restoration)index=await nativeRequest("indexSelected",{name:file.name});
     if(index?.sha256&&index.sha256!==sha256)throw Error("PDF изменился");
     const text=[file.name,...(index?.pages||[]).slice(0,2).map(x=>x.text)].join(" ");
     const plain=normalize(text),candidates=directory.publications.filter(x=>!x.expectedSha256&&
       ((x.doi&&text.toLowerCase().includes(x.doi.toLowerCase()))||
        (x.title.length>20&&plain.includes(normalize(x.title))&&(!x.year||plain.includes(String(x.year))))));
     if(!candidates.length)throw Error("Нет совпадений. Используйте обычный импорт PDF");
     const n=await libraryInput("Подтвердите номер из "+candidates.length+" (файл "+file.name+"). "+candidates.map((x,i)=>(i+1)+". "+StudioEvidence.citation(x)).join(" / "),candidates.length===1?"1":"");
     if(!n||!/^\d+$/.test(n)||!candidates[Number(n)-1])throw Error("Сопоставление пропущено");
     p=candidates[Number(n)-1];match="confirmed-bibliography";
    }
    if(p.expectedSize&&p.expectedSize!==file.size)throw Error("файл не совпадает с изданиями ГосНИИР в списке");
    if(StudioPdfLibrary.findDuplicate(STUDIO_OPEN_PDF_CATALOG,sha256)){existing++;continue}
    const prev=StudioPdfLibrary.findDuplicate(await pdfAll(),sha256);
    if(prev?.blob){existing++;continue}
    const rec=prev?{...prev,blob:file,status:"available"}:{...StudioPdfLibrary.createRecord(file,{},sha256,Date.now(),sha256.slice(0,10)),...localCollection.asImported(p)};
    if(window.studioPdfText||window.webkit?.messageHandlers?.restoration){
     try{const x=index||(window.studioPdfText?await studioPdfText(file):await nativeRequest("indexSelected",{name:file.name}));
     if(x.sha256&&x.sha256!==sha256)throw Error("PDF изменился");
     Object.assign(rec,{textPages:x.pages,pageCount:x.pageCount,pageSource:"pdf",preview:x.preview,indexedPageCount:x.pages.length})}
     catch(err){issues.push(file.name+" · без индекса · "+err.message)}
    }
    if(match==="confirmed-bibliography")Object.assign(rec,{doi:p.doi,language:p.language||"",license:"Условия уточняются у источника"});
    rec.provenance={method:"publisher-import",sha256,source:p.sourceUrl,checkedAt:new Date().toISOString(),match};
    await pdfPut(rec);added++;
   }catch(err){issues.push(file.name+" — "+err.message)}
  }
  status.textContent="Добавлено "+added+" · уже есть "+existing+(issues.length?" · ошибок "+issues.length+". "+issues.join(" / "):"");
 }catch(err){status.textContent="Импорт остановлен · "+err.message+" · добавлено "+added}
 finally{$("#publisherImport").disabled=false;renderPdfLibrary()}
};
let pdfRenderToken=0;
$("#pdfScope").onchange=$("#pdfView").onchange=()=>renderPdfLibrary();

function orgOf(p){
 const s=[p.group,p.publisher,p.sourceUrl].join(" ");
 for(const [re,label] of [[/госниир|gosniir/i,"ГосНИИР"],[/грабар|grabar/i,"Центр Грабаря"],[/эрмитаж|hermitage/i,"Эрмитаж"],[/русский музей|rusmuseum/i,"Русский музей"],[/третьяков|tretyakov/i,"Третьяковская галерея"],[/репин|repin/i,"Академия Репина"],[/rsl\.ru/i,"РГБ"],[/nlr\.ru/i,"РНБ"],[/getty/i,"Getty"],[/canada\.ca/i,"CCI"],[/smithsonian|si\.edu/i,"Smithsonian"],[/iccrom/i,"ICCROM"],[/icom-cc/i,"ICOM-CC"],[/nationalgallery/i,"National Gallery"],[/mfa\.org/i,"MFA Boston"]])if(re.test(s))return label;
 return p.group||p.publisher||"Источник не указан"
}

let directory=window.StudioManifest;
const catalogueKey="scientific-directory-v1";
const directoryHosts=new Set(directory.organizations.map(o=>new URL(o.url).hostname));
function verifiedDirectory(value){
 if(value?.schema!==1||!Number.isSafeInteger(value.revision)||value.revision<1||!Array.isArray(value.publications)||!Array.isArray(value.organizations)||value.publications.length>50000||value.organizations.length>3000)throw Error("Некорректная версия каталога");
 const url=(s,download=false)=>{
  const u=new URL(s);
  if(u.protocol!=="https:"||u.username||u.password||u.port||!(download?["disk.yandex.ru","www.gosniir.ru","journal-gosniir.ru"].includes(u.hostname):directoryHosts.has(u.hostname)))throw Error("Неизвестный источник "+u.hostname);
  return u.href
 };
 const clean=(p,keys)=>Object.fromEntries(keys.split(" ").filter(k=>typeof p[k]==="string"||Number.isFinite(p[k])).map(k=>[k,p[k]]));
 const organizations=value.organizations.map(p=>({...clean(p,"country name http aliases website subjects collections access lastChecked"),url:url(p.url)}));
 const publications=value.publications.map(p=>{
  if(!p.title||typeof p.title!=="string"||!p.group)throw Error("Неполная библиография");
  const x={...clean(p,"title group author year publisher category doi issue journal collection isbn issn language type printedPages authorOrganization provider"),sourceUrl:url(p.sourceUrl),fullTextStatus:"link",domestic:true};
  if(p.downloadUrl)x.downloadUrl=url(p.downloadUrl,true);
  if(p.expectedSha256){
   if(!/^[a-f0-9]{64}$/.test(p.expectedSha256)||!Number.isSafeInteger(p.expectedSize)||p.expectedSize<=0)throw Error("Неверная контрольная сумма или объём");
   x.expectedSha256=p.expectedSha256;x.expectedSize=p.expectedSize
  }
  return x
 });
 if(!publications.length||organizations.some(p=>!p.name||!p.country))throw Error("Пустые поля каталога");
 return {schema:1,revision:value.revision,organizations,publications}
}
function setDirectory(value){
 directory=verifiedDirectory(value);
 const byHash=new Map(directory.publications.filter(p=>p.expectedSha256).map(p=>[p.expectedSha256,p]));
 StudioLocal.byHash=h=>byHash.get(h)
}
setDirectory(directory);
const directoryReady=StudioResearchStore.get(catalogueKey).then(cache=>{
 if(cache?.data?.revision>directory.revision)setDirectory(cache.data);
 return cache
}).catch(e=>{$("#pdfStatus").textContent=e.message;return null});
async function updateDirectory(data){
 if(!/^[a-f0-9]{64}$/.test(data.checksum))throw Error("Требуется SHA-256 каталога");
 {
  const {checksum,...body}=data;
  if(await pdfHash(new Blob([JSON.stringify(body)]))!==checksum)throw Error("Ошибка SHA-256 каталога")
 }
 const next=verifiedDirectory(data);
 if(next.revision<=directory.revision)throw Error("Новой редакции нет. Текущая версия "+directory.revision);
 if(!confirm("Версия "+next.revision+" · "+next.publications.length+" публикаций. Заменить указатель? Локальные файлы сохранятся."))return;
 await StudioResearchStore.put(catalogueKey,{data:next,previous:directory,date:new Date().toISOString()});
 setDirectory(next);search();await showDirectory()
}
async function showDirectory(){
 const modal=$("#directoryDialog"),body=$("#directoryBody"),status=$("#directoryStatus");
 if(!modal.open)modal.showModal();
 const cache=await StudioResearchStore.get(catalogueKey);
 status.textContent="Редакция "+directory.revision+" · "+directory.organizations.length+" каталогов · "+directory.publications.length+" записей"+(cache?.date?" · "+new Date(cache.date).toLocaleString():"");
 const q=normalize($("#directoryQuery").value);
 body.replaceChildren();
 const rows=directory.organizations.filter(o=>normalize(o.country+" "+o.name).includes(q));
 for(const o of rows){
  const line=node("div","","directory-row"),a=external(node("a",o.name+" ↗","science-link"));a.href=o.url;
  line.append(node("span",o.country),a,node("small",o.http===200?"Страница ответила":"Проверить вручную · "+(o.http||"нет проверки")));
  const actions=node("div","");
  if(directory.publications.some(p=>orgOf(p)===o.name))actions.append(deskButton("В каталоге",()=>focusOrg(o.name)));
  if(o.name==="Искусство Евразии"&&STUDIO_DOMESTIC.length)actions.append(deskButton("Выбрать PDF",()=>{modal.close();chooseCatalog(true)}));
  if(o.name==="Europe PMC")actions.append(deskButton("Выбрать PDF",()=>{modal.close();chooseCatalog(false)}));
  const info=node("details","");info.append(node("summary","Сведения"));
  for(const v of [o.aliases,o.website,o.subjects,o.collections,o.access||"Условия уточняются у источника",o.lastChecked])if(v)info.append(node("p",v));
  actions.append(info);line.append(actions);body.append(line)
 }
 if(!rows.length)body.append(node("p","Нет совпадений"));
 $("#dirUndo").hidden=!cache?.previous
}
async function focusOrg(name){
 const prefs=await StudioResearchStore.get("desk")||{};
 await StudioResearchStore.put("desk",{...prefs,filter:"",path:[name],field:"all",scroll:0});
 $("#directoryDialog").close();localScope("desk")
}
$("#directoryQuery").oninput=showDirectory;
$("#dirAll").onclick=async()=>{
 const installed=new Set([...STUDIO_OPEN_PDF_CATALOG,...(await pdfAll()).filter(p=>p.blob)].map(p=>p.sha256));
 const missing=STUDIO_DOMESTIC.filter(p=>!installed.has(p.sha256));
 if(!missing.length){$("#directoryStatus").textContent="Все проверенные PDF этой коллекции уже на устройстве";return}
 $("#directoryDialog").close();chooseCatalog(true);
 openCandidates=openCandidates.filter(x=>missing.some(y=>y.id===x.id));renderOpenCandidates()
};
$("#directoryOpen").onclick=showDirectory;
$("#directoryClose").onclick=()=>$("#directoryDialog").close();
$("#dirGos").onclick=()=>focusOrg("ГосНИИР");

$("#dirImport").onchange=async e=>{
 try{const file=e.target.files[0];if(!file||file.size>15000000)throw Error("Недопустимый размер");await updateDirectory(JSON.parse(await file.text()))}
 catch(err){$("#directoryStatus").textContent=err.message}finally{e.target.value=""}
};
$("#dirUpdate").onclick=async e=>{
 const b=e.currentTarget;b.disabled=true;
 try{
  const res=await fetch("https://raw.githubusercontent.com/vit2282001-sys/restoration-studio/release/2.7.0-scientific-validation/Resources/library-manifest.json",{cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  const raw=await res.text();if(raw.length>15000000)throw Error("Слишком большой каталог");
  await updateDirectory(JSON.parse(raw))
 }catch(err){$("#directoryStatus").textContent=err.message+" · локальный каталог сохранён"}finally{b.disabled=false}
};
$("#dirUndo").onclick=async()=>{
 const cache=await StudioResearchStore.get(catalogueKey);
 if(!cache?.previous)return;
 const data=verifiedDirectory(cache.previous);
 await StudioResearchStore.put(catalogueKey,{data,date:new Date().toISOString()});
 setDirectory(data);search();await showDirectory()
};


function deskButton(title,fn){
 const b=node("button",title,"btn small");b.type="button";b.onclick=async()=>{try{await fn()}catch(e){$("#pdfStatus").textContent=e.message}};return b
}
function libraryInput(label,value=""){
 return new Promise(resolve=>{
  const dialog=node("dialog","","library-actions"),form=node("form",""),input=node("input","");
  input.value=value;input.setAttribute("aria-label",label);
  const submit=node("button","Сохранить");submit.type="submit";
  form.onsubmit=e=>{e.preventDefault();dialog.close("save")};
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="save"?input.value:null)};
  form.append(node("h3",label),input,submit,deskButton("Отмена",()=>dialog.close("cancel")));
  dialog.append(form);document.body.append(dialog);dialog.showModal();input.focus()
 })
}
function deskKey(p){return StudioScholar.key(p)||p.id||p.sha256}
function publicationType(p){
 const title=[p.type,p.title,p.collection,p.sourceUrl].join(" ");
 for(const [path,label] of Object.entries({"/guides/":"Методические издания","/conferences/":"Конференции","/gosniir-books/":"Книги специалистов","/articles/":"Статьи","/annotations/":"Указатели","/for-restorers/":"Библиотека практикующего реставратора"}))if(p.sourceUrl?.includes(path))return label;
 if(/конференц|симпозиум|proceedings/i.test(title))return "Конференции";
 if(/методич|пособи|руководств/i.test(title))return "Методические издания";
 if(/монограф/i.test(title))return "Монографии";
 if(p.journal||p.issue||/журнал|№|artistic-heritage|journal-gosniir/i.test(title))return "Периодика";
 if(/сборник|труды/i.test(title))return "Сборники";
 return "Другие публикации"
}
function deskFields(p){
 const series=p.journal||(/journal-gosniir/.test(p.sourceUrl)?"Журнал ГосНИИР":p.collection)||(/artistic-heritage/.test(p.sourceUrl)?(/вцнилкр/i.test(p.title)?"Сообщения ВЦНИЛКР":"Художественное наследие"):p.publisher);
 return [orgOf(p),publicationType(p),series||"Без серии",String(p.year||"Без года"),String(p.issue||p.title?.match(/№\s*[\d–-]+/)?.[0]||"Выпуск не указан")]
}
function exportRefs(rows,format){
 const clean=x=>String(x||"").replace(/[\r\n{}\\]+/g," ").trim();
 const data=rows.map((p,i)=>{
  const fields=[["title","TI",p.title],["author","AU",p.author],["year","PY",p.year],["journal","JO",p.journal],["publisher","PB",p.publisher],["number","IS",p.issue],["pages","SP",p.printedPages],["doi","DO",p.doi],["url","UR",p.sourceUrl]].filter(x=>x[2]);
  return format==="ris"?["TY  - GEN",...fields.map(([,k,v])=>k+"  - "+clean(v)),"ER  -"].join("\r\n"):
   "@misc{studio"+(i+1)+",\n"+fields.map(([k,,v])=>"  "+k+" = {"+clean(v).replace(/[&%_$#]/g,"\\$&")+"}").join(",\n")+"\n}"
 }).join("\r\n\r\n");
 if(parent!==window)return parent.postMessage({kind:"bibliography",format,text:data},"*");
 const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([data],{type:"text/plain;charset=utf-8"}));
 link.download="Restoration-Studio."+format;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function deskRender(out,list,state,token){
 const store=StudioResearchStore,prefs=await store.get("desk")||{},saved=await store.get("saved")||[];
 if(token!==pdfRenderToken)return;
 const tree=node("aside","","d-tree"),mid=node("div","","d-mid"),detail=node("aside","","d-info"),pane=node("div","","d-list");
 const sort=node("select",""),choice=node("select","");
 for(const [k,v] of Object.entries({title:"Название",author:"Автор",year:"Год ↓",ascending:"Год ↑",org:"Организация",category:"Тематика"}))sort.add(new Option(v,k));
 sort.value=prefs.sort||"title";sort.title="Сортировка";
 for(const [k,v] of Object.entries({all:"Везде",title:"Название",meta:"Библиография",abstract:"Аннотация",text:"Текст PDF"}))choice.add(new Option(v,k));
 choice.value=prefs.field||"all";choice.title="Поле поиска";
 const save=()=>store.put("desk",prefs).catch(e=>$("#pdfStatus").textContent=e.message);
 const available=p=>p.bundled||p.blob;
 const branch=(box,items,depth)=>{
  const groups=new Map();
  for(const p of items){const k=deskFields(p)[depth];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
  for(const [name,rows] of [...groups].sort(([a],[b])=>String(a).localeCompare(String(b),"ru"))){
   const el=node("details",""),head=node("summary",name+" · "+rows.length);
   if(depth===0)head.append(node("small","PDF · "+new Set(rows.filter(available).map(x=>x.sha256||x.id)).size));
   head.onclick=()=>{prefs.filter="";prefs.offset=0;prefs.path=deskFields(rows[0]).slice(0,depth+1);prefs.scroll=0;draw();save()};
   el.append(head);box.append(el);
   if(depth<4)el.ontoggle=()=>{if(el.open&&el.children.length===1)branch(el,rows,depth+1)};
   el.open=!!prefs.path?.[depth]&&prefs.path.slice(0,depth+1).every((x,i)=>deskFields(rows[0])[i]===x)
  }
 };
 const pending=directory.publications.filter(p=>p.expectedSha256&&!STUDIO_OPEN_PDF_CATALOG.some(x=>x.sha256===p.expectedSha256)&&!list.some(x=>x.blob&&x.sha256===p.expectedSha256));
 tree.append(node("h3","Источники"),deskButton("Все публикации · "+list.length,()=>{prefs.filter="";prefs.path=[];prefs.scroll=0;draw();save()}));
 if(pending.length)tree.append(deskButton("PDF / ZIP ГосНИИР",()=>$("#fromPublisher").click()),deskButton("Папка",()=>$("#publisherFolder").click()),node("small","Сопоставление по SHA-256 · до "+pending.length+" изданий"));
 const selected=new Set(prefs.selected||[]),journal=await store.get("downloadJournal")||[];
 if(token!==pdfRenderToken)return;
 const statuses=new Map(journal.map(x=>[x.id,x]));
 const user=await store.get("library-user-v1")||{folders:[],tags:{},read:{},queries:[]};
 const persistUser=()=>store.put("library-user-v1",user);
 const domestic=p=>p.domestic||directory.publications.includes(p)||/госниир|грабаря|репина|музей|ргб|рнб|эрмитаж|третьяков/i.test(orgOf(p));
 const filters={local:available,favorites:p=>saved.some(x=>StudioScholar.key(x)===StudioScholar.key(p)),recent:p=>state.history?.[p.id],added:p=>Number(p.addedAt)>Date.now()-30*86400000,ru:domestic,world:p=>!domestic(p),period:p=>publicationType(p)==="Периодика",read:p=>user.read[deskKey(p)],manual:p=>!available(p)&&!STUDIO_DOMESTIC.some(x=>x.id===p.id)&&!!(p.sourceUrl||p.downloadUrl)};
 const change=k=>{prefs.filter=k;prefs.path=[];prefs.scroll=0;prefs.offset=0;draw();save()};
 for(const [key,label] of [["local","Загруженные"],["added","Недавно добавленные"],["recent","Недавно открытые"],["favorites","Избранное"],["read","Прочитано"],["ru","Отечественные"],["world","Зарубежные и прочие"],["period","Периодика"],["manual","Получить вручную"]]){
  tree.append(deskButton(label,()=>change(key)))
 }
 const folderBox=node("div","");
 function folders(){
  folderBox.replaceChildren();
  function add(parent,depth){
   for(const f of user.folders.filter(x=>x.parent===parent)){
    const key="folder:"+f.id;
    filters[key]=p=>f.keys.includes(deskKey(p));
    const btn=deskButton(f.name+" · "+f.keys.length,()=>change(key));
    btn.style.paddingLeft=(8+depth*12)+"px";btn.classList.toggle("chosen",prefs.filter===key);
    folderBox.append(btn);add(f.id,depth+1)
   }
  }
  add(null,0)
 }
 const create=async(parent=null,keys=[])=>{
  const name=(await libraryInput("Название коллекции"))?.trim();if(!name)return;
  const f={name:name.slice(0,100),id:crypto.randomUUID(),parent,keys};
  user.folders.push(f);await persistUser();folders();change("folder:"+f.id);folders()
 };
 tree.append(node("h3","Коллекции"),deskButton("+ Создать",()=>create()),folderBox);folders();
 const topics=node("details","");topics.append(node("summary","Темы и метки"));
 for(const t of new Set([...list.map(p=>p.category),...Object.values(user.tags).flat()].filter(Boolean))){
  filters["tag:"+t]=p=>p.category===t||user.tags[deskKey(p)]?.includes(t);
  topics.append(deskButton(t,()=>change("tag:"+t)))
 }
 tree.append(topics);
 for(const q of user.queries)tree.append(deskButton("⌕ "+q.text,async()=>{Object.assign(prefs,q.scope);await save();$("#q").value=q.text;await renderPdfLibrary()}));
 const orgSearch=node("input","");orgSearch.placeholder="Поиск организации";
 const orgTree=node("div","");
 tree.append(node("h3","Организации"),orgSearch,deskButton("Свернуть дерево",()=>orgTree.querySelectorAll("details").forEach(x=>x.open=false)),orgTree);
 branch(orgTree,list,0);
 orgSearch.oninput=()=>{for(const el of orgTree.children)el.hidden=!normalize(el.firstChild.textContent).includes(normalize(orgSearch.value))};
 const current=()=>user.folders.find(x=>"folder:"+x.id===prefs.filter);
 const chosen=()=>list.filter(p=>selected.size?selected.has(deskKey(p)):prefs.key===deskKey(p));
 const addTo=async(f,keys)=>{f.keys=[...new Set([...f.keys,...keys])];await persistUser();folders();draw()};
 const actions=(keys,rows)=>{
  const menu=node("dialog","","library-actions");
  const item=(label,fn)=>menu.append(deskButton(label,()=>{menu.close();return fn()}));
  menu.onclose=()=>menu.remove();document.body.append(menu);
  menu.append(node("h3","Публикаций · "+keys.length));
  item("Новая коллекция",()=>create(null,keys));
  for(const f of user.folders)item("Добавить в «"+f.name+"»",()=>addTo(f,keys));
  const f=current();
  if(f){
   item("Создать вложенную",()=>create(f.id,keys));
   item("Исключить из коллекции",async()=>{f.keys=f.keys.filter(k=>!keys.includes(k));await persistUser();folders();draw()})
  }
  item("Назначить метки",async()=>{const value=await libraryInput("Метки через запятую");if(value===null)return;for(const k of keys)user.tags[k]=value.split(",").map(x=>x.trim()).filter(Boolean);await persistUser();await renderPdfLibrary()});
  item("Прочитано / не прочитано",async()=>{for(const k of keys)user.read[k]=!user.read[k];await persistUser();draw()});
  item("Сохранить запрос",async()=>{const text=$("#q").value.trim();if(!text)throw Error("Введите запрос");user.queries.push({text,scope:{path:prefs.path,filter:prefs.filter,field:choice.value}});await persistUser();await renderPdfLibrary()});
  for(const fmt of ["ris","bib"])item(fmt==="ris"?"Экспорт RIS":"Экспорт BibTeX",()=>exportRefs(rows,fmt));
  item("Закрыть",()=>{});menu.showModal()
 };
 const show=(p,row)=>{
  pane.querySelectorAll(".chosen").forEach(x=>x.classList.remove("chosen"));row.classList.add("chosen");
  prefs.key=deskKey(p);detail.replaceChildren(node("small",orgOf(p)),node("h3",p.title));
  if(p.preview&&(p.bundled||/^data:image\/jpeg;base64,/.test(p.preview))){const img=node("img","");img.src=p.preview;img.alt="Первая страница";detail.prepend(img)}
  const citation=StudioEvidence.citation(p);
  for(const t of [citation,p.category,p.abstract,p.license||"Права не уточнены",available(p)?"PDF на устройстве · "+pdfHumanSize(p.size||p.blob?.size||0):"Локального PDF нет",p.note])if(t)detail.append(node("p",t));
  for(const key of ["doi","isbn","issn","authorOrganization","provider","publisher","year","issue","language","lastChecked"]){
   if(p[key])detail.append(node("div",key.toUpperCase()+" · "+p[key]))
  }
  const size=p.expectedSize||p.size||p.blob?.size;
  detail.append(node("small",size?pdfHumanSize(size):"Размер неизвестен"));
  if(available(p))detail.append(deskButton("Читать PDF",()=>pdfOpen(p,p._hit?.page)));
  if(p.originalFormat==="epub")detail.append(deskButton("Читать EPUB",()=>Reader.openBook(p).catch(e=>detail.prepend(node("p",e.message)))));
  const url=StudioEvidence.source(p);
  if(/^https:\/\//i.test(url)){const a=external(node("a","У издателя ↗","btn small"));a.href=url;detail.append(a)}
  if(!available(p)&&p.downloadUrl&&/^https:\/\//.test(p.downloadUrl)){
   const a=external(node("a",p.downloadUrl.includes("disk.yandex")?"Яндекс Диск ↗":"PDF издателя ↗","btn small"));
   a.href=p.downloadUrl;detail.append(a);
   if(p.expectedSha256)detail.append(node("p","Контрольная сумма известна · "+pdfHumanSize(p.expectedSize)),deskButton("Импортировать файлы",()=>$("#fromPublisher").click()))
  }
  if(p.contents?.length){
   const toc=node("details","");toc.append(node("summary","Содержание выпуска"));
   for(const article of p.contents){
    const title=typeof article==="string"?article:article.title||"";
    const page=article.pdfPage;
    if(available(p)&&article.pageVerified===true&&Number.isSafeInteger(page)&&page>0&&page<=p.pageCount){
     toc.append(deskButton(title+" · стр. "+page,()=>pdfOpen(p,page)));
    }else toc.append(node("p",title));
   }
   detail.append(toc)
  }
  if(!available(p)&&STUDIO_DOMESTIC.some(x=>x.id===p.id))detail.append(deskButton("Скачать PDF",()=>{chooseCatalog(true);openCandidates=openCandidates.filter(x=>x.id===p.id);renderOpenCandidates()}));
  const fav=deskButton("",async()=>{
   const i=saved.findIndex(x=>StudioScholar.key(x)===StudioScholar.key(p));
   if(i>=0)saved.splice(i,1);else{const {blob,textPages,preview,fullText,...meta}=p;saved.push(meta)}
   await store.put("saved",saved);fav.textContent=i>=0?"В избранное":"★ Сохранено"
  });
  fav.textContent=saved.some(x=>StudioScholar.key(x)===StudioScholar.key(p))?"★ Сохранено":"В избранное";
  detail.append(fav,deskButton("Копировать библиографию",()=>navigator.clipboard.writeText(citation)),deskButton("По теме",()=>{$("#q").value=p.category||p.title.split(" ")[0];search()}));
  if(parent!==window)detail.append(deskButton("К паспорту",()=>parent.postMessage({kind:"link-study",key:deskKey(p),citation,page:p._hit?.page},"*")));
  detail.prepend(deskButton("В коллекцию · Экспорт",()=>actions([deskKey(p)],[p])));
  protocolLinks(detail,protocols.methods.filter(r=>r.refs.some(k=>!treatments.web[k]&&treatments.resolve(k,[p]).record)));
  detail.append(node("p",[publicationType(p),p.pageCount&&p.pageCount+" стр.",p.textPages?.length&&"Индекс · "+p.textPages.length,...(user.tags[deskKey(p)]||[]),user.read[deskKey(p)]&&"Прочитано"].filter(Boolean).join(" · ")));
  const extra=node("div","");detail.append(extra);
  if(p.id)store.notes(p.id).then(notes=>notes.forEach(n=>extra.append(deskButton("Стр. "+n.page+" · "+n.text,()=>pdfOpen(p,n.page)))));
  store.get("libraryLinks").then(links=>{for(const x of links||[])if(x.key===deskKey(p))extra.append(node("p","Паспорт · "+x.title+" · "+x.type+" "+(x.comment||"")))});
  const more=node("details","");more.append(node("summary","Действия и сведения"),available(p)?pdfCard(p,p._hit,state):sourceCard(p,p._hit));detail.append(more)
 };
 function draw(){
  pane.replaceChildren();detail.replaceChildren();
  const field=choice.value,q=$("#q").value.trim();
  const rows=list.filter(p=>!filters[prefs.filter]||filters[prefs.filter](p)).filter(p=>(prefs.path||[]).every((v,i)=>deskFields(p)[i]===v)).filter(p=>{
   if(!q||field==="all")return true;
   const val=field==="meta"?StudioEvidence.citation(p):field==="text"?(p.textPages||[]).map(x=>x.text).join(" "):p[field];
   return StudioEvidence.norm(q).split(" ").every(t=>StudioEvidence.norm(val||"").includes(t))
  });
  const val=p=>sort.value==="org"?orgOf(p):String(p[sort.value]||"");
  rows.sort((a,b)=>sort.value==="ascending"?Number(a.year||0)-Number(b.year||0):sort.value==="year"?(Number(b.year)||0)-(Number(a.year)||0):val(a).localeCompare(val(b),"ru"));
  $("#count").textContent=[...(prefs.path||[]),"Публикаций "+rows.length].join(" / ");
  const count=()=>{prefs.selected=[...selected];select.textContent="Выбрать все · "+rows.length+" / "+selected.size};
  select.onclick=()=>{selected.clear();for(const p of rows)selected.add(deskKey(p));draw();save()};
  count();
  let pick;
  if(rows.length<=300||prefs.offset>=rows.length)prefs.offset=0;
  const offset=prefs.offset||0;
  if(rows.length>300){
   const turn=n=>{prefs.offset=n;prefs.scroll=0;draw();save()};
   if(offset)pane.append(deskButton("← Назад",()=>turn(offset-300)));
   pane.append(node("span",(offset+1)+"–"+Math.min(rows.length,offset+300)));
   if(offset+300<rows.length)pane.append(deskButton("Далее →",()=>turn(offset+300)))
  }
  pane.classList.toggle("tabular",!!prefs.table);
  for(const p of rows.slice(offset,offset+300)){
   const b=node("button","","d-row");
   b.append(node("strong",p.title),node("span",[p.author,p.year,p.publisher,p.category].filter(Boolean).join(" · ")),node("small",[publicationType(p),available(p)?"PDF":"Ссылка",p.textPages?.length?"Индекс ✓":""].filter(Boolean).join(" · ")));
   const line=node("div","","desk-line"),box=node("input","");
   box.type="checkbox";box.checked=selected.has(deskKey(p));box.setAttribute("aria-label",p.title);
   box.onchange=()=>{if(box.checked)selected.add(deskKey(p));else selected.delete(deskKey(p));count();save()};
   const job=statuses.get(p.sourceId||p.id);
   b.title=[p.title,p.issue,job?.status,job?.error].filter(Boolean).join(" · ");
   b.oncontextmenu=e=>{e.preventDefault();actions([deskKey(p)],[p])};
   line.append(box,b);
   b.onclick=()=>{show(p,b);save()};pane.append(line);if(!pick||prefs.key===deskKey(p))pick=[p,b]
  }
  if(prefs.returnKey){
   const found=rows.find(p=>deskKey(p)===prefs.returnKey);
   if(found){const index=rows.indexOf(found);prefs.offset=rows.length>300?Math.floor(index/300)*300:0;prefs.key=prefs.returnKey;delete prefs.returnKey;save();draw();pane.querySelector(".chosen")?.scrollIntoView({block:"center"});if(available(found))pdfOpen(found,prefs.returnPage);return}
  }
  if(pick)show(...pick);else pane.append(node("p","Нет совпадений"));
  pane.scrollTop=prefs.scroll||0
 }
 const wrap=node("div","","desk-layout");
 const bar=node("div","","desk-tools"),select=deskButton("",()=>{});
 function visibility(){
  tree.hidden=!!prefs.hideTree;detail.hidden=!!prefs.hideInfo
 }
 visibility();
 const prepare=async all=>{
  if(openQueue?.running||openQueue?.paused)throw Error("Завершите текущую очередь");
  const ids=new Set(list.filter(p=>selected.has(deskKey(p))).map(p=>p.sourceId||p.id));
  const candidates=list.filter(p=>all||selected.has(deskKey(p)));
  const installed=new Set([...STUDIO_OPEN_PDF_CATALOG,...(await pdfAll()).filter(x=>x.blob)].map(x=>x.sha256).filter(Boolean));
  const items=STUDIO_DOMESTIC.filter(p=>(all||ids.has(p.id))&&!installed.has(p.sha256)&&StudioOpenLibrary.licenseFrom(p.licenseUrl));
  const manual=candidates.filter(p=>filters.manual(p));
  const local=candidates.filter(available).length;
  const estimate=await navigator.storage?.estimate?.().catch(()=>null);
  const known=items.reduce((n,x)=>n+(x.size||0),0);
  const quota=estimate?estimate.quota-estimate.usage:null;
  if(!confirm(["Источники: "+[...new Set(candidates.map(orgOf))].join(", "),"Автоматически: "+items.length+" · "+(items.every(x=>x.size)?pdfHumanSize(known):"размер неизвестен"),"На устройстве: "+local,"Вручную: "+manual.length,"Прочие: "+Math.max(0,candidates.length-manual.length-local-items.length),"Свободно по квоте: "+(quota==null?"неизвестно":pdfHumanSize(quota))].join("\n")))return;
  if(quota!=null&&known>quota)throw Error("Недостаточно места");
  if(!items.length&&manual.length){change("manual");return}
  if(!items.length)throw Error("Нет выбранных записей для автоматической загрузки. Используйте импорт PDF издателя.");
  chooseCatalog(true);
  openCandidates=items.map(x=>({...x,pdfUrl:x.publisherPdfUrl,verified:true}));
  openCatalogCount=items.length;renderOpenCandidates()
 };
 bar.append(deskButton("Список / таблица",()=>{prefs.table=!prefs.table;draw();save()}),deskButton("Действия",()=>{const rows=chosen();actions(rows.map(deskKey),rows)}),deskButton("☰ Источники",()=>{prefs.hideTree=!prefs.hideTree;visibility();save()}),select,
  deskButton("Снять",()=>{selected.clear();draw();save()}),deskButton("Скачать выбранные",()=>prepare(false)),

  deskButton("Сведения",()=>{prefs.hideInfo=!prefs.hideInfo;visibility();save()}));
 const manager=()=>{
  const dialog=node("dialog","","library-actions");dialog.onclose=()=>dialog.remove();
  const jobs=openQueue?.journal||journal;
  dialog.append(node("h3","Менеджер загрузок"),node("p","Завершено "+jobs.filter(x=>x.status==="complete").length+" / "+jobs.length));
  const labels={complete:"Завершено",failed:"Ошибка",cancelled:"Отменено",waiting:"Ожидает",unavailable:"Недоступно",paused:"Пауза",downloading:"Загрузка",indexing:"Индексирование",verifying:"Проверка"};
  const cancel=async ids=>{
   if(openQueue?.running||openQueue?.paused)StudioOpenLibrary.cancel(openQueue,ids);
   for(const x of jobs)if(ids.includes(x.id)&&x.status!=="complete")x.status="cancelled";
   for(const id of ids)await store.remove("partialPDF:"+id);
   await store.put("downloadJournal",jobs);await store.put("pendingPDF",jobs.filter(x=>!["complete","cancelled"].includes(x.status)).map(x=>x.id));
   dialog.close();manager()
  };
  for(const j of jobs){
   const line=node("div","");line.append(node("strong",STUDIO_DOMESTIC.find(p=>p.id===j.id)?.title||j.id),node("p",[labels[j.status]||j.status,j.error,"Попыток "+j.attempts].filter(Boolean).join(" · ")));
   if(!["complete","cancelled"].includes(j.status))line.append(deskButton("Отменить",()=>cancel([j.id])));
   dialog.append(line)
  }
  dialog.append(deskButton("Повторить незавершённые",()=>{
   if(openQueue?.running||openQueue?.paused){dialog.close();openLibraryDialog.showModal();return}
   const ids=jobs.filter(x=>!["complete","cancelled"].includes(x.status)).map(x=>x.id);
   dialog.close();retryLibraryJobs(ids)
  }),deskButton("Отменить группу",()=>cancel(jobs.map(j=>j.id))),deskButton("Получить вручную",()=>{dialog.close();change("manual")}),deskButton("Закрыть",()=>dialog.close()));
  const fixed=node("div","","top"),rows=node("div","","download-list");
  fixed.append(dialog.querySelector("h3"),deskButton("Закрыть",()=>dialog.close()));
  for(const child of [...dialog.children])if(child.tagName==="DIV")rows.append(child);
  dialog.prepend(fixed);dialog.append(rows);
  document.body.append(dialog);dialog.showModal()
 };
 tree.prepend(deskButton("Менеджер загрузок",manager));
 tree.prepend(deskButton("Скачать доступные библиотеки",()=>prepare(true)));
 mid.append(bar,sort,choice,pane);wrap.append(tree,mid,detail);out.replaceChildren(wrap);
 for(const [el,key] of [[tree,"left"],[detail,"right"]]){
  if(prefs[key])el.style.width=prefs[key]+"px";
  el.onpointerup=()=>{prefs[key]=el.offsetWidth;save()}
 }
 sort.onchange=choice.onchange=()=>{prefs.sort=sort.value;prefs.field=choice.value;prefs.scroll=0;draw();save()};
 draw();let timer;pane.onscroll=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(pane.isConnected){prefs.scroll=pane.scrollTop;save()}},150)}
}


const toolsToggle=deskButton("Ещё…",()=>$("#pdfTools").classList.toggle("expanded"));
$("#deskToggle").after(toolsToggle);
$("#deskToggle").onclick=()=>localScope($("#pdfScope").value==="desk"?"all":"desk");
const noteList=deskButton(say("Все заметки","All notes"),async()=>{
 const doc=activePdfRecord,rows=await StudioResearchStore.notes(doc.id);
 if(doc!==activePdfRecord)return;
 const box=$("#pdfTextHits");box.replaceChildren();
 if(!rows.length)box.append(node("small",say("Нет заметок","No notes")));
 for(const row of rows)box.append(deskButton("PDF "+row.page+" · "+row.text,()=>showPdfPage(row.page)))
});
$("#readerNote").after(noteList,deskButton(say("Библиография","Citation"),()=>navigator.clipboard.writeText(StudioEvidence.citation(activePdfRecord))));
$("#readerNote").onclick=async()=>{
 const k="note:"+activePdfRecord.id+":"+$("#pdfPage").value;
 const value=await libraryInput("Заметка к странице",await StudioResearchStore.get(k)||Reader.selected());
 if(value!==null)await StudioResearchStore.put(k,value)
};
$("#readerLink").onclick=async()=>{
 const page=Number($("#pdfPage").value);
 const indexed=activePdfRecord.textPages?.find(x=>x.page===page);
 if(indexed?.ocr&&!confirm("Текст OCR. Вы сверили цитату с изображением страницы PDF "+page+"?"))return;
 const quote=await libraryInput("Проверенная цитата · "+(activePdfRecord.format||"PDF")+" · "+page,Reader.selected());
 if(quote!==null)parent.postMessage({kind:"link-study",format:activePdfRecord.format||"",location:indexed?.base||"",key:deskKey(activePdfRecord),citation:StudioEvidence.citation(activePdfRecord),page,quote},"*")
};
async function renderPdfLibrary(){
 if(modeKey==="pdfs")layout.start();
 const token=++pdfRenderToken,out=$("#results");$("#clip").hidden=true;$("#outside").hidden=true;
 const status=$("#pdfStatus"),q=$("#q").value.trim();let items=[],uiState={history:{},bookmarks:{}};
 if(window.webkit?.messageHandlers?.restoration)try{await StudioLocal.loadManaged(nativeRequest)}catch(e){status.textContent=e.message}
 const scope=$("#pdfScope").value,linksOnly=scope==="sources",compact=linksOnly||scope==="saved"||scope==="missing";
 document.body.classList.toggle("desk-mode",scope==="desk");
 $("#localInfo").textContent=linksOnly?"Открывайте издания у издателя. Для PDF ГосНИИР выберите скачанные файлы. Программа проверит их по контрольным суммам.":"";
 $("#publisherImport").hidden=!linksOnly;
 $("#pdfTopic").hidden=$("#pdfGroup").hidden=scope==="saved";
 $("#pdfView").hidden=true;
 $("#deskToggle").textContent=scope==="desk"?"Карточки PDF":"Сводный каталог";
 $("#domesticDownload").classList.toggle("active",scope==="ru");
 $("#publisherList").classList.toggle("active",linksOnly);
 if(q&&!compact&&scope!=="personal"){
  try{await localCollection.ensure()}catch(e){if(token===pdfRenderToken)status.textContent=e.message}
 }
 if(token!==pdfRenderToken)return;
 out.classList.remove("pdf-compact","pdf-visual");
 out.classList.add("pdf-"+(compact?"compact":$("#pdfView").value));
 try{
  if(scope==="saved"){
   const links=window.StudioPdfLibrary.search(await StudioResearchStore.get("saved")||[],q);
   if(token!==pdfRenderToken)return;
   out.replaceChildren();$("#count").textContent="Сохранённые ссылки · "+links.length+"";
   for(const p of links){
    const card=node("article","","pdf-card"),a=external(node("a",p.title+" ↗","link"));
    if(/^https:\/\//.test(p.sourceUrl))a.href=p.sourceUrl;
    card.append(a,node("p",[p.author,p.year,p.doi].filter(Boolean).join(" · "),"pdf-meta"));layout.add(card,[p.title,p.author,p.publisher,p.year,"Ссылка"],p.category||p.publisher);
   }
   return;
  }
  items=await pdfAll();uiState=await getPdfUiState()}catch(e){if(token!==pdfRenderToken)return;out.replaceChildren();status.textContent=e.message||say("Не удалось открыть локальное хранилище PDF.","Could not open local PDF storage.");return}
 if(token!==pdfRenderToken)return;
 out.replaceChildren();
 const bundled=(window.STUDIO_OPEN_PDF_CATALOG||[]).map(x=>({...x,bundled:true,status:"available"}));
 const local=items.filter(x=>x.blob instanceof Blob);
 const userHashes=new Set(local.map(r=>r.sha256).filter(Boolean));
 const unique=bundled.filter(r=>!userHashes.has(r.sha256));
 const combined=[...unique,...local.map(p=>{
  const same=p.sha256&&bundled.find(b=>b.sha256===p.sha256);
  if(!same)return p;
  return {...p,domestic:same.domestic||p.domestic,group:p.group||same.group,contents:p.contents||same.contents,textPages:p.textPages?.length?p.textPages:same.textPages,pageCount:p.pageCount||same.pageCount};
 })];
 const domestic=combined.filter(r=>r.domestic||r.language==="ru");
 await directoryReady;
 if(token!==pdfRenderToken)return;
 const known=new Set(combined.map(p=>p.sha256).filter(Boolean));
 const manifestUrls=new Set(directory.publications.map(p=>p.sourceUrl+"#"+normalize(p.title)));
 const available=StudioScholar.dedupe([...directory.publications,...STUDIO_RU_LINKS.filter(p=>!manifestUrls.has(p.sourceUrl+"#"+normalize(p.title)))]).filter(p=>!known.has(p.expectedSha256));
 if(linksOnly){
  const n=available.filter(x=>x.expectedSha256).length;
  $("#publisherImport").hidden=!n;
  $("#localInfo").textContent=n?"PDF ГосНИИР у издателя и на Яндекс Диске · "+n+". При добавлении программа сверит файлы по контрольным суммам.":"Внешние записи. Доступ к полному тексту зависит от издателя.";
 }
 const missing=items.filter(r=>!r.blob);
 const all=linksOnly?available:scope==="missing"?missing:scope==="personal"?local:scope==="ru"?domestic:combined;
 setChoices("#pdfGroup",all.map(p=>p.group||p.publisher),"Все источники");
 setChoices("#pdfTopic",all.map(p=>p.category),"Все разделы");
 const group=$("#pdfGroup").value,topic=$("#pdfTopic").value;
 const subset=all.filter(p=>(!group||(p.group||p.publisher)===group)&&(!topic||p.category===topic));
 const filtered=StudioPdfLibrary.search(subset,q);
 if(scope==="desk"){
  const meta=StudioScholar.dedupe([...STUDIO_DOMESTIC,...available,...((await StudioResearchStore.get("monitor"))?.items||[])]);
  const allRows=StudioScholar.dedupe([...combined,...meta]).filter(p=>(!group||(p.group||p.publisher)===group)&&(!topic||p.category===topic));
  const rows=q?StudioPdfLibrary.search(allRows,q):allRows;
  if(q&&q.length>=120)for(const h of StudioEvidence.passages(q,allRows))if(!rows.some(p=>deskKey(p)===deskKey(h.record)))rows.push({...h.record,_hit:{where:"text",page:h.page,text:h.quote}});
  if(q)for(const p of allRows)if(p.abstract&&normalize(p.abstract).includes(normalize(q))&&!rows.some(x=>deskKey(x)===deskKey(p)))rows.push(p);
  return deskRender(out,rows,uiState,token)
 }
 const count=$("#count"),prefix=linksOnly?"Ссылок у издателей · "+available.length:scope==="missing"?"Записей без PDF · "+missing.length:
  "PDF на устройстве · "+combined.length+"   /   отечественных и русскоязычных · "+domestic.length+"   /   личных · "+local.length;

 if(!filtered.length)out.append(node("p",all.length?say("Ничего не найдено.","No matches."):say("В этом списке пока нет записей.","No entries yet.")));
 let shown=0;
 const more=node("button","Показать ещё","btn");
 more.onclick=()=>{
  more.remove();
  for(const rec of filtered.slice(shown,shown+24))layout.add(linksOnly?sourceCard(rec,rec._hit):pdfCard(rec,rec._hit,uiState),[rec.title,rec.author,rec.publisher||rec.group,rec.year,rec.blob||rec.bundled?"PDF на устройстве":rec.downloadUrl?"У издателя":"Ссылка"],rec.category||rec.group);
  shown=Math.min(shown+24,filtered.length);count.textContent=prefix+"   /   показано "+shown+" из "+filtered.length;
  if(filtered.length>shown){more.textContent="Показать ещё "+Math.min(24,filtered.length-shown);out.append(more)}
 };
 more.onclick();
}

$("#pdfStatus").textContent=say("Локальная подборка для личного чтения. Поиск по описаниям, оглавлениям и доступному тексту страниц.","Bundled open-access PDFs and personal files are distinguished. Search covers metadata and available page text.");
$("#pdfImport").onclick=()=>$("#pdfFile").click();
$("#pdfFile").onchange=async()=>{
 const file=$("#pdfFile").files?.[0];if(!file)return;
 const status=$("#pdfStatus");status.textContent=say("Сохраняю PDF…","Saving PDF…");
 try{
  const rec=await importPdfFile(file,{title:$("#pdfTitle").value.trim(),author:$("#pdfAuthor").value.trim(),year:$("#pdfYear").value.trim(),publisher:$("#pdfPublisher").value.trim(),category:$("#pdfCategory").value.trim(),source:$("#pdfSource").value.trim(),tags:$("#pdfTags").value.trim()});
  status.textContent=say("Сохранено: ","Saved: ")+rec.title;
  for(const id of ["pdfTitle","pdfAuthor","pdfYear","pdfPublisher","pdfCategory","pdfSource","pdfTags"])$("#"+id).value="";$("#pdfFile").value="";
  renderPdfLibrary();
 }catch(e){status.textContent=e.message==="size"?say("Файл больше 250 МБ. Разбейте или сожмите PDF.","File exceeds 250 MB. Split or compress it."):e.message==="pdf"?say("Выберите PDF-файл.","Select a PDF file."):e.message==="empty"?say("PDF пустой.","The PDF is empty."):e.message||say("Не удалось сохранить PDF.","Could not save PDF.");}
};
$("#pdfManifest").onclick=async()=>{try{await pdfBackupDownload(await pdfAll());$("#pdfStatus").textContent=say("Подготовлен архив личных PDF и их описаний.","PDF library backup created.")}catch{$("#pdfStatus").textContent=say("Экспорт не удался.","Export failed.")}};
$("#pdfRestore").onclick=()=>$("#pdfManifestFile").click();
$("#pdfManifestFile").onchange=async()=>{
 const f=$("#pdfManifestFile").files?.[0];if(!f)return;
 try{const n=await pdfRestoreFile(f);$("#pdfStatus").textContent=say("Восстановлено PDF-записей: ","PDF records restored: ")+n;renderPdfLibrary()}
 catch(e){$("#pdfStatus").textContent=e.message||say("Манифест не распознан.","Manifest not recognized.")}
 $("#pdfManifestFile").value="";
};

let page=0,results=[];
const perPage=16;
function savedIndex(r){const k=keyOf(r);if(!searchable.has(k))searchable.set(k,normalize(saved.get(k)));return searchable.get(k)}
// Catalog preferences contain display choices only. Data and filters stay in their original renderers.
// The catalogue keeps the existing data pipeline, reader and identity of each item.
const CatalogPane=(()=>{
 const lib=$("#library"),host=$("#results"),rail=node("nav","","catalog-rail");
 const toolbar=$("#q").parentElement,more=node("button","","btn small"),switcher=node("div","","catalog-switch");
 const dialog=$("#reader"),split=matchMedia("(min-width:1040px)");
 let active,previousKind,returnFocus,previous,expand=false;
 rail.setAttribute("aria-label",say("Категории материалов","Material categories"));
 lib.prepend(rail);toolbar.classList.add("catalog-query");more.id="filtersToggle";
 toolbar.append(switcher,more);
 function filters(on){
  expand=on;lib.classList.toggle("expanded",on);more.setAttribute("aria-expanded",String(on));
  const n=[...lib.querySelectorAll("#catalogTools:not([hidden]) select,#materialTools:not([hidden]) select,#treatmentTools:not([hidden]) select,#researchTools:not([hidden]) select")].filter(x=>!["materialType","pigmentFamily"].includes(x.id)&&x.selectedIndex>0).length;
  more.textContent=say("Фильтры","Filters")+(n?" · "+n:"")+(on?" ▴":" ▾");
 }
 more.onclick=()=>filters(!expand);
 const ui=StudioMaterialUI,all=ui.entries(studioMaterials.records);
 const count=id=>all.filter(x=>x.category===id);
 function choose(type,color=""){
  $("#materialType").value=type;$("#pigmentFamily").value=color;
  search();
 }
 function category(name,id,n,color="",sample=""){
  const b=node("button","",color?"family":"");
  b.dataset.type=id;b.dataset.color=color;
  if(sample){const dot=node("span","","catalog-dot");dot.style.background=sample;b.append(dot)}
  b.append(node("span",name),node("small",n+""));b.onclick=()=>choose(id,color);rail.append(b);
 }
 function mount(){
  rail.append(node("strong",say("Каталог","Catalogue")));
  category(say("Все материалы","All materials"),"",studioMaterials.records.length);
  for(const item of ui.categories.filter(c=>!["analysis","technology"].includes(c.id))){
   category(materialCategoryName(item.id),item.id,count(item.id).length);
   if(item.id==="pigments")for(const [i,name] of palette.entries()){
    category(name,item.id,count(item.id).filter(r=>pigmentGroup(r)===name).length,name,["#fafafa","#e2bf4c","#da7733","#b84039","#946cab","#406ac2","#418268","#865f46","#27262d"][i]);
   }
  }
  rail.append(node("strong",say("Отдельные разделы","Related")));
  for(const id of ["analysis","technology"])category(materialCategoryName(id),id,count(id).length);
 }
 function setup(kind,cfg,picker){
  const material=kind==="materials",compact=["materials","research","micro","treatments","publications","shelf"].includes(kind);
  if(previousKind!==kind){expand=false;previousKind=kind}
  if(dialog.open&&dialog.classList.contains("docked"))dialog.close();
  document.body.dataset.catalog=kind;lib.classList.toggle("compact",compact);
  lib.classList.toggle("embedded",window!==parent&&platformName.startsWith("embedded"));
  $("h1").textContent=material?say("Материалы","Materials"):$("#"+kind)?.textContent||say("Библиотека","Library");
  switcher.replaceChildren();rail.hidden=!material;more.hidden=!compact;filters(expand);
  if(!material)return;
  if(!rail.childElementCount)mount();
  const type=$("#materialType").value;
  for(const b of rail.querySelectorAll("button")){
   b.hidden=!!b.dataset.color&&type!=="pigments";
   b.setAttribute("aria-pressed",String(type===b.dataset.type&&(!b.dataset.color||b.dataset.color===familySelect.value)));
  }
  if($("#materialType").value==="pigments"){
   for(const [id,title] of [["list",say("Список","List")],["palette",say("Палитра","Palette")]]){
    const b=node("button",title);b.setAttribute("aria-pressed",String(cfg.mode===id));b.onclick=()=>{picker.value=id;picker.onchange();switcher.querySelector('[aria-pressed=true]')?.focus()};switcher.append(b);
   }
  }
 }
 split.addEventListener("change",()=>{
  if(dialog.open&&dialog.classList.contains("docked")&&!split.matches){
   const scroll=$("#reading").scrollTop;dialog.close();dialog.classList.remove("docked");
   dialog.showModal();$("#reading").scrollTop=scroll;
  }
 });
 function closeFocus(){
  if(!dialog.open&&returnFocus?.isConnected){returnFocus.focus({preventScroll:true});returnFocus=null}
 }
 dialog.addEventListener("close",()=>{if(!dialog.open){dialog.classList.remove("docked");closeFocus()}});
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&dialog.open&&dialog.classList.contains("docked")&&!document.querySelector("dialog:modal")){e.preventDefault();dialog.close()}
 });
 function show(){
  if(dialog.open)return;
  const dock=split.matches&&active?.isConnected&&["materials","research","micro"].includes(modeKey);
  dialog.classList.toggle("docked",!!dock);
  if(dock){dialog.show();active.focus({preventScroll:true});active.scrollIntoView({block:"nearest"})}
  else dialog.showModal();
 }
 function wire(row,title){
  row.addEventListener("click",e=>{if(!e.target.closest("button,a,summary,label,input,select,details"))title.click()});
  const activate=title.onclick;title.onclick=event=>{
   previous?.removeAttribute("aria-current");previous=row;row.setAttribute("aria-current","true");
   active=returnFocus=title;
   try{return activate(event)}finally{active=null}
  };
  title.onkeydown=e=>{
   if(!["ArrowUp","ArrowDown"].includes(e.key))return;
   const items=[...host.querySelectorAll(".entry-title")].filter(b=>b.offsetHeight);
   const next=items[items.indexOf(title)+(e.key==="ArrowDown"?1:-1)];
   e.preventDefault();if(!next)return;
   next.focus();next.scrollIntoView({block:"nearest"});
   if(split.matches&&["materials","research","micro"].includes(modeKey))next.click();
  };
 }
 return {setup,show,wire,toolbar};
})();

const layout=(()=>{
 const bar=node("div","","row density");
 $("#count").parentElement.before(bar);
 const prefs={},memory={},groups=new Map();
 let cfg,kind,columns,host;
 const common=["Название","Авторы","Издание","Год","Полный текст"];
 const fields={
  materials:["Материал","Образец","Формула / состав","Категория","Хронология"],
  treatments:["Методика","Авторы","Год","Материал","Задача"],
  research:["Метод","Назначение","Отбор пробы","Оборудование"],
  micro:["Реакция","Компонент","Наблюдение","Источник"],
  publications:common,shelf:common,pdfs:common
 };
 function write(){
  try{localStorage.setItem("studio.catalog.v1."+kind,JSON.stringify(cfg))}catch{}
 }
 function start(){
  $("#diagnosticSearch")?.remove();host=$("#results");groups.clear();bar.replaceChildren();
  kind=modeKey;columns=fields[kind];const desk=kind==="pdfs"&&$("#pdfScope").value==="desk";bar.hidden=!columns;
  host.classList.remove("dense-list","dense-grid");
  if(bar.hidden){cfg={mode:"cards"};return}
  if(!prefs[kind]){
   try{prefs[kind]=JSON.parse(localStorage.getItem("studio.catalog.v1."+kind))}catch{}
  }
  cfg=prefs[kind]||={mode:kind==="pdfs"?"cards":"list",hide:[],group:false};
  if(kind!=="pdfs"&&cfg.mode==="cards"){cfg.mode="list";write()}
  if(!Array.isArray(cfg.hide))cfg.hide=[];
  if(kind==="materials"&&cfg.mode==="palette"&&$("#materialType").value!=="pigments"){
   if(!host.dataset.initialized)$("#materialType").value="pigments";
   else cfg={...cfg,mode:"list"};
  }
  if(kind==="materials")host.dataset.initialized="true";
  const picker=node("select","");picker.id="catalogMode";picker.setAttribute("aria-label","Представление");
  for(const [id,name] of [["list","Компактный список"],...kind==="pdfs"?[["cards","Карточки"]]:[],["table","Таблица"],...kind==="materials"?[["palette","Цветовые образцы"]]:[]])picker.add(new Option(name,id));
  if(kind==="pdfs")try{localStorage.setItem("studio.pdf.layout",desk?"desk":"all")}catch{}
  if(kind==="pdfs")picker.add(new Option("Сводный каталог","desk"));
  CatalogPane.setup(kind,cfg,picker);
  picker.value=desk?"desk":cfg.mode;
  picker.onchange=()=>{
   if(picker.value==="desk"){$("#pdfScope").value="desk";search();return}
   if(desk)$("#pdfScope").value="all";
   cfg.mode=picker.value;prefs[kind]=cfg;if(cfg.mode==="palette")$("#materialType").value="pigments";write();search();
  };
  if(desk){bar.append(picker);return}
  const grouped=node("input","");grouped.id="catalogGrouping";grouped.type="checkbox";grouped.checked=cfg.group;
  grouped.onchange=()=>{cfg.group=grouped.checked;write();search()};
  const l=node("label",kind==="materials"?" Категории и цвета":" Группировать");l.prepend(grouped);bar.append(picker,l);
  if(kind==="materials"){
   const diag=node("button","Поиск по признакам","btn small");diag.id="diagnosticSearch";diag.onclick=()=>Diagnostics.find();CatalogPane.toolbar.append(diag);
  }
  if(kind==="pdfs")$("#pdfView").hidden=true;
  if(cfg.mode==="table"){
   const more=node("details","","columns");more.append(node("summary","Столбцы"));
   columns.forEach((title,i)=>{
    const b=node("input","");b.type="checkbox";b.disabled=!i;b.checked=!cfg.hide.includes(i);
    b.onchange=()=>{cfg.hide=b.checked?cfg.hide.filter(v=>v!==i):cfg.hide.concat(i);write();search();bar.querySelector("details").open=true};
    const label=node("label"," "+title);label.prepend(b);more.append(label);
   });bar.append(more);
  }
  if(cfg.group||cfg.mode!=="cards")host.classList.add("dense-list");
  if(cfg.mode==="palette"&&!cfg.group)host.classList.add("dense-grid");
 }
 function add(card,data,group,open,extra){
  const key=cfg.group?(group||"Прочее"):"";
  if(!groups.has(key)){
   let container=host;
   if(cfg.group){
    const box=node("details","","catalog-group"),summary=node("summary",key);
    const id=kind+"/"+key;box.open=memory[id]!==false;box.ontoggle=()=>{memory[id]=box.open};
    container=node("div","","group-body "+(cfg.mode==="cards"?"group-cards":cfg.mode==="palette"?"dense-grid":""));
    box.append(summary,container);host.append(box);
   }
   if(cfg.mode==="table"){
    const wrap=node("div","","table-scroll"),table=node("table","","catalog-table"),head=table.createTHead().insertRow();
    for(const [i,title] of columns.entries())if(!cfg.hide.includes(i)){const th=node("th",title);th.scope="col";head.append(th)}
    wrap.append(table);container.append(wrap);container=table.createTBody();
   }
   groups.set(key,container);
  }
  const target=groups.get(key);
  if(kind==="materials"&&cfg.mode==="list")data=[data[0],data[1],data[2],data[5]];
  if(kind==="materials"&&cfg.mode==="table")data=data.slice(0,5);
  if(["research","micro"].includes(kind)&&cfg.mode==="list")data=data.slice(0,3);
  if(kind==="treatments"&&cfg.mode==="list")data=[data[0],data[3],data.slice(1,3).filter(Boolean).join(" · ")];
  if(cfg.mode==="cards"){target.append(card);return}
  const table=cfg.mode==="table",row=table?target.insertRow():node(["publications","shelf"].includes(kind)?"article":"div","","compact-entry"+(cfg.mode==="palette"?" sample-entry":""));
  const title=node("button",data[0],"entry-title");title.type="button";title.onclick=open||(()=>{
   const d=$("#reader");$("#reading").scrollTop=0;$("#readTitle").textContent=data[0];$("#reading").replaceChildren(card);d.showModal();
  });
  CatalogPane.wire(row,title);
  if(!table){
   if(kind==="materials")row.classList.add("material-card");
   if(["research","micro"].includes(kind))row.classList.add("research-method-card");
   const action=card.matches("[data-treatment]")?card:card.querySelector("[data-treatment]");
   if(action){title.dataset.treatment=action.dataset.treatment;title.classList.add("treatment-card");row.classList.add("protocol-card")}
  }
  data.forEach((v,i)=>{
   if(table&&cfg.hide.includes(i)||!table&&cfg.mode==="palette"&&i>1||!table&&i&&!v)return;
   const cell=table?row.insertCell():node("span","","col-"+i);
   if(!i){cell.append(title);if(extra)cell.append(extra)}
   else if(!table&&kind==="materials"&&i===3){cell.title=say("Источников","Sources");cell.append(v)}
   else cell.append(v||"—");
   if(!table)row.append(cell);
  });
  if(kind==="materials"){
   const status=card.querySelector(".science-status");
   if(status){status.classList.add("catalog-state");status.setAttribute("aria-label",status.textContent);title.after(status)}
  }
  if(!table&&["publications","shelf"].includes(kind)){
   const links=card.lastElementChild,read=links.querySelector(".primary");
   if(read){
    const show=title.onclick;title.onclick=()=>{previous?.removeAttribute("aria-current");previous=row;row.setAttribute("aria-current","true");read.click()};
    const details=node("button",say("Сведения","Details"),"btn small");details.onclick=show;links.append(details);
   }else title.onclick=()=>{ $("#readTitle").textContent=data[0];$("#reading").replaceChildren(card);$("#reader").showModal() };
   const excerpt=card.querySelector("mark")?.parentElement;
   if(excerpt)row.append(excerpt);
   row.append(links);
  }
  if(!table)target.append(row);
 }
 return {start,add,get mode(){return cfg?.mode||"cards"}};
})();
const Diagnostics=(()=>{
 const E=MaterialEvidence,records=studioMaterials.records;
 const history=[],back=$("#readingBack"),jump=$("#jumpEvidence"),reader=$("#reader"),content=$("#reading");
 function actions(){
  back.hidden=!history.length;
  jump.hidden=!content.querySelector(".observations");
 }
 function follow(open){
  if(reader.open){
   history.push({nodes:[...content.childNodes],title:$("#readTitle").textContent,y:content.scrollTop,focus:document.activeElement});
   if(history.length>12)history.shift();
  }
  open();actions();
 }
 back.onclick=()=>{
  const prev=history.pop();if(!prev)return;
  content.replaceChildren(...prev.nodes);
  $("#readTitle").textContent=prev.title;actions();
  prev.focus?.focus({preventScroll:true});content.scrollTop=prev.y;
 };
 jump.onclick=()=>content.querySelector(".observations")?.scrollIntoView({block:"start"});
 reader.addEventListener("close",()=>{history.length=0;back.hidden=jump.hidden=true});
 new MutationObserver(actions).observe(content,{childList:true});
 const byId=id=>records.find(x=>x.id===id);
 function button(label,fn){const b=node("button",label,"btn small");b.type="button";b.onclick=fn;return b}
 function show(title){
  const d=$("#reader"),body=$("#reading");body.replaceChildren();$("#readTitle").textContent=title;
  CatalogPane.show();body.scrollTop=0;return body;
 }
 function original(body,n){
  const p=STUDIO_OPEN_PDF_CATALOG.find(x=>x.sourceUrl===E.book&&Number(x.year)===2022&&x.pageCount===46);
  if(p||window.webkit?.messageHandlers?.restoration)body.append(button("С. А. Писарева · PDF "+n+" →",async e=>{
   try{
    if(!p)await StudioLocal.loadManaged(nativeRequest);
    const matches=STUDIO_OPEN_PDF_CATALOG.filter(x=>x.sourceUrl===E.book&&Number(x.year)===2022&&x.pageCount===46);
    if(matches.length!==1)throw Error("Нет однозначного совпадения в библиотеке");
    await pdfOpen({...matches[0],bundled:true},n);
   }catch(err){e.currentTarget?.setAttribute("title",err.message);body.append(node("p",err.message))}
  }));
  scienceLink(body,{url:E.book,title:"С. А. Писарева · Идентификация материалов грунта и пигментов, 2022 · с. "+(2*n-4)+"–"+(2*n-3)});
 }
 function openTest(t){
  const body=show(t.name);
  methodSection(body,"Определяемый компонент",t.component);
  methodSection(body,"Объект и границы применения",t.ids.map(k=>byId(k).name).join(" · ")+". Ранее отделённая представительная микропроба известного слоя. При отсутствии пробы требуется отдельное согласование нового отбора.");
  methodSection(body,"Организация исследования",E.risk);
  methodSection(body,"Оборудование","Микроскоп, чистые предметные стёкла, микропипетки, раздельные инструменты. Описание публикации не заменяет лабораторный регламент.");
  methodSection(body,"Реактивы и условия по публикации",t.medium);
  methodSection(body,"Наблюдаемый результат",t.signal);
  methodSection(body,"Ошибки интерпретации",t.limit);
  methodSection(body,"Контроль","Сопоставить с известной пробой близкой матрицы и холостой пробой. При несработавшем контроле результат не интерпретировать. AIC, Spot Tests, с. 3.");
  if(t.by)methodSection(body,"Ссылка на метод в публикации",t.by);
  scienceLink(body,{title:t.source,url:t.url});
  scienceLink(body,{title:"AIC · отбор и контроли, с. 1–3",url:E.aic+"#page=5"});
  if(t.page)original(body,t.page);else body.append(button("AIC · открыть страницу в ридере",()=>Reader.source(E.aic,Number(t.url.split("#page=")[1]))));
  const safety=disclosure(body,"Справочные данные по опасным веществам");
  for(const [title,code] of [["Сероводород","0337"],["Свинец","0368"]])
   scienceLink(safety,{title:"NIOSH · "+title,url:"https://www.cdc.gov/niosh/npg/npgd"+code+".html"});
  const links=disclosure(body,"Материалы и сравнение");links.open=true;
  for(const id of t.ids)links.append(button(byId(id).name,()=>follow(()=>openMaterial(byId(id)))));
 }
 function methods(body,r){
  const p=E.profiles[r.id],tests=E.tests.filter(t=>t.ids.includes(r.id));
  const box=node("section","","observations");body.append(box);
  box.append(node("h3","Диагностика"),node("small","Наблюдения без экспертного заключения","sub"));
  if(p){
   if(p.form)methodSection(box,"Морфология частиц",p.form);
   const optic=p.page?disclosure(box,"Микроскопия · поляризованный свет"):box;
   if(p.micro&&!r.claims.some(c=>c.conflicts.length&&c.text===p.micro))optic.append(node("p",p.micro));
   if(r.microchemical){
    const chem=disclosure(box,"Микрохимические признаки · отделённая проба");
    chem.append(node("p",r.microchemical.text));evidenceLink(chem,r.microchemical.locator);
   }
   if(r.powderPlate){
    const powder=disclosure(box,"Сравнить сухой пигмент в таблице образцов");
    powder.append(node("p","Стереосъёмка порошка. Общая шкала 5 мм приведена в первой строке таблицы на PDF 4. Сравнение не устанавливает состав отдельных зёрен."));
    evidenceLink(powder,r.powderPlate);
    if(r.powderPlate.pdf!==4)evidenceLink(powder,StudioScienceReview.locate("pub167",4,{table:2}));
   }
   if(r.plates){
    const slides=disclosure(box,"Микрофотографии в издании · "+r.plates.length);
    for(const c of r.plates){slides.append(node("p",c.text));evidenceLink(slides,c.locator)}
   }
   if(p.impurity)methodSection(box,"Возможные примеси",p.impurity);
   if(p.elements)disclosure(box,"Приборные исследования").append(node("p",p.elements+" · "+p.check));
   else if(p.check)box.append(node("p",p.check));
   evidenceLink(box,p.locator);
   for(const c of r.claims)for(const issue of c.conflicts){
    box.prepend(node("h3","Расхождение источников","negative"),node("p",c.text),node("p",issue.text,"negative"));
    evidenceLink(box,issue.locator,true);
   }
   const c=E.constants[r.id];
   if(c){
    methodSection(optic,"Оптические константы минеральной фазы",c[1]+" Приведены справочные данные минерала. Они не заменяют измерения препарата с учётом среды, ориентации и длины волны.");
    scienceLink(optic,{title:"Webmineral · "+c[0]+" · Optical Data",url:"https://www.webmineral.com/data/"+c[0]+".shtml"});
   }
  }
  if(r.id==="cotton-canvas"){
   const pic=node("img","");pic.src=E.cotton;pic.alt="Хлопковые волокна, сканирующая электронная микроскопия";pic.style.maxWidth="100%";
   box.append(pic,node("p","СЭМ · видны уплощённые ленты с поворотами. Увеличение и масштаб не указаны. Иллюстрация для сравнения формы, без измерений."));
   scienceLink(box,{url:"https://commons.wikimedia.org/wiki/File:C21a.jpg",title:"Featheredtar · C21a.jpg · оригинал без изменений · CC BY 3.0"});
   scienceLink(box,{url:"https://creativecommons.org/licenses/by/3.0/",title:"Условия лицензии"});
  }
  if(tests.length){
   const reactions=disclosure(box,tests.every(t=>t.id==="torsion")?"Физическая проба волокна":"Микрохимия · только отделённая проба");
   for(const t of tests){reactions.append(button(t.name,()=>follow(()=>openTest(t))),node("p",t.signal+" "+t.limit));scienceLink(reactions,{title:t.source,url:t.url})}
  }

  const g=disclosure(box,"План исследования · семь групп");
  g.append(node("p","Общие возможности оборудования. Применимость к данному материалу и допустимость отбора оцениваются отдельно."));
  for(const [title,sample,text,id] of E.groups){
   const a=disclosure(g,title);a.append(node("strong",sample),node("p",text));
   const m=STUDIO_RESEARCH_METHODS.find(x=>x.id===id);
   if(m)a.append(button(m.title,()=>{ $("#reader").close();openResearchMethod(m)}));
   if(id==="microchem")scienceLink(a,{url:E.aic+"#page=5",title:"AIC · Spot Tests"});
  }
  const gaps=[!p&&"Оптика частиц",!r.microchemical&&!tests.some(t=>t.id!=="torsion")&&"Реакция для материала",p&&!E.constants[r.id]&&"Количественные оптические константы",!r.plates&&r.id!=="smalt"&&"Микрофотография с масштабом"].filter(Boolean);
  if(!p)box.append(node("small","Обработка микроскопических данных не завершена. ","sub"));
  if(gaps.length)disclosure(box,"Пробелы данных").append(node("p",gaps.join(" · "),"sub"));
  if(r.id==="indigo")box.append(node("p","Неприменимо · прямая идентификация индиго по РФА. Писарева, с. 42–43."));
  if(r.id==="smalt"){
   box.append(button("Микрошлифы · рис. 3–4, с. 6",()=>Reader.source("10.3390/arts10020025",6)));
   methodSection(disclosure(box,"Микрофотографии · условия съёмки"),"Микрофотографии LADiPA-COLMICH","Рис. 3 и 4. Оптика ×20, шкала 100 мкм. СЭМ ×200 и ×350, шкалы 100 и 50 мкм соответственно. Это примеры конкретных слоёв двух картин Вильяльпандо. Режим освещения оптических кадров в подписях не указан.");
  }
  if(r.id==="smalt")scienceLink(box,{title:"Смальта · микрошлиф El Triunfo de la Iglesia, оптика ×20 и СЭМ ×200 · Arts 2021, 10(2), 25",url:"https://doi.org/10.3390/arts10020025"});
  box.append(document.createElement("br"),button("Сравнить по признакам",()=>follow(find)));
 }
 function list(q){
  const out=$("#results");out.replaceChildren();
  $("#msg").textContent="Только отделённые пробы · лабораторные методы. Окончательный вывод делает специалист.";
  $("#clip").hidden=$("#outside").hidden=$("#foot").hidden=true;
  const tests=E.tests.filter(t=>normalize([Object.values(t),...t.ids.map(id=>byId(id).name)].join(" ")).includes(normalize(q)));
  $("#count").textContent="Аналитические пробы · "+tests.length;
  for(const t of tests){
   const card=node("button","","research-method-card");card.onclick=()=>openTest(t);
   card.append(node("strong",t.name),node("span",t.signal),node("small",t.source,"sub"));
   layout.add(card,[t.name,t.component,t.signal,t.source],t.page?"Минеральные материалы":"Органические материалы",card.onclick);
  }
 }
 const labels={color:"Цвет",layer:"Слой",form:"Морфология",optics:"Оптика",test:"Результат пробы",element:"Элемент",compound:"Соединение",period:"Период",impurity:"Примесь"};
 function evaluate(r,f){
  const p=E.profiles[r.id],yes=[],no=[],unknown=[];
  const hit=new Set();
  const check=(key,v)=>{if(!f[key])return;if(v===true)hit.add(key);(v==null?unknown:v?yes:no).push(labels[key]+" · "+f[key])};
  check("color",r.pigmentColor?pigmentGroup(r)===f.color:null);
  for(const k of ["form","optics","impurity"])check(k,p?.[k]?p[k]===f[k]:null);
  check("element",p?p.elements.split(" ").includes(f.element)?true:null:null);
  check("compound",r.formula===f.compound?true:null);
  check("test",E.tests.some(t=>t.signal===f.test&&t.ids.includes(r.id))?true:null);
  check("layer",({pigments:"Красочный слой",grounds:"Грунт",varnishes:"Покрытие",wood:"Основа",supports:"Основа"})[r.category]===f.layer?true:null);
  const y=Number(f.period);check("period",Number.isFinite(r.dateOrder)?r.dateOrder<=y:null);
  const distinctive=hit.has("optics")&&hit.has("form");
  const analytic=["test","element","compound"].some(k=>hit.has(k));
  const category=distinctive&&analytic?"Характерные признаки и аналитические данные":distinctive?"Характерное сочетание морфологии и оптики":analytic?"Групповые аналитические признаки":hit.has("form")||hit.has("optics")?"Отдельные микроскопические признаки":"Только общие признаки и контекст";
  const conflicts=no.filter(s=>s.startsWith(labels.period)||s.startsWith(labels.optics)&&hit.has("form"));
  return {r,yes,no,unknown,category,conflicts};
 }
 function find(){
  const body=show("Поиск по диагностическим признакам"),form=node("div","","diagnostic-fields"),results=node("div","");
  body.append(node("p","Предварительный отбор. Проверьте, относятся ли наблюдения к одному слою и зерну. Рассмотрите смесь, загрязнение, продукты деградации и реставрационные добавки. Совпадение формулы или групповой пробы не подтверждает идентификацию. Период сравнивается с началом справочной хронологии."),form,results);
  const profiles=Object.values(E.profiles),values=k=>[...new Set(profiles.map(x=>x[k]).filter(Boolean))];
  const opts={color:palette,layer:["Красочный слой","Грунт","Покрытие","Основа"],form:values("form"),optics:values("optics"),test:E.tests.map(t=>t.signal),element:[...new Set(profiles.flatMap(p=>p.elements.split(" ").filter(Boolean)))].sort(),compound:[...new Set(records.map(r=>r.formula).filter(Boolean))].sort(),period:[1000,1400,1500,1600,1700,1800,1850,1900,1950,2000,2025],impurity:values("impurity")};
  const input={},qualifiers={};
  function run(){
   const f=Object.fromEntries(Object.keys(input).map(k=>[k,qualifiers[k].value==="present"?input[k].value:""]));
   const pending=Object.keys(input).filter(k=>qualifiers[k].value!=="present"&&qualifiers[k].value!=="unexamined")
    .map(k=>[labels[k],input[k].value,StudioScienceReview.states[qualifiers[k].value]].filter(Boolean).join(" · "));
   results.replaceChildren();if(pending.length)results.append(node("p","Вне положительного отбора · "+pending.join(" / "),"sub"));if(!Object.values(f).some(Boolean))return;
   const matches=records.map(r=>evaluate(r,f)).filter(x=>x.yes.length);
   results.append(node("h3","Кандидаты · "+matches.length));
   for(const section of ["Характерные признаки и аналитические данные","Характерное сочетание морфологии и оптики","Групповые аналитические признаки","Отдельные микроскопические признаки","Только общие признаки и контекст"]){
    const group=matches.filter(m=>m.category===section);if(!group.length)continue;
    results.append(node("h3",section+" · "+group.length));
    for(const {r,yes,no,unknown,conflicts} of group.sort((a,b)=>a.r.name.localeCompare(b.r.name,"ru"))){
    const item=node("div","","matches"),p=E.profiles[r.id];
    item.append(button(r.name,()=>follow(()=>openMaterial(r))),node("p","Совпадает · "+yes.join(" / ")),node("p","Расхождения · "+(no.join(" / ")||"не выявлены"),"negative"),node("p","Не сопоставлено · "+(unknown.join(" / ")||"нет пропусков среди выбранных признаков")));
    if(conflicts.length)item.append(node("strong","Существенное расхождение для однородного исходного слоя · "+conflicts.join(", "),"negative"));
    const check=p?.check||r.methods||"Сопоставить пробу с эталоном и уточнить слой.";
    item.append(node("p","Следующее исследование · "+check),node("small","Подтверждение требует независимого исследования и заключения специалиста."));
    if(p)evidenceLink(item,p.locator);
    const sources=(r.bibliography||[{key:r.source}]).map(x=>studioMaterials.sources[x.key]).filter(Boolean);
    if(sources[0])scienceLink(item,sources[0]);
    const t=E.tests.find(t=>t.signal===f.test&&t.ids.includes(r.id));if(t)scienceLink(item,{url:t.url,title:t.source});
    if(parent!==window)item.append(button("К лабораторной пробе…",()=>parent.postMessage({kind:"diagnostic-result",id:r.id,summary:["Гипотеза · "+r.name,section,"Совпало · "+yes.join(", "),"Расхождения · "+(no.join(", ")||"не выявлены"),"Не сопоставлено · "+(unknown.join(", ")||"нет"),"Проверить · "+check,p&&"Писарева, 2022 · PDF "+p.page+" · "+E.book,t?.source,sources[0]?.url].filter(Boolean).join("\n")},"*")));
    results.append(item);
   }}
  }
  for(const [k,name] of Object.entries(labels)){
   const l=node("label",name),s=node("select","");s.id="sign-"+k;s.add(new Option("Не задано",""));
   for(const v of opts[k])s.add(new Option(String(v),String(v)));
   const state=node("select","");state.setAttribute("aria-label",name+" · результат");
   for(const [code,label] of Object.entries(StudioScienceReview.states))state.add(new Option(label,code));
   state.value="unexamined";qualifiers[k]=state;
   input[k]=s;s.onchange=()=>{state.value=s.value?"present":"unexamined";run()};state.onchange=run;l.append(s,state);form.append(l);
  }
  form.append(button("Сбросить",()=>{for(const s of Object.values(input))s.value="";for(const s of Object.values(qualifiers))s.value="unexamined";run()}));
 }
 return {list,methods,find};
})();
function search(){
 layout.start();
 if(modeKey!=="pdfs")document.body.classList.remove("desk-mode");
 if(modeKey!=="treatments")$("#msg").textContent="";
 page=0;
 $("#pigmentNote").hidden=true;
 const rawQuery=$("#q").value.trim();
 if(!["micro","treatments","research","pdfs"].includes(modeKey)&&rawQuery&&window.StudioSearch){
  const vocabulary=[...allPapers().map(r=>r.title),...(window.studioMaterials?.records||[]).map(r=>r.name),...dictionary.map(r=>r.title)];
  const suggestions=window.StudioSearch.suggest(rawQuery,vocabulary,5).filter(x=>normalize(x)!==normalize(rawQuery));
  const holder=$(".suggestions");holder.replaceChildren();
  for(const value of suggestions){const b=node("button",value);b.onclick=()=>{$("#q").value=value;search()};holder.append(b)}
 }else if(!rawQuery){const holder=$(".suggestions");holder.replaceChildren();for(const pair of [["Осетровый клей","Sturgeon glue"],["Левкас","Gesso"],["Дублирование","Lining"],["Темпера","Tempera"],["Лак","Varnish"],["Кракелюр","Craquelure"]]){const b=node("button",say(...pair));b.onclick=()=>{clearFilters();$("#q").value=b.textContent;search()};holder.append(b)}}
 $("#foot").hidden=["pdfs","materials","micro","research","treatments"].includes(modeKey);
 if(modeKey==="pdfs"){$("#page").textContent="";renderPdfLibrary();return}
 pdfRenderToken++;$("#results").classList.remove("pdf-compact","pdf-visual");
 if(modeKey==="micro"){Diagnostics.list(rawQuery);return}
 if(modeKey==="materials"){renderMaterials();return}
 if(modeKey==="treatments"){renderTreatments(rawQuery);return}
 if(modeKey==="research"){renderResearchMethods(rawQuery);return}
 const query=rawQuery,full=normalize(query),terms=full?full.split(" ").map(variants):[];
 const [lang,kind,medium,topic,pub]=["#lang","#kind","#medium","#topic","#publisher"].map(k=>$(k).value);
 outside.hidden=!full||modeKey!=="publications";
 if(full)outside.href="https://scholar.google.com/scholar?q="+encodeURIComponent(query+" "+say("реставрация живописи","painting conservation"));
 else outside.removeAttribute("href");
 results=[];
 const list=modeKey==="guides"?readingList:modeKey==="words"?dictionary:modeKey==="shelf"?allPapers().filter(r=>Reader.local(r)):allPapers();
 for(const r of list){
  if(lang&&r.lang!==lang||kind&&r.type!==kind||medium&&!r.medium.includes(medium)||pub&&r.publisher!==pub||topic&&!r.subjects.includes(topic)&&!(saved.has(keyOf(r))&&topics[topic][2].test(savedIndex(r))))continue;
  const body=saved.has(keyOf(r))?savedIndex(r):Reader.index.get(r.url)||"";
  let rank=window.StudioSearch?window.StudioSearch.rank(query,r,body):0;
  if(!window.StudioSearch){
   const match=(s,w)=>w.length<4?(" "+s+" ").includes(" "+w+" "):s.includes(w);
   if(!terms.every(set=>set.some(w=>match(r.search,w)||body&&match(body,w))))continue;
   rank=(saved.has(keyOf(r))?8:0)+(r.detail?3:0)+(full&&r.name.includes(full)?30:0)+(r.type==="article"?1:0);
   for(const set of terms)if(set.some(w=>match(r.name,w)))rank+=5;
  }else if(full&&rank<=0)continue;
  rank+=(saved.has(keyOf(r))?8:0)+(r.detail?2:0)+(r.type==="article"?1:0);
  results.push({r,rank});
 }
 results.sort((a,b)=>b.rank-a.rank);
 renderPage();
}
function materialCategoryName(category){return window.StudioMaterialUI?.label(category,language==="en")||category}
function evidenceLink(box,loc,withTitle=false){
 const source=studioMaterials.sources[loc.key];
 const row=node("div","","science-citation"),label=StudioScienceReview.describe(loc);
 if(withTitle)scienceLink(box,source);
 const local=loc.web?Reader.offline.has(loc.web):!!loc.sha256&&STUDIO_OPEN_PDF_CATALOG.some(x=>x.sha256===loc.sha256);
 if(local){
  const btn=node("button",label+" →","btn small"),error=node("small","","sub");
  btn.type="button";btn.dataset.evidence=loc.key;
  btn.onclick=async()=>{error.textContent="";btn.disabled=true;try{await Reader.at(loc,source)}catch(e){error.textContent=e.message}finally{btn.disabled=false}};
  row.append(btn,error);
 }else{
  const a=external(node("a",label+" ↗","science-link"));
  const url=new URL(StudioScienceReview.editions[loc.key]?.url||source.url);
  if(loc.pdf&&/\.pdf$/i.test(url.pathname))url.hash="page="+loc.pdf;
  else if(loc.section&&!url.hash)url.hash=":~:text="+encodeURIComponent(loc.section);
  a.href=url.href;row.append(a);
 }
 box.append(row);
 return local;
}
function publicationGroups(r){
 const result=new Map();
 function add(loc,key,why){
  const id=loc?.sha256||loc?.web||key;
  if(!id)return;
  if(!result.has(id))result.set(id,{key,refs:new Map()});
  const group=result.get(id),address=loc?StudioScienceReview.describe(loc):why;
  if(!group.refs.has(address))group.refs.set(address,{loc,why});
 }
 for(const claim of r.claims||[]){
  add(claim.locator,claim.locator.key,claim.checked?"Сверенный тезис":"Проверка открыта");
  for(const loc of claim.independent)add(loc,loc.key,"Независимый источник");
  for(const item of claim.conflicts)add(item.locator,item.locator.key,"Расхождение");
 }
 for(const b of r.bibliography||[])add(b.evidence?.target,b.key,b.evidence?.target?(b.evidence.direct?"Связь с тезисом":"Контекст"):"Нет точного указателя");
 return result;
}
function publicationsFor(body,r){
 const groups=publicationGroups(r),panel=disclosure(body,"Литература · "+groups.size);
 panel.classList.add("references");
 for(const {key,refs} of groups.values()){
  const work=node("section","");scienceLink(work,studioMaterials.sources[key]);
  for(const {loc,why} of refs.values()){
   work.append(node("small",why,"sub"));if(loc)evidenceLink(work,loc);
  }
  panel.append(work);
 }
}
function reviewBasis(box,r){
 if(!r.claims?.length)return;
 const detail=disclosure(box,"Основания сверки · "+r.claims.length);
 detail.append(node("p","Сверка относится только к перечисленным наблюдениям. Экспертное заключение не зарегистрировано.","sub"));
 for(const c of r.claims){
  detail.append(node("strong",c.text));
  const local=evidenceLink(detail,c.locator,!r.bibliography);
  detail.append(node("p",[
   c.bibliography?"Библиография сверена с изданием":"Библиография требует сверки",
   local?"Полный текст в библиотеке":"Наличие локальной копии не подтверждено",
   c.checked?"Утверждение сверено":"Содержательная проверка открыта",
   c.independent.length?"Есть второе независимое основание":"Независимое подтверждение не зафиксировано",
   c.conflicts.length?"Есть расхождение":"Систематическая проверка противоречий не завершена"
  ].join(" · "),"sub"));
  for(const other of c.independent)evidenceLink(detail,other,!r.bibliography);
  for(const issue of c.conflicts){
   detail.append(node("p",issue.text,"negative"));evidenceLink(detail,issue.locator,!r.bibliography);
  }
 }
}
function scienceBadge(rec){
 const states=window.studioMaterials.verificationStates;
 let idx=states.indexOf(rec.verification);
 if(idx<0||idx===2&&!(rec.review?.specialist&&rec.review?.date&&rec.review?.reference))idx=0;
 const badge=node("span",say(states[idx],["Not verified","Checked against sources","Reviewed by specialist","Partially supported","Needs clarification"][idx]),"science-status level-"+idx);
 badge.title=rec.auditScope||say("Отметка относится к содержанию карточки","Status applies to the card");
 return badge;
}
function scienceHeader(rec){
 const row=node("div","","science-header");
 row.append(scienceBadge(rec));
 if(rec.auditScope)row.append(node("span",rec.auditScope,"sub"));
 if(rec.reviewHistory?.length)row.append(node("span",rec.reviewHistory.at(-1).date,"sub"));
 if(rec.legacyIds?.length)row.append(node("span","Объединены записи · "+[rec.id,...rec.legacyIds].join(" / "),"sub"));
 return row;
}
function scienceLink(container,ref,locator){
 if(!ref||!/^https:\/\//.test(ref.url))return;
 const row=node("div","","science-citation"),a=external(node("a",ref.title+" ↗","science-link"));
 a.href=ref.url;row.append(a,node("span",[ref.kind,locator].filter(Boolean).join(" · "),"sub"));
 container.append(row);
}
function resolveMaterial(id){
 const db=window.studioMaterials;
 return db.records.find(r=>r.id===(db.mergedRecords[id]?.canonical||id));
}
function openMaterial(rec){
 const dialog=$("#reader"),body=$("#reading");$("#readTitle").textContent=rec.name;body.replaceChildren();
 const fields=[[say("Краткое описание","Summary"),rec.summary],[say("Химический состав / строение","Composition / structure"),rec.formula],[say("История и применение","History and use"),rec.origin],[say("Хронология","Chronology"),rec.period],[say("Датирующее значение","Dating significance"),rec.dating],[say("Ограничения","Limitations"),rec.limits],[say("Примечание","Notes"),rec.notes]];
 const grid=node("div","","material-detail-grid");
 body.append(scienceBadge(rec));
 if(rec.aliases?.length)body.append(node("p",rec.aliases.join(" · "),"sub"));
 const chronology=disclosure(body,say("История и датировка","History and dating"));
 if(rec.pigmentColor){const section=document.createElement("section"),h=node("h3",say("Ориентировочный цвет","Approximate colour")),p=node("p",rec.pigmentColor.label+" — "+rec.pigmentColor.note),sw=node("span","","material-swatch");sw.style.backgroundColor=rec.pigmentColor.cssName;sw.setAttribute("role","img");sw.setAttribute("aria-label",say("Ориентировочный цвет: ","Approximate colour: ")+rec.pigmentColor.label);section.append(h,sw,p);chronology.append(section)}
 if(rec.chronology){
  const c=rec.chronology;
  const labels=[["discovery","Первое получение"],["industry","Промышленное производство"],["firstArt","Первое применение в искусстве"],["europe","Европа"],["russia","Россия"]];
  fields.push(["Исторические свидетельства",labels.filter(([k])=>c[k]).map(([k,label])=>label+" — "+c[k]).join(" · ")],["Контекст пробы","Отделите авторский слой и грунт от поновлений, реставрационных добавок, загрязнений, примесей и продуктов старения. Название и элементный сигнал не датируют объект."]);
 }
 if(rec.latinName)fields.unshift([say("Латинское / научное название","Latin / scientific name"),rec.latinName]);
 const seen=new Set();
 for(const [title,value] of fields){
  if(!value||seen.has(normalize(value))||/^(?:нет (данных|отдельного)|не (установлен|извест|указан|определ)|сведений нет|требует уточнения)/i.test(value))continue;
  seen.add(normalize(value));const section=document.createElement("section");section.append(node("h3",title),node("p",value));([rec.summary,rec.formula,rec.limits,rec.latinName].includes(value)?grid:chronology).append(section)}
 body.append(grid);
 if(rec.methods)methodSection(body,"Методы и оборудование",rec.methods);
 Diagnostics.methods(body,rec);
 if(chronology.childElementCount>1)body.append(chronology);else chronology.remove();
 protocolLinks(body,protocols.methods.filter(r=>r.materials.some(k=>resolveMaterial(k)?.id===rec.id)));
 if(rec.claims?.length)publicationsFor(body,rec);
 reviewBasis(body,rec);
 if(rec.technologyBase){
  const base=rec.technologyBase;
  const open=node("button","Основания по материалу · "+base.name,"btn small");open.onclick=()=>openMaterial(base);body.append(open);
 }
 const cites=body;
 const keys=rec.bibliography||(rec.analysisName?[]:[{key:rec.source}]);
 for(const item of rec.claims?.length?[]:keys){
  const ev=item.evidence;
  scienceLink(cites,studioMaterials.sources[item.key],ev?ev.reason:item.locator);
  if(ev?.target)evidenceLink(cites,ev.target);
 }
 if(rec.analysisName){
  const key=({"GC-MS":"gcms",Microscopy:"optical","LC-MS/MS":"lcms"})[rec.analysisName]||rec.analysisName.toLowerCase();
  const method=STUDIO_RESEARCH_METHODS.find(r=>r.id===key);
  for(const id of method?.sources||[])scienceLink(body,STUDIO_RESEARCH_SOURCES[id]);
  if(!method)for(const id of new Set(rec.support.map(r=>r.source)))scienceLink(body,studioMaterials.sources[id]);
 }
 if(rec.priorSources?.length){
  const extra=node("details","");extra.append(node("summary",say("Дополнительные ссылки прежнего издания","Earlier references")));
  for(const key of rec.priorSources)scienceLink(extra,studioMaterials.sources[key]);
  body.append(extra);
 }
 CatalogPane.show();dialog.scrollTop=0;body.scrollTop=0;
}
const treatments=window.StudioTreatments;
for(const [id,caption,values] of [
 ["#treatmentGroup","Все направления",treatments.groups],
 ["#treatmentStatus","Опубликованные методики",["operations"]],
 ["#treatmentMethod","Все исследования",STUDIO_RESEARCH_METHODS.map(m=>m.id)]
]){
 const select=$(id);
 select.replaceChildren(new Option(caption,""));
 for(const v of values)select.add(new Option(v==="operations"?"Категории операций":id==="#treatmentMethod"?STUDIO_RESEARCH_METHODS.find(m=>m.id===v).title:v,v));
 select.onchange=search;
}
function treatmentMethods(r){return r.methods.map(id=>STUDIO_RESEARCH_METHODS.find(m=>m.id===id))}
const protocols=StudioProtocols,selectedProtocols=new Set();
const advanced=node("details","","protocol-advanced");
advanced.append(node("summary","Расширенный поиск"),$("#treatmentMethod"));
$("#treatmentTools").append(advanced);
const protocolFilters=[
 ["author","Автор",r=>r.publication.authors.split(", ")],
 ["org","Организация",r=>[r.publication.org]],
 ["material","Материал",r=>[r.material]],
 ["formula","Состав",r=>r.facts.filter(f=>f.name==="Состав").map(f=>f.text)],
 ["damage","Состояние",r=>[r.damage]],
 ["operation","Операция",r=>[r.operation]],
 ["task","Задача",r=>[r.task]],
 ["year","Год",r=>[String(r.publication.year)]],
 ["proof","Данные",r=>protocols.levels.filter((_,i)=>r.proof[i])]
];
for(const [id,title,get] of protocolFilters){
 const s=node("select","");s.id="protocol-"+id;s.setAttribute("aria-label",title);
 s.add(new Option(title,""));
 for(const v of [...new Set(protocols.methods.flatMap(get))].sort((a,b)=>a.localeCompare(b,"ru")))s.add(new Option(v,v));
 s.onchange=search;advanced.append(s);
}
const compareProtocols=node("button","Сопоставить","btn small"),resetProtocols=node("button","Сбросить выбор","btn small");
const compareBar=node("div","","compare-bar row");compareBar.append(compareProtocols,resetProtocols);$("#treatmentTools").after(compareBar);
function refreshSelection(){
 compareProtocols.disabled=selectedProtocols.size<2;
 compareProtocols.textContent="Сопоставить · "+selectedProtocols.size;
 resetProtocols.hidden=!selectedProtocols.size;
}
resetProtocols.onclick=()=>{selectedProtocols.clear();search()};
compareProtocols.onclick=()=>{
 const body=$("#reading"),dialog=$("#reader"),rows=[...selectedProtocols];
 $("#readTitle").textContent=rows[0].task;
 const grid=node("div","","protocol-grid");body.replaceChildren(grid);
 for(const r of rows){
  const cell=node("article","");grid.append(cell);
  cell.append(node("h3",r.title),node("p",r.publication.authors+" · "+r.publication.year));
  methodSection(cell,"Основа и состояние",r.base+" · "+r.damage);
  methodSection(cell,"Материал",r.material);
  protocolFacts(cell,r);
  cell.append(node("small",protocols.cite(r)));treatmentSources(cell,r);
 }
 dialog.showModal();dialog.scrollTop=0;body.scrollTop=0;
};
function protocolFacts(body,r){
 const audit=disclosure(body,"Проверка источника");
 for(const f of r.facts){methodSection(body,f.name,f.text);audit.append(node("p",f.name+" · "+protocols.locator(f.ref)+(f.measured?" · число сверено":"")))}
}
function protocolLinks(body,rows){
 if(!rows.length)return;
 const box=disclosure(body,"Опубликованные методики · "+rows.length);
 for(const r of rows){
  const b=node("button",r.title+" · "+r.publication.authors+" ("+r.publication.year+")","btn small");
  b.onclick=()=>Reader.method(r);box.append(b);
 }
}
function openProtocol(r){
 const body=$("#reading"),dialog=$("#reader"),p=r.publication;
 $("#readTitle").textContent=r.title;body.replaceChildren();
 body.append(node("p",r.group+" → "+r.operation,"sub"),node("strong",p.authors+" · "+p.year+" · "+p.org));
 methodSection(body,"Область применения",r.base+" · "+r.damage);
 methodSection(body,"Материалы",r.material);
 methodSection(body,"Полнота описания",protocols.levels.filter((_,i)=>r.proof[i]).join(" · ")||(r.id==="exhibit-dose"?"Режим экспонирования":"Цифровой процесс"));

 methodSection(body,"Разработка",r.developer);
 body.append(node("p","Редакционная карточка · без экспертной проверки","sub"));
 protocolFacts(body,r);
 for(const c of protocols.changes.filter(x=>x.method===r.id))methodSection(body,"Авторская адаптация · "+protocols.locator(c.ref),c.author+" · "+c.text);
 for(const c of protocols.cases.filter(x=>x.method===r.id))methodSection(body,"Применение · "+protocols.locator(c.ref),c.title);
 methodSection(body,"Публикация",p.authors+". "+p.title+". "+p.edition);
 scienceLink(body,{title:p.doi?"DOI "+p.doi:"Издание · "+p.year,url:p.doi?"https://doi.org/"+p.doi:p.url});
 if(["early","H25"].includes(r.source)){
  methodSection(body,"Сопоставление редакций · 1979 и 2013","С. 118–119 оригинала 1979 г. уже содержат 5 % ПВБ в этиловом спирте, ширину полос и 80 °C. Поздняя глава (EPUB 25–26) называет также изопропиловый спирт. Это различие текстов, дата изменения не установлена. На с. 120 раннее ограничение для ветхого хрупкого холста относится к методу в целом, в позднем тексте (EPUB 27) оно сформулировано для кромок. Это не разрешение применять метод при ветхости.");
  methodSection(disclosure(body,"Пагинация"),"Позиции в издании","1979 · печатные с. 117–121, PDF 119–123. 2013 · с. 93–113 по ссылке в № 2 за 2023 г., с. 14. Позиции EPUB относятся только к текстовой копии.");
 }
 for(const id of r.materials){
  const m=resolveMaterial(id);if(!m)continue;
  const b=node("button",m.name,"btn small");b.onclick=()=>{dialog.close();openMaterial(m)};body.append(b);
 }
 protocolLinks(body,protocols.methods.filter(x=>x!==r&&x.task===r.task));
 Reader.tabs(r);treatmentSources(disclosure(body,"Страницы и сверка"),{refs:r.source==="H25"?[...r.refs,"M48","Z15"]:r.refs});
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;body.scrollTop=0;
}
function renderTreatments(query){
 const out=$("#results");out.replaceChildren();
 $("#clip").hidden=$("#outside").hidden=$("#foot").hidden=true;
 const group=$("#treatmentGroup").value,legacy=$("#treatmentStatus").value==="operations",method=$("#treatmentMethod").value;
 $("#msg").textContent=legacy?"Общие категории для навигации. В число методик не входят.":"Экспертная проверка не завершена";
 for(const s of document.querySelectorAll("#treatmentTools [id^=protocol-]"))s.hidden=legacy;
 compareProtocols.hidden=legacy;refreshSelection();
 const terms=normalize(query).split(" ").filter(Boolean),all=legacy?protocols.operations:protocols.methods;
 const records=all.filter(r=>{
  if(group&&group!==r.group||method&&!r.methods.includes(method))return false;
  if(!legacy&&protocolFilters.some(([id,,get])=>{const v=$("#protocol-"+id).value;return v&&!get(r).includes(v)}))return false;
  const fields=normalize([JSON.stringify(r),...r.refs.map(k=>treatments.web[k]?.[0]||treatments.resolve(k,[]).label),r.history?protocols.publications.early.authors:"",...r.materials.map(k=>resolveMaterial(k)?.name),...treatmentMethods(r).map(m=>m.title)].join(" "));
  return terms.every(t=>fields.includes(t));
 });
 $("#count").textContent=(legacy?"Категории":"Методики")+" · "+records.length+" из "+all.length+(legacy?"":" · Публикации · "+new Set(records.map(r=>r.source)).size);
 if(!records.length)out.append(node("p","Нет совпадений. Измените запрос или сбросьте фильтры."));
 for(const r of records){
  const b=node("button","","research-method-card treatment-card");b.dataset.treatment=r.id;
  b.append(node("span",r.group,"sub"),node("strong",r.title));
  if(legacy){b.append(node("span",r.scope));b.onclick=()=>{if(r.steps)openTreatment(r);else{$("#treatmentStatus").value="";clearFilters();$("#protocol-operation").value=r.title;search()}};layout.add(b,[r.title,"","","",r.scope],r.group,b.onclick);continue}
  const p=r.publication,box=node("article","","protocol-card");
  b.append(node("span",p.authors+" · "+p.year),node("strong",r.material),node("span",r.base+" · "+r.damage));
  b.onclick=()=>Reader.method(r);box.append(b);
  const a=node("button",p.org+" · "+protocols.compact(r)+" ↗","btn small");
  a.setAttribute("aria-label",p.title+" · "+p.edition);
  a.onclick=async()=>{
   if(r.publication.access==="HTML")return Reader.method(r);
   const temp=node("div","");await treatmentSources(temp,r);
   const link=temp.querySelector(".method-page");
   if(link){await link.onclick();if(!$("#pdfViewer").open)openProtocol(r)}else if(treatments.web[r.refs[0]])temp.querySelector("a")?.click();else openProtocol(r);
  };
  box.append(a);
  if(protocols.methods.some(x=>x!==r&&x.task===r.task)){
   const l=node("label"," "+r.task),c=node("input","");c.type="checkbox";c.checked=selectedProtocols.has(r);
   c.onchange=()=>{
    if(c.checked&&selectedProtocols.size&&[...selectedProtocols][0].task!==r.task){c.checked=false;$("#msg").textContent="Сначала сбросьте выбор для задачи «"+[...selectedProtocols][0].task+"».";return}
    if(c.checked)selectedProtocols.add(r);else selectedProtocols.delete(r);refreshSelection();
   };l.prepend(c);box.append(l);
  }
  layout.add(box,[r.title,p.authors,p.year,r.material,r.task],r.group,b.onclick,box.querySelector("label"));
 }
}
function methodSection(parent,title,value){
 if(!value)return;
 const section=node("section","");
 section.append(node("h3",title),node("p",value));parent.append(section);
}
function disclosure(parent,title){
 const box=node("details","","method-more");
 box.append(node("summary",title));parent.append(box);return box;
}
async function treatmentSources(parent,r){
 if(window.webkit?.messageHandlers?.restoration){
  try{await StudioLocal.loadManaged(nativeRequest)}
  catch(e){parent.append(node("p","Локальная библиотека недоступна · "+e.message))}
 }
 for(const ref of r.refs){
  const web=treatments.web[ref];
  if(web){scienceLink(parent,{title:web[0],url:web[1]});continue}
  const {record,page,label}=treatments.resolve(ref,STUDIO_OPEN_PDF_CATALOG);
  const where=protocols.locator(ref)+(protocols.locator(ref).startsWith("с.")?" · PDF "+page:"");
  const section=node("section","","method-ref");
  if(r.refs.find(k=>k[0]===ref[0])===ref)section.append(node("p",label));
  parent.append(section);
  if(!record){section.append(node("small",where+" · нет однозначного совпадения с локальным изданием"));continue}
  const open=node("button",where+" →","btn small method-page");
  open.dataset.page=page;
  open.onclick=async()=>{
   try{
    await pdfOpen({...record,bundled:true},page);
    if(!$("#pdfViewer").open)throw Error($("#pdfStatus").textContent||"Файл недоступен");
   }catch(e){open.textContent=where+" · "+e.message}
  };
  section.append(open);
  const p=record.textPages?.find(x=>x.page===page);
  if(p?.text){
   const text=disclosure(section,p.ocr?"Текст страницы с OCR · сверить с оригиналом":"Исходный текст страницы");
   text.append(node("p",p.text,"method-text"));
  }
  if(record.doi&&r.refs.find(k=>k[0]===ref[0])===ref)scienceLink(section,{title:"DOI "+record.doi,url:"https://doi.org/"+record.doi});
  if(record.sourceUrl&&r.refs.find(k=>k[0]===ref[0])===ref)scienceLink(section,{title:"Страница публикации",url:record.sourceUrl});
 }
}
function openTreatment(r){
 const body=$("#reading"),dialog=$("#reader");
 $("#readTitle").textContent=r.title;body.replaceChildren();
 body.append(node("p",[r.group,r.alias,r.status==="Описание случая"?"Категория":r.status].join(" · "),"sub"));
 protocolLinks(body,protocols.methods.filter(x=>x.op===r.id));
 methodSection(body,"Назначение и показания",r.scope);
 methodSection(body,"Ход работы и материалы по публикациям",r.steps);
 methodSection(body,"Ограничения, совместимость и риски",r.limit);
 methodSection(body,"Что контролировать · редакционные ориентиры",r.result);
 methodSection(body,"Сопоставление источников и условий",r.comparison);
 const more=disclosure(body,"Варианты, история и атрибуция");
 methodSection(more,"Варианты",r.variants.join(" • ")||"Отдельно не выделены");
 methodSection(more,"Рецептура по источнику",r.recipe||"Полная рецептура не приведена в карточке");
 methodSection(more,"Исторические сведения",r.history||"Дата разработки не установлена");
 methodSection(more,"Разработка",r.author||"Авторство не установлено");
 methodSection(more,"Адаптация",r.modifier||"Автор адаптации не установлен");
 const links=disclosure(body,"Связанные исследования и материалы");
 for(const id of r.materials){
  const material=resolveMaterial(id);if(!material)continue;
  const item=node("button",material.name,"btn small");item.onclick=()=>{dialog.close();openMaterial(material)};links.append(item);
 }
 if(r.related){
  const related=treatments.rows.find(m=>m.id===r.related);
  const item=node("button",related.title,"btn small");item.onclick=()=>{dialog.close();openTreatment(related)};links.append(item);
 }
 for(const m of treatmentMethods(r)){
  const b=node("button",m.title,"btn small");b.onclick=()=>{dialog.close();openResearchMethod(m)};links.append(b);
 }
 body.append(node("h3","Публикации и первоисточники"),node("p","Библиографическая сверка частичная. Авторы публикаций указаны отдельно от разработчиков. Экспертного заключения нет.","sub"));
 const sources=node("div","");body.append(sources);
 dialog.showModal();dialog.scrollTop=0;
 return treatmentSources(sources,r);
}

function renderResearchMethods(rawQuery){
 const out=$("#results");out.replaceChildren();$("#clip").hidden=true;$("#outside").hidden=true;$("#msg").textContent="";$("#page").textContent="";$("#prev").disabled=true;$("#next").disabled=true;
 const q=normalize(rawQuery),group=$("#methodGroup").value,all=window.STUDIO_RESEARCH_METHODS||[];
 const terms=q?q.split(" ").filter(Boolean):[];
 const fields=r=>[r.title,r.family,r.equipment,r.result,r.access,r.claims?.[0]?.text,r.verification,r.principle,r.applications,r.targets,r.sample,r.nondestructive,r.limits,r.interpretation,r.factors,r.complements,...r.sources.flatMap(k=>[window.STUDIO_RESEARCH_SOURCES[k]?.title||"",window.STUDIO_RESEARCH_SOURCES[k]?.kind||""])].join(" ");
 const list=all.filter(r=>(!$("#methodStatus").value||r.verification===$("#methodStatus").value)&&(!group||r.group===group)&&terms.every(t=>normalize(fields(r)).includes(t)));
 $("#count").textContent=say("Методов: ","Methods: ")+all.length+" · "+say("показано: ","shown: ")+list.length;
 if(!list.length){out.append(node("p",say("По заданным условиям методы не найдены.","No methods match these filters.")));return}
 for(const r of list){
  const card=node("article","","research-method-card"),top=node("div","","research-method-top");
  const groups={composition:say("Состав","Composition"),structure:say("Структура","Structure"),condition:say("Диагностика","Diagnostics"),monitoring:say("Мониторинг","Monitoring")};
  top.append(node("span",groups[r.group],"sub"));
  card.append(top,node("h2",r.title),node("p",say("Неразрушающий характер — ","Non-destructive status — ")+r.nondestructive,"research-method-principle"));
  const footer=node("div","","research-method-footer");footer.append(node("span",say("Источники · ","Sources · ")+r.sources.length,"sub"),node("span",say("Подробности →","Details →"),"research-method-open"));card.append(footer);
  card.tabIndex=0;card.setAttribute("role","button");card.addEventListener("click",()=>openResearchMethod(r));card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openResearchMethod(r)}});layout.add(card,[r.title,r.applications,r.sample,r.equipment],groups[r.group],()=>openResearchMethod(r));
 }
}
function openResearchMethod(r){
 const body=$("#reading"),dialog=$("#reader");$("#readTitle").textContent=r.title;body.replaceChildren();
 const labels=[["result","Что фиксировать"],["access","Доступность и контроль"],["family","Тип исследования"],["equipment","Оборудование"],["principle",say("Научный принцип","Scientific principle")],["applications",say("Применение в реставрации","Conservation applications")],["targets",say("Материалы и компоненты","Materials and components")],["sample",say("Требования к образцу","Sample requirements")],["nondestructive",say("Неразрушающий характер","Non-destructive status")],["limits",say("Ограничения","Limitations")],["interpretation",say("Интерпретация и точность","Interpretation and precision")],["factors",say("Факторы и возможные ошибки","Factors and possible errors")],["complements",say("Сочетание с другими методами","Complementary methods")]];
 const grid=node("div","","material-detail-grid");
 const extra=disclosure(body,"Оборудование, интерпретация и ограничения");
 for(const [key,label] of labels)methodSection(["equipment","interpretation","factors","complements"].includes(key)?extra:grid,label,r[key]);
 body.prepend(grid);
 body.prepend(scienceBadge(r));
 reviewBasis(body,r);
 body.append(node("h3",say("Научные источники","Scientific sources")));
 for(const key of r.sources)scienceLink(body,window.STUDIO_RESEARCH_SOURCES[key]);
 CatalogPane.show();dialog.scrollTop=0;
}
$("#methodGroup").onchange=search;
function reviewMatches(r,value){
 if(!value)return true;
 if(value==="independent")return r.claims?.some(c=>c.independent.length);
 if(value==="conflict")return r.claims?.some(c=>c.conflicts.length);
 if(value==="unresolved")return r.bibliography?.some(b=>b.evidence&&!b.evidence.target);
 if(value==="plates")return !!r.plates?.length;
 return (r.verification||"Не проверено")===value;
}
for(const field of ["#materialStatus","#methodStatus"]){
 const select=$(field);
 select.replaceChildren(new Option(say("Любой статус проверки","All verification states"),""),...studioMaterials.verificationStates.map((v,i)=>new Option(say(v,["Not verified","Checked against sources","Reviewed by specialist","Partially supported","Needs clarification"][i]),v)));
 if(field==="#materialStatus")for(const [id,label] of [["independent","Два источника для одного утверждения"],["conflict","Есть расхождение"],["unresolved","Без точной привязки"],["plates","Срезы древесины с масштабом"]])select.add(new Option(label,id));
 select.onchange=search;
}

const pigmentGroup=r=>r.group.replace(/ органические$/,"");
const palette=["Белые","Жёлтые","Оранжевые","Красные","Фиолетовые","Синие","Зелёные","Коричневые","Чёрные"];
const familySelect=$("#pigmentFamily");
familySelect.add(new Option(say("Все цвета","All colours"),""));
for(const name of palette)familySelect.add(new Option(name,name));
familySelect.onchange=search;
$("#pigmentNote").textContent=say("Цвет на экране ориентировочный. Вид пигмента зависит от связующего, дисперсности, концентрации и сохранности. По образцу нельзя идентифицировать пигмент.","Screen colours are approximate. Binder, particle size, concentration and condition affect appearance. Do not identify pigments by these samples.");
function renderMaterials(){
 const out=$("#results");out.replaceChildren();$("#clip").hidden=true;$("#outside").hidden=true;$("#msg").textContent="";$("#page").textContent="";$("#prev").disabled=true;$("#next").disabled=true;
 const rawQuery=$("#q").value.trim(),query=normalize(rawQuery),category=$("#materialType").value,sort=$("#materialSort").value,records=window.studioMaterials?.records||[];
 let list=window.StudioMaterialUI.entries(records,category);
 if(!category)list=list.filter(r=>!r.analysisName&&!r.technologyBase);
 const pigments=category==="pigments";
 familySelect.hidden=!pigments;
 if(!pigments)familySelect.value="";
 if(pigments&&familySelect.value)list=list.filter(r=>pigmentGroup(r)===familySelect.value);
 if(query&&resolveMaterial(rawQuery)&&!category)list=[resolveMaterial(rawQuery)];
 else if(query){list=list.map(r=>({r,rank:window.StudioSearch?window.StudioSearch.score(rawQuery,{title:r.name,meta:[r.id,...(r.aliases||[]),...r.claims?.map(c=>c.text)||[],r.verification,r.category,r.group,r.summary,r.latinName,r.pigmentColor?.label,r.formula,r.origin,r.period,r.dating,r.methods,r.limits,r.notes].join(" ")}):Number(normalize([r.name,r.category,r.group,r.latinName,r.formula,r.origin,r.period,r.dating,r.methods,r.limits,r.notes].join(" ")).includes(query))})).filter(x=>x.rank>0).sort((a,b)=>b.rank-a.rank).map(x=>x.r)}
 if($("#materialStatus").value)list=list.filter(r=>reviewMatches(r,$("#materialStatus").value));
 if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name,"ru"));
 else if(!query)list.sort((a,b)=>(a.dateOrder==null||b.dateOrder==null?Number(a.dateOrder==null)-Number(b.dateOrder==null):sort==="reverse"?b.dateOrder-a.dateOrder:a.dateOrder-b.dateOrder)||a.name.localeCompare(b.name,"ru"));
 $("#pigmentNote").hidden=!list.some(r=>r.pigmentColor);
 if(layout.mode==="palette")list=list.filter(r=>r.pigmentColor);
 if(pigments)list.sort((a,b)=>palette.indexOf(pigmentGroup(a))-palette.indexOf(pigmentGroup(b)));
 if(category)$("#count").textContent=[materialCategoryName(category),familySelect.value,list.length].filter(x=>x!=="").join(" · ");
 else $("#count").textContent=say("Материалы · ","Materials · ")+list.length+" / "+records.length;
 if(!list.length)out.append(node("p",say("По этому запросу ничего не найдено.","No entries match this search.")));
 let previous="";
 for(const r of list){
  if(pigments&&layout.mode==="cards"&&!$("#catalogGrouping")?.checked&&previous!==pigmentGroup(r)){
   previous=pigmentGroup(r);out.append(node("h3",previous+" · "+list.filter(x=>pigmentGroup(x)===previous).length,"family-title"));
  }
  const card=node("article","","material-card"),head=node("div","","material-card-head"),categoryLabel=node("span",materialCategoryName(r.category),"material-category cat-"+r.category);
  if(!category)head.append(categoryLabel);
  if(!pigments&&r.group&&r.group!==categoryLabel.textContent)head.append(node("span",r.group,"sub"));
  if(r.pigmentColor){const sw=node("span","","material-swatch");sw.style.backgroundColor=/^[a-z]+$/i.test(r.pigmentColor.cssName||"")?r.pigmentColor.cssName:"transparent";sw.setAttribute("role","img");sw.setAttribute("aria-label",say("Ориентировочный цвет: ","Approximate colour: ")+r.pigmentColor.label);sw.title=say("Ориентировочный цвет","Approximate colour");head.append(sw)}
  card.append(head,node("h2",r.name));if(r.latinName)card.append(node("p",r.latinName,"material-latin"));
  if(!r.formula&&!r.latinName)card.append(node("p",r.summary||r.origin||"","material-summary"));
  const properties=[r.formula,r.period].filter(Boolean).join(" · ");if(properties)card.append(node("p",properties,"material-property"));
  card.append(scienceBadge(r));
  card.setAttribute("tabindex","0");card.setAttribute("role","button");card.setAttribute("aria-label",say("Открыть подробности: ","Open details: ")+r.name);
  card.addEventListener("click",()=>openMaterial(r));card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openMaterial(r)}});layout.add(card,[r.name,head.querySelector(".material-swatch")?.cloneNode(true),r.formula||r.latinName||r.summary,categoryLabel.textContent,r.period,String(publicationGroups(r).size||"—")],r.pigmentColor?pigmentGroup(r):categoryLabel.textContent,()=>openMaterial(r));
 }
}

if(window.StudioMaterialUI){const type=$("#materialType");type.replaceChildren(new Option(say("Все категории","All categories"),""),...window.StudioMaterialUI.categories.map(c=>new Option(language==="en"?c.en:c.ru,c.id)))}
$("#materialType").onchange=search;$("#materialSort").onchange=search;

function renderPage(){
 $("#clip").hidden=true;$("#msg").textContent="";
 const out=$("#results");out.replaceChildren();
 const pages=window.StudioMaterialImport?.pageCount(results.length,perPage)||0;
 $("#count").textContent=say("Найдено ","Matches ")+results.length+" / "+(modeKey==="shelf"?allPapers().filter(Reader.local).length:allPapers().length);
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
  head.append(node("span",r.lang.toUpperCase()+" · "+(types[r.type]||r.type),"tag"),node("span",r.source,"sub"));
  for(const key of r.medium.slice(0,2)){const m=mediaTypes.find(x=>x[0]===key);if(m)head.append(node("span",say(m[1],m[2]),"tag"));}
  card.append(head,node("h2",r.title));
  if(r.author)card.append(node("p",r.author,"sub"));
  const year=r.year||r.source.match(/(?:18|19|20)\d{2}/)?.[0]||(r.url.includes("/conserving-canvas/")?"2023":r.title.match(/(?:18|19|20)\d{2} г\./)?.[0]);
  if(year&&!r.source.includes(year))head.append(node("span",String(year),"sub"));
  if(Reader.local(r))head.append(node("span",say("На устройстве","Offline"),"tag"));
  if(r.type==="note"&&r.detail)card.append(node("p",r.detail));
  if(saved.has(keyOf(r))&&$("#q").value.trim()){
   const text=saved.get(keyOf(r)),lower=text.toLowerCase().replace(/ё/g,"е");
   const token=normalize($("#q").value).split(" ").sort((a,b)=>b.length-a.length).find(t=>lower.includes(t));
   if(token){
    const i=lower.indexOf(token),excerpt=node("p","","sub");
    excerpt.append((i>70?"…":"")+text.slice(Math.max(0,i-70),i),node("mark",text.slice(i,i+token.length)),text.slice(i+token.length,i+token.length+95)+(text.length>i+token.length+95?"…":""));
    card.append(excerpt);
   }
  }
  const links=node("div","","row");
  const directPdf=/\.pdf(?:$|[?#])|file\.ashx\?/i.test(r.url);
  const label=directPdf?say("Открыть / скачать PDF","Open / download PDF"):r.type==="volume"?say("Открыть выпуск","Open issue"):r.type==="index"?say("К указателю","Open index"):say("К источнику","Open source");
  const a=external(node("a",label+" ↗","btn small primary"));a.href=r.url;
  if(directPdf)a.setAttribute("download","");
  const copy=node("button",say("Копировать ссылку","Copy reference"),"btn small");
  copy.onclick=async()=>{
   const value=[r.author,r.title,r.source,r.url].filter(Boolean).join("\n");
   try{await navigator.clipboard.writeText(value);copy.textContent=say("Скопировано","Copied")}
   catch{const box=$("#clip");box.hidden=false;box.value=value;box.focus();box.select();$("#msg").textContent=say("Скопируйте выделенную запись вручную.","Copy the selected reference manually.")}
  };
  if(r.type!=="note"){
   const read=node("button",saved.has(keyOf(r))?say("Читать","Read"):say("Добавить текст","Add text"),"btn small");
   read.onclick=()=>openText(r);
   const available=Reader.local(r),online=!/artistic-heritage-\d+\.aspx/.test(r.url)&&!r.personal&&window.webkit?.messageHandlers?.restoration&&["article","material","poster"].includes(r.type)&&r.url.startsWith("https://");
   const menu=disclosure(links,"Ещё");
   if(available||online){
    const primary=node("button",available?"Читать":"Читать онлайн","btn small primary");
    primary.onclick=()=>Reader.article(r);links.prepend(primary);
    if(!available){const save=node("button","Скачать в библиотеку","btn small");save.onclick=()=>Reader.article(r,true);menu.append(save)}
   }else links.prepend(node("small","Только библиография · текст не подключён"));
   a.removeAttribute("download");a.textContent="Сайт издателя ↗";a.className="btn small";
   menu.append(a,copy,read);
  }else links.append(a,copy);
  card.append(links);layout.add(card,[r.title,r.author,r.source,year,Reader.local(r)?"На устройстве":directPdf?"Ссылка PDF":"Ссылка"],types[r.type]||r.source);
 }
 $("#prev").disabled=!page;$("#next").disabled=(page+1)*perPage>=results.length;
 page=pages?Math.max(0,Math.min(page,pages-1)):0;
 $("#page").textContent=pages?(page+1)+" / "+pages:"";
}
for(const id of ["prev","next"])$("#"+id).onclick=()=>{page+=id==="prev"?-1:1;renderPage();$("#count").scrollIntoView()};
$("#clear").onclick=()=>{clearFilters();resetPdfFacets();search();$("#q").focus()};
let localSearchDelay;
$("#q").oninput=()=>{clearTimeout(localSearchDelay);if(modeKey==="pdfs")pdfRenderToken++;if(modeKey==="pdfs"&&$("#q").value.trim())localSearchDelay=setTimeout(search,170);else search()};for(const el of document.querySelectorAll("select"))el.onchange=search;
search();

// Personal library. Only the two public endpoints in the reference CSP receive fixed requests.
const libraryStatus=$("#importStatus");
function shelfButton(ru,en,fn){
 const b=node("button",say(ru,en),"btn secondary small");b.onclick=fn;$("#personal").append(b);return b;
}
async function addPaper(meta,text){
 if(!text.trim()||text.length>3000000||!meta.slice(1,4).every(Boolean)||!/^https?:\/\//i.test(meta[4]))throw Error("metadata");
 if(/https:\/\/(ru|en)\.wiki(pedia|books)\.org\//.test(meta[4])&&Array.from(customs.values()).some(r=>r.title===meta[1]&&r.url.split("?")[0]===meta[4].split("?")[0]))return false;
 const key="paper:"+JSON.stringify(meta);
 if(saved.has(key)||allPapers().some(r=>r.url===meta[4]&&r.title===meta[1]&&saved.has(keyOf(r))))return false;
 await storeText(key,text);restoreCopy(key,text);return true;
}
shelfButton("+ Статья","+ Article",()=>{
 const body=$("#reading");body.replaceChildren();$("#readTitle").textContent=say("Своя статья","Personal article");
 const fields=[["Название","Title"],["Авторы или организация","Authors or institution"],["Издание и год","Source and year"],["Ссылка на источник или DOI в виде https://doi.org/…","Source URL or DOI URL"],["Методики, материалы","Methods, materials"],["Текст","Full text"]].map(([ru,en],i)=>{
  const label=node("label",say(ru,en)),el=node(i===5?"textarea":"input","");
  el.style.cssText="display:block;width:100%;margin:4px 0 12px";el.maxLength=i===5?3000000:2500;label.append(el);body.append(label);return el;
 });
 const ok=node("button",say("Сохранить","Save"),"btn primary"),warn=node("p","","sub");
 ok.onclick=async()=>{
  const [title,author,source,url,tags,text]=fields.map(x=>x.value.trim());
  ok.disabled=true;
  try{
   if(!await addPaper([/[а-яё]/i.test(text)?"ru":"en",title,author,source,url,tags],text)){warn.textContent=say("Уже сохранено","Already saved");return}
   refreshSources();modal.close();$("#shelf").click();
  }catch{warn.textContent=say("Проверьте название, авторство, издание, ссылку https://, текст и доступ к хранилищу.","Check title, authors, source, URL, text and storage.")}
  finally{ok.disabled=false}
 };
 body.append(ok,warn);modal.showModal();modal.scrollTop=0;fields[0].focus();
});
const pmcList="10413966 10815848 8399542 12732464 9226190 12808634 7641158 5381772 7117676 4959045 10653331 10096612 10214379 11353507 5599643 8514046 5506911 7591493 8446710".split(" ").map(n=>"PMC"+n);
const ruList=["Реставрация живописи","Кракелюр","Левкас","Паволока","Темпера","Олифа","Иконопись","Лессировка","Подмалёвок","Грунт (живопись)","Дублирование (живопись)","Реставрация","Масляная живопись","Лак (живопись)","Яичная темпера","Киноварь","Азурит","Свинцовые белила","Ультрамарин","Смальта","Краплак","Охра","Гуммиарабик","Рыбий клей","Даммара","Мастика (смола)"];
const apiRoot="https://www.ebi.ac.uk/europepmc/webservices/rest/";
function articleXML(xml,id){
 const doc=new DOMParser().parseFromString(xml,"application/xml");
 if(doc.querySelector("parsererror")) throw Error("XML");
 if(doc.getElementsByTagNameNS("*","error").length&&!doc.getElementsByTagNameNS("*","article").length)return null;
 const m=doc.querySelector("article-meta"),body=doc.querySelector("article > body");
 const pmcid=m?.querySelector('article-id[pub-id-type="pmc"],article-id[pub-id-type="pmcid"]')?.textContent.trim();
 if(pmcid&&pmcid.replace(/^PMC/i,"")!==id.slice(3))throw Error("Wrong article");
 if(!m||!body||doc.querySelector("parsererror"))throw Error("XML");
 const txt=(el,sel)=>el.querySelector(sel)?.textContent.trim()||"";
 const licence=m.querySelector(":scope > permissions > license");
 const match=licence&&new XMLSerializer().serializeToString(licence).match(/https?:\/\/creativecommons\.org\/(?:licenses\/by(?:-nc|-sa|-nc-sa)?|publicdomain\/zero)\/[1-4]\.0\//i);
 if(!match)return null;
 const authors=[...m.querySelectorAll('contrib[contrib-type="author"]')].map(a=>[txt(a,"given-names"),txt(a,"surname")].filter(Boolean).join(" ")||txt(a,"collab")||txt(a,"string-name")).filter(Boolean).join(", ");
 const title=txt(m,"article-title"),year=txt(m,"pub-date year"),doi=txt(m,'article-id[pub-id-type="doi"]');
 const source=[txt(doc,"journal-title")||"PubMed Central",year,doi,match[0]].filter(Boolean).join(" · ");
 const blocks=el=>Array.from(el?.querySelectorAll("title,p,tr,ref")||[]).filter(n=>!n.parentElement.closest("p,ref,tr")).map(n=>n.localName==="tr"?Array.from(n.children,c=>c.textContent.trim()).join(" | "):n.textContent.trim()).filter(Boolean).join("\n\n");
 const content=blocks(body);if(content.length<400||!authors||!title)return null;
 return [[/[а-яё]/i.test(title)?"ru":"en",title,authors,source,"https://pmc.ncbi.nlm.nih.gov/articles/"+id+"/",Array.from(m.querySelectorAll("kwd"),n=>n.textContent).join(", ")],
 [txt(m,"copyright-statement"),licence.textContent.trim(),match[0],"Text extraction · formatting changed, illustrations excluded",blocks(m.querySelector("abstract")),content,blocks(doc.querySelector("article > back"))].filter(Boolean).join("\n\n")];
}
let activeDownload=null;
async function getPublic(url){
 const controller=new AbortController();activeDownload.controller=controller;
 const timer=setTimeout(()=>controller.abort(),25000);
 try{
  const res=await fetch(url,{headers:/^https:\/\/((ru|en)\.wiki(pedia|books)|commons\.wikimedia)\.org\//.test(url)?{"Api-User-Agent":"RestorationStudio/2.7.0 (https://github.com/vit2282001-sys/restoration-studio)"}:{},signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!res.ok)throw Error(String(res.status));return await res.text();
 }finally{clearTimeout(timer)}
}
async function fetchPaper(id){
 const urls=[apiRoot+id+"/fullTextXML","https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:"+id.slice(3)+"&metadataPrefix=pmc"];
 const errors=[];
 let missing=false;
 for(const i of [activeDownload.prefer,1-activeDownload.prefer]){
  if(activeDownload.stop)return null;
  try{
   const paper=articleXML(await getPublic(urls[i]),id);
   if(paper){activeDownload.prefer=i;return paper}
   missing=true;
  }catch(e){
   if(activeDownload.stop)return null;
   if(e.message==="429")throw e;
   if(e.message==="404")missing=true;
   errors.push((i?"PMC ":"Europe PMC ")+e.message);
  }
 }
 if(missing)return null;
 throw Error(errors.join(" / "));
}
const fieldsWiki=[
 ["Реставрация и техника","Conservation and techniques",
 ruList.join("|")+"|Консервация (искусство)|Энкаустика|Реставрация икон|Масляные краски|Доска (иконопись)|Холст|Клеевая живопись|Позолота|Имприматура",
 "Conservation and restoration of paintings|Conservation and restoration of panel paintings|Conservation and restoration of cultural property|Conservation science (cultural property)|Lining of paintings|Inpainting|Craquelure|Gesso|Tempera|Oil painting|Icon painting|Panel painting|Glaze (painting technique)|Varnish|Canvas|Gilding|Bole (color)",
 "Реставрация|Техники живописи|Иконопись|Материалы живописи","Conservation and restoration of cultural heritage|Painting techniques|Painting materials"],
 ["Химия пигментов","Pigment chemistry",
 "Пигмент|Белила|Свинцовые белила|Оксид цинка|Диоксид титана|Киноварь|Аурипигмент|Реальгар|Берлинская лазурь|Охра|Сиена|Умбра|Азурит|Малахит|Смальта|Ультрамарин|Ярь-медянка|Свинцовый сурик|Карбонат кальция|Гипс|Краплак|Кармин|Индиго|Ализарин|Лазурит|Кобальт синий",
 "Pigment|Lead white|Zinc oxide|Titanium dioxide|Orpiment|Realgar|Vermilion|Prussian blue|Azurite|Malachite|Verdigris|Ultramarine|Red lead|Ochre|Cobalt blue|Cadmium pigments|Lake pigment|Alizarin|Carmine|Smalt|Calcium carbonate|Gypsum",
 "Пигменты|Неорганические пигменты|Красители|Минеральные краски","Pigments|Inorganic pigments|Organic pigments|Dyes|Shades of blue"],
 ["Связующие, клеи и лаки","Binders, adhesives and varnishes",
 "Льняное масло|Высыхающие масла|Олифа|Полимеризация|Липиды|Жирные кислоты|Белки|Казеин|Коллаген|Желатин|Гуммиарабик|Крахмал|Целлюлоза|Смола|Канифоль|Шеллак|Мастика|Пчелиный воск|Поливинилацетат|Поливиниловый спирт|Поливинилбутираль|Акриловые смолы|Полиметилметакрилат|Сиккативы",
 "Drying oil|Linseed oil|Poppyseed oil|Walnut oil|Oil paint|Fatty acid|Triglyceride|Protein|Casein|Collagen|Gelatin|Animal glue|Isinglass|Starch|Cellulose|Gum arabic|Dammar gum|Mastic (plant resin)|Shellac|Copal|Rosin|Beeswax|Paraloid B-72|Polyvinyl acetate|Polyvinyl alcohol|Polyvinyl butyral|Acrylic resin|Polymerization",
 "Клеи|Смолы|Полимеры|Лакокрасочные материалы|Воски|Растительные масла","Adhesives|Resins|Waxes|Polymers|Drying oils|Coatings"],
 ["Растворители и очистка","Solvents and cleaning",
 "Растворитель|Растворимость|Полярность молекул|Этанол|Изопропиловый спирт|Ацетон|Этилацетат|Уайт-спирит|Скипидар|Пинен|Толуол|Ксилолы|Гель|Агароза|Агар-агар|Эмульсия|Поверхностно-активные вещества|Мицелла|Хелаты|Этилендиаминтетрауксусная кислота|Буферный раствор|Водородный показатель|Адсорбция|Диффузия",
 "Solvent|Solubility|Hansen solubility parameter|Chemical polarity|Ethanol|Isopropyl alcohol|Acetone|Ethyl acetate|White spirit|Turpentine|Pinene|Toluene|Xylene|Gel|Agarose|Emulsion|Surfactant|Micelle|Chelation|EDTA|Buffer solution|PH|Adsorption|Diffusion",
 "Растворители|Поверхностно-активные вещества|Коллоидная химия","Solvents|Surfactants|Colloidal chemistry|Gels"],
 ["Старение и исследования","Degradation and analysis",
 "Окисление|Автоокисление|Гидролиз|Омыление|Фотохимия|Фотодеструкция|Коррозия|Плесневые грибы|Гигроскопичность|Спектроскопия|Инфракрасная спектроскопия|Рентгенофлуоресцентный анализ|Хроматография|Тонкослойная хроматография|Люминесценция|Рентгенография|Микроскопия|Спектроскопия комбинационного рассеяния",
 "Oxidation|Autoxidation|Hydrolysis|Saponification|Metal soap|Photochemistry|Photodegradation|Biodeterioration|Hygroscopy|Infrared spectroscopy|Raman spectroscopy|X-ray fluorescence|X-ray diffraction|Gas chromatography–mass spectrometry|Thin-layer chromatography|Ultraviolet fluorescence|Infrared reflectography|Microscopy",
 "Спектроскопия|Хроматография|Аналитическая химия|Фотохимия","Spectroscopy|Chromatography|Analytical chemistry|Photochemistry"],
 ["Общая химия","General chemistry",
 "Химия|Органическая химия|Неорганическая химия|Физическая химия|Аналитическая химия|Биохимия|Химическая связь|Химическое равновесие|Окислительно-восстановительные реакции|Кислоты|Основания (химия)|Соли|Кинетика химических реакций|Катализ|Комплексные соединения|Химия высокомолекулярных соединений",
 "Chemistry|Organic chemistry|Inorganic chemistry|Physical chemistry|Analytical chemistry|Biochemistry|Chemical bond|Chemical equilibrium|Redox|Acid|Base (chemistry)|Salt (chemistry)|Chemical kinetics|Catalysis|Coordination complex|Polymer chemistry",
 "Химия|Органическая химия|Неорганическая химия|Физическая химия|Биохимия|Химические соединения|Химические элементы","Chemistry|Organic chemistry|Inorganic chemistry|Physical chemistry|Biochemistry|Chemical compounds|Chemical elements"]
];
const wikiKey="studio-wiki-queue-v2";
function wikiState(){try{const q=JSON.parse(localStorage.getItem(wikiKey)),step=JSON.parse(localStorage.getItem(wikiKey+"-step"));if(q&&step&&q.stamp===step[0]&&step[1]<=q.tasks.length)[,q.index,q.added,q.skipped,q.stats,q.logs,q.retry]=step;return q}catch{return null}}
const wikiSave=q=>{
 if(q.savedLength!==q.tasks.length){q.savedLength=q.tasks.length;localStorage.setItem(wikiKey,JSON.stringify(q))}
 localStorage.setItem(wikiKey+"-step",JSON.stringify([q.stamp,q.index,q.added,q.skipped,q.stats,q.logs,q.retry]));
};
function wikiplain(html){
 const t=document.createElement("template");t.innerHTML=String(html||"");
 t.content.querySelectorAll("script,style,iframe,noscript,.mw-editsection,.navbox,.noprint,.metadata,.hatnote,.toc").forEach(n=>n.remove());
 t.content.querySelectorAll("img[alt]").forEach(n=>n.replaceWith(document.createTextNode(n.alt)));
 t.content.querySelectorAll("p,li,h1,h2,h3,h4,br,tr,section").forEach(n=>n.after("\n"));
 t.content.querySelectorAll("td,th").forEach(n=>n.after(" | "));
 return t.content.textContent.replace(/[ \t]+/g," ").replace(/\n\s*\n+/g,"\n\n").trim();
}
function wikiQueue(topic,langs,depth,project,extra){
 const tasks=[];
 if(project==="commons"){
  const sets=["Conservation and restoration of paintings|Conservation and restoration of cultural heritage|Painting techniques","Pigments|Mineral pigments|Paints","Resins|Waxes|Adhesives|Drying oils","Solvents|Gels|Surfactants","Spectroscopy|Chromatography|Photochemistry","Chemistry|Organic chemistry|Inorganic chemistry|Chemical elements"];
  sets.forEach((v,k)=>{if(topic==="all"||topic===String(k))for(const title of v.split("|"))tasks.push({host:"commons.wikimedia.org",title,depth:Math.max(1,depth),k})});
  if(extra)tasks.unshift({host:"commons.wikimedia.org",title:extra,depth:Math.max(1,depth),k:-1});
  return {tasks,added:0,skipped:0,index:0};
 }
 for(const lang of langs){
  const host=lang+"."+project+".org",i=lang==="ru"?0:1;
  for(const [k,row] of fieldsWiki.entries()){
   if(topic!=="all"&&topic!==String(k))continue;
   if(project==="wikipedia")for(const title of row[2+i].split("|"))tasks.push({host,title,k});
   if(depth>0)for(const title of row[4+i].split("|"))tasks.push({host,title,k,depth});
  }
  if(project==="wikibooks")for(const title of (i?"Chemistry|Organic Chemistry|General Chemistry|Analytical Chemistry|Inorganic Chemistry|Painting":"Химия|Органическая химия|Общая химия|Живопись").split("|"))tasks.push({host,title,k:5,book:true});
  if(extra)tasks.unshift({host,title:extra,k:-1,depth:Math.max(1,depth)});
 }
 return {tasks,added:0,skipped:0,index:0};
}
async function wikiRequest(task){
 const {host,title,depth,book,cont}=task;
 const commons=host==="commons.wikimedia.org";
 if(!commons&&!/^(ru|en)\.(wikipedia|wikibooks)\.org$/.test(host))throw Error("Invalid source");
 const args=depth?{action:"query",list:"categorymembers",cmtitle:"Category:"+title,cmtype:(commons?"file":"page")+(depth>1?"|subcat":""),cmlimit:100}:commons?{action:"query",titles:title,prop:"imageinfo",iiprop:"extmetadata|url",iiextmetadatafilter:"Artist|Credit|ImageDescription|LicenseShortName|LicenseUrl"}:book?{action:"query",list:"allpages",apprefix:title,aplimit:100}:{action:"parse",page:title,prop:"text|revid",redirects:1,disableeditsection:1};
 const params=new URLSearchParams({...args,...cont,format:"json",formatversion:2,origin:"*",maxlag:5});
 const data=JSON.parse(await getPublic("https://"+host+"/w/api.php?"+params));
 if(data.error){
  if(["missingtitle","invalidtitle","nosuchpageid"].includes(data.error.code))return {reason:"missing"};
  throw Error(data.error.code);
 }
 if(depth||book){
  const children=[];
  for(const p of data.query.categorymembers||data.query.allpages||[]){
   if(commons&&p.ns===6)children.push({host,title:p.title,k:task.k});
   if(p.ns===0&&(!book||p.title===title||p.title.startsWith(title+"/")))children.push({host,title:p.title,k:task.k});
   if(p.ns===14&&depth>1)children.push({host,title:p.title.replace(/^[^:]+:/,""),depth:depth-1,k:task.k});
  }
  if(data.continue)children.push({...task,cont:data.continue});
  return {children};
 }
 if(commons){
  const info=data.query?.pages?.[0]?.imageinfo?.[0],m=info?.extmetadata;
  const val=k=>wikiplain(m?.[k]?.value);
  if(!info?.descriptionurl||!val("Artist")||!val("LicenseShortName"))return {reason:"rights"};
  const desc=val("ImageDescription"),row=fieldsWiki[task.k];
  return {paper:[[/[а-яё]/i.test(desc)?"ru":"en",title,val("Artist"),"Wikimedia Commons · "+val("LicenseShortName"),info.descriptionurl,(row?row.slice(0,2).join(" · ")+" · ":"")+say("Описание файла","File metadata")],[desc,val("Credit"),val("LicenseShortName"),val("LicenseUrl"),info.descriptionurl].filter(Boolean).join("\n\n")]};
 }
 let p=data.parse;
 let content=wikiplain(typeof p?.text==="string"?p.text:p?.text?.["*"]);
 if(!content||!p?.revid||!p?.pageid||!p?.title){
  if(activeDownload?.stop)return {reason:"empty"};
  const query=new URLSearchParams({action:"query",prop:"extracts|info",explaintext:1,redirects:1,titles:title,origin:"*",format:"json",formatversion:2});
  const alt=JSON.parse(await getPublic("https://"+host+"/w/api.php?"+query));
  if(alt.error)throw Error(alt.error.code);
  const a=alt.query?.pages?.[0];
  if(a?.missing||a?.invalid)return {reason:"missing"};
  if(!a?.pageid||!a?.lastrevid||!a?.title)return {reason:"incomplete"};
  if(!a.extract?.trim()&&!(p?.revid===a.lastrevid&&content))return {reason:"empty"};
  content=a.extract?.trim()||content;p={pageid:a.pageid,title:a.title,revid:a.lastrevid};
 }
 const base="https://"+host+"/w/index.php?",url=base+"oldid="+p.revid;
 const lang=host.split(".")[0],source=host.includes("wikibooks")?"Wikibooks":"Wikipedia";
 const row=fieldsWiki[task.k];
 // Wikipedia pages remain reference texts. Only narrowly classified pages can
 // enter the material import flow; lists, elements and overview pages are not
 // material records and must not inflate the material catalogue.
 if(!window.StudioMaterialImport?.classify(p.title))return {reason:"irrelevant"};
 const meta=[lang,p.title,(lang==="ru"?"Участники ":"Contributors · ")+host,source+" · CC BY-SA 4.0 · "+p.revid,url,row?row.slice(0,2).join(" · "):"Wikimedia"];
 return {paper:[meta,[base+"curid="+p.pageid+"&action=history","https://creativecommons.org/licenses/by-sa/4.0/",say("Текст без изображений. Вёрстка изменена.","Text only. Layout modified."),content].join("\n\n")]};
}
const wikiLabels={
 added:say("Добавлено","Added"),existing:say("Уже есть","Already saved"),missing:say("Нет страницы","Page missing"),
 irrelevant:say("Не материал справочника","Not a material record"),
 empty:say("Нет текста","Empty text"),incomplete:say("Нет данных о версии","Revision unavailable"),
 rights:say("Нет автора или лицензии","Missing author or licence"),listing:say("Просмотрено списков","Lists checked"),
 legacy:say("Без детализации в 2.4","Unclassified in 2.4")
};
const reportKey="studio-wiki-last-report";
const wikiLog=node("details",""),wikiSummary=node("summary",say("Журнал загрузки","Download log")),wikiLines=node("pre","");
wikiLog.style.cssText="margin:8px 0;cursor:pointer";wikiLines.style.cssText="cursor:text;max-height:250px;overflow:auto;white-space:pre-wrap;font:13px/1.6 system-ui";
const again=node("button",say("Повторить недостающие","Retry missing"),"btn small");
wikiLog.append(wikiSummary,again,wikiLines);wikiLog.hidden=true;libraryStatus.after(wikiLog);
function showReport(q,save=false){
 wikiLog.hidden=false;
 const totals=Object.entries(wikiLabels).filter(([k])=>q.stats?.[k]).map(([k,label])=>label+" "+q.stats[k]).join(" · ");
 wikiSummary.textContent=say("Журнал · ","Log · ")+totals;
 wikiLines.textContent=(q.logs||[]).slice().reverse().map(([reason,host,title,info])=>[wikiLabels[reason],title,host,info].filter(Boolean).join(" · ")).join("\n");
 again.hidden=!!activeDownload||!q.retry?.length||!!wikiState();
 again.onclick=()=>runWiki({tasks:q.retry.slice(),index:0,added:0,skipped:0});
 if(save)try{localStorage.setItem(reportKey,JSON.stringify({stats:q.stats,logs:q.logs,retry:q.retry}))}catch{}
}
try{const old=wikiState()||JSON.parse(localStorage.getItem(reportKey));if(old?.stats)showReport(old)}catch{}
const wikiID=(host,title)=>host+"|"+title.replace(/_/g," ").trim().normalize("NFC");
async function runWiki(q){
 if(activeDownload)return;
 reviewOld.hidden=true;q.stamp=q.stamp||Date.now();const active=activeDownload={};stopButton.hidden=false;
 const identity=t=>[t.host,t.title,t.depth||0,t.book||false,JSON.stringify(t.cont||{})].join("|");
 const seen=new Set(q.tasks.map(identity));
 const status=()=>say("Wikimedia · обработано ","Wikimedia · processed ")+q.index+" / "+q.tasks.length+say(" · добавлено "," · added ")+q.added+say(" · уже есть "," · already saved ")+(q.stats.existing||0)+say(" · недоступно "," · unavailable ")+q.retry.length+(q.stats.legacy?say(" · без детализации 2.4 "," · unclassified 2.4 ")+q.stats.legacy:"");
 q.stats=q.stats||{legacy:q.skipped||0,added:q.added||0};q.logs=q.logs||[];q.retry=q.retry||[];
 const known=new Set();
 function remember(r){if(r?.url&&r.title)try{known.add(wikiID(new URL(r.url).host,r.title))}catch{}}
 function record(task,reason,info=""){
  q.stats[reason]=(q.stats[reason]||0)+1;
  q.logs.push([reason,task.host,task.title,info]);if(q.logs.length>300)q.logs.shift();
  if(!["existing","listing","added","irrelevant"].includes(reason))q.retry.push(task);
 }
 let note="",attempts=0;
 try{
  if(!await shelfReady)throw Error(say("Хранилище недоступно","Storage unavailable"));
  for(const r of customs.values())remember(r);
  wikiSave(q);showReport(q);
  while(q.index<q.tasks.length&&!active.stop){
   const task=q.tasks[q.index];
   libraryStatus.textContent=status()+" · "+task.title;
   let result;
   const local=!task.depth&&!task.book&&known.has(wikiID(task.host,task.title));
   try{result=local?{reason:"existing"}:await wikiRequest(task);attempts=0}
   catch(e){
    if(active.stop)break;
    if(++attempts>2||e.message==="429"){note=say("Пауза · ","Paused · ")+e.message;break}
    libraryStatus.textContent=status()+say(" · повтор "," · retry ")+attempts+" · "+e.message;
    await new Promise(ok=>setTimeout(ok,attempts*2000));continue;
   }
   if(active.stop)break;
   if(result.children){
    for(const child of result.children){
     const key=identity(child);if(!seen.has(key)){seen.add(key);q.tasks.push(child)}
    }
    record(task,"listing",String(result.children.length));
   }else if(result.paper&&await addPaper(...result.paper)){
    q.added++;record(task,"added");remember({title:result.paper[0][1],url:result.paper[0][4]});
   }else{q.skipped++;record(task,result.reason||"existing",result.paper?.[0]?.[1]||"")}
   q.index++;wikiSave(q);if(!local||q.index%25===0)showReport(q);
   if(result.paper&&modeKey==="shelf")search();
   if(q.index%40===0){refreshSources();if(!$("#q").value)search()}
   if(q.index<q.tasks.length&&(!local||q.index%25===0))await new Promise(ok=>setTimeout(ok,local?5:1000));
  }
  if(q.index===q.tasks.length){localStorage.removeItem(wikiKey);note=say("Готово","Finished")}
 }catch(e){note=say("Не удалось сохранить · ","Could not save · ")+e.message}
 finally{
  libraryStatus.textContent=status()+" · "+(note||say("Остановлено","Stopped"));
  activeDownload=null;stopButton.hidden=true;refreshSources();
const wikiDomains=["https://ru.wikipedia.org","https://en.wikipedia.org","https://ru.wikibooks.org","https://en.wikibooks.org"];
const wikiBox=$("#wikiResults"),wikiButton=$("#wikiSearch"),wikiStatus=$("#wikiStatus");
wikiButton.textContent=say("Искать в Wikipedia и Wikibooks","Search Wikipedia and Wikibooks");
wikiStatus.textContent=say("Поиск по русским и английским разделам; загрузка текста — только по запросу.","Search Russian and English editions; save full text only on request.");
async function wikiQuery(){
 const q=$("#q").value.trim();if(!q){wikiStatus.textContent=say("Сначала введите ключевые слова.","Enter keywords first.");return}
 wikiButton.disabled=true;wikiBox.replaceChildren();wikiStatus.textContent=say("Ищем…","Searching…");
 try{
  const batches=await Promise.all(wikiDomains.map(async domain=>{
   const url=domain+"/w/api.php?action=query&list=search&srsearch="+encodeURIComponent(q)+"&srlimit=5&format=json&origin=*";
   const data=await fetch(url).then(x=>{if(!x.ok)throw Error("HTTP "+x.status);return x.json()});
   return (data.query?.search||[]).map(x=>({...x,domain,lang:domain.includes("ru.")?"ru":"en"}));
  }));
  const found=batches.flat().slice(0,20);
  wikiStatus.textContent=say("Найдено страниц: ","Pages found: ")+found.length;
  if(!found.length){wikiBox.append(node("p",say("Ничего не найдено.","No results.")));return}
  for(const item of found){
   const card=node("article",""),title=node("h3",item.title),snippet=node("p",item.snippet.replace(/<[^>]*>/g," ")),meta=node("p",item.domain.replace("https://","")+" · "+(item.lang==="ru"?"Русский":"English"),"sub");
   const row=node("div","");row.className="row";
   const open=external(node("a",say("Открыть источник ↗","Open source ↗"),"btn small"));open.href=item.domain+"/wiki/"+encodeURIComponent(item.title.replace(/ /g,"_"));
   const save=node("button",say("Сохранить текст локально","Save text locally"),"btn primary small");
   save.onclick=async()=>{
    save.disabled=true;
    try{
     const api=item.domain+"/w/api.php?action=query&prop=extracts|info|revisions&rvprop=ids|timestamp|user&rvlimit=1&explaintext=1&exchars=0&inprop=url&titles="+encodeURIComponent(item.title)+"&format=json&origin=*";
     const data=await fetch(api).then(x=>{if(!x.ok)throw Error("HTTP "+x.status);return x.json()});
     const page=Object.values(data.query.pages||{})[0];if(!page||page.missing||!page.extract)throw Error("No text");
     const source=item.domain.includes("wikibooks")?"Wikibooks":"Wikipedia";
     const revision=page.revisions?.[0],license="CC BY-SA 4.0 (проверить исключения и атрибуцию на странице)";
     const text=page.extract+"\\n\\nИсточник: "+page.fullurl+"\\nРевизия: "+(revision?.revid||"не указана")+" · "+(revision?.timestamp||"")+"\\nАвтор последней ревизии: "+(revision?.user||"не указан")+"\\nЛицензия: "+license+" · https://creativecommons.org/licenses/by-sa/4.0/\\nАтрибуция и история правок: "+page.fullurl;
     const meta=[item.lang,page.title,"Участники "+source+"; последняя ревизия "+(revision?.user||"не указана"),source+" · ревизия "+(revision?.revid||"")+" · "+(revision?.timestamp||""),page.fullurl,license];
     if(await addPaper(meta,text)){save.textContent=say("Сохранено","Saved");refreshSources();}else save.textContent=say("Уже сохранено","Already saved");
    }catch(e){save.textContent=say("Не удалось сохранить","Save failed");wikiStatus.textContent=say("Ошибка загрузки текста. Откройте первоисточник.","Could not fetch text. Open the source.");}
    finally{save.disabled=false}
   };
   row.append(open,save);card.append(title,meta,snippet,row);wikiBox.append(card);
  }
 }catch(e){wikiStatus.textContent=say("Внешний поиск недоступен. Проверьте сеть и повторите.","External search unavailable. Check connection and retry.");}
 finally{wikiButton.disabled=false}
}
wikiButton.onclick=wikiQuery;

search();wikiResume();showReport(q,true);
 }
}
function wikiResume(){const q=wikiState();resumeWiki.hidden=!q;if(q)resumeWiki.textContent=say("Продолжить · ","Resume · ")+q.index+"/"+q.tasks.length}
shelfButton("Wikimedia · загрузить","Wikimedia · download",()=>{
 if(activeDownload)return;
 const body=$("#reading");body.replaceChildren();$("#readTitle").textContent="Wikimedia";
 function picker(label,items){
  const wrapper=node("label",label),pick=node("select","");
  wrapper.style.display="block";pick.style.cssText="width:100%;margin:5px 0 14px";
  for(const [v,t] of items)pick.add(new Option(t,v));wrapper.append(pick);body.append(wrapper);return pick;
 }
 const source=picker(say("Источник","Source"),[["wikipedia","Wikipedia"],["wikibooks","Wikibooks"],["commons",say("Wikimedia Commons · описания","Wikimedia Commons · descriptions")]]);
 const topic=picker(say("Раздел","Subject"),[["all",say("Все темы","All subjects")],...fieldsWiki.map((r,i)=>[i,say(r[0],r[1])])]);
 const langs=picker(say("Язык","Language"),[["ru,en","Русский + English"],["ru","Русский"],["en","English"]]);
 const depth=picker(say("Охват","Scope"),[[1,say("Подборка и статьи категорий","Selection and categories")],[2,say("Включить также подкатегории","Include child categories")],[0,say("Только подборка","Selection only")]]);
 source.onchange=()=>{langs.disabled=source.value==="commons";depth.options[2].disabled=langs.disabled;if(langs.disabled&&depth.value==="0")depth.value="1"};
 const extra=node("input","");extra.placeholder=say("Дополнительная категория","Additional category");extra.style.width="100%";
 const go=node("button",wikiState()?say("Заменить очередь и начать","Replace queue and start"):say("Начать загрузку","Start download"),"btn primary");
 go.onclick=()=>{const q=wikiQueue(topic.value,langs.value.split(","),Number(depth.value),source.value,extra.value.trim().replace(/^(категория|category):/i,""));modal.close();runWiki(q)};
 body.append(extra,node("p",say("Сохранённые статьи останутся на устройстве. Текст без иллюстраций.","Saved articles stay on this device. Text only."),"sub"),go);modal.showModal();modal.scrollTop=0;
});
const resumeWiki=shelfButton("Продолжить","Resume",()=>{const q=wikiState();if(q)runWiki(q)});wikiResume();
const reviewOld=shelfButton("Перепроверить начало очереди 2.4","Recheck previous 2.4 tasks",()=>{
 const q=wikiState();if(activeDownload||!q)return;
 reviewOld.hidden=true;runWiki({tasks:q.tasks,index:0,added:0,skipped:0});
});
reviewOld.hidden=!wikiState()?.skipped||!!wikiState()?.stats;


async function downloadSet(){
 if(activeDownload)return;
 activeDownload={prefer:0};stopButton.hidden=false;let streak=0,reason="";
 let added=0,skip=0,failed=0,done=0;
 const show=()=>libraryStatus.textContent=say("Обработано ","Processed ")+done+" · "+say("добавлено ","added ")+added+" · "+say("пропущено ","skipped ")+skip+" · "+say("ошибки ","errors ")+failed+(activeDownload.prefer===1?say(" · резервный источник PMC"," · backup PMC"):"")+(reason?" · "+reason:"");
 const seen=new Set();
 async function batch(ids){
  for(const id of ids){
   if(activeDownload.stop)return;
   if(seen.has(id))continue;seen.add(id);
   try{
    if(Array.from(customs.values()).some(r=>r.url.endsWith("/"+id+"/"))){skip++;continue}
    const paper=await fetchPaper(id);
    if(activeDownload.stop)return;streak=0;
    if(paper&&await addPaper(...paper))added++;else skip++;
   }catch(e){if(activeDownload.stop)return;reason=e.message;failed++;if(e.message==="429"||++streak>=3){activeDownload.stop=true;return}}
   finally{done++;show()}
   await new Promise(ok=>setTimeout(ok,450));
  }
 }
 try{
  show();await batch(pmcList);
  if(!activeDownload.stop&&activeDownload.prefer===0){
   const query='OPEN_ACCESS:Y AND IN_EPMC:Y AND (TITLE_ABS:"oil paintings" OR TITLE_ABS:"tempera painting" OR TITLE_ABS:"painting conservation" OR TITLE_ABS:"easel paintings" OR TITLE_ABS:"paintings conservation" OR TITLE_ABS:"canvas paintings" OR TITLE_ABS:"tempera paintings")';
   let cursor="*";
   while(cursor&&!activeDownload.stop){
    const res=JSON.parse(await getPublic(apiRoot+"search?format=json&pageSize=50&query="+encodeURIComponent(query)+"&cursorMark="+encodeURIComponent(cursor)));
    const hits=res.resultList.result;
    if(!hits.length)break;
    await batch(hits.map(r=>r.pmcid).filter(x=>/^PMC\d+$/.test(x)));
    if(cursor===res.nextCursorMark)break;cursor=res.nextCursorMark;
   }
  }
 }catch(e){if(!activeDownload.stop){failed++;reason=e.message}}
 finally{show();if(activeDownload.stop)libraryStatus.textContent+=say(" · остановлено"," · stopped");activeDownload=null;stopButton.hidden=true;refreshSources();search()}
}
const openLibraryDialog=$("#openLibraryDialog"),openLibraryStatus=$("#openLibraryStatus"),openLibraryResults=$("#openLibraryResults");
let domesticMode=false,openCandidates=[],openQueue=null,openCatalogCount=0;
function openLibrarySelected(){return [...$("#openLibraryCategories").querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value)}
function openLibrarySize(n){return n==null?say("размер не сообщается","size not reported"):pdfHumanSize(n)}
async function openLibraryFetch(url,options={}){
 const controller=new AbortController(),parent=options.signal,relay=()=>controller.abort();
 if(parent?.aborted)controller.abort();else parent?.addEventListener("abort",relay,{once:true});
 const timer=setTimeout(()=>controller.abort(),options.timeoutMs||45000);
 try{const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal,headers:{Accept:options.accept||"*/*"},method:options.method||"GET"});if(!response.ok)throw Error("HTTP "+response.status);return response}
 finally{clearTimeout(timer);parent?.removeEventListener("abort",relay)}
}
function openLibraryStatusText(queue=null){
 const selected=[...openLibraryResults.querySelectorAll('input[type="checkbox"]:checked')].length;
 const known=openCandidates.filter(x=>x.checked&&Number.isFinite(x.size)).reduce((n,x)=>n+x.size,0);
 const total=queue?queue.items.length:selected;
 const done=queue?queue.done.length:0;
 const knownText=known?pdfHumanSize(known):say("ожидаемый размер неизвестен до ответа сервера","total size is unavailable until the server responds");
 if(queue)for(const [i,card] of [...openLibraryResults.children].entries()){
  const entry=queue.journal?.find(x=>x.id===openCandidates[i]?.id);
  const btn=card.querySelector(".cancel-job");
  if(btn){btn.hidden=!entry||["complete","cancelled","failed","unavailable"].includes(entry.status);btn.disabled=queue.cancelled.has(entry?.id)}
 }
 if(queue)openLibraryStatus.textContent=say("Загрузка ","Download ")+Math.min(queue.index,total)+" / "+total+" · "+say("получено ","received ")+pdfHumanSize(queue.bytes)+" · "+say("ошибки ","errors ")+queue.errors.length+(queue.paused?say(" · приостановлено"," · paused"):"")+
 " · добавлено "+queue.done.filter(x=>x.result.status==="downloaded").length+" · уже есть "+queue.done.filter(x=>x.result.status==="existing").length+
 queue.errors.map(x=>" / "+x.item.id+" — "+x.error).join("");
 else openLibraryStatus.textContent=say("Записей API: ","API records: ")+openCatalogCount+" · "+say("лицензия подтверждена: ","verified licences: ")+openCandidates.filter(x=>x.verified).length+" · "+say("выбрано: ","selected: ")+selected+" · "+say("ожидаемый объём: ","estimated volume: ")+knownText;
 $("#startOpenDownload").disabled=!openCandidates.some(x=>x.verified&&x.checked)||!!openQueue&&(openQueue.running||openQueue.paused&&openQueue.index<openQueue.items.length);
}
async function probeOpenPdfSize(item){
 if(!item?.pdfUrl||item.pmcFile)return;
 try{const res=await openLibraryFetch(item.pdfUrl,{method:"HEAD"}),length=Number(res.headers.get("content-length"));item.size=Number.isFinite(length)&&length>0?length:null}catch{item.size=null}
 openLibraryStatusText();
}
function renderOpenCandidates(){
 openLibraryResults.replaceChildren();
 for(const item of openCandidates){
  const card=node("article","","open-candidate"),head=node("div","","row"),check=node("input",""),title=node("strong",item.title);
  check.type="checkbox";check.checked=!!item.verified;check.disabled=!item.verified;item.checked=check.checked;
  check.onchange=()=>{item.checked=check.checked;openLibraryStatusText();if(check.checked&&item.size==null)probeOpenPdfSize(item)};
  head.append(check,title);card.append(head);
  card.append(node("p",[item.author,item.year,item.publisher,item.doi].filter(Boolean).join(" · "),"sub"));
  card.append(node("p",item.verified?item.license:say("Полная CC-лицензия не подтверждена. Показана только страница источника; PDF не будет загружен.","A redistributable CC licence was not verified. Only the source page is shown; the PDF will not be downloaded."),"sub"));
  card.append(node("p",say("Файл: ","File: ")+openLibrarySize(item.size),"sub"));
  const row=node("div","","row"),source=external(node("a",say("Источник ↗","Source ↗"),"btn small secondary"));source.href=item.sourceUrl;row.append(source);
  if(item.reason)card.append(node("p",item.reason,"sub"));
  if(item.verified){const pdf=external(node("a",say("Проверить страницу PDF ↗","Check PDF page ↗"),"btn small"));pdf.href=item.pdfUrl;row.append(pdf)}
  const cancel=deskButton("Отменить",()=>{if(openQueue){StudioOpenLibrary.cancel(openQueue,[item.id]);cancel.disabled=true}});
  cancel.classList.add("cancel-job");cancel.hidden=true;row.append(cancel);
  card.append(row);openLibraryResults.append(card);
 }
 openLibraryStatusText();
}
async function updateOpenCatalog(retryIds=[]){
 if(openQueue?.running||openQueue?.paused&&openQueue.index<openQueue.items.length){openLibraryStatus.textContent=say("Сначала завершите или продолжите текущую очередь.","Finish or resume the current queue first.");return}
 const selected=openLibrarySelected();if(!selected.length){openLibraryStatus.textContent=say("Выберите хотя бы одну категорию.","Choose at least one category.");return}
 if(domesticMode)return showDomestic();
 const limit=retryIds.length||Math.min(20,Math.max(1,Number($("#openLibraryLimit").value)||10));
 openCandidates=[];openCatalogCount=0;openLibraryResults.replaceChildren();$("#updateOpenCatalog").disabled=true;
 openLibraryStatus.textContent=say("Ищем Europe PMC и проверяем лицензии открытого полного текста…","Searching Europe PMC and checking full-text licences…");
 const controller=new AbortController();let timer=setTimeout(()=>controller.abort(),90000);
 try{
  const query=retryIds.length?retryIds.map(id=>"PMCID:"+id).join(" OR "):window.StudioOpenLibrary.queryFor(selected),url=apiRoot+"search?format=json&resultType=core&pageSize=50&query="+encodeURIComponent(query);
  const data=await StudioScholar.request(url,r=>r.json(),{signal:controller.signal});const hits=data.resultList?.result||[];openCatalogCount=Number(data.hitCount)||hits.length;
  const seen=new Set(),candidates=hits.filter(hit=>{const id=String(hit.pmcid||"").toUpperCase();if(!/^PMC\d+$/.test(id)||(retryIds.length&&!retryIds.includes(id))||seen.has(id))return false;seen.add(id);return true}).slice(0,limit);
  for(let i=0;i<candidates.length;i++){
   const hit=candidates[i],id=String(hit.pmcid).toUpperCase();
   openLibraryStatus.textContent=say("Проверяю лицензию ","Checking licence ")+(i+1)+" / "+candidates.length+" · "+(hit.title||id);
   let paper=null,info=null,reason="";
   try{
    if(hasBridge()){
     info=await pmcRecord(id,controller.signal);
     if(hit.doi&&info.doi&&StudioEvidence.doi(hit.doi)!==StudioEvidence.doi(info.doi))throw Error("DOI не совпадает");
    }
    const xml=info?info.xml:await StudioScholar.request(apiRoot+id+"/fullTextXML",r=>r.text(),{signal:controller.signal,timeout:25000});
    paper=articleXML(xml,id);
   }catch(e){if(controller.signal.aborted)throw e;reason=e.message;}
   const licenseUrl=paper?window.StudioOpenLibrary.licenseFrom(paper[0][3]):null;
   const sourceUrl="https://europepmc.org/article/PMC/"+id;
   const candidate={id,title:paper?.[0]?.[1]||hit.title||id,author:paper?.[0]?.[2]||hit.authorString||"",year:Number(hit.pubYear||paper?.[0]?.[3].match(/(?:19|20)\d{2}/)?.[0])||"",publisher:hit.journalTitle||"Europe PMC",category:selected.map(id=>window.StudioOpenLibrary.categories.find(x=>x.id===id)?.[language==="en"?"en":"ru"]).filter(Boolean).join(" · "),doi:hit.doi||"",sourceUrl,pdfUrl:window.StudioOpenLibrary.pdfUrl(hit,id),licenseUrl,license:licenseUrl?(paper[1].split("\n\n")[1]||"Creative Commons · "+licenseUrl):"",fullText:licenseUrl?paper[1].slice(0,3000000):"",verified:!!licenseUrl,checked:!!licenseUrl&&retryIds.includes(id),size:null};
   if(paper)candidate.language=paper[0][0];
   if(info&&paper){
    candidate.pmcFile=info.key+".pdf";
    candidate.pdfUrl=pmcHost+info.key+"/"+candidate.pmcFile;
    candidate.doi=info.doi||candidate.doi;
    candidate.license=info.license+" · "+licenseUrl;
   }
   candidate.reason=reason;
   openCandidates.push(candidate);
  }
  renderOpenCandidates();
  if(!candidates.length)openLibraryStatus.textContent=say("API не вернул записи с PMCID для выбранных категорий. Обновите категории или откройте Europe PMC напрямую.","No PMCID records were returned for these categories. Change categories or open Europe PMC directly.");
  if(openCandidates.some(x=>x.verified))for(const item of openCandidates.filter(x=>x.verified&&!x.pmcFile).slice(0,3))probeOpenPdfSize(item);
 }catch(e){openLibraryStatus.textContent=say("Каталог не обновлён: ","Catalogue was not updated: ")+(e.name==="AbortError"?say("время ожидания","request timed out"):e.message)+" · "+say("Попробуйте ещё раз. Ошибка не скрыта.","Try again. The error is shown.");}
 finally{clearTimeout(timer);$("#updateOpenCatalog").disabled=false}
}
const pmcHost="https://pmc-oa-opendata.s3.amazonaws.com/";
function hasBridge(){
 if(window.webkit?.messageHandlers?.restoration||location.origin==="http://127.0.0.1:18746")return true;
 try{return !!window.parent.studioDownloads}catch{return false}
}
async function pmcRecord(id,signal){
 if(!/^PMC\d{1,10}$/.test(id))throw Error("Некорректный PMCID");
 const read=async key=>new TextDecoder().decode(await managedBytes(key,signal));
 // Resolve the latest deposited version, never infer a PDF from a citation or OA flag.
 const index=new DOMParser().parseFromString(await read(id+".index"),"application/xml");
 const versions=[...index.getElementsByTagNameNS("*","CommonPrefixes")].map(x=>x.textContent.trim())
  .filter(x=>x.startsWith(id+".")&&/^PMC\d+\.\d{1,4}\/$/.test(x)).map(x=>Number(x.split(".")[1].slice(0,-1)));
 if(!versions.length||index.querySelector("IsTruncated")?.textContent==="true")throw Error("Нет однозначной версии в PMC Open Access");
 const version=Math.max(...versions),key=id+"."+version;
 const meta=JSON.parse(await read(key+".json"));
 if(meta.pmcid!==id||meta.version!==version||meta.is_pmc_openaccess!==true||meta.is_retracted!==false||
   !/^CC (?:BY(?:-NC|-SA|-NC-SA)?|0)$/.test(meta.license_code)||
   !["pdf","xml"].every(ext=>meta[ext+"_url"]?.split("?")[0]==="s3://pmc-oa-opendata/"+key+"/"+key+"."+ext))
   throw Error("Нет доступной пары XML/PDF с подходящей лицензией PMC");
 return {key,doi:meta.doi,license:meta.license_code,xml:await read(key+".xml")};
}
async function managedBytes(id,signal){
 const host=id.startsWith("PMC")?pmcHost:"https://www.eurasia-art.ru/";
 return StudioScholar.request(host,async r=>r.bytes,{signal,timeout:id.endsWith(".pdf")?125000:48000,spacing:400,
  fetcher:async (_,options)=>{
   try{return {ok:true,bytes:await bridgeBytes({id},options.signal)}}
   catch(e){
    const status=Number(e.message.match(/HTTP (\d+)/)?.[1]);
    if(status)return {ok:false,status};
    if(!/timeout|тайм-аут|время ожидания/i.test(e.message))e.stop=true;throw e;
   }
  }});
}
async function bridgeBytes(item,signal){
 // The two native bridges accept catalogue IDs only, never user-supplied URLs.
 if(window.webkit?.messageHandlers?.restoration){
  const data=await nativeRequest("domesticPDF",{id:item.id});
  return Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 }
 let desktop;
 try{desktop=window.parent.studioDownloads}catch{/* file: origins can be isolated */}
 if(desktop)return new Uint8Array(await desktop.domestic(item.id));
 if(location.hostname==="127.0.0.1"&&location.port==="18746"){
  const res=await fetch("/domestic/"+item.id,{signal,headers:{"X-Studio-Request":"domestic"}});
  if(!res.ok)throw Error(await res.text());
  return new Uint8Array(await res.arrayBuffer());
 }
 throw Error("Скачайте файл по ссылке издателя и добавьте через импорт PDF. Автозагрузка доступна в настольной версии.");
}
async function downloadOpenCandidate(item,signal,queue){
 if(!item.verified||!StudioOpenLibrary.licenseFrom(item.licenseUrl))throw Error("Лицензия не подтверждена");
 const existing=await pdfAll(),old=window.StudioOpenLibrary.duplicate(existing,item);
 if(old?.blob)return {status:"existing",record:old};
 if(StudioOpenLibrary.duplicate(STUDIO_OPEN_PDF_CATALOG,item,item.sha256))return {status:"existing"};
 const bytes=item.domestic||item.pmcFile?await managedBytes(item.pmcFile||item.id,signal):await StudioOpenLibrary.receive(item.pdfUrl,item.id,signal,n=>{queue.bytes+=n;openLibraryStatusText(queue)});
 signal.throwIfAborted();
 if(item.domestic||item.pmcFile){queue.bytes+=bytes.length;openLibraryStatusText(queue)}
 await queue.stage?.("verifying");
 if(item.domestic&&item.size&&item.size!==bytes.length)throw Error("Размер PDF не совпадает");
 if(!new TextDecoder().decode(bytes.slice(-2048)).includes("%%EOF")||!window.StudioOpenLibrary.validPdf(bytes))throw Error("The source response is not a valid PDF");
 const blob=new Blob([bytes],{type:"application/pdf"}),hash=await pdfHash(blob),after=await pdfAll(),duplicate=window.StudioOpenLibrary.duplicate(after,item,hash);
 if(!hash||item.sha256&&hash!==item.sha256)throw Error("SHA-256 не совпадает с проверенным PDF");
 if(duplicate?.blob||StudioOpenLibrary.duplicate(STUDIO_OPEN_PDF_CATALOG,item,hash))return {status:"existing"};
 await queue.stage?.("indexing");
 const file=new File([blob],item.id+".pdf",{type:"application/pdf"});
 const rec=window.StudioPdfLibrary.createRecord(file,{title:item.title,author:item.author,year:item.year,publisher:item.publisher,category:item.category||say("Открытая научная публикация","Open scientific publication"),source:item.sourceUrl,tags:item.doi},hash,Date.now(),"epmc");
 Object.assign(rec,{
  id:old?.id||"pdf-"+(item.domestic?"domestic-":"epmc-")+item.id,sourceId:item.id,
  doi:item.doi,license:item.license,licenseUrl:item.licenseUrl,sourceUrl:item.sourceUrl,
  publisherPdfUrl:item.pdfUrl,lastChecked:new Date().toISOString(),fullText:item.fullText||"",
  textSource:item.fullText?"PMC XML · без привязки к страницам":"",
  language:item.language||"",keywords:item.keywords||[],domestic:!!item.domestic,
  fullTextStatus:"downloaded",pageCount:item.pageCount,contents:item.contents
 });
 if(window.studioPdfText||window.webkit?.messageHandlers?.restoration){
  try{
   const result=window.studioPdfText?await window.studioPdfText(file):await Reader.indexPDF(bytes);
   Object.assign(rec,{pageSource:"pdf",preview:result.preview,textPages:result.pages,pageCount:result.pageCount,
    indexedAt:new Date().toISOString(),indexedPageCount:result.pages.length});
  }catch(e){$("#pdfStatus").textContent="PDF скачан без индекса · "+e.message}
 }
 signal.throwIfAborted();
 await pdfPut(rec);return {status:"downloaded",record:rec};
}
async function startOpenDownload(){
 if(openQueue?.running||openQueue?.paused)return;
 const selectedBoxes=openLibraryResults.querySelectorAll("input[type=checkbox]");
 if(selectedBoxes.length!==openCandidates.length)throw Error("Повторите выбор публикаций");
 openCandidates.forEach((item,i)=>item.checked=selectedBoxes[i].checked&&!selectedBoxes[i].disabled);
 if(openCandidates.some(x=>x.checked&&/-nc/i.test(x.licenseUrl))&&!confirm("Среди выбранных PDF есть CC BY-NC. Подтвердите некоммерческое использование с указанием авторства."))return;
 const items=openCandidates.filter(x=>x.verified&&x.checked);if(!items.length){openLibraryStatus.textContent=say("Нет выбранных публикаций с подтверждённой лицензией.","No selected publication has a verified licence.");return}
 if(items.length>1){
  const size=items.reduce((n,x)=>n+(Number(x.size)||0),0);
  const quota=await navigator.storage?.estimate?.().catch(()=>null);
  const free=quota?.quota!=null&&quota.usage!=null?pdfHumanSize(Math.max(0,quota.quota-quota.usage)):"неизвестно";
  if(quota&&quota.quota-quota.usage<size)throw Error("Недостаточно места");
  if(!confirm("Остаток квоты хранилища: "+free+". Загрузить "+items.length+" PDF? Источники — "+[...new Set(items.map(x=>x.publisher||"Europe PMC"))].join(", ")+". Объём известных файлов "+pdfHumanSize(size)+". Дополнительно потребуется место для индекса. Файлов неизвестного размера "+items.filter(x=>!x.size).length))return
 }
 openQueue=window.StudioOpenLibrary.createQueue(items);$("#pauseOpenDownload").hidden=false;$("#resumeOpenDownload").hidden=true;
 openQueue.task=window.StudioOpenLibrary.run(openQueue,async(item,signal,queue)=>{
  try{openLibraryStatusText(queue);return await downloadOpenCandidate(item,signal,queue)}
  finally{openLibraryStatusText(queue)}
 });
 await openQueue.task;
 if(openQueue.paused&&openQueue.index<openQueue.items.length){$("#pauseOpenDownload").hidden=true;$("#resumeOpenDownload").hidden=false;openLibraryStatusText(openQueue);return}
 $("#pauseOpenDownload").hidden=true;$("#resumeOpenDownload").hidden=true;
 openLibraryStatusText(openQueue);renderPdfLibrary();
}
function showDomestic(){
 const selected=openLibrarySelected();
 openCandidates=STUDIO_DOMESTIC.filter(x=>selected.includes(x.category)).map(x=>({...x,pdfUrl:x.publisherPdfUrl,verified:true}));
 openCatalogCount=openCandidates.length;renderOpenCandidates();
}
function chooseCatalog(local,retryIds=[]){
 openLibraryDialog.showModal();
 if(openQueue?.running||openQueue?.paused||$("#updateOpenCatalog").disabled)return;
 domesticMode=local;openQueue=null;
 $("#openLibraryTitle").textContent=local?"Отечественная научная библиотека":"Europe PMC · Open Access";
 $("#openLibraryInfo").textContent=local?
  "В комплекте уже "+STUDIO_OPEN_PDF_CATALOG.filter(x=>x.domestic).length+" статей. Дополнительно доступны PDF журнала «Искусство Евразии» по CC BY-NC 4.0. Файлы проверяются по SHA-256. В отдельном HTML откройте ссылку PDF и импортируйте вручную.":
  "Поиск Europe PMC. Записи без проверенной лицензии не загружаются.";
 $("#openLibraryLimit").parentElement.hidden=$("#openSourceList").hidden=$("#openFoot").hidden=$("#updateOpenCatalog").hidden=local;
 const options=local?[...new Set(STUDIO_DOMESTIC.map(x=>x.category))].map(id=>({id,ru:id})):StudioOpenLibrary.categories;
 const list=$("#openLibraryCategories");list.replaceChildren();
 for(const x of options){
  const label=node("label",""),box=node("input","");box.type="checkbox";box.value=x.id;box.checked=true;
  label.append(box,node("span",language==="en"&&x.en||x.ru));list.append(label);
 }
 if(local)showDomestic();else updateOpenCatalog(retryIds);
}
if(STUDIO_DOMESTIC.length)$("#domesticDownload").textContent=say("Загрузить отечественные PDF","Download Russian PDFs");
$("#domesticDownload").onclick=()=>STUDIO_DOMESTIC.length?chooseCatalog(true):localScope("ru");
$("#openLibraryDownload").onclick=()=>chooseCatalog(false);
window.addEventListener("message",e=>{
 if(parent!==window&&e.source===parent&&e.data?.kind==="open-licensed-library"&&section==="library"&&!openLibraryDialog.open)chooseCatalog(false);
});
$("#closeOpenLibrary").onclick=()=>{if(openQueue?.running){window.StudioOpenLibrary.pause(openQueue);$("#resumeOpenDownload").hidden=false;$("#pauseOpenDownload").hidden=true;}openLibraryDialog.close()};
$("#updateOpenCatalog").onclick=()=>updateOpenCatalog();
$("#startOpenDownload").onclick=startOpenDownload;
$("#pauseOpenDownload").onclick=()=>{if(!openQueue)return;window.StudioOpenLibrary.pause(openQueue);$("#pauseOpenDownload").hidden=true;$("#resumeOpenDownload").hidden=false;openLibraryStatusText(openQueue)};
$("#resumeOpenDownload").onclick=async()=>{if(!openQueue)return;$("#pauseOpenDownload").hidden=false;$("#resumeOpenDownload").hidden=true;openQueue.task=window.StudioOpenLibrary.run(openQueue,downloadOpenCandidate);await openQueue.task;if(openQueue.paused&&openQueue.index<openQueue.items.length){$("#pauseOpenDownload").hidden=true;$("#resumeOpenDownload").hidden=false;openLibraryStatusText(openQueue);return}$("#pauseOpenDownload").hidden=true;$("#resumeOpenDownload").hidden=true;openLibraryStatusText(openQueue);renderPdfLibrary()};
$("#openLibraryCategories").addEventListener("change",()=>{if(domesticMode&&!openQueue?.running&&!openQueue?.paused)showDomestic();else openLibraryStatusText()});
$("#openLibraryLimit").addEventListener("change",()=>{openLibraryStatusText();});
shelfButton("Загрузить статьи PMC","Download PMC articles",()=>downloadSet(false));

const stopButton=shelfButton("Остановить","Stop",()=>{activeDownload.stop=true;activeDownload.controller?.abort()});stopButton.hidden=true;

// Optional first-run cache created on the Mac. Its contents are data, never executable code.
async function installCache(files){
 const db=await dbPromise;
 await new Promise((ok,fail)=>{
  const tx=db.transaction("articles");tx.objectStore("articles").count();tx.oncomplete=ok;tx.onabort=fail;
 });
 let n=0;
 for(const [id,b64] of files){
  try{
   if(localStorage.getItem("installed-"+id))continue;
   const xml=new TextDecoder().decode(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)));
   const paper=articleXML(xml,id);
   if(paper&&await addPaper(...paper))n++;
   if(paper)localStorage.setItem("installed-"+id,"1");
  }catch{}
 }
 if(n){libraryStatus.textContent=say("Добавлено из PMC · ","Added from PMC · ")+n;refreshSources();search()}
}

function retryLibraryJobs(ids){
 if(openQueue?.running||openQueue?.paused){openLibraryDialog.showModal();return}
 const pmc=ids.filter(id=>/^PMC\d{1,10}$/.test(id)).slice(0,50);
 const domestic=STUDIO_DOMESTIC.filter(p=>ids.includes(p.id));
 if(domestic.length){
  chooseCatalog(true);
  openCandidates=domestic.map(x=>({...x,pdfUrl:x.publisherPdfUrl,verified:true}));
  if(pmc.length)openLibraryInfo.textContent+=" После этой группы повторите оставшиеся задания Europe PMC.";
  renderOpenCandidates()
 }else if(pmc.length)chooseCatalog(false,pmc)
}

Promise.all([StudioResearchStore.get("pendingPDF"),StudioResearchStore.get("downloadJournal")]).then(([pending,journal])=>{
 const ids=[...new Set([...(pending||[]),...(journal||[]).filter(x=>!["complete","cancelled"].includes(x.status)).map(x=>x.id)])];
 if(!ids?.length)return;
 const b=deskButton("Незавершённая очередь · "+ids.length,()=>retryLibraryJobs(ids));
 $("#pdfTools").prepend(b)
}).catch(e=>$("#pdfStatus").textContent=e.message);

if(focusCard&&/^[a-z0-9-]+$/.test(focusCard)){
 const method=STUDIO_RESEARCH_METHODS.find(r=>r.id===focusCard);
 const protocol=protocols.methods.find(r=>r.id===focusCard);
 if(section==="treatments"&&protocol)Reader.method(protocol);
 const treatment=treatments.rows.find(r=>r.id===focusCard);
 if(section==="materials"&&resolveMaterial(focusCard))openMaterial(resolveMaterial(focusCard));
 if(section==="methods"&&method)openResearchMethod(method);
 if(section==="treatments"&&treatment)openTreatment(treatment);
}

// Only resolve a catalogue ID inside this frame. No document text, file path or URL from the parent.
if(section==="library"&&platformName.startsWith("embedded")&&parent!==window&&
   /^[a-z0-9_-]+$/i.test(focusCard||"")&&/^[1-9][0-9]{0,5}$/.test(reviewPage||"")){
 (async()=>{
  const page=Number(reviewPage);
  let ok=false;
  try{
   let record=STUDIO_OPEN_PDF_CATALOG.find(x=>x.id===focusCard);
   if(!record&&window.webkit?.messageHandlers?.restoration){
    await StudioLocal.loadManaged(nativeRequest);
    record=STUDIO_OPEN_PDF_CATALOG.find(x=>x.id===focusCard);
   }
   if(!record)record=(await pdfAll()).find(x=>x.id===focusCard&&x.blob);
   if(!record||page>record.pageCount)throw Error("Указанная страница недоступна.");
   await pdfOpen(record,page);
   ok=$("#pdfViewer").open&&activePdfRecord?.id===focusCard&&Number($("#pdfPage").value)===page;
  }catch(e){$("#pdfStatus").textContent=e.message}
  parent.postMessage({kind:"review-page",id:focusCard,page,ok},"*");
 })();
}
