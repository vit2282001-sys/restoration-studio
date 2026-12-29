"use strict";
window.StudioReview=(()=>{
 const types=["Фактическое противоречие","Научное несоответствие","Недостаточное обоснование","Терминологическая неточность","Нарушение оформления","Стилистическое предложение"];
 const xrf={section:"library",id:"open-pdf-clerici-2023-xray-pigment-discoloration",page:7,title:"Avranovich Clerici и др. · Molecules 28, 6106 (2023) · PDF 7, табл. 1 · XRF и XRPD"};
 const titanium={section:"library",id:"local-57fd377362212ddb0a",page:38,title:"С. А. Писарева · Методика идентификации материалов грунта и пигментов · с. 72–73, PDF 38"};
 const timeline=[
  [/церулеум/i,1860,37,"Для церулеума указаны альтернативные годы получения (1800 или 1805), промышленное производство с 1860 г. и продажа как пигмента с 1868 г."],
  [/искусственн[а-я]+ ультрамарин/i,1827,37,"Писарева указывает получение искусственного ультрамарина в 1827 г. Это не относится к природному ультрамарину."],
  [/цинков[а-я]+ ж[её]лт/i,1800,36,"Синтез цинковой жёлтой около 1800 г. В источнике приведены разные сведения о начале производства."],
  [/син[а-я]+ кобальт|син[а-я]+ тенара/i,1750,37,"Описан предшественник второй половины XVIII в. Для фабричного производства сопоставлены сведения о 1795 и 1804 гг."]
 ];
 const method=id=>({section:"methods",id,title:STUDIO_RESEARCH_METHODS.find(x=>x.id===id)?.title+" · ограничения метода"});
 const operations=[/укрепл|укрепить/i,/дублиров/i,/тониров/i,/расчист/i,/промыв/i,/очист/i,/восполн/i,/удалени[еяю] лака|удал[ие][а-я]* лак/i,/подвед[а-я]* кром/i];
 const split=new Intl.Segmenter("ru",{granularity:"sentence"});
 function mode(text,key,previous=""){
  const s=text.toLowerCase().replace(/ё/g,"е");
  if(/автор[а-я]* (?:исследования|статьи|публикации)/.test(s)&&/публикаци|статье|литератур/i.test(previous))return "цитирование";
  if(/по данным литератур|в стать[еия]|цитат|согласно публикац|в публикаци|«.+»/.test(s))return "цитирование";
  if(/не отказал|не отменен/.test(s))return "упоминание";
  if(/отказал|решено не |исключен[аоы]? из программ|отменен/.test(s))return "отказ";
  if(/нет (?:данных|сведений)|нет оснований|неизвестно|сведени[яй] отсутствуют|данных недостаточно|не установлено,/.test(s))return "нет сведений";
  if(/не исключ|предполож|возможн|гипотез|вероятно|под вопросом|может |возможно|\?/.test(s))return /пигмент|проб|диагноз|белил|присутств|наличи|содерж|состав/.test(s)?"диагностическая гипотеза":"предположение";
  if(/(?:^|\s)не (?:был[аио]? )?(?:обнаруж|подтверж|идентифицир|доказан|определен|провод|выполн|выяв|содерж|установ|использ|примен|проведен)|отсутству|не удалось|не доказан/.test(s))return "отрицание";
  if(/предыдущ|прежн|при прошл|ранее|старой реставрац/.test(s)||["history","paintRepair","coatingRepair"].includes(key))return "прежняя реставрация";
  if(/изменени[ея] программ|взамен|вместо|заменен/.test(s)||key==="deviation")return "изменение программы";
  if(/утвержден|одобрен|согласован/.test(s))return "утверждено";
  if(/в будущем|в дальнейшем (?:выполнить|провести)|планиру|намечен|предстоит|предложен|предлага|запланир|будет |рекоменд|предусмотр/.test(s))return "предложено";
  if(/(?:выполнен|проведен|завершен|осуществлен|применен|удален|укреплен)[аоы]?(?![а-я])/.test(s)&&key!=="research")return "выполнено";
  if(/установлен|идентифицир|обнаруж|выявлен|доказан|определен|подтвержд|показал/.test(s))return key==="research"||/рфа|xrf|проб[аеы]|анализ/.test(s)?"результат исследования":"утверждение";
  if(/видн[аоы]|наблюд|при осмотр|отмечен/.test(s))return "наблюдение";
  if(key==="plan"||/предлагается:|план работ:|планируется:/i.test(previous))return "предложено";
  return "упоминание";
 }
 const tentative=m=>["цитирование","отказ","нет сведений","отрицание","прежняя реставрация","предположение","диагностическая гипотеза","предложено","изменение программы"].includes(m);
 function statements(field){
  const out=[];let prev="",key=field.key;
  for(const seg of split.segment(field.text)){
   for(const hit of seg.segment.matchAll(/[^;\n]+/g)){
    const parts=hit[0].split(/,\s*(?:но|однако|а)\s+/iu);let from=0;
    for(const part of parts){
     const text=part.trim();if(!text)continue;
     const offset=hit[0].indexOf(text,from);from=offset+text.length;
     if(!field.key){
      if(/^Программа работ/iu.test(text))key="plan";
      if(/^Ход реставрации|^Выполненные операции/iu.test(text))key="work";
      if(/^Результаты исследований/iu.test(text))key="research";
     }
     out.push({field,key,text,start:seg.index+hit.index+offset,status:mode(text,key,prev),prev});prev=text;
    }
   }
  }
  return out;
 }
 function analyze(fields,doc={},context={}){
  const tips=[],rows=fields.filter(f=>f.text.trim()&&f.key),all=fields.flatMap(statements);
  const get=k=>rows.filter(f=>f.key===k),value=k=>get(k).map(x=>x.text).join(" ");
  const joined=new Map();
  for(const f of rows)if(f.row!=null){
   const k=f.key+":"+f.row;joined.set(k,((joined.get(k)||"")+" "+f.text).trim());
  }
  const row=f=>joined.get(f.key+":"+f.row)||f.text;
  const add=(code,f,reason,basis,advice,type=0,source=null,limit="",s=null)=>{
   if(!f)return;
   tips.push({field:f,code,reason,basis,advice,type,source,limit,quote:(s?.text||f.text).slice(0,320),start:s?.start||0,status:s?.status,
    severity:type<3?"Существенное":"Редакционное",proof:type===0?"Сверка записей":source?"Источник для сверки":"Требует проверки"});
  };
  const cite=f=>f.label+" · "+f.text.slice(0,160);
  const date=s=>[...s.matchAll(/(\d{2})\.(\d{2})\.(\d{4})/g)].map(m=>m[3]+m[2]+m[1]);
  const size=s=>{const m=s.match(/(\d+(?:[.,]\d+)?)\s*[xх×]\s*(\d+(?:[.,]\d+)?)\s*(мм|см)/i);return m&&m.slice(1,3).map(n=>Math.round(Number(n.replace(",","."))*(m[3]==="см"?10000:1000))).join("/")};
  const years=String(doc.year||"").trim(),year=/^\d{4}(?:\s*г\.?)?$/.test(years)?parseInt(years):null;
  const early=year?year<1900:/^(?:XVII|XVIII|XIX|17|18|19)\s*(?:век|в\.)$/iu.test(years);
  const base=value("size"),plan=value("plan"),change=value("deviation"),journal=get("work").filter(f=>!f.col);
  let previous;
  for(const f of rows){
   const t=f.text;
   if(base&&size(base)&&/размер[ыа]? (?:произведения|картины|памятника)\s*[:—-]?\s*\d/i.test(t)&&size(t)&&size(t)!==size(base)&&f.key!=="size"&&!/до изменения|прежн|ранее|рам[ыае]/i.test(t))add("dimensions",f,"Различаются размеры произведения","Паспортные данные · "+base,"Сверьте единицы, порядок сторон и момент измерения.");
   const stated=t.match(/(?:датировка произведения|год создания)\s*[:—-]?\s*(\d{4})/i)?.[1];
   if(year&&stated&&!tentative(mode(t,f.key))&&Number(stated)!==year)add("year",f,"Расхождение датировки","Карточка · "+years,"Сопоставьте основания обеих датировок.");
   if(f.key==="work"&&f.col===1){
    const dates=date(t);
    if(dates.length>1&&dates[0]>dates[1])add("dates",f,"Начало операции позже окончания",cite(f),"Сверьте обе даты с журналом.");
    if(dates.length&&previous&&previous.date>dates[0])add("sequence",f,"Нарушена последовательность дат начала",cite(previous.f),"Проверьте порядок записей и параллельность работ.",2);
    if(dates.length)previous={date:dates[0],f};
   }
   if(f.key==="work"&&f.col===3){
    const ingredients=get("work").find(v=>v.row===f.row&&v.col===2);
    for(const m of t.matchAll(/(\d+(?:[,.]\d+)?)\s*%/g)){
     const n=Number(m[1].replace(",","."));
     if(n>100&&/массовая доля|объемная доля|объёмная доля/i.test(t))add("fraction",f,"Доля превышает 100 %",cite(f),"Уточните способ выражения и единицы.");
    }
    const concentration=s=>s.match(/([а-яё-]{3,})\s*[:—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
    const a=ingredients&&concentration(ingredients.text),b=concentration(t);
    if(a&&b&&a[1].toLowerCase()===b[1].toLowerCase()&&+a[2].replace(",",".")!==+b[2].replace(",",".")&&!/исходн|разбав|маточн|рабочий|модификац/i.test(row(f)))add("recipe",f,"Для одного обозначения указаны разные концентрации",cite(ingredients),"Сверьте компонент, стадию приготовления и тип доли.",2);
    if(/\d+\s*[:/]\s*\d+/.test(t)&&!/масс|объ[её]м|вес|мл|грамм|\sг\b/i.test(t))add("ratio",f,"Не указан способ задания пропорции",cite(f),"Уточните, относятся ли части к массе или объёму.",4);
   }
  }
  const varnishRemoval=s=>/удал[а-яё]* (?:сло[яй] )?лака|расчист[а-яё]*[^.;]{0,40}от лака/i.test(s);
  for(const f of journal){
   const status=mode(f.text,"work");
   if(plan&&!tentative(status)&&operations.some(r=>r.test(plan))&&operations.some(r=>r.test(f.text)&&!r.test(plan)&&!r.test(change)&&!(/расчист|удал/.test(r.source)&&varnishRemoval(plan)&&varnishRemoval(f.text))))add("change",f,"Операция не найдена в программе",cite(get("plan")[0]),"Сверьте с программой и протоколом изменений. Возможны синонимы.",2);
  }
  const numbers=new Map(),samples=new Set();
  for(const f of get("photos").filter(f=>f.col===1)){
   const n=f.text.match(/^\s*(?:Фото|Ил\.?|Рис\.?)\s*(\d+)/iu)?.[1];
   if(n&&numbers.has(n))add("duplicate",f,"Повтор номера иллюстрации",cite(numbers.get(n)),"Сверьте нумерацию и варианты приложения.");
   if(n)numbers.set(n,f);
  }
  for(const l of context.labs||[])for(const m of String(l.title).matchAll(/(?:проб[аыуе]\s*)?№\s*(\d+)/giu))samples.add(m[1]);
  for(const f of get("research"))for(const m of f.text.matchAll(/проб[аыуе]\s*№?\s*(\d+)/giu))samples.add(m[1]);
  for(const s of all){
   const {field:f,key,text:t,status}=s,lab=key==="research"?row(f):key==="labEntry"?f.text:t;
   const note=(...args)=>{const [code,r,b,a,type,src,limit]=args;add(code,f,r,b,a,type,src,limit,s)};
   if(key&&key!=="photos")for(const m of t.matchAll(/(?:фото|ил\.|рис\.)\s*№?\s*(\d+)/giu))if(!numbers.has(m[1]))note("photo","Номер "+m[1]+" не найден в перечне","Иллюстративный материал · "+numbers.size+" явных номеров","Проверьте отдельное приложение и синхронизацию.",2);
   if(key&&key!=="research")for(const m of t.matchAll(/проб[аыуе]\s*№?\s*(\d+)/giu))if(!samples.has(m[1]))note("sample","Нет записи о пробе № "+m[1],"Исследования и карточки проб","Сверьте протокол и номер пробы.",2);
   if(key==="work"&&!f.col&&status==="предложено")note("future","В журнале описан план","Ход реставрации · "+status,"Отделите план от фактически выполненной операции.",2);
   if(key==="plan"&&status==="выполнено"&&!/пробн|предварительн/i.test(t))note("past","В программе указано выполнение","Программа · "+status,"Проверьте, не описана ли предыдущая проба.",2);
   if(tentative(status))continue;
   if(!/(?:определ[её]н|выявлен|идентифицирован|установлен)[ыа]? (?:химическ[а-я]+ )?элемент|не (?:является|позволяет|доказывает)|нет оснований|не дает оснований|не даёт оснований/i.test(t)&&/(?:РФА|XRF|рентгенофлуоресцент)/i.test(lab+" "+s.prev)&&!/раман|raman|ик-спектр|ftir|xrd|xrpd|дифракц/i.test(lab+" "+s.prev)&&/установлен|идентифицир|доказан|определ[её]н|подтвержд|безусловно|однозначно/i.test(t)&&/пигмент|белил|киновар|лазур|соединени|происхожден|месторождени|оксид|карбонат|ультрамарин/i.test(t))
    note("xrf","Проверьте переход от элемента к материалу или происхождению","РФА характеризует элементный состав. В таблице разделены данные XRF и XRPD.","Разделите измеренный сигнал и интерпретацию. Укажите независимое подтверждение, если оно имеется.",1,xrf,"Смеси, подложка и разные слои могут давать общий сигнал. Пример публикации не определяет состав этой пробы.");
   if(/(?:УФ|ультрафиолет)/i.test(lab)&&/точно|однозначно|доказан|несомненно/i.test(t)&&/состав|лак[аау]?|смол/i.test(t))note("uv","Вывод о составе по свечению","Сопоставьте наблюдение и специфичность признака.","Укажите наблюдаемое свечение отдельно от вывода.",1,method("uv"),"Проверьте старение и неоднородность покрытия.");
   if(/микрохим|качественн[а-я]+ реакци/i.test(lab)&&/однозначно|безусловно/i.test(t)&&/происхожден|месторождени/i.test(t))note("origin","Обоснование происхождения материала",cite(f),"Уточните специфичность реакции, помехи и независимое основание атрибуции.",2);
   if(year&&/авторск|первоначальн|исходн/i.test(t)&&!/реставрацион|запис[ьи]|поновлен|загрязнен|примес/i.test(t)&&/обнаруж|установлен|выявлен|идентифицир|подтвержд/i.test(t)){
    for(const [re,since,page,description] of timeline)if(year<since&&re.test(t))
     note("chronology","Сверьте историческую хронологию пигмента","Карточка · "+year+". "+description,"Проверьте состав и принадлежность исходному слою.",1,{...titanium,page,title:"С. А. Писарева · Методика идентификации · с. "+(page*2-4)+"–"+(page*2-3)+", PDF "+page},"Даты издания требуют сверки с региональной историей применения. Поновление и загрязнение требуют отдельной оценки.");
   }
   if(early&&/титанов[а-я]+ белил/i.test(t)&&/авторск|первоначальн|исходн/i.test(t)&&!/реставрацион|запис[ьи]|поновлен|загрязнен|примес/i.test(t)&&/обнаруж|установлен|выявлен|идентифицир|подтвержд/i.test(t))note("period","Сопоставьте датировку и принадлежность слоя","Датировка · "+years+". В таблице приведены примеры выпуска красок в США в 1920 г. и Франции в 1925 г.","Проверьте стратиграфию и идентификацию именно белил.",1,titanium,"Даты выпуска не равны первому синтезу или началу местного применения. Возможны поновление и загрязнение. Подлинность не оценивается.");
   if(/подделк|неподлинн/i.test(t)&&/титан|пигмент|белил/i.test(t)&&/доказыв|однозначн|поэтому/i.test(t))note("auth","Категорический вывод о подлинности",cite(f),"Отделите атрибуцию слоя от атрибуции произведения. Сверьте независимые данные.",2);
   if(/идентифицирован|точно установлен/i.test(t)&&/белил|пигмент|киновар|лазур/i.test(t)&&["decision","after","paint"].includes(key)&&!value("research")&&!context.labs?.length)note("support","Не найдено основание идентификации","Таблица исследований пуста","Проверьте наличие внешнего протокола и укажите основание.",2);
   if(/по методике|согласно методике/i.test(t)&&!/изменен|модификац|адаптац/i.test(t)){
    const p=window.StudioProtocols?.methods.find(x=>t.toLowerCase().includes(x.title.toLowerCase()));
    if(p){
     const fact=p.facts.find(v=>v.name==="Состав"&&v.measured);
     const percentages=v=>[...v.matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(m=>Number(m[1].replace(",",".")));
     const given=percentages(row(f)),published=percentages(fact?.text||"");
     if(fact&&given.length===1&&published.length===1&&given[0]!==published[0]&&!/историческ|модификац|адаптац/i.test(row(f)))
      note("protocol","Сверьте концентрацию с публикацией",fact.text,"Сопоставьте компонент, способ выражения и ограничения. Отдельно укажите модификации.",2,{section:"treatments",id:p.id,title:p.publication.edition+" · "+StudioProtocols.locator(fact.ref)+" · "+p.title},"Сравнение чисел не доказывает несовместимость или ошибку методики.");
    }
   }
  }
  for(const [abbr,first,second] of [["ПВА",/поливинилацетат/i,/поливинилов[а-я]+ спирт/i],["ПЭГ",/полиэтиленгликол/i,/пропиленгликол/i]]){
   const uses=rows.filter(f=>f.text.includes(abbr));
   const a=uses.find(f=>first.test(f.text)),b=uses.find(f=>second.test(f.text));
   if(a&&b)add("abbreviation",b,"Разные расшифровки сокращения "+abbr,cite(a),"Сверьте маркировку, контекст и исторические наименования.",3);
  }
  for(const [id,re] of [["titanium-white",/титанов[а-я]+ белил[а-я]*\s*\(\s*(?:ZnO|PbO|CaCO3)\s*\)/i],["zinc-white",/цинков[а-я]+ белил[а-я]*\s*\(\s*TiO[2₂]\s*\)/i]]){
   const material=window.studioMaterials?.records.find(x=>x.id===id);
   if(material)for(const f of rows)if(re.test(f.text)&&!tentative(mode(f.text,f.key)))add("formula",f,"Сверьте обозначение вещества",material.name+" · "+material.formula,"Сверьте формулу и роль компонента в смеси.",1,{section:"materials",id,title:material.name+" · состав и библиография"},"Проверьте наполнители и торговое наименование.");
  }
  const comparisons=[
   ["support",["materials"],["support","condition"],/холст|доск[аи]|доске|деревянн[а-я]+ основ/i],
   ["ground",["ground"],["condition"],/маслян[а-я]+ грунт|клеев[а-я]+ грунт/i],
   ["paint",["paint","paintDamage"],["condition"],/шелушени[ея]|осыпани[ея]/i],
   ["varnish",["varnish"],["condition"],/лак(?:а|ов[а-я]+)?(?=\s|[.,]|$)/i],
   ["lab",["research"],["decision","after"],/киновар|свинец|титанов[а-я]+ белил|берлинск[а-я]+ лазур|азурит/i],
   ["outcome",["work"],["after","decision"],/дублирован|тонирован|укреплен|расчищен/i]
  ];
  const sample=s=>s.text.match(/проб[аыуе]\s*№?\s*(\d+)/iu)?.[1];
  const different=(a,b)=>sample(a)&&sample(b)&&sample(a)!==sample(b);
  for(const [code,left,right,re] of comparisons){
   const term=s=>s.text.match(re)?.[0].toLowerCase().slice(0,4);
   const usable=all.filter(s=>(left.includes(s.key)||right.includes(s.key))&&term(s)&&(!tentative(s.status)||s.status==="отрицание"));
   for(const b of usable.filter(s=>right.includes(s.key))){
    const a=usable.find(s=>left.includes(s.key)&&!different(s,b)&&(["support","ground"].includes(code)?term(s)!==term(b)&&![s,b].some(r=>/наклеен|дублиров|комбин|двухслойн|смешан/i.test(r.text)):term(s)===term(b)&&(s.status==="отрицание")!==(b.status==="отрицание")));
    if(a)add(code,b.field,"Возможное расхождение в описаниях",cite(a.field),"Сопоставьте участок, слой, время и метод наблюдения.",2,null,"Разные пробы или участки могут объяснять различия.",b);
   }
  }
  for(const f of get("condition")){
   const paired=rows.find(a=>/Damage|Loss/.test(a.key)&&/слева|справа/i.test(a.text)&&/слева|справа/i.test(f.text)&&/слева/i.test(a.text)!==/слева/i.test(f.text)&&["разрыв","утрат","трещин"].some(k=>a.text.toLowerCase().includes(k)&&f.text.toLowerCase().includes(k)));
   if(paired&&!/втор[а-я]+|друг[а-я]+|отдельн[а-я]+|ещё один/i.test(f.text+" "+paired.text))add("site",f,"Сверьте сторону повреждения",cite(paired),"Уточните, один ли это дефект и с какой стороны ведётся отсчёт.",2);
  }
  for(const p of context.photos||[]){
   const anchor=get("photos").find(f=>f.col===1&&get("photos").some(x=>x.row===f.row&&x.col===3&&x.text===p.name));
   if(anchor&&["До","После","В процессе"].some(stage=>anchor.text.toLowerCase().includes(stage.toLowerCase()+" реставрации")&&p.stage&&stage!==p.stage))add("stage",anchor,"Этап фотосъёмки расходится с подписью",p.name+" · "+p.stage,"Сверьте дату, этап и подпись.");
   if(anchor){
    const ref=anchor.text.match(/операци[яиюе]\s*№?\s*(\d+)/i);
    const ops=[...p.links||[],...(p.shapes||[]).flatMap(s=>s.links||[])].filter(v=>v.startsWith("work:"));
    if(ref&&ops.length&&!ops.includes("work:"+(Number(ref[1])-1)))add("capture",anchor,"Номер операции расходится с привязкой снимка",p.name+" · "+ops.map(v=>Number(v.slice(5))+1).join(", "),"Сверьте номер строки и связь картограммы.",2);
   }
   for(const obj of [p,...p.shapes||[]])for(const id of obj.links||[]){
    const [k,i]=id.split(":");
    if((["research","work","photos"].includes(k)&&!get(k).some(f=>f.row===+i))||(k==="lab"&&!context.labs?.some(l=>l.id===i))||(k==="issue"&&!doc.issues?.some(x=>x.id===i)))add("link",anchor||{text:p.name,label:"Фототека",selector:"",key:"photoLink"},"Не найдена связанная запись · "+id,p.name+(obj===p?" · фото":" · картограмма"),"Проверьте связь в фототеке. Отсутствие связи не опровергает выполнение.",2);
   }
  }
  return {tips,all};
 }
 function compact(text){
  return analyze([{text,label:"Текст"}]).tips.map(t=>({...t,kind:types[t.type],origin:"Правила",replacement:"",reason:t.reason+". "+t.advice+(t.source?" "+t.source.title:"")}));
 }
 return {analyze,mode,types,compact,statements};
})();

function reviewControls(root,doc,result,active,rerun){
 const {tips,all}=result;
 const kinds=StudioReview.types;
 const btn=(a,t)=>'<button type="button" class="btn small" data-review="'+a+'">'+esc(t)+'</button>';
 const decisions=doc.reviewDecisions||[],history=doc.reviewHistory||[];
 const key=t=>JSON.stringify([t.field.selector,t.field.index,t.field.label,t.start,t.code,t.reason,t.quote,t.basis,t.field.text.slice(Math.max(0,t.start-70),t.start+t.quote.length+70),t.field.row==null?null:doc.form?.[t.field.key+"Rows"]?.[t.field.row]]);
 const decision=t=>decisions.find(d=>d.key===key(t));
 const editable=f=>f.selector&&f.selector!=="#sourceEdit";
 const ctrl=document.createElement("div");ctrl.className="review-tools";
 const list=document.createElement("div");
 root.append(ctrl,list);
 const stats=new Map();
 for(const x of all)if(x.status!=="упоминание")stats.set(x.status,(stats.get(x.status)||0)+1);
 ctrl.innerHTML='<div class="flex"><select aria-label="Категория замечаний"><option value="">Все категории</option>'+kinds.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join("")+'</select><label><input type="checkbox"> Показать решения</label>'+btn("run","Проверить снова")+'</div>'+
  '<details><summary>Контекст · '+all.length+' фрагм.</summary>'+[...stats].map(([m,n])=>'<details><summary>'+esc(m)+' · '+n+'</summary>'+all.filter(x=>x.status===m).slice(0,40).map(x=>'<p>'+esc(x.field.label)+" · "+esc(x.text.slice(0,220))+'</p>').join("")+'</details>').join("")+'</details>'+
  '<details><summary>История правок · '+history.length+'</summary>'+history.slice().reverse().map(x=>'<p>'+esc(x.label)+" · "+esc(x.time)+'<br>'+esc(x.original)+' → '+esc(x.current)+(x.comment?' · '+esc(x.comment):'')+(x.undone?" · отменено":"")+'</p>').join("")+
  (history.some(x=>!x.undone)?btn("undo","Отменить последнюю правку")+btn("restore","Восстановить исходную редакцию"):"")+'</details><div role="status"></div>';
 const info=ctrl.querySelector('[role=status]');
 function draw(){
  const type=ctrl.querySelector("select").value,show=ctrl.querySelector("input").checked;
  list.innerHTML=tips.map((t,i)=>{
   const d=decision(t);
   if(type!==""&&+type!==t.type||!show&&d?.status)return "";
   const f=t.field;
   return '<article class="review-item" data-index="'+i+'"><small>'+esc(kinds[t.type])+" · "+esc(t.severity)+" · "+esc(t.proof)+'</small><h4>'+esc(t.reason)+'</h4><small>'+esc(f.section)+" / "+esc(f.label)+(t.status?" · "+esc(t.status):"")+'</small><blockquote>'+esc(t.quote)+'</blockquote>'+
    (d?.status?'<strong>'+esc(d.status)+'</strong> ':"")+(f.selector?'<button class="btn small" type="button" data-wording-index="'+i+'">Перейти к фрагменту</button>':f.key==="labEntry"?btn("lab","Исследования"):btn("photos","Фототека"))+
    '<details><summary>Основание и решение</summary><p>'+esc(t.basis||f.label+" · "+(t.kind||"Проверка формулировки"))+'</p>'+
    (t.source?btn("source",t.source.title):"")+(t.code==="xrf"?btn("method","Ограничения РФА"):"")+'<p>'+esc(t.limit||"Сверьте с контекстом документа и исходными записями.")+'</p><p>'+esc(t.advice||"Проверьте формулировку по протоколу.")+'</p>'+
    (editable(f)?'<label>Вариант специалиста<textarea data-revision maxlength="40000" rows="3">'+esc(t.replacement||t.quote)+'</textarea></label>':"<p>Импортированный источник доступен только для чтения.</p>")+
    '<label>Комментарий специалиста<textarea data-comment rows="2" maxlength="1800">'+esc(d?.comment)+'</textarea></label><div class="flex">'+(editable(f)?btn("apply","Принять правку"):"")+btn("reject","Отклонить")+btn("verify","Проверено специалистом")+btn("save","Сохранить комментарий")+(d?.status?btn("reset","Вернуть в работу"):"")+'</div></details></article>';
  }).join("")||'<p>Открытых замечаний по выбранным правилам нет. Это не подтверждает полноту документа.</p>';
 }
 ctrl.onchange=draw;draw();
 function write(f,before,next){
  const input=$(f.selector);
  if(!input||input.value!==before||!editable(f)||next.length>input.maxLength)throw Error("Поле изменилось или превышена его длина. Повторите проверку.");
  input.value=next;input.dispatchEvent(new Event("input",{bubbles:true}));
 }
 root.addEventListener("click",async e=>{
  const action=e.target.closest("[data-review]")?.dataset.review;
  if(!action||!active())return;
  const item=e.target.closest("article"),t=tips[item?.dataset.index];
  try{
   if(action==="method")return PassportSpace.reference("methods","xrf");
   if(action==="source")return PassportSpace.reference(t.source.section,t.source.id,t.source.page);
   if(action==="lab"){$("#modal").close();tab="laboratory";render();return}
   if(action==="photos"){$("#modal").close();tab="photos";render();return}
   if(action==="run")return rerun();
   if(action==="undo"||action==="restore"){
    const pending=history.filter(h=>!h.undone).reverse().slice(0,action==="undo"?1:undefined);
    const changes=new Map();
    for(const h of pending){
     const f=wordingFields(doc).find(x=>x.selector===h.selector);
     if(!f||typeof h.before!=="string"||h.before.length>$(f.selector).maxLength||(changes.get(h.selector)?.next??f.text)!==h.after||$(f.selector)?.value!==f.text)throw Error("Есть последующие правки. Восстановление остановлено.");
     changes.set(h.selector,{f,next:h.before});
    }
    if(!confirm("Вернуть предыдущий текст в полях · "+changes.size+"?"))return;
    for(const {f,next} of changes.values())write(f,f.text,next);
    for(const h of pending)h.undone=true;
    audit(doc,"Отмена правок рецензии");persist();return rerun();
   }
   const comment=item.querySelector("[data-comment]").value;
   if(action==="apply"){
    const f=t.field,original=t.quote,current=item.querySelector("[data-revision]").value;
    if($(f.selector).tagName==="INPUT"&&/[\r\n]/.test(current))throw Error("Это однострочное поле.");
    if(!current.trim()||original===current)throw Error("Укажите изменённый вариант.");
    if(f.text.slice(t.start,t.start+original.length)!==original)throw Error("Фрагмент изменился.");
    const after=f.text.slice(0,t.start)+current+f.text.slice(t.start+original.length);
    if(!confirm("Изменить только этот фрагмент?\n\n"+original+"\n→\n"+current))return;
    write(f,f.text,after);
    (doc.reviewHistory??=[]).push({selector:f.selector,label:f.label,before:f.text,after,original,current,comment,time:new Date().toISOString()});
    audit(doc,"Принята правка · "+f.label);persist();return rerun();
   }
   let d=decision(t);
   if(!d){d={key:key(t)};decisions.push(d);doc.reviewDecisions=decisions}
   d.comment=comment;d.time=new Date().toISOString();
   if(action!=="save")d.status=({reject:"Отклонено",verify:"Проверено специалистом",reset:""})[action];
   audit(doc,(d.status||"Комментарий рецензии")+" · "+t.field.label);persist();
   if(action!=="save")draw();
   info.textContent="Решение записано · "+t.field.label;
  }catch(err){info.textContent=err.message;info.scrollIntoView({block:"nearest"})}
 });
}
