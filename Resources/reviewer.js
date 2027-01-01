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
 const channels=["Научная рецензия","Логика реставрационных мероприятий","Терминология","Полнота документации","Орфография и пунктуация","Типографика и оформление"];
 function channel(t){
  if(t.source||["hypothesis","lab","origin","auth","support","formula","year","period"].includes(t.code)||t.kind==="Обоснование")return 0;
  if(["future","past","change","dates","sequence","outcome","recipe","ratio","fraction"].includes(t.code)||/совпадает с программ/i.test(t.reason))return 1;
  if(t.type===3||/Словарь|Терминология/.test(t.kind)||/операци.*границ/i.test(t.advice))return 2;
  if(/Орфография|Пунктуация|Грамматика|Стиль/.test(t.kind))return 4;
  if(/Размеры|Оформление/.test(t.kind))return 5;
  return t.type===2&&!t.code&&/причин|доказательств/i.test(t.reason)?0:3;
 }
 const trials=["Пробное укрепление","Пробная расчистка","Проба растворимости","Пробный участок","Подбор состава","Апробация методики","Контрольный образец"];
 const trialPatterns=[/пробн[а-яё]* укрепл|проб[а-я]* (?:на )?укрепл/i,/пробн[а-яё]* (?:расчист|очист)|проб[а-я]* (?:на )?расчист/i,/растворимост/i,/пробн[а-яё]* участ|тестов[а-яё]* участ/i,/подбор|подбира|проб[а-я]* состав|проб[а-я]* кле/i,/апробац|испытани[ея] методик/i,/контрольн[а-яё]* образ/i];
 function trialKind(text){
  return trials.find((x,i)=>trialPatterns[i].test(text)||text.toLowerCase().includes(x.toLowerCase()));
 }
 const labWords=/лабораторн|микропроб|анализ[а-я]* проб|исследовани[а-я]* проб|шлиф|микроскоп|спектр|хроматограф|рфа|xrf|протокол исследован|результат[а-я]* (?:анализа|исследован)/i;
 const sampling=/отбор|отобра[нт]|взя[тл]|изъят|образец материал/i;
 function sampleKind(text,field,near="",registered=false){
  if(/контрольн[а-яё]* образ/i.test(text))return trials[6];
  if(/отбор|взяти|отобран/i.test(text)&&/пробн[а-яё]* участ/i.test(text)&&!/образц|проб[ыу] материала/i.test(text))return trials[3];
  if(sampling.test(text))return "Отбор образца";
  if(trialKind(text))return trialKind(text);
  if(labWords.test(text))return "Лабораторная проба";
  if(trialKind(near))return trialKind(near);
  if(field.key==="work"&&/пробн|подбор|укрепл|расчист|кле[яй]|раствор|эмульси|состав/i.test(near))return "Реставрационное испытание";
  if(field.key==="research"||labWords.test(near)||registered&&/см\.|ссылк|согласно/i.test(text))return "Лабораторная проба";
  return "Назначение не установлено";
 }
 const families=[
  ["укрепление",/укрепл|укрепил|укрепить|консолид|консолидац|закрепл|подклейк/i],
  ["дублирование",/дублиров|дублир[а-я]+ на нов|подведени[ея] нового холста/i],
  ["тонирование",/тониров|ретуш|восполнени[ея] утрат живописи/i],
  ["удаление покрытия",/утоньш[а-я]* (?:сло[яй] )?лак|удал[а-я]* (?:сло[яй] )?(?:лак|покрыти)|расчист[а-я]*[^.;]{0,40}от лака/i],
  ["очистка",/очищ|очист|промыв|обеспыл|удал[а-я]* (?:поверхностн[а-я]* )?загрязнен/i],
  ["восполнение грунта",/восполн[а-я]* (?:утрат )?грунт|подведени[ея] (?:реставрационн[а-я]* )?грунт|мастиков/i],
  ["расчистка",/расчищ|расчист|удал[а-я]* (?:поздн[а-я]* )?(?:запис|поновлен)/i],
  ["кромки",/(?:подвед|укреп|дублир)[а-я]+ [^.;]{0,25}кром/i],
  ["деформации",/устран[а-я]* деформац|выправлен|распрямлен/i]
 ];
 function actions(text){
  const found=new Set();
  // Scope trial, auxiliary and edge modifiers to their operation, not the row.
  const parts=text.split(/[;.!?\n]|(?:,\s*|\s+(?:и|а также|затем|после чего)\s+)(?=(?:(?:выполн|провед|осуществ|затем|картин|холст|поверхност|дополнительн)[а-яё]*\s+){0,3}(?:укреп|дублир|консолид|закреп|расчищ|расчист|очищ|очист|удал|утоньш|восполн|тонир|ретуш|подвед|выправ|пробн))/i);
  for(const clause of parts){
   if(/отказ|не (?:провод|выполн|планир)|предыдущ|прежн|ранее|пробн|проб[аыуе] (?:№|\d)|апробац|подбор|подготовительн|вспомогательн|для последующ/i.test(clause)||trialKind(clause))continue;
   if(/промыв|очист/i.test(clause)&&/заплат|инструмент|кист[ьи]|дублировочн[а-я]* (?:полос|ткан)/i.test(clause)&&!/поверхност[ьи] (?:картин|произведен|живопис)/i.test(clause))continue;
   const hit=families.filter(([,re])=>re.test(clause)).map(x=>x[0]);
   for(const k of hit){
    if(k==="расчистка"&&hit.includes("удаление покрытия")||["укрепление","дублирование"].includes(k)&&hit.includes("кромки"))continue;
    found.add(k);
   }
  }
  return [...found];
 }
 function differences(plan,change,work){
  const approved=new Set([...actions(plan),...actions(change)]);
  if(!approved.size)return [];
  const parents={"кромки":["дублирование"],"очистка":["расчистка","удаление покрытия"],"расчистка":["удаление покрытия"],"деформации":["дублирование"]};
  return actions(work).filter(k=>!approved.has(k)&&!parents[k]?.some(p=>approved.has(p)));
 }
 const split=new Intl.Segmenter("ru",{granularity:"sentence"});
 function mode(text,key,previous=""){
  const s=text.toLowerCase().replace(/ё/g,"е").split(/,?\s+(?:с\s+)?изображени/iu)[0];
  if(/планиров|предусмотр|намеч/.test(s)&&/не (?:был[оаи]? )?(?:выполн|провод|провед|осуществ)/.test(s)&&!/отказ|отмен|решено не/.test(s))return "план · не выполнено";
  if(/автор[а-я]* (?:исследования|статьи|публикации)/.test(s)&&/публикаци|статье|литератур/i.test(previous))return "цитирование";
  if(/по данным литератур|в стать[еия]|цитат|согласно публикац|в публикаци|«.+»/.test(s))return "цитирование";
  if(/не отказал|не отменен/.test(s))return "упоминание";
  if(/отказал|решено не |исключен[аоы]? из программ|отменен/.test(s))return "отказ";
  if(/нет (?:данных|сведений)|нет оснований|неизвестно|сведени[яй] отсутствуют|данных недостаточно|не установлено,/.test(s))return "нет сведений";
  if(/не исключ|предполаг|предполож|возможн|гипотез|вероятн|под вопросом|может |допускается,? что|\?/.test(s))return /пигмент|проб|диагноз|белил|присутств|наличи|содерж|состав/.test(s)?"диагностическая гипотеза":"предположение";
  if(/(?:^|\s)не (?:был[аио]? )?(?:обнаруж|подтверж|идентифицир|доказан|определен|провод|выполн|выяв|содерж|установ|использ|примен|проведен)|отсутству|не удалось|не доказан/.test(s))return "отрицание";
  if(/при предыдущем исследован|предыдущ|предшеств|прежн|при прошл|ранее|старой реставрац/.test(s)||["history","paintRepair","coatingRepair"].includes(key))return "прежняя реставрация";
  if(/изменени[ея] программ|взамен|вместо|заменен/.test(s)||key==="deviation")return "изменение программы";
  if(/утвержден|одобрен|согласован/.test(s))return "утверждено";
  if(/в будущем|в дальнейшем (?:выполнить|провести)|планиров|планиру|намечен|предстоит|предложен|предлага|запланир|будет |рекомендуется|рекомендовано|рекомендованы|предусмотр/.test(s))return "предложено";
  if(/(?:выполнен|проведен|завершен|осуществлен|применен|удален|укреплен)[аоы]?(?![а-я])/.test(s)&&key!=="research")return "выполнено";
  if(/установлен|идентифицир|обнаруж|выявлен|доказан|определен|подтвержд|показал/.test(s))return key==="research"||/рфа|xrf|проб[аеы]|анализ/.test(s)?"результат исследования":"утверждение";
  if(/видн[аоы]|наблюд|при осмотр|отмечен/.test(s))return "наблюдение";
  if(key==="plan"||/предлагается:|план работ:|планируется:/i.test(previous))return "предложено";
  return "упоминание";
 }
 const tentative=m=>["план · не выполнено","цитирование","отказ","нет сведений","отрицание","прежняя реставрация","предположение","диагностическая гипотеза","предложено","изменение программы"].includes(m);
 function statements(field){
  const out=[];let prev="",key=field.key;
  for(const seg of split.segment(field.text)){
   for(const hit of seg.segment.matchAll(/[^;\n]+/g)){
    const parts=hit[0].split(/,\s*(?:но|однако|а|затем|после чего)\s+|,\s*(?=(?:планиру|намеч|выполнен|предстоит|провед[её]н))/iu);let from=0;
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
 // A working hypothesis is not evidence for a definite conclusion.
 // Suppress only for an affirmative, assigned analytical result on the same material.
 function sampleQuestions(rows,row,add){
  const samples=s=>[...new Set([...s.matchAll(/(?:микро)?(?:проб[ауеы]|образ(?:ец|ц[аеу]))\s*(?:№|#|N)?\s*(\d+[а-яa-z]?(?:[-/]\d+)?)(?![\dа-яa-z])/giu)].map(m=>m[1].toLowerCase()))];
  const layers=[[/грунт|левкас/iu,"грунт"],[/красочн|живопис/iu,"живопись"],[/покровн|лаков/iu,"покрытие"],[/поновлен|запис[ьи]/iu,"поновление"]];
  const claims=[],proof=new Set(),seen=new Set();
  for(const field of rows){
   const conclusion=["decision","after","conclusion"].includes(field.key);
   if(!conclusion&&!["research","labEntry"].includes(field.key))continue;
   const source=field.key==="labEntry"?field.label+" "+field.text:row(field);
   const ids=samples(source);
   if(!ids.length)continue;
   const text=field.text.replace(/\s/g," ");
   for(const {material,start,end} of ReviewMaterials.mentions(text)){
    const left=text.slice(0,start).split(/[;.!?]|,\s*(?=(?:но|однако|а |в проб|в сло))/iu).pop();
    const right=text.slice(end).split(/[;.!?]|,\s*(?=(?:но|однако|а |в проб|в сло))/iu)[0];
    const clause=left+text.slice(start,end)+right;
    const local=samples(clause),sample=local.length===1?local[0]:ids.length===1?ids[0]:null;
    if(!sample)continue;
    const status=mode(clause,field.key),hyp=/предположение|гипотеза/.test(status);
    if((!hyp&&tentative(status))||/не\s+(?:подтверж|выяв|обнаруж|установ|идентифиц|доказ|содерж)|не доказан|нет основан|отрицательн/iu.test(clause))continue;
    const scope=field.row!=null&&ids.length===1?source:clause;
    const named=layers.filter(([re])=>re.test(scope));
    const layer=layers.find(([re])=>re.test(clause))?.[1]||(named.length===1?named[0][1]:"");
    const key=sample+"|"+material.id;
    const record={field,text:field.text.slice(start-left.length,end+right.length).trim(),start:start-left.trimStart().length,status,layer,sample,material,key,conclusion,hyp};
    const positive=/установлен|выявлен|идентифицирова[нл]|обнаружен|подтвержд[её]н|подтвердил|содержит|присутствует|определ[её]н/iu.test(clause);
    if(hyp&&!conclusion||!hyp&&positive&&conclusion)claims.push(record);
    if(!conclusion&&!hyp&&positive&&ids.length===1&&named.length<=1&&/раманов|раман-спектр|raman|рентгенодифрак|рентгенофаз|дифракци[яи]|xrd|ик-фурье|ftir|хроматограф/iu.test(scope)&&!/заплан|не выполня|не провод|требуется|рекоменд|не удалось/iu.test(source)){
     proof.add(key+"|"+layer);
    }
   }
  }
  for(const b of claims.filter(x=>x.conclusion)){
   for(const a of claims.filter(x=>x.hyp&&x.key===b.key)){
    if(a.layer&&b.layer&&a.layer!==b.layer)continue;
    const layer=a.layer||b.layer;
    if(proof.has(a.key+"|"+layer))continue;
    const id=JSON.stringify([a.key,layer,a.field.table,a.field.row,a.start,a.text,b.field.key,b.start,b.text]);
    if(seen.has(id))continue;
    seen.add(id);
    add("hypothesis",b.field,"Проба № "+a.sample+" · "+a.material.name+" — на чём основан вывод?",
     a.field.label+" · "+a.text,"Сопоставьте гипотезу с протоколом идентификации по этой пробе и слою. Если подтверждения нет, уточните степень определённости.",0,null,
     "Проверка сопоставляет записи и не устанавливает состав материала.",b,a);
   }
  }
 }
 function analyze(fields,doc={},context={}){
  const tips=[],rows=fields.filter(f=>f.text.trim()&&f.key),all=fields.flatMap(statements);
  const get=k=>rows.filter(f=>f.key===k),value=k=>get(k).map(x=>x.text).join(" ");
  const joined=new Map();
  for(const f of rows)if(f.row!=null){
   const k=f.key+":"+(f.table||0)+":"+f.row;joined.set(k,((joined.get(k)||"")+" "+f.text).trim());
  }
  const row=f=>joined.get(f.key+":"+(f.table||0)+":"+f.row)||f.text;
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
    const ingredients=get("work").find(v=>v.table===f.table&&v.row===f.row&&v.col===2);
    for(const m of t.matchAll(/(\d+(?:[,.]\d+)?)\s*%/g)){
     const n=Number(m[1].replace(",","."));
     if(n>100&&/массовая доля|объемная доля|объёмная доля/i.test(t))add("fraction",f,"Доля превышает 100 %",cite(f),"Уточните способ выражения и единицы.");
    }
    const concentration=s=>{
     const direct=s.match(/([а-яё-]{3,})\s*[:—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
     const reverse=s.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:-н[а-я]+\s+)?(?:раствор\s+)?([а-яё-]{3,})/i);
     return direct||(reverse&&[null,reverse[2],reverse[1]]);
    };
    const a=ingredients&&concentration(ingredients.text),b=concentration(t);
    if(a&&b&&!/раствор|смесь|доля|концентрация/i.test(a[1])&&ReviewMaterials.stem(a[1])===ReviewMaterials.stem(b[1])&&+a[2].replace(",",".")!==+b[2].replace(",",".")&&!/исходн|разбав|маточн|рабочий|модификац/i.test(row(f)))add("recipe",f,"Для одного обозначения указаны разные концентрации",cite(ingredients),"Сверьте компонент, стадию приготовления и тип доли.",2);
    if(/\d+\s*[:/]\s*\d+/.test(t)&&!/масс|объ[её]м|вес|мл|грамм|\sг\b/i.test(t))add("ratio",f,"Не указан способ задания пропорции",cite(f),"Уточните, относятся ли части к массе или объёму.",4);
   }
  }
  for(const f of journal){
   const diff=differences(plan,change,f.text);
   if(!diff.length||tentative(mode(f.text,"work"))&&!/выполнен|провед[её]н/i.test(f.text))continue;
   add("change",f,"Сверьте с программой · "+diff.join(", "),"Программа — "+plan+(change?"\nИзменения — "+change:"")+"\nЖурнал — "+f.text,
    "Проверьте, является ли операция частью согласованного этапа или отдельно оформленным изменением.",2);
  }
  const numbers=new Map(),samples=new Set();
  for(const f of get("photos").filter(f=>f.col===1)){
   const n=f.text.match(/^\s*(?:Фото|Ил\.?|Рис\.?)\s*(\d+)/iu)?.[1];
   if(n&&numbers.has(n))add("duplicate",f,"Повтор номера иллюстрации",cite(numbers.get(n)),"Сверьте нумерацию и варианты приложения.");
   if(n)numbers.set(n,f);
  }
  for(const l of context.labs||[])for(const m of String(l.title).matchAll(/(?:проб[аыуе]\s*)?№\s*(\d+)/giu))samples.add(m[1]);
  for(const f of get("research"))for(const m of f.text.matchAll(/проб[аыуе]\s*№?\s*(\d+)/giu))samples.add(m[1]);
  const neighbors=new Map();
  for(let i=0;i<rows.length;i++){
   const f=rows[i];
   neighbors.set(f,[rows[i-1],rows[i+1]].filter(x=>x&&x.key===f.key&&x.table===f.table&&(f.row==null||x.row===f.row)).map(x=>x.text.slice(0,200)).join(" "));
  }
  for(const s of all){
   const {field:f,key,text:t,status}=s,lab=key==="research"||key==="work"?row(f):key==="labEntry"?f.text:t;
   const note=(...args)=>{const [code,r,b,a,type,src,limit]=args;add(code,f,r,b,a,type,src,limit,s)};
   if(key&&key!=="photos"&&key!=="header")for(const m of t.matchAll(/(?:фото|ил\.|рис\.)\s*№?\s*(\d+)/giu))if(!numbers.has(m[1]))note("photo","Номер "+m[1]+" не найден в перечне","Иллюстративный материал · "+numbers.size+" явных номеров","Проверьте отдельное приложение и синхронизацию.",2);
   if(key&&key!=="header"&&/проб[а-я]*|образец|апробац|подбор/i.test(t)){
    const near=f.text.slice(Math.max(0,s.start-260),s.start)+" "+f.text.slice(s.start+t.length,s.start+t.length+190)+" "+(neighbors.get(f)||"");
    const role=sampleKind(t,f,near,samples.size>0);
    s.role=role;
    if(role==="Лабораторная проба"&&key!=="research"&&key!=="labEntry"&&!/не (?:брали|отбирал|проводил)|планир|отказ|нет данных/i.test(t)){
     for(const m of t.matchAll(/(?:микро)?проб[аыуе]\s*№?\s*(\d+)/giu))if(!samples.has(m[1]))note("sample","Нет записи о лабораторной пробе № "+m[1],"Исследования и карточки проб · "+role,"Сверьте протокол, идентификатор и лабораторный журнал.",2);
    }
   }
   if(key==="work"&&!f.col&&status==="предложено")note("future","В журнале описан план","Ход реставрации · "+status,"Отделите план от фактически выполненной операции.",2);
   if(key==="plan"&&status==="выполнено"&&!/пробн|предварительн/i.test(t))note("past","В программе указано выполнение","Программа · "+status,"Проверьте, не описана ли предыдущая проба.",2);
   if(tentative(status))continue;
   for(const {material,actual,source,start,end} of ReviewMaterials.pairs(t)){
    const short={...s,start:s.start+start,text:t.slice(start,end)};
    add("formula",f,"Сверьте формулу · "+material.name,material.name+" · "+material.formula+" · в документе "+actual,
     "Проверьте название и формулу по протоколу. Не заменяйте компоненты смеси по этой подсказке.",1,source,
     material.limits||"Торговый состав может отличаться от индивидуального вещества.",short);
    tips.at(-1).material=material.id;
   }
   if(year&&/авторск|первоначальн|исходн/i.test(t)&&!/реставрацион|запис[ьи]|поновлен|загрязнен|примес/i.test(t)&&/выявлен|идентифицир|обнаруж|установлен/i.test(t)){
    for(const {material} of ReviewMaterials.mentions(t)){
     const r=ReviewMaterials.approved.get(material.id);
     if(r?.[4]&&year<r[4])note("chronology","Сверьте датировку · "+material.name,"Карточка · "+year+". "+r[5],"Сопоставьте идентификацию и стратиграфию.",1,ReviewMaterials.source(r[0]),material.limits);
    }
   }
   if(!/(?:определ[её]н|выявлен|идентифицирован|установлен)[ыа]? (?:химическ[а-я]+ )?элемент|не (?:является|позволяет|доказывает)|нет оснований|не дает оснований|не даёт оснований/i.test(t)&&/(?:РФА|XRF|рентгенофлуоресцент)/i.test(lab+" "+s.prev)&&!/раман|raman|ик-спектр|ftir|xrd|xrpd|дифракц/i.test(lab+" "+s.prev)&&/установлен|идентифицир|доказан|определ[её]н|подтвержд|безусловно|однозначно/i.test(t)&&/пигмент|белил|киновар|лазур|соединени|происхожден|месторождени|оксид|карбонат|ультрамарин/i.test(t))
    note("xrf","Проверьте переход от элемента к материалу или происхождению","РФА характеризует элементный состав. В таблице разделены данные XRF и XRPD.","Разделите измеренный сигнал и интерпретацию. Укажите независимое подтверждение, если оно имеется.",1,xrf,"Смеси, подложка и разные слои могут давать общий сигнал. Пример публикации не определяет состав этой пробы.");
   if(/(?:УФ|ультрафиолет)/i.test(lab)&&/точно|однозначно|доказан|несомненно/i.test(t)&&/состав|лак[аау]?|смол/i.test(t))note("uv","Вывод о составе по свечению","Сопоставьте наблюдение и специфичность признака.","Укажите наблюдаемое свечение отдельно от вывода.",1,method("uv"),"Проверьте старение и неоднородность покрытия.");
   if(/малахит/i.test(t)&&/природн|синтетическ|искусственн/i.test(t)&&/установлен|доказан|однозначн/i.test(t)&&/рфа|xrf/i.test(lab)&&!/микроскоп/i.test(lab))
    note("malachite","Сверьте основание определения происхождения малахита","Писарева сопоставляет угловатые полосчатые частицы природного минерала и сферолиты искусственного аналога.","Отделите элементный сигнал от наблюдения частиц.",1,ReviewMaterials.source(20),"Сверьте условия поляризационной микроскопии. Один сигнал меди не устанавливает происхождение.");
   if(/beva[ -]*d[ -]*8/i.test(lab)&&/холодн[а-я]+ дублиров|мехр[а-я]/i.test(lab)&&/без (?:предварительной )?изоляции|непосредственно на (?:холст|ткань)/i.test(t))
    note("scope","Проверьте условия применения описанного варианта","В обзоре холодного дублирования Бобров отмечает ограничение прямого контакта адгезива с тканью.","Укажите вариант методики, основание отступления и данные испытаний.",2,{section:"library",id:"local-59cb67e05ab395a85f",page:4,title:"Ф. Ю. Бобров, 2018 · с. 25, PDF 4"},"Ограничение относится к конкретной системе дублирования. Не переносите его на все способы укрепления.");
   if(/коробов|новиков/i.test(t)&&/на металле|металлическ/i.test(t)&&/люб[а-я]+ основ|без ограничений|универсальн/i.test(t))
    note("scope","Проверьте границы обобщения","Публикация рассматривает живопись на металле и испытания модельных систем.","Назовите материал основы и условия испытания.",2,{section:"library",id:"local-0f02594d7ac0246fef",page:2,title:"В. А. Коробов, О. Г. Новикова, 2018 · с. 126, PDF 2"},"Применимость на других основах требует отдельного обоснования.");
   if(/микрохим|качественн[а-я]+ реакци/i.test(lab)&&/однозначно|безусловно/i.test(t)&&/происхожден|месторождени/i.test(t))note("origin","Обоснование происхождения материала",cite(f),"Уточните специфичность реакции, помехи и независимое основание атрибуции.",2);
   if(year&&/авторск|первоначальн|исходн/i.test(t)&&!/реставрацион|запис[ьи]|поновлен|загрязнен|примес/i.test(t)&&/обнаруж|установлен|выявлен|идентифицир|подтвержд/i.test(t)){
    for(const [re,since,page,description] of timeline)if(year<since&&re.test(t))
     note("chronology","Сверьте историческую хронологию пигмента","Карточка · "+year+". "+description,"Проверьте состав и принадлежность исходному слою.",1,{...titanium,page,title:"С. А. Писарева · Методика идентификации · с. "+(page*2-4)+"–"+(page*2-3)+", PDF "+page},"Даты издания требуют сверки с региональной историей применения. Поновление и загрязнение требуют отдельной оценки.");
   }
   if(early&&/титанов[а-я]+ белил/i.test(t)&&/авторск|первоначальн|исходн/i.test(t)&&!/реставрацион|запис[ьи]|поновлен|загрязнен|примес/i.test(t)&&/обнаруж|установлен|выявлен|идентифицир|подтвержд/i.test(t))note("period","Сопоставьте датировку и принадлежность слоя","Датировка · "+years+". В таблице приведены примеры выпуска красок в США в 1920 г. и Франции в 1925 г.","Проверьте стратиграфию и идентификацию именно белил.",1,titanium,"Даты выпуска не равны первому синтезу или началу местного применения. Возможны поновление и загрязнение. Подлинность не оценивается.");
   if(/подделк|неподлинн/i.test(t)&&/титан|пигмент|белил/i.test(t)&&/доказыв|однозначн|поэтому/i.test(t))note("auth","Категорический вывод о подлинности",cite(f),"Отделите атрибуцию слоя от атрибуции произведения. Сверьте независимые данные.",2);
   if(/идентифицирован|точно установлен/i.test(t)&&/белил|пигмент|киновар|лазур/i.test(t)&&["decision","after","paint"].includes(key)&&!value("research")&&!context.labs?.length)note("support","Не найдено основание идентификации","Таблица исследований пуста","Проверьте наличие внешнего протокола и укажите основание.",2);
   if(/методик[аеуиой]+|по методу/i.test(t)&&!/изменен|модификац|адаптац/i.test(t)){
    const p=ReviewMaterials.protocol(t);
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
  const comparisons=[
   ["support",["materials"],["support","condition"],/холст|доск[аи]|доске|деревянн[а-я]+ основ/i],
   ["ground",["ground"],["condition"],/маслян[а-я]+ грунт|клеев[а-я]+ грунт/i],
   ["paint",["paint","paintDamage"],["condition"],/шелушени[ея]|осыпани[ея]/i],
   ["varnish",["varnish"],["condition"],/лак(?:а|ов[а-я]+)?(?=\s|[.,]|$)/i],
   ["lab",["research"],["decision","after"],/киновар|свинец|титанов[а-я]+ белил|берлинск[а-я]+ лазур|азурит/i],
   ["outcome",["work"],["after","decision"],/дублирован|тонирован|укреплен|расчищен/i]
  ];
  const sample=s=>(s.field.row==null?s.text:row(s.field)).match(/проб[аыуе]\s*№?\s*(\d+)/iu)?.[1];
  const different=(a,b)=>{
   if(sample(a)&&sample(b)&&sample(a)!==sample(b))return true;
   const layer=x=>x.text.match(/грунт|красочн|покровн|поновлен/iu)?.[0].toLowerCase();
   return layer(a)&&layer(b)&&layer(a)!==layer(b);
  };
  for(const [code,left,right,re] of comparisons){
   const term=s=>s.text.match(re)?.[0].toLowerCase().slice(0,4);
   const usable=all.filter(s=>(left.includes(s.key)||right.includes(s.key))&&term(s)&&(!tentative(s.status)||s.status==="отрицание"));
   for(const b of usable.filter(s=>right.includes(s.key))){
    const a=usable.find(s=>left.includes(s.key)&&!different(s,b)&&(["support","ground"].includes(code)?term(s)!==term(b)&&![s,b].some(r=>/наклеен|дублиров|комбин|двухслойн|смешан/i.test(r.text)):term(s)===term(b)&&(s.status==="отрицание")!==(b.status==="отрицание")));
    if(a){add(code,b.field,"Возможное расхождение в описаниях",cite(a.field),"Сопоставьте участок, слой, время и метод наблюдения.",2,null,"Разные пробы или участки могут объяснять различия.",b);tips.at(-1).related=a;}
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
    const ordinal=id=>doc.operationInfo?.findIndex(m=>String(m.id)===id.slice(5))??-1;
    const ops=[...p.links||[],...(p.shapes||[]).flatMap(s=>s.links||[])].filter(v=>v.startsWith("work:")).map(id=>ordinal(id)<0?id:"work:"+ordinal(id));
    if(ref&&ops.length&&!ops.includes("work:"+(Number(ref[1])-1)))add("capture",anchor,"Номер операции расходится с привязкой снимка",p.name+" · "+ops.map(v=>Number(v.slice(5))+1).join(", "),"Сверьте номер строки и связь картограммы.",2);
   }
   for(const obj of [p,...p.shapes||[]])for(const id of obj.links||[]){
    const [k,i]=id.split(":");
    if((["research","work","photos"].includes(k)&&!get(k).some(f=>k==="work"?String(doc.operationInfo?.[f.row]?.id??f.row)===i:f.row===+i))||(k==="lab"&&!context.labs?.some(l=>l.id===i))||(k==="issue"&&!doc.issues?.some(x=>x.id===i)))add("link",anchor||{text:p.name,label:"Фототека",selector:"",key:"photoLink"},"Не найдена связанная запись · "+id,p.name+(obj===p?" · фото":" · картограмма"),"Проверьте связь в фототеке. Отсутствие связи не опровергает выполнение.",2);
   }
  }
  sampleQuestions(rows,row,(code,f,reason,basis,advice,type,source,limit,s,related)=>{
   add(code,f,reason,basis,advice,type,source,limit,s);tips.at(-1).related=related;
  });
  return {tips,all};
 }
 function compact(text){
  return analyze([{text,label:"Текст"}]).tips.map(t=>({...t,kind:types[t.type],origin:"Правила",replacement:"",reason:t.reason+". "+t.advice+(t.source?" "+t.source.title:"")}));
 }
 return {analyze,mode,types,compact,statements,channel,channels,trials,sampleKind,actions,differences};
})();

window.ReviewGroups=(()=>{
 function filters(tips){
  return '<details class="review-filters"><summary>Категории · научных замечаний '+tips.filter(t=>t.channel===0).length+'</summary>'+StudioReview.channels.map((name,i)=>'<label style="display:block"><input type="checkbox" checked data-channel="'+i+'"> '+esc(name)+' · '+tips.filter(t=>t.channel===i).length+'</label>').join("")+'</details>';
 }
 function html(tips,render){
  const groups=new Map();
  tips.forEach((t,i)=>{
   const body=render(t,i);if(!body)return;
   const ch=t.channel??StudioReview.channel(t),key=ch>=4?ch+"|"+t.reason:"item"+i;
   if(!groups.has(key))groups.set(key,{ch,reason:t.reason,items:[]});
   groups.get(key).items.push(body);
  });
  return [...groups.values()].sort((a,b)=>a.ch-b.ch).map(({ch,reason,items})=>{
   const body=items.join("");
   return '<div data-review-group="'+ch+'">'+(items.length>1?'<details><summary>'+esc(reason)+' · '+items.length+'</summary>'+body+'</details>':body)+'</div>';
  });
 }
 function refresh(root){
  for(const input of root.querySelectorAll("[data-channel]")){
   for(const node of root.querySelectorAll('[data-review-group="'+input.dataset.channel+'"]'))node.hidden=!input.checked;
  }
 }
 function bind(root){for(const x of root.querySelectorAll("[data-channel]"))x.onchange=e=>{e.stopPropagation();refresh(root)}}
 return {filters,html,refresh,bind};
})();

function reviewControls(root,doc,result,active,rerun){
 const {tips,all}=result;
 const kinds=StudioReview.types;
 const btn=(a,t)=>'<button type="button" class="btn small" data-review="'+a+'">'+esc(t)+'</button>';
 const decisions=doc.reviewDecisions||[],history=doc.reviewHistory||[];
 const previousKey=t=>JSON.stringify([t.field.selector,t.field.index,t.field.label,t.start,t.code,t.reason,t.quote,t.basis,t.field.text.slice(Math.max(0,t.start-70),t.start+t.quote.length+70),t.field.row==null?null:doc.form?.[t.field.key+"Rows"]?.[t.field.row]]);
 const identity=f=>[f.key,f.selector,f.index,f.row,f.col,f.text];
 const key=t=>JSON.stringify([doc.id,previousKey(t),identity(t.field),t.related&&identity(t.related.field),t.source?.id,t.source?.page]);
 const index=new Map(decisions.map(d=>[d.key,d]));
 const decision=t=>index.get(key(t))||(!t.related&&index.get(previousKey(t)));
 const selected=new Set(),comments=new Map();
 const current=new Set(tips.map(decision));
 const unmatched=decisions.filter(d=>!current.has(d));
 const editable=f=>f.selector&&f.selector!=="#sourceEdit";
 const ctrl=document.createElement("div");ctrl.className="review-tools";
 const list=document.createElement("div");
 root.append(ctrl,list);
 const stats=new Map();
 for(const x of all){const m=x.role||x.status;if(m!=="упоминание")stats.set(m,(stats.get(m)||0)+1)}
 ctrl.innerHTML='<div class="flex"><label><input type="checkbox"> Показать решения</label>'+btn("run","Проверить снова")+'</div>'+
  '<details><summary>Контекст · '+all.length+' фрагм.</summary>'+[...stats].map(([m,n])=>'<details><summary>'+esc(m)+' · '+n+'</summary>'+all.filter(x=>(x.role||x.status)===m).slice(0,40).map(x=>'<p>'+esc(x.field.label)+" · "+esc(x.text.slice(0,220))+'</p>').join("")+'</details>').join("")+'</details>'+
  '<details><summary>История правок · '+history.length+'</summary>'+history.slice().reverse().map(x=>'<p>'+esc(x.label)+" · "+esc(x.time)+'<br>'+esc(x.original)+' → '+esc(x.current)+(x.comment?' · '+esc(x.comment):'')+(x.undone?" · отменено":"")+'</p>').join("")+
  (history.some(x=>!x.undone)?btn("undo","Отменить последнюю правку")+btn("restore","Восстановить исходную редакцию"):"")+'</details><div role="status"></div>';
 const materials=new Map();
 for(const s of all)for(const {material:m} of ReviewMaterials.mentions(s.text))materials.set(m.id,m);
 if(materials.size){
  const box=document.createElement("details");
  box.innerHTML="<summary>Упоминания материалов · "+materials.size+"</summary><p>Упоминание не подтверждает наличие вещества. Сверьте методы, ограничения и датировку.</p>";
  for(const m of materials.values()){
   const b=document.createElement("button");b.type="button";b.className="btn small";b.textContent=m.name;
   b.onclick=()=>PassportSpace.reference("materials",m.id);box.append(b);
  }
  ctrl.insertBefore(box,ctrl.querySelector("details"));
 }
 ctrl.insertAdjacentHTML("beforeend",ReviewGroups.filters(tips)+(tips.some(t=>t.replacement&&["Размеры","Пунктуация"].includes(t.kind))?btn("batch","Предпросмотр исправлений пробелов"):""));
 ReviewGroups.bind(root);
 const diagnosticExamples=[{"match": "очист|расчист", "label": "Оценка проб очистки · Cutajar et al. · PDF 21", "text": "Для поверхностей без лака сопоставлены спектральные и основанные на изображении показатели. Отдельно фиксируйте условия съёмки и критерий сравнения.", "page": 21, "id": "fond-h2-ad7951adad2907c0ce5366b33cf95f4d561a62263bffb21d4407121b9e7d90f3"}, {"match": "деревянн|доск[аи]|панел", "label": "Живопись на доске · Varfi et al. · PDF 1", "text": "В исследовании иконы термографию сопоставляли с мультиспектральной съёмкой и картированием элементов. Сигналы относятся к разным областям исследования.", "page": 1, "id": "fond-h2-d099ca1b67967dcd53be564ae4d4c326282eb8831b570ee7b2d3a96c4345df16"}, {"match": "термограф|рентгеногр|рефлектограф", "label": "Многослойная проба · Cavaleri et al. · PDF 1", "text": "Данные неинвазивной съёмки панели сопоставлены с оптической микроскопией и SEM/EDS многослойной микропробы.", "page": 1, "id": "fond-h2-0202c192fd5a484d7be0713df6c61010ecd2ddca2c576128d33e43cb805cba97"}];
 const output=document.createElement("div");output.className="review-word";
 output.innerHTML=btn("word","Рецензия специалиста · Word")+
  ((doc.readingLinks||[]).length?'<details><summary>Источники для Word</summary>'+doc.readingLinks.map((r,i)=>'<label><input type="checkbox" data-ref="'+i+'"> '+esc(r.source||r.title)+" "+esc(r.page||"")+"</label>").join("")+'</details>':"");
 ctrl.after(output);
 if(unmatched.length){
  const old=document.createElement("details");
  old.innerHTML="<summary>Повторная сверка · "+unmatched.length+"</summary><p>Исходный текст или основание изменились, либо вопрос больше не возникает.</p>"+unmatched.map(d=>"<p>"+esc([d.label,d.quote,d.status,d.comment].filter(Boolean).join(" · "))+"</p>").join("");
  output.append(old);
 }
 const related=diagnosticExamples.filter(x=>all.some(s=>new RegExp(x.match,"i").test(s.text)));
 if(related.length){
  const box=document.createElement("details");box.innerHTML="<summary>Публикации для сопоставления · "+related.length+"</summary>";
  for(const x of related){
   const b=document.createElement("button");b.type="button";b.className="btn small";b.textContent=x.label;
   b.onclick=()=>PassportSpace.reference("library",x.id,x.page);
   const p=document.createElement("p");p.textContent=x.text;box.append(p,b);
  }
  ctrl.insertBefore(box,ctrl.querySelector("details"));
 }
 const info=ctrl.querySelector('[role=status]');
 function draw(){
  const show=ctrl.querySelector("input:not([data-channel])").checked;
  list.innerHTML=ReviewGroups.html(tips,(t,i)=>{
   const d=decision(t);
   if(!show&&d?.status)return "";
   const f=t.field;
   const peer=t.related;
   return '<article class="review-item" data-index="'+i+'"><small>'+esc(StudioReview.channels[t.channel]||kinds[t.type])+" · "+esc(f.section||f.key)+" / "+esc(f.label)+'</small><h4>'+esc(t.reason)+'</h4>'+
    (peer?'<small>'+esc(peer.field.label)+'</small><blockquote>'+esc(peer.text)+'</blockquote>':"")+
    '<blockquote>'+esc(t.quote)+'</blockquote><p>'+esc(t.advice||t.replacement||t.basis)+'</p>'+
    (d?.status?'<strong>'+esc(d.status)+'</strong> ':"")+
    '<div class="flex">'+(f.selector?'<button class="btn small" type="button" data-wording-index="'+i+'">К фрагменту</button>':f.key==="labEntry"?btn("lab","К пробе"):btn("photos","К фотографии"))+
    (peer?'<button class="btn small" type="button" data-wording-index="'+i+'" data-peer>Сопоставить</button>':"")+
    (t.source?btn("source","Открыть источник"):"")+
    '<label><input type="checkbox" data-include '+(selected.has(i)?"checked":"")+'> В Word</label></div>'+
    '<details><summary>Основание и решение</summary>'+
    (!peer?'<p>'+esc(t.basis||f.label+" · "+(t.kind||"Проверка формулировки"))+'</p>':"")+
    (t.source?'<p>'+esc(t.source.title)+'</p>':"")+(t.material?btn("material","Состав и диагностика"):"")+(t.code==="xrf"?btn("method","Ограничения РФА"):"")+
    (t.limit?'<p>'+esc(t.limit)+'</p>':"")+
    (editable(f)?'<div class="revision" '+(t.replacement?"":"hidden")+'><label>После правки<textarea data-revision maxlength="40000" rows="3">'+esc(t.replacement||t.quote)+'</textarea></label>'+btn("apply","Принять правку")+'</div>'+(t.replacement?"":btn("edit","Предложить правку")):"")+
    '<div class="flex">'+btn("verify","Отметить рассмотренным")+btn("reject","Отклонить замечание")+
    ((d?.status||d?.comment)?btn("reset","Отменить"):"")+btn("comment","Добавить комментарий")+'</div>'+
    '<div class="comment" '+((comments.get(i)??d?.comment)?"":"hidden")+'><textarea data-comment aria-label="Комментарий" rows="2" maxlength="1800">'+esc(comments.get(i)??d?.comment)+'</textarea>'+btn("save","Сохранить комментарий")+'</div></details></article>';
  }).join("")||'<p>Открытых замечаний по выбранным правилам нет. Это не подтверждает полноту документа.</p>';
  ReviewGroups.refresh(root);
 }
 list.onchange=e=>{if(e.target.matches("[data-include]")){
  const i=+e.target.closest("article").dataset.index;
  if(e.target.checked)selected.add(i);else selected.delete(i);
  output.querySelector("button").textContent="Рецензия специалиста · Word · "+selected.size;
 }};
 list.oninput=e=>{if(e.target.matches("[data-comment]"))comments.set(+e.target.closest("article").dataset.index,e.target.value)};
 ctrl.onchange=draw;draw();
 async function specialist(){
  const lines=["Рецензия специалиста",doc.title];
  for(const i of selected){
   const t=tips[i],d=decision(t);
   lines.push([t.field.section,t.field.label,t.reason].filter(Boolean).join(" · "),t.quote);
   if(t.related)lines.push(t.related.field.label+" · "+t.related.text);
   lines.push(...[t.basis,t.advice,t.limit,t.source?.title,d?.status,comments.get(i)??d?.comment].filter(Boolean));
  }
  for(const ref of output.querySelectorAll("[data-ref]:checked")){
   const r=doc.readingLinks[ref.dataset.ref];lines.push(...[r.source||r.title,r.page&&"стр. "+r.page,r.quote,r.comment].filter(Boolean));
  }
  if(lines.length===2)throw Error("Отметьте вопросы или источники для Word.");
  return StudioWorkspace.exportReview(lines);
 }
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
   if(root.dataset.stale&&action!=="run")return;
   if(action==="word")return await specialist();
   if(action==="edit"){item.querySelector(".revision").hidden=false;item.querySelector("[data-revision]").focus();return}
   if(action==="comment"){item.querySelector(".comment").hidden=false;item.querySelector("[data-comment]").focus();return}
   if(action==="method")return PassportSpace.reference("methods","xrf");
   if(action==="material")return PassportSpace.reference("materials",t.material);
   if(action==="source")return PassportSpace.reference(t.source.section,t.source.id,t.source.page);
   if(action==="lab"){$("#modal").close();tab="laboratory";render();return}
   if(action==="photos"){$("#modal").close();tab="photos";render();return}
   if(action==="run")return rerun();
   if(action==="batch"){
    const edits=new Map();
    for(const node of list.querySelectorAll("[data-review-group]:not([hidden]) article[data-index]")){
     const t=tips[+node.dataset.index],f=t.field;
     if(!editable(f)||decision(t)?.status||!t.replacement||!["Размеры","Пунктуация"].includes(t.kind))continue;
     if(t.quote.replace(/[ \t]/g,"")!==t.replacement.replace(/[ \t]/g,"")||t.quote===t.replacement)continue;
     if(node.querySelector("[data-revision]").value!==t.replacement)continue;
     if(!edits.has(f))edits.set(f,[]);
     edits.get(f).push(t);
    }
    const pending=[],preview=[];
    for(const [f,items] of edits){
     let after=f.text,end=after.length;
     for(const t of items.sort((a,b)=>b.start-a.start)){
      if(t.start+t.quote.length>end||after.slice(t.start,t.start+t.quote.length)!==t.quote)throw Error("Пересекающиеся правки. Сверьте вручную.");
      preview.push(f.label+" · «"+t.quote+"» → «"+t.replacement+"»");
      after=after.slice(0,t.start)+t.replacement+after.slice(t.start+t.quote.length);end=t.start;
     }
     if(!$(f.selector)||$(f.selector).value!==f.text||after.length>$(f.selector).maxLength)throw Error("Поля изменились. Повторите проверку.");
     pending.push({f,after});
    }
    if(!pending.length)throw Error("Нет доступных исправлений пробелов.");
    const dlg=document.createElement("dialog");
    dlg.innerHTML='<h3>Пробелы · '+preview.length+'</h3><div style="max-height:55vh;overflow:auto;white-space:pre-wrap">'+esc(preview.join("\n"))+'</div><button type="button" class="btn">Отмена</button> <button class="btn primary" type="button">Применить все</button>';
    document.body.append(dlg);dlg.querySelector("button").onclick=()=>dlg.close();
    dlg.querySelector(".primary").onclick=()=>dlg.close("ok");
    const ok=await new Promise(resolve=>{dlg.onclose=()=>{resolve(dlg.returnValue==="ok");dlg.remove()};dlg.showModal()});
    if(!ok||!active())return;
    if(pending.some(({f})=>$(f.selector)?.value!==f.text))throw Error("Текст изменился.");
    const batch=uid();
    for(const {f,after} of pending){
     write(f,f.text,after);
     (doc.reviewHistory??=[]).push({batch,selector:f.selector,label:f.label,before:f.text,after,original:f.text,current:after,time:new Date().toISOString()});
    }
    audit(doc,"Исправлены пробелы · "+preview.length);persist();return rerun();
   }
   if(action==="undo"||action==="restore"){
    const past=history.filter(h=>!h.undone).reverse();
    const pending=action==="restore"?past:past.filter((h,i)=>!i||past[0].batch&&h.batch===past[0].batch);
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
   if(!d){d={key:key(t)};decisions.push(d);index.set(d.key,d);doc.reviewDecisions=decisions}
   d.label=t.field.label;d.quote=t.quote;d.comment=action==="reset"?"":comment;d.time=new Date().toISOString();
   if(action==="reset")comments.delete(+item.dataset.index);
   if(action!=="save")d.status=({reject:"Отклонено",verify:"Рассмотрено",reset:""})[action];
   ReviewLedger.event(doc,{key:d.key,scope:"review",label:d.label,fragment:t.quote,related:t.related?.text,basis:t.basis||t.reason,location:t.field.selector},action==="reset"?"Отменено":d.status||"Комментарий",d.comment);
   persist();draw();
   info.textContent="Решение записано · "+t.field.label;
  }catch(err){info.textContent=err.message;info.scrollIntoView({block:"nearest"})}
 });
}
