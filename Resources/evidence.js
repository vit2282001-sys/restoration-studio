"use strict";
// Controlled vocabulary is also the only path from document text to a search request.
window.StudioEvidence = (() => {
 const labels = {
  object:"Тип объекта", material:"Материал", condition:"Сохранность", damage:"Повреждение",
  pigment:"Пигмент", binder:"Связующее", treatment:"Реставрационный материал",
  chemical:"Вещество", method:"Исследование", operation:"Операция", parameter:"Условия"
 };
 const rules = [];
 function group(kind, entries) {
  for (const [label, en, pattern] of entries) {
   const re = new RegExp("(?<![\\p{L}\\d])(?:"+pattern+")(?![\\p{L}\\d])","giu");
   rules.push({kind,label,en,re});
  }
 }
 group("object",[
  ["Станковая живопись","easel painting","станков[а-я]* живопис[а-я]*|картин[а-я]*|easel paintings?"],
  ["Монументальная живопись","wall painting","(?:настенн|монументальн)[а-я]* живопис[а-я]*|фреск[а-я]*|роспис[а-я]*|wall paintings?|murals?|frescoes"],
  ["Иконопись","icon painting","икон(?:а|ы|у|е|ой|опись|описи)?|icons?|icon painting"],
  ["Графика","graphic art","график[аиу]|гравюр[а-я]*|graphic art|engravings?"],
  ["Рукопись","manuscript","рукопис[а-я]*|manuscripts?"],
  ["Скульптура","sculpture","скульптур[а-я]*|sculptures?"],
  ["Археологические материалы","archaeological artefacts","археологич[а-я]*|archaeolog[a-z]*"],
  ["Декоративно-прикладное искусство","decorative arts","декоративно-прикладн[а-я]*|decorative arts"],
  ["Современное искусство","contemporary art","современн[а-я]* искусств[а-я]*|contemporary art"]
 ]);
 group("material",[
  ["Холст","canvas","холст[а-я]*|canvas(?:es)?"],["Древесина","wood","дерев[а-я]*|древесин[а-я]*|доск[аиу]|wood(?:en)?"],
  ["Бумага","paper conservation","бумаг[а-я]*|бумажн[а-я]*|paperboard|paper (?:substrate|support|conservation|fibers?|fibres?|objects?|pulp)|(?:on|of handmade|historic|handmade|japanese) paper"],["Текстиль","textile","ткан[а-я]*|текстил[а-я]*|textiles?|fabric"],
  ["Пергамент","parchment","пергамент[а-я]*|parchment"],["Штукатурка","plaster","штукатур[а-я]*|plaster"],
  ["Левкас","gesso","левкас[а-я]*|gesso"],["Грунт","ground layer","грунт[а-я]*|ground layers?"],
  ["Металл","metal","металл[а-я]*|metals?"],["Стекло","glass","стекл[а-я]*|glass"],
  ["Керамика","ceramics","керами[а-я]*|порцел[а-я]*|фарфор[а-я]*|ceramics?|porcelain"],
  ["Камень","stone","кам(?:ень|н[яею]|енн[а-я]*)|stone"],["Красочный слой","paint layer","красочн[а-я]* сло[а-я]*|paint layers?"]
 ]);
 group("condition",[
  ["Ослабление","weakening","ослабл[а-я]*|weakening"],["Нестабильность","instability","нестабил[а-я]*|instability"],
  ["Удовлетворительная сохранность","fair condition","удовлетворительн[а-я]*|fair condition"],
  ["Аварийное состояние","poor condition","аварийн[а-я]*|неудовлетворительн[а-я]*|poor condition"],
  ["Сохранность","preservation","сохранност[а-я]*|состоян[а-я]*|preservation"]
 ]);
 group("damage",[
  ["Кракелюр","craquelure","кракелюр[а-я]*|craquelure"],["Трещины","cracking","трещин[а-я]*|crack(?:s|ing)?"],
  ["Утраты","paint loss","утрат[а-я]*|paint loss(?:es)?"],["Отслоение","delamination","отсло[а-я]*|шелуш[а-я]*|delamination|flaking"],
  ["Коррозия","corrosion","коррози[а-я]*|corrosion"],["Изменение цвета","discoloration","потемне[а-я]*|изменени[а-я]* цвета|выцвет[а-я]*|discolou?ration|fading"],
  ["Деформация","deformation","деформаци[а-я]*|deformation"],["Загрязнение","soiling","загрязнен[а-я]*|soiling"],
  ["Прорыв","canvas tear","прорыв[а-я]*|разрыв[а-я]*|canvas tear"]
 ]);
 group("pigment",[
  ["Пигменты","pigments","пигмент[а-я]*|pigments?"],["Киноварь","cinnabar","киновар[а-я]*|вермильон[а-я]*|cinnabar|vermili?lion|vermilion|hgs"],
  ["Охра","ochre","охр[аеуы]|och(?:re|er)s?"],["Азурит","azurite","азурит[а-я]*|azurite"],["Малахит","malachite","малахит[а-я]*|malachite"],
  ["Медные зелёные","copper greens","медн[а-я]* зел[её]н[а-я]*|copper greens?|verdigris|ярь-медянк[а-я]*"],
  ["Ультрамарин","ultramarine","ультрамарин[а-я]*|ultramarine"],["Свинцовые белила","lead white","свинцов[а-я]* белил[а-я]*|lead white|hydrocerussite"],
  ["Сурик","red lead","сурик[а-я]*|red lead|minium"],["Берлинская лазурь","Prussian blue","берлинск[а-я]* лазур[а-я]*|prussian blue"]
 ]);
 group("binder",[
  ["Льняное масло","linseed oil","льнян[а-я]* масл[а-я]*|linseed oil"],["Темпера","tempera","темпер(?:а|е|ы|ой|у|н[а-я]*)|tempera"],
  ["Масляная живопись","oil painting","маслян[а-я]* живопис[а-я]*|oil paintings?"],["Желток","egg yolk","желтк[а-я]*|желток|egg yolk"],
  ["Связующее","binding medium","связующ[а-я]*|binders?|binding medi(?:a|um)"],["Казеин","casein","казеин[а-я]*|casein"]
 ]);
 group("treatment",[
  ["Осетровый клей","sturgeon glue","осетров[а-я]* кле[а-я]*|sturgeon glue|isinglass"],
  ["Клей","adhesive","кле[йяюем]|glue|adhesives?"],["Лак","varnish","лак(?:а|и|ом|ов|овый)?|varnish(?:es)?"],
  ["Paraloid B-72","Paraloid B-72","(?:паралоид[а-я]*|paraloid) *[бbв][ ‐‑–-]?72"],
  ["Желатин","gelatin","желатин[а-я]*|gelatine?"],["Метилцеллюлоза","methylcellulose","метилцеллюлоз[а-я]*|methylcellulose"],
  ["Японская бумага","Japanese paper","японск[а-я]* бумаг[а-я]*|japanese paper"]
 ]);
 group("chemical",[
  ["Этанол","ethanol","этанол[а-я]*|этилов[а-я]* спирт[а-я]*|ethanol"],["Изопропанол","isopropanol","изопропанол[а-я]*|изопропилов[а-я]* спирт[а-я]*|isopropanol"],
  ["Ацетон","acetone","ацетон[а-я]*|acetone"],["Хлориды","chlorides","хлорид[а-я]*|хлорсодержащ[а-я]*|chlorides?|chlorine"],
  ["Ксилол","xylene","ксилол[а-я]*|xylene"],["Толуол","toluene","толуол[а-я]*|toluene"]
 ]);
 group("method",[
  ["Raman","Raman","раман(?:овск[а-я]*)?|раман[а-я]*[ -]спектроскопи[а-я]*|рамановск[а-я]*|спектроскопи[а-я]* комбинационного рассеяния|raman|кр-спектроскопи[а-я]*"],
  ["XRF","XRF","(?:ma-?|μ-?)?xrf|рфа|рентгенофлуоресцентн[а-я]*|x[ -]ray fluorescence"],
  ["FTIR","FTIR","ft[ -]?ir|ик[ -]спектроскопи[а-я]*|инфракрасн[а-я]* спектроскопи[а-я]*|infrared spectroscopy"],
  ["XRD","XRD","xrd|xrpd|рентгенодифракц[а-я]*|рентгеновск[а-я]* дифракци[а-я]*|x[ -]ray diffraction"],
  ["SEM-EDS","SEM-EDS","sem[ -]?ed[sx]|рэм[ -]?эдс|сканирующ[а-я]* электронн[а-я]* микроскопи[а-я]*"],
  ["FORS","reflectance spectroscopy","fors|спектро(?:метр|скоп)и[а-я]* отражени[а-я]*|reflectance spectro(?:metry|scopy)"],
  ["Микроскопия","microscopy","микроскопи[а-я]*|microscopy"],["УФ-флуоресценция","UV fluorescence","уф[ -]флуоресценци[а-я]*|uv fluorescence"],
  ["GC-MS","GC-MS","gc[ -]?ms|гх[ -]?мс"],["ВЭЖХ","HPLC","вэжх|hplc"],["Рентгенография","radiography","рентгенографи[а-я]*|radiography"],
  ["Стратиграфия","stratigraphy","стратиграфи[а-я]*|stratigraph[a-z]*|поперечн[а-я]* шлиф[а-я]*|cross[ -]sections?"],
  ["Спектральная съёмка","spectral imaging","(?:мульти|гипер)спектральн[а-я]*|(?:multi|hyper)spectral imaging"]
 ]);
 group("operation",[
  ["Укрепление","consolidation","укреп[а-я]*|консолидаци[а-я]*|consolidation"],["Расчистка","cleaning","расчист[а-я]*|очист[а-я]*|cleaning"],
  ["Дублирование","lining","дублиров[а-я]*|lining"],["Тонирование","retouching","тониров[а-я]*|retouching"],
  ["Восполнение","loss compensation","восполн[а-я]*|loss compensation"],["Удаление лака","varnish removal","удал[а-я]* лак[а-я]*|varnish removal"],
  ["Склейка","bonding","скле[а-я]*|bonding"],["Пропитка","impregnation","пропит[а-я]*|impregnation"]
 ]);
 group("parameter",[["Условия","","(?:ph *[0-9]+(?:[.,][0-9]+)?|[0-9]+(?:[.,][0-9]+)? *(?:%|° *[cс]|мин(?:ут[а-я]*)?|час(?:ов|а)?|нм|мвт)|пробн[а-я]* участ[а-я]*|относительн[а-я]* влажност[а-я]*)"]]);
 const norm = s=>String(s||"").toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\d]+/gu," ").trim();
 const generic = new Set(["Пигменты","Связующее","Красочный слой","Сохранность"]);
 const targets = ["method","operation","pigment","treatment","chemical","binder","material","damage","object"];
 function extract(text) {
  const found=[];
  for(const {kind,label,re} of rules) {
   for(const hit of text.matchAll(re)) {
    const start=hit.index, end=start+hit[0].length;
    const before=text.slice(Math.max(0,start-105),start).split(/[\n.!?]/).pop();
    const after=text.slice(end,end+135).split(/\n|[.!?](?=\s|$)/)[0];
    const fragment=(before+hit[0]+after).trim();
    const status=/\bnot\b|(?:^|\s)не\s+(?:был[аои]?\s+)?(?:провод|выполн|примен|использ|предусмотр)|отказ от/iu.test(fragment)?"отрицание":
      /планиру|намеч|предлага|предстои|будет|предполага|план работ/i.test(fragment)?"план":
      ["method","operation"].includes(kind)&&/выполнен|провед[её]н|произвед[её]н|завершен|сделан/i.test(fragment)?"выполнено по тексту":"упоминание";
    found.push({kind,label:kind==="parameter"?hit[0]:label,fragment,start,status});
   }
  }
  return found.sort((a,b)=>a.start-b.start);
 }
 const unique = xs=>[...new Set(xs)];
 function keywords(entities) {
  const ids=new Set(entities.filter(e=>e.status!=="отрицание").map(e=>e.label));
  return rules.filter(r=>ids.has(r.label)&&r.en&&targets.includes(r.kind)).sort((a,b)=>targets.indexOf(a.kind)-targets.indexOf(b.kind)).map(r=>r.en).slice(0,3);
 }
 const doi = s=>String(s||"").trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").match(/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i)?.[0].toLowerCase()||"";
 function source(p) {
  const url=[p.sourceUrl,p.url,p.source].find(x=>/^https?:\/\/[^\s]+$/i.test(x));
  return url||(doi(p.doi)?"https://doi.org/"+doi(p.doi):"");
 }
 function citation(p) {
  return [p.author||"Автор не указан",p.title,p.publisher,p.year,doi(p.doi)&&"DOI "+doi(p.doi),source(p)].filter(Boolean).join(" · ");
 }
 function review(text,records) {
  const entities=extract(text);
  const items=entities.filter(x=>targets.includes(x.kind)&&x.status!=="отрицание");
  const terms=unique(items.map(x=>x.label));
  const tests=rules.filter(r=>terms.includes(r.label));
  const evidence=[];
  for(const record of records) {
   if(!record.title) continue;
   const pages=record.textPages?.length?record.textPages:
     record.fullText?[{text:record.fullText}]:record.abstract?[{text:record.abstract,abstract:true}]:[];
   // Metadata and editorial summaries cannot supply quotations.
   if(!pages.length) continue;
   let references=false;
   for(const row of pages) {
    if(typeof row.text!=="string"||references)continue;
    const split=row.text.split(/\n\s*(?:References|Литература|Список литературы)\s*\n/i);
    if(split.length>1)references=true;
    const body=split[0];
    for(const test of tests) {
     const hit=body.matchAll(test.re).next().value;
     if(!hit)continue;
     const left=body.slice(Math.max(0,hit.index-100),hit.index);
     const right=body.slice(hit.index+hit[0].length,hit.index+hit[0].length+165);
     const before=left.split(/[.!?]\s+/).pop();
     const after=right.split(/(?<=[.!?])\s+/)[0];
     const lead=left.length===100&&before===left?before.replace(/^\S+\s+/,""):before;
     const tail=right.length===165&&after===right?after.replace(/\s+\S+$/,""):after;
     const quote=(lead+hit[0]+tail).trim();
     const nearby=tests.filter(t=>quote.matchAll(t.re).next().value).map(t=>t.label);
     const page=Number.isSafeInteger(row.page)&&row.page>0&&row.page<=record.pageCount&&record.textPages?.includes(row)&&!row.abstract?row.page:null;
     const type=row.abstract?"Аннотация":page?"PDF · стр. "+page:"Текст без привязки к странице";
     const score=nearby.length*3+(page?3:0)+(row.abstract?-2:0)+(record.title.matchAll(test.re).next().value?2:0);
     evidence.push({record,term:test.label,nearby,quote,page,type,score,confidence:nearby.length>1&&page?"умеренная":"низкая"});
    }
   }
  }
  evidence.sort((a,b)=>b.score-a.score);
  const findings=[],used=new Set();
  for(const term of terms) {
   if(generic.has(term)&&terms.length>1)continue;
   const entry=items.find(x=>x.label===term);
   const options=evidence.filter(e=>e.term===term);
   const hit=options.find(e=>!used.has(e.record)&&e.score===options[0].score)||options[0];
   if(hit)used.add(hit.record);
   const limit=entry.kind==="method"?"Сопоставьте режим измерения, эталон, матрицу и способ отбора пробы.":"Уточните состояние слоя, состав, концентрацию, длительность и результат локальной пробы.";
   findings.push({entry,hit,limit});
  }
  return {entities,findings,refs:[...used]};
 }
 function lines(report) {
  const lines=["Научная рецензия","Совпадение терминов не подтверждает безопасность или применимость вмешательства."];
  for(const [key,label] of Object.entries(labels)){
   const terms=unique(report.entities.filter(x=>x.kind===key).map(x=>x.label+" ("+x.status+")"));
   if(terms.length)lines.push(label+" — "+terms.join(", "));
  }
  const ops=report.entities.filter(x=>x.kind==="operation");
  if(ops.length)lines.push("В порядке упоминания — "+ops.map(x=>x.label+" ("+x.status+")").join(" → "));
  if(!report.refs.length)lines.push("Подтверждающих исследований в доступных текстах не найдено.");
  for(const {entry,hit,limit} of report.findings){
   lines.push(entry.label+" · паспорт «"+entry.fragment+"»");
   if(hit)lines.push("["+ (report.refs.indexOf(hit.record)+1)+"] "+hit.type+" «"+hit.quote+"»",
    "Предположение программы · совпали "+hit.nearby.join(", ")+". Уверенность — "+hit.confidence+".");
   else lines.push("Подтверждающих исследований по этому термину не найдено.");
   lines.push("Ограничение · состав и условия конкретного объекта могут отличаться от исследования.","Рекомендация · "+limit);
  }
  if(report.refs.length)lines.push("Литература",...report.refs.map((r,i)=>"["+(i+1)+"] "+citation(r)));
  return lines;
 }
 function archive(name,text,sha256,stage){
  if(!text.trim())throw Error("Нет доступного текста для индекса");
  const entities=extract(text);
  const sections=text.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^(?:\d+[.)](?!\d)\s*|сохранност|исследован|программ|журнал|результат|источники|литератур)/iu.test(x)&&x.length<140);
  return {name,sha256,stage,terms:unique(entities.filter(e=>e.status!=="отрицание").map(e=>e.label)),sections:unique(sections).slice(0,50),
   operations:entities.filter(e=>e.kind==="operation").map(e=>e.label+" · "+e.status),
   studies:entities.filter(e=>e.kind==="method").slice(0,25).map(e=>e.fragment),
   references:unique(text.match(/10\.\d{4,9}\/[^\s,]+|https?:\/\/\S+|(?:^|\n)\s*\[\d+\][^\n]+/g)||[]).slice(0,50)};
 }
 return {labels,extract,keywords,review,lines,archive,norm,doi,source,citation,unique};
})();
