"use strict";
// Controlled vocabulary is also the only path from document text to a search request.
window.StudioEvidence = (() => {
 const labels = {
  object:"Тип объекта", technique:"Техника живописи", material:"Материал", condition:"Сохранность", damage:"Повреждение",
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
  ["Станковая живопись","easel painting","станков[а-я]* живопис[а-я]*|easel paintings?"],
  ["Монументальная живопись","wall painting","(?:настенн|монументальн)[а-я]* живопис[а-я]*|фреск[а-я]*|настенн[а-я]* роспис[а-я]*|wall paintings?|murals?|frescoes"],
  ["Иконопись","icon painting","икон(?:а|ы|у|е|ой|опись|описи)?|icons?|icon painting"],
  ["Графика","graphic art","график[аиу]|гравюр[а-я]*|graphic art|engravings?"],
  ["Рукопись","manuscript","рукопис[а-я]*|manuscripts?"],
  ["Скульптура","sculpture","скульптур[а-я]*|sculptures?"],
  ["Археологические материалы","archaeological artefacts","археологическ[а-я]+|archaeolog[a-z]*"],
  ["Декоративно-прикладное искусство","decorative arts","декоративно-прикладн[а-я]*|decorative arts"],
  ["Современное искусство","contemporary art","современн[а-я]* искусств[а-я]*|contemporary art"]
 ]);
 group("material",[
  ["Холст","canvas","холст[а-я]*|canvas(?:es)?"],["Древесина","wood","дерев(?:[оаеу]|ом|янн[а-я]*)|древесин[а-я]*|доск[аиу]|wood(?:en)?"],
  ["Бумага","paper conservation","бумаг[а-я]*|бумажн[а-я]*|paperboard|paper (?:substrate|support|conservation|fibers?|fibres?|objects?|pulp)|(?:on|of handmade|historic|handmade|japanese) paper"],["Текстиль","textile","ткан[а-я]*|текстил[а-я]*|textiles?|fabric"],
  ["Пергамент","parchment","пергамент[а-я]*|parchment"],["Штукатурка","plaster","штукатур[а-я]*|plaster"],
  ["Левкас","gesso","левкас[а-я]*|gesso"],["Грунт","ground layer","грунт[а-я]*|ground layers?"],
  ["Металл","metal","металл[а-я]*|metals?"],["Стекло","glass","стекл[а-я]*|glass"],
  ["Керамика","ceramics","керами[а-я]*|порцел[а-я]*|фарфор[а-я]*|ceramics?|porcelain"],
  ["Камень","stone","кам(?:ень|н[яею]|енн[а-я]*)|stone"],["Красочный слой","paint layer","красочн[а-я]* сло[а-я]*|paint layers?"]
 ]);
 group("condition",[
  ["Ослабление","weakening","ослабл[а-я]*|weakening"],["Нестабильность","instability","нестабил[а-я]*|instability"],
  ["Удовлетворительная сохранность","fair condition","удовлетворительн[а-я]* (?:сохранност[а-я]*|состоян[а-я]*)|(?:сохранност[а-я]*|состоян[а-я]*)[ :—–-]+удовлетворительн[а-я]*|fair condition"],
  ["Аварийное состояние","critical condition","аварийн[а-я]* (?:сохранност[а-я]*|состоян[а-я]*)|(?:сохранност[а-я]*|состоян[а-я]*)[ :—–-]+аварийн[а-я]*|critical condition"],
  ["Неудовлетворительная сохранность","poor condition","неудовлетворительн[а-я]* (?:сохранност[а-я]*|состоян[а-я]*)|(?:сохранност[а-я]*|состоян[а-я]*)[ :—–-]+неудовлетворительн[а-я]*|poor condition"],
  ["Сохранность","preservation","сохранност[а-я]*|preservation"]
 ]);
 group("damage",[
  ["Кракелюр","craquelure","кракелюр[а-я]*|craquelure"],["Трещины","cracking","трещин[а-я]*|crack(?:s|ing)?"],
  ["Утраты","paint loss","утрат[а-я]*|paint loss(?:es)?"],["Отслоение","delamination","отсло[а-я]*|delamination"],["Шелушение","flaking","шелуш[а-я]*|flaking"],
  ["Коррозия","corrosion","коррози[а-я]*|corrosion"],["Изменение цвета","discoloration","потемне[а-я]*|изменени[а-я]* цвета|выцвет[а-я]*|discolou?ration|fading"],
  ["Деформация","deformation","деформаци[а-я]*|deformation"],["Загрязнение","soiling","загрязнен[а-я]*|soiling"],
  ["Прорыв","canvas tear","прорыв[а-я]*|разрыв[а-я]*|canvas tear"]
 ]);
 group("pigment",[
  ["Смальта","smalt","смальт[аыеу]|смальтой|smalt"],["Сажа","lamp black","саж[аиуе]|сажей|lamp black"],["Индиго","indigo","индиго|indigo"],
  ["Пигменты","pigments","пигмент[а-я]*|pigments?"],["Киноварь","cinnabar","киновар(?:ь|и|ью|ях|ей|ям)|вермильон[а-я]*|cinnabar|vermili?lion|vermilion"],["Сульфид ртути(II)","mercury(II) sulfide","hgs|mercury[(]ii[)] sulfide"],
  ["Охра","ochre","охр[аеуы]|och(?:re|er)s?"],["Азурит","azurite","азурит[а-я]*|azurite"],["Малахит","malachite","малахит[а-я]*|malachite"],
  ["Медные зелёные","copper greens","медн[а-я]* зел[её]н[а-я]*|copper greens?|verdigris|ярь-медянк[а-я]*"],
  ["Лазурит","lazurite","лазурит(?:а|ом|у|е|ы|ов)?|lazurite"],["Ультрамарин","ultramarine","ультрамарин(?:а|у|е|ом|ы|ов)?|ultramarine"],["Свинцовые белила","lead white","свинцов[а-я]* белил[а-я]*|lead white|hydrocerussite"],
  ["Сурик (вид не указан)","","сурик[а-я]*"],["Свинцовый сурик","red lead","свинцов[а-я]* сурик[а-я]*|red lead|minium"],["Железный сурик","red iron oxide","железн[а-я]* сурик[а-я]*|red iron oxide"],["Берлинская лазурь","Prussian blue","берлинск[а-я]* лазур[а-я]*|prussian blue"]
 ]);
 group("technique",[
  ["Темпера","tempera","темпер(?:а|е|ы|ой|у|н[а-я]*)|tempera"],
  ["Масляная живопись","oil painting","маслян[а-я]* живопис[а-я]*|oil paintings?"]
 ]);
 group("binder",[
  ["Льняное масло","linseed oil","льнян[а-я]* масл[а-я]*|linseed oil"],["Желток","egg yolk","желтк[а-я]*|желток|egg yolk"],
  ["Связующее","binding medium","связующ[а-я]*|binders?|binding medi(?:a|um)"],["Казеин","casein","казеин[а-я]*|casein"]
 ]);
 group("treatment",[
  ["Осетровый клей","sturgeon glue","осетров[а-я]* кле[а-я]*|sturgeon glue|isinglass"],
  ["Клей","adhesive","кле(?:й|я|ю|ем|е|и|ев|ями|ям|ях)|glue|adhesives?"],["Лак","varnish","лак(?:а|и|ом|ов|овый)?|varnish(?:es)?"],
  ["Paraloid B-72","Paraloid B-72","(?:паралоид[а-я]*|paraloid) *[бbв][ ‐‑–-]?72"],
  ["Желатин","gelatin","желатин[а-я]*|gelatine?"],["Метилцеллюлоза","methylcellulose","метилцеллюлоз[а-я]*|methylcellulose"],
  ["Японская бумага","Japanese paper","японск[а-я]* бумаг[а-я]*|japanese paper"]
 ]);
 group("chemical",[
  ["Этанол","ethanol","этанол[а-я]*|этилов[а-я]* спирт[а-я]*|ethanol"],["Изопропанол","isopropanol","изопропанол[а-я]*|изопропилов[а-я]* спирт[а-я]*|isopropanol"],
  ["Ацетон","acetone","ацетон[а-я]*|acetone"],["Хлориды","chlorides","хлорид[а-я]*|chlorides?"],["Хлор","chlorine","хлор(?:а|у|ом|е)?|chlorine"],["Хлорсодержащие вещества","chlorine-containing compounds","хлорсодержащ[а-я]*"],
  ["Ксилол","xylene","ксилол[а-я]*|xylene"],["Толуол","toluene","толуол[а-я]*|toluene"]
 ]);
 group("method",[
  ["ИК-рефлектография","infrared reflectography","ик[ -]рефлектографи[а-я]*|инфракрасн[а-я]* рефлектографи[а-я]*|infrared reflectography|irr"],
  ["Дендрохронология","dendrochronology","дендрохронологи[а-я]*|dendrochronology"],
  ["LC-MS/MS","LC-MS/MS","lc[ -]?ms/ms|жх[ -]?мс/мс|протеомик[а-я]*"],
  ["VIL","visible induced luminescence","vil|видим[а-я]* индуцированн[а-я]* ик[ -]люминесценци[а-я]*"],
  ["Py-GC-MS","pyrolysis GC-MS","py[-– ]gc[-– ]ms|пиролиз[а-я]* гх[-– ]мс"],
  ["Raman","Raman","раман(?:овск[а-я]*)?|раман[а-я]*[ -]спектроскопи[а-я]*|рамановск[а-я]*|спектроскопи[а-я]* комбинационного рассеяния|raman|кр-спектроскопи[а-я]*"],
  ["XRF","XRF","(?:ma-?|μ-?)?xrf|рфа|рентгенофлуоресцентн[а-я]*|x[ -]ray fluorescence"],
  ["FTIR","FTIR","ft[ -]?ir|ик[ -]фурье[ -]спектроскопи[а-я]*|fourier transform infrared spectroscopy"],
  ["ИК-спектроскопия","infrared spectroscopy","ик[ -]спектроскопи[а-я]*|инфракрасн[а-я]* спектроскопи[а-я]*|infrared spectroscopy"],
  ["XRD","XRD","xrd|xrpd|рентгенодифракц[а-я]*|рентгеновск[а-я]* дифракци[а-я]*|x[ -]ray diffraction"],
  ["SEM-EDS","SEM-EDS","sem[ /–‑-]?ed[sx]|[рс]эм[ /–‑-]?эдс"],["Сканирующая электронная микроскопия","scanning electron microscopy","sem(?![ /–‑-]?ed[sx])|[рс]эм(?![ /–‑-]?эдс)|scanning electron microscopy|сканирующ[а-я]* электронн[а-я]* микроскопи[а-я]*"],
  ["FORS","FORS","fors"],["Спектроскопия отражения","reflectance spectroscopy","спектро(?:метр|скоп)и[а-я]* отражени[а-я]*|reflectance spectro(?:metry|scopy)"],
  ["Микроскопия","microscopy","микроскопи(?:я|и|ю|ей|ею)|microscopy"],["УФ-флуоресценция","UV fluorescence","уф[ -]флуоресценци[а-я]*|uv fluorescence"],
  ["GC-MS","GC-MS","gc[ -]?ms|гх[ -]?мс"],["ВЭЖХ","HPLC","вэжх|hplc"],["Рентгенография","radiography","рентгеногра(?:фи|мм)[а-я]*|radiography"],
  ["Стратиграфия","stratigraphy","стратиграфи[а-я]*|stratigraph[a-z]*|поперечн[а-я]* шлиф[а-я]*|cross[ -]sections?"],
  ["Спектральная съёмка","spectral imaging","(?:мульти|гипер)спектральн[а-я]*|(?:multi|hyper)spectral imaging"]
 ]);
 group("operation",[
  ["Укрепление","consolidation","укреп(?![а-я]* самобытност)[а-я]*|консолидаци[а-я]*|consolidation"],["Расчистка","cleaning","расчи(?:ст|щ)[а-я]*|очи(?:ст|щ)[а-я]*|cleaning"],
  ["Дублирование","lining","дублиров(?!очн)[а-я]*|lining"],["Тонирование","retouching","(?:за)?тониров[а-я]*|retouching"],
  ["Восполнение","loss compensation","восполн[а-я]*|loss compensation"],["Удаление лака","varnish removal","удал[а-я]* лак[а-я]*|varnish removal"],
  ["Склейка","bonding","скле[а-я]*|bonding"],["Пропитка","impregnation","пропит[а-я]*|impregnation"]
 ]);
 group("parameter",[["Условия","","(?:ph *[0-9]+(?:[.,][0-9]+)?|[0-9]+(?:[.,][0-9]+)? *(?:%|° *[cс]|мин(?:ут[а-я]*)?|час(?:ов|а)?|нм|мвт)|пробн[а-я]* участ[а-я]*|относительн[а-я]* влажност[а-я]*)"]]);
 const norm = s=>String(s||"").toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\d]+/gu," ").trim();
 const generic = new Set(["Пигменты","Связующее","Красочный слой","Сохранность","Сурик (вид не указан)"]);
 const targets = ["method","operation","pigment","treatment","chemical","binder","technique","material","damage","object"];
 // A status describes this occurrence only. Do not copy a predicate across contrast,
 // paragraph boundaries, or coordinated clauses with independent predicates.
 const negative=/(?:^|[\s,])(?:не\s+(?:(?:был[аои]?|буд[еуа][тм]|удалось|следует|нужно|требуется|планируется)\s+){0,2}(?:заверш|провод|прове[слд]|выпол|потреб|требу|примен|использ|предусмотр|выяв|обнаруж|подтверж|установ|идентифиц|найд|делал|воспол|выяв|наблюд|зафикс|планир|укреп|расчищ|дублир|получ|удал|произв|сдела|отмеч|обнар|определ|содерж|удалос|обнаруж)|нет(?:\s|$)|отсутств|отказ(?:ались|аться)? от|исключен|без (?:их |признаков )?|необходимости в .{0,30}нет)|\b(?:no|not|never|without|absent)\b/iu;
 const uncertain=/предварительн[а-я]* оцен|допускается,? что|допускают|можно предположить|предполож|предполага|по-видимому|возможн|вероят|гипотез|не исключ|под вопросом|мог(?:л[аио]?)? (?:быть|использ|явля)|может (?:быть|явля|содерж)|\b(?:may|might|possibly|probably|suspected)\b/iu;
 const plan=/запланир|планиров|планиру|намеч|предлага|предстои|предусмотр|будет|будут|рекоменд|решено|решили|решени[ея] (?:о |пров|вып|прибег)|необходимо\s+(?:полностью\s+)?\S+(?:ть|ти)(?:\s|$)|следует |подлежит|план работ|реставрационное задание|предполагается (?:пров|вып|сдел|примен)|\b(?:planned|will|proposed)\b/iu;
 const done=/завершил|закончил|осуществил|выполнен|выполнил|проведен|провел|провели|проводил|производил|произведен|завершен|завершал|сделан|после (?:завершения |проведения |выполнения )?(?:\S+\s+){0,2}(?:пропитк|расчистк|укреплен|очистк|дублирован|тониров)|укреп(?:ил|лен(?!и))|пропит(?:ан|ал|ывал)|дублирова(?:н(?!и)|ли)|(?:за)?тонирова(?:н|ли)|восполн(?:ил|ен)|очищен|расчищен|удал(?:ен(?!и)|ил)|использова(?:л|н)|примен(?:ил|ен|ял)|\b(?:performed|carried out|completed)\b/iu;
 const result=/выяв(?:лен(?!и)|ил)|установ(?:л|ил)|обнаруж(?:ен|ил)|идентифицирова(?:л|н)|определ(?:ен|ил)|подтверд|зафиксир|наблюда|име(?:ет|ют)|присутству|видны|отмечен|появил|образовал|показал|позволил|по результатам|\b(?:found|identified|detected|observed)\b/iu;
 const predicate=s=>[negative,uncertain,plan,done,result].some(r=>r.test(s));
 function context(text,start,end){
  const fence=/[\n.!?;]|,\s*(?:но|а|однако|затем|при этом|тогда как|в то время как)\s+|\s+(?:но|однако|зато|but|whereas)\s+/iu;
  let left=text.slice(Math.max(0,start-160),start).split(fence).pop();
  let right=text.slice(end,end+170).split(fence)[0];
  // Bind assertion and uncertainty to their subject. Keep a qualifier before
  // a comma ("вероятно, ..."), but separate the next described object.
  const nextSubject=/,?\s+(?=(?:с\s+)?изображени|сюжет|на\s+котор|(?:а\s+)?в\s+(?:смежном|другом|слое|грунте|живописи|краске|лаке|пробе)|(?:в\s+)?(?:проб[аеы]|образец)\s*№)/iu;
  right=right.split(nextSubject)[0];
  const parts=left.split(/,\s*(?=(?:в|на)\s+(?:проб|сло|грунт|живопис|лак|краск))/iu);
  if(parts.length>1&&/(?:проб|грунт|живопис|сло|лак|краск)/iu.test(parts.at(-2)))left=parts.at(-1);
  const join=/,\s*|\s+(?:и|and)\s+/iu;
  const localLeft=left.split(join).pop(),localRight=right.split(join)[0];
  if(/(?:установить|проверить|выяснить|уточнить|определить),\s*(?:есть|использ|был|содерж|примен|присутств)/iu.test(left)&&plan.test(left))return (left+text.slice(start,end)+localRight).trim();
  const doubt=/нет оснований|нельзя (?:уверенно )?(?:утверждать|считать|заключить|подтвердить)|нет доказательств|не доказано|сомнительно|недостаточно данных|нет уверенности|не установлен[оа]?|неизвестно|неясно|нет данных|не подтверждено/iu;
  if(doubt.test(left)&&/,\s*(?:что|был|провод|выполн|есть|обнаруж|выяв|присутств)/iu.test(left))return (left+text.slice(start,end)+localRight).trim();
  const center=(localLeft+text.slice(start,end)+localRight).toLowerCase().replace(/ё/g,"е");
  if(predicate(center)){
   const prefix=left.slice(0,left.length-localLeft.length).replace(/ё/g,"е");
   if(predicate(prefix)&&!uncertain.test(prefix))left=localLeft;
   if(predicate(right.slice(localRight.length).replace(/ё/g,"е")))right=localRight;
  }
  return (left+text.slice(start,end)+right).trim();
 }
 function classify(fragment,kind){
  const s=fragment.toLowerCase().replace(/ё/g,"е");
  const task=kind==="method"||kind==="operation";
  if(/отрицательн[а-я]* результат|результат[^,]{0,12} отрицательн/.test(s)&&!task)return "отрицание";
  if(/нельзя (?:уверенно )?(?:утверждать|считать|заключить|подтвердить)|нет доказательств|сомнительно|недостаточно данных|нет уверенности|решение.*не принят|нет оснований|не установлено,|неизвестно,|неясно,|нет данных|не подтверждено,|не отказал|не отмен|был[оаи]? ли|проводил[аои]?сь ли/.test(s))return "требует проверки";
  if(/в статье|в источнике описан|в литературе|по литературным данным|в публикаци|в библиограф|согласно литератур/.test(s))return "литература";
  if(/не (?:был[аио]? )?(?:подтверд|выяв|обнаруж|провод|выполн|проведен)/.test(s)&&kind!=="method")return "отрицание";
  if(task&&/отказались|отказался|отказалась|отказано|отменен[аоы]?(?:\s|$)|отменили/.test(s))return "отрицание";
  if(task&&/проб[аыуеой]{1,2}\s+(?:пробн\S* )?(?:расчист|укреп|очист|удал|тонир|восполн)/.test(s)&&!negative.test(s)&&!plan.test(s))return "проба";
  // A negative finding can follow a positively documented instrumental examination.
  if(/не исключ(?:ен|а|ить)/.test(s))return "предположение";
  if(kind==="method"&&!plan.test(s)&&!uncertain.test(s)&&/при (?:рфа|xrf|исследовании|анализе)|по результатам|методом|с помощью|показал|выявил/.test(s)&&!/не (?:провод|примен|выполн|использ)/.test(s))return "выполнено по тексту";
  if(negative.test(s))return "отрицание";
  if(/не удалось|не доказано|подтверждения нет/.test(s))return "отрицание";
  if(plan.test(s))return "план";
  if(uncertain.test(s))return "предположение";
  if(task&&done.test(s))return "выполнено по тексту";
  if(result.test(s))return kind==="method"?"выполнено по тексту":"результат";
  return "упоминание";
 }
 function roleOf(fragment){
  const words=norm(fragment).split(" ");
  const roles=[[/^подрамник/,"подрамник"],[/^(?:рам(?:а|ы|у|е|ой|ам|ами|ах)$|багет|обрамлен)/,"рама"],
   [/^(?:мастерск|инструмент|шпател|пробирк|пипетк|палитр|предметно|стакан|кювет)/,"оборудование"],
   [/^(?:реставрационн|дублировочн|поновлен)/,"реставрационное добавление"],
   [/^(?:левкас|грунт)/,"грунт"],[/^(?:красочн|живописн)/,"красочный слой"],
   [/^(?:покрыт|лаков|покровн)/,"покрытие"],[/^(?:основ[ауые]|холст|доск[аиуе])/,"основа"]];
  return roles.find(([pattern])=>words.some(w=>pattern.test(w)))?.[1]||"";
 }
 function extract(text) {
  const found=[];
  for(const {kind,label,re} of rules) {
   for(const hit of text.matchAll(re)) {
    const start=hit.index, end=start+hit[0].length;
    const fragment=context(text,start,end);
    const tail=text.slice(end,end+150).split(/[.!?;\n]/)[0];
    const refuted=uncertain.test(fragment)&&/,\s*(?:но|однако)\s+(?:исследования?|анализ|результаты)?\s*(?:эт[оау]|гипотезу|этого)?\s*не подтверд/iu.test(tail);
    const trade=/торгов(?:ое|ым) назван|на этикетке|маркировк/iu.test(fragment);
    let status=refuted?"не подтверждено":trade?"маркировка":classify(fragment,kind);
    let role=roleOf(fragment);
    const canvas=label==="Холст"&&!/дублировочн|вставк|заплат|реставрационн[а-я]* холст/iu.test(fragment);
    if(canvas)role="основа";
    if(label==="Грунт")role="грунт";
    const planned=kind==="operation"&&status==="план";
    const rest=planned?text.slice(start+fragment.length-fragment.toLowerCase().lastIndexOf(hit[0].toLowerCase()),start+210):"";
    const skipped=planned&&/^\s*[,;]?\s*(?:но|однако|а|фактически)\s+(?:фактически\s+)?не\s+(?:был[оаи]?\s+)?(?:выполн|провод|провед|осуществ)/iu.test(rest);
    if(skipped)status="план · не выполнено";
    const layer=canvas?"основа":role==="подрамник"?role:[[/поновлен|поздн\S* запис/i,"поновление"],[/загрязн/,"загрязнение"],[/примес/,"примесь"],[/старени|деградац/,"старение"],[/реставрацион/,"реставрация"],[/грунт/,"грунт"],[/в живописи|красочн/,"красочный слой"],[/авторск|первоначальн/,"авторский слой"]].find(([re])=>re.test(fragment.toLowerCase()))?.[1]||"слой не установлен";
    if(label==="Пигменты"&&rules.some(r=>r.kind==="pigment"&&r.label!==label&&[...text.slice(end,end+50).matchAll(r.re)].some(m=>/^\s*$/u.test(text.slice(end,end+m.index)))))continue;
    const period=/в (?:1[5-9][0-9]{2}) году|ранее|прежн|предыдущ|прошл[а-я]+ реставрац/iu.test(fragment)?"историческое упоминание":"период не установлен";
    found.push({kind,end,period,role,...(planned?{planned,performed:skipped?false:null}:{}),label:kind==="parameter"?hit[0]:label,fragment:skipped?text.slice(start,end+tail.length):refuted?fragment+tail.slice(tail.indexOf(",")):fragment,start,status,layer});
   }
  }
  found.sort((a,b)=>a.start-b.start||b.end-a.end);
  const endByKind=new Map();
  return found.filter(x=>{
   if(endByKind.get(x.kind)>=x.end)return false;
   endByKind.set(x.kind,x.end);
   return true;
  });
 }
 const eligible=e=>e.performed!==false&&!["рама","подрамник","оборудование"].includes(e.role)&&e.period!=="историческое упоминание"&&!["предположение","требует проверки","отрицание","литература","не подтверждено","маркировка"].includes(e.status);
 const unique = xs=>[...new Set(xs)];
 function keywords(entities,subject="") {
  if(subject==="подрамник"&&entities.some(e=>e.role===subject))return ["stretcher","wood"];
  const ids=new Set(entities.filter(eligible).map(e=>e.label));
  return rules.filter(r=>ids.has(r.label)&&r.en&&targets.includes(r.kind)).sort((a,b)=>targets.indexOf(a.kind)-targets.indexOf(b.kind)).map(r=>r.en).slice(0,3);
 }
 const doi = s=>String(s||"").trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").match(/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i)?.[0].toLowerCase()||"";
 function source(p) {
  const url=[p.sourceUrl,p.url,p.source].find(x=>/^https?:\/\/[^\s]+$/i.test(x));
  return url||(doi(p.doi)?"https://doi.org/"+doi(p.doi):"");
 }
 function citation(p) {
  return [p.author||"Автор не указан",p.title,p.publisher,p.year,p.printedPages&&"С. "+p.printedPages,doi(p.doi)&&"DOI "+doi(p.doi),source(p)].filter(Boolean).join(" · ");
 }
 // Use context terms only on the device. Provider requests still use the whitelist in keywords().
 const ignored=/^(?:будет|были|этого|получен|выполн|провед|планир|результа|процесс|имеет|образец|использ|предпол|метод|исследован)/;
 function roots(value){
  return unique(norm(value.replace(/[\u00ad-]\s*\n/g,"")).split(" ").filter(w=>w.length>=4&&!ignored.test(w)).map(w=>w.slice(0,w.length>7?6:4)));
 }
 function passages(query,records){
  const words=s=>norm(s).split(" ").filter(w=>w.length>3).map(w=>w.replace(/(?:иями|ами|ого|ому|ыми|ой|ая|ые|ов|ам|ах|ing|ed)$/u,""));
  const keys=new Set(words(query).slice(0,64)),df=new Map(),rows=[];
  if(keys.size<8)return [];
  let total=0;
  for(const record of records)for(const row of record.textPages||[]){
   if(!row.page||row.ocr||!row.text)continue;
   total++;
   const tokens=words(row.text),counts=new Map();
   for(const w of tokens)if(keys.has(w))counts.set(w,(counts.get(w)||0)+1);
   for(const w of counts.keys())df.set(w,(df.get(w)||0)+1);
   if(counts.size>=Math.max(6,keys.size*.36))rows.push({record,row,counts,len:tokens.length})
  }
  const best=new Map();
  for(const {record,row,counts,len} of rows){
   let score=0;
   for(const [w,n] of counts)score+=Math.log((total+1)/(df.get(w)+.5))*n*2.2/(n+1.2*(.25+.75*len/300));
   if(score<=(best.get(record)?.score||0))continue;
   let quote="",max=0;
   for(let i=0;i<row.text.length;i+=160){
    const s=row.text.slice(i,i+360),n=new Set(words(s).filter(w=>keys.has(w))).size;
    if(n>max){max=n;quote=s}
   }
   if(max>=5)best.set(record,{record,score,quote,page:row.page,type:"Сходный текст · стр. "+row.page,nearby:[...counts.keys()].slice(0,3),confirmation:"поисковое совпадение"})
  }
  return [...best.values()].sort((a,b)=>b.score-a.score)
 }
 function review(text,records,subject="") {
  const entities=extract(text);
  const items=entities.filter(x=>targets.includes(x.kind)&&(subject==="подрамник"?x.role===subject&&eligible({...x,role:""}):eligible(x))&&x.label!=="Сурик (вид не указан)");
  const terms=unique(items.map(x=>x.label));
  const tests=rules.filter(r=>terms.includes(r.label));
  const evidence=[];
  const clues=new Map(tests.map(t=>[t.label,roots(items.find(x=>x.label===t.label).fragment).slice(0,20)]));
  for(const record of records) {
   if(!record.title) continue;
   const pages=record.textPages?.length?record.textPages:
     record.fullText?[{text:record.fullText}]:record.abstract?[{text:record.abstract,abstract:true}]:[];
   // Metadata and editorial summaries cannot supply quotations.
   if(!pages.length) continue;
   let references=false;
   for(const row of pages) {
    if(typeof row.text!=="string"||row.ocr||references)continue;
    const split=row.text.split(/\n\s*(?:References|Литература|Список литературы)\s*\n/i);
    if(split.length>1&&!record.collection)references=true;
    const body=split[0];
    for(const test of tests) {
     let hit,overlap=-1;
     const words=clues.get(test.label);
     for(const candidate of body.matchAll(test.re)){
      const sample=body.slice(Math.max(0,candidate.index-120),candidate.index+candidate[0].length+160);
      const fragment=context(sample,Math.min(120,candidate.index),Math.min(120,candidate.index)+candidate[0].length);
      if(!eligible({status:classify(fragment,test.kind)}))continue;
      // Preserve the original quotation and page offsets despite hyphenation and line breaks.
      const windowText=new Set(roots(sample.replace(/[\u00ad-]\s*\n/g,"")));
      const n=words.filter(w=>windowText.has(w)).length;
      if(n>overlap){hit=candidate;overlap=n}
      if(n===words.length)break;
     }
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
     const score=nearby.length*3+Math.max(0,overlap-1)*3+(page?3:0)+(row.abstract?-2:0)+(record.title.matchAll(test.re).next().value?2:0);
     evidence.push({record,term:test.label,nearby,quote,page,type,score,confirmation:"не подтверждено автоматически"});
    }
   }
  }
  evidence.sort((a,b)=>b.score-a.score);
  const findings=[],used=new Set();
  for(const term of terms) {
   if(generic.has(term)&&terms.some(t=>!generic.has(t)))continue;
   const entries=items.filter(x=>x.label===term);
   const entry=entries[0];
   const options=evidence.filter(e=>e.term===term);
   const hit=options.find(e=>!used.has(e.record)&&e.score===options[0].score)||options[0];
   if(hit)used.add(hit.record);
   const limit=entry.kind==="method"?"Сопоставьте режим измерения, эталон, матрицу и способ отбора пробы.":entry.kind==="operation"||entry.kind==="treatment"?"Сопоставьте состояние слоя, состав, концентрацию, длительность воздействия и результаты проб.":"Проверьте контекст упоминания, состав и состояние объекта, описанного в публикации.";
   for(const item of new Map(entries.map(x=>[x.status,x])).values())findings.push({entry:item,hit,limit,alternatives:[...new Set(options.map(h=>h.record))].filter(p=>p!==hit?.record).slice(0,4)});
  }
  // Passage retrieval remains separate from findings and never changes their status.
  if(text.length>=120){
   const ranked=passages(text,records);
   if(ranked.length){
    const first=ranked[0];
    const item={entry:{label:"Сходный текст",fragment:text.slice(0,420),status:"поисковое совпадение",layer:""},hit:first,alternatives:ranked.slice(1,5).map(x=>x.record),limit:"Проверьте контекст цитаты. Совпадение текста не является рекомендацией."};
    findings.push(item);used.add(first.record);
   }
  }
  const groups=new Map();
  // One publication / edition, distinct addresses and distinct passport contexts.
  const contexts=new Map(terms.map(term=>[term,items.filter(x=>x.label===term)]));
  for(const hit of [...evidence,...findings.filter(x=>x.entry.label==="Сходный текст").map(x=>x.hit)]){
   const p=hit.record,id=JSON.stringify([p.sha256||doi(p.doi)||p.id||p.url||citation(p),p.edition,p.year,p.originalFormat]);
   if(!groups.has(id))groups.set(id,{record:p,excerpts:new Map()});
   const group=groups.get(id),address=JSON.stringify([hit.page,hit.type,hit.quote]);
   if(!group.excerpts.has(address))group.excerpts.set(address,{...hit,entries:new Set()});
   const entries=group.excerpts.get(address).entries;
   for(const e of contexts.get(hit.term)||findings.filter(x=>x.hit===hit).map(x=>x.entry))entries.add(e);
  }
  const publications=[...groups.values()].map(g=>({record:g.record,excerpts:[...g.excerpts.values()].map(h=>({...h,entries:[...h.entries]}))}));
  return {entities,findings,refs:[...used],publications};
 }
 function lines(report) {
  const lines=["Автоматическая подборка литературы","Совпадение терминов не подтверждает безопасность или применимость вмешательства."];
  for(const [key,label] of Object.entries(labels)){
   const terms=unique(report.entities.filter(x=>x.kind===key).map(x=>x.label+" ("+x.status+")"));
   if(terms.length)lines.push(label+" — "+terms.join(", "));
  }
  const ops=report.entities.filter(x=>x.kind==="operation");
  if(ops.length)lines.push("В порядке упоминания — "+ops.map(x=>x.label+" ("+x.status+")").join(" → "));
  if(!report.refs.length)lines.push("В доступных текстах совпадений по выбранным терминам не найдено.");
  for(const {entry,hit,limit} of report.findings){
   lines.push(entry.label+" · "+entry.status+" · паспорт «"+entry.fragment+"»");
   if(hit)lines.push("["+ (report.refs.indexOf(hit.record)+1)+"] "+hit.type+" «"+hit.quote+"»",
     "Совпадение по терминам · "+hit.nearby.join(", ")+" · "+hit.confirmation+".");
   else lines.push("В доступных текстах совпадений по этому термину не найдено.");
   lines.push("Ограничение · материалы объекта и условия обработки могут отличаться от описанных в публикации.","Рекомендация · "+limit);
  }
  if(report.refs.length)lines.push("Литература",...report.refs.map((r,i)=>"["+(i+1)+"] "+citation(r)));
  return lines;
 }
 function archive(name,text,sha256,stage){
  if(!text.trim())throw Error("Нет доступного текста для индекса");
  const entities=extract(text);
  const sections=text.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^(?:\d+[.)](?!\d)\s*|сохранност|исследован|программ|журнал|результат|источники|литератур)/iu.test(x)&&x.length<140);
  return {name,sha256,stage,terms:unique(entities.filter(eligible).map(e=>e.label)),sections:unique(sections).slice(0,50),
   operations:entities.filter(e=>e.kind==="operation").map(e=>e.label+" · "+e.status),
   studies:entities.filter(e=>e.kind==="method").slice(0,25).map(e=>e.fragment),
   references:unique(text.match(/10\.\d{4,9}\/[^\s,]+|https?:\/\/\S+|(?:^|\n)\s*\[\d+\][^\n]+/g)||[]).slice(0,50)};
 }
 return {passages,labels,context,classify,extract,keywords,review,lines,archive,norm,doi,source,citation,unique};
})();
