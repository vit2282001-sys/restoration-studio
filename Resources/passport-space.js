"use strict";
window.PassportSpace=(()=>{
 const last=new Map();
 let collapsed=matchMedia("(max-width:1040px)").matches;
 const sections=[
  ["museum","Реквизиты","Details"],["image","Описание","Description"],["support","Сохранность","Condition"],
  ["research","Исследования","Studies"],["plan","Программа","Plan"],["work","Ход работ","Treatment"],
  ["after","Заключение","Outcome"],["photos","Иллюстрации","Illustrations"]
 ];
 const profiles={
  museum:["Материалы и основа","Укажите, какие сведения получены при осмотре, а какие взяты из учётной записи.","Связующее","condition",""],
  image:["Описание и атрибуция","Разделяйте видимые признаки и предположения о времени создания.","Лессировка","optical irr",""],
  support:["Основа и кромки","Различайте деформацию полотна, разрыв нитей и утрату ткани. Укажите сторону, размеры и положение относительно краёв.","Деформации холста","condition optical","butt edge"],
  ground:["Связь слоёв","Отметьте границу расслоения. Уточните, до какого слоя раскрывается утрата.","Расслоение","optical stratigraphy","ground"],
  paint:["Красочный слой","Зафиксируйте рисунок трещин, состояние краёв и глубину утрат. Отделяйте наблюдение от гипотезы о причине.","Кракелюр","optical uv","cupping relief"],
  varnish:["Покровный слой","Опишите распределение блеска, помутнений и наслоений. Состав покрытия требует исследования.","Лак и поверхностные загрязнения","uv ftir","thin"],
  condition:["Диагностические признаки","Сопоставьте локализацию повреждений по слоям и отметьте участки, требующие уточнения.","Описание сохранности","condition monitoring",""],
  research:["Исследования","Отделите наблюдаемый сигнал от интерпретации. Сохраните номер пробы, участок и условия регистрации.","","optical xrf ftir stratigraphy",""],
  plan:["Обоснование программы","Сравните варианты, противопоказания и условия применимости. Эти публикации не определяют выбор вмешательства.","","condition","film lining ground"],
  work:["Документирование работ","Опишите фактический состав, участок, последовательность, контроль результата и отличия от согласованной программы.","","monitoring","lining acrylic retouch"],
  after:["Основания заключения","Сопоставьте исходное и итоговое состояние, результаты исследований и сохраняющиеся ограничения.","","monitoring colorimetry",""],
  storage:["Хранение и экспонирование","Отделите установленные условия хранения от предложений по наблюдению.","Оборотная защита","monitoring","backing case"],
  photos:["Фотофиксация","Свяжите номер кадра, дату, участок и стадию работ. Для сравнения отметьте освещение и масштаб.","","condition multispectral",""]
 };
 const aliases={frame:"support",rationale:"plan",approval:"plan",special:"plan",protocol:"plan",deviation:"work",decision:"after",observations:"after",appendix:"after",recipient:"after",returnAct:"after",copies:"after",marks:"image",history:"image"};
 const el=(tag,cls="",text="")=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
 function control(label,click,cls="btn small"){
  const b=el("button",cls,label);b.type="button";b.onclick=click;return b;
 }
 function reference(section,id="",page=0){
  const dialog=el("dialog","context-dialog"),frame=el("iframe");
  const close=control(say("Вернуться к паспорту","Return to report"),()=>dialog.close());
  close.id="contextClose";frame.id="referenceFrame";frame.title=say("Источники","References");
  frame.src="reference.html#"+[language,theme,native?"embedded-mac":"embedded-windows",section,encodeURIComponent(id)].join("/");
  if(page&&section==="library"&&Number.isSafeInteger(page)&&page>0){
   frame.src+="/"+page;
   const received=e=>{
    if(e.source!==frame.contentWindow||e.data?.kind!=="review-page"||e.data?.id!==id||e.data?.page!==page)return;
    if(e.data.ok)frame.dataset.reviewPage=String(page);
    else dialog.prepend(el("p","","Нет доступной страницы. Проверьте локальную копию в библиотеке."));
   };
   window.addEventListener("message",received);
   dialog.addEventListener("close",()=>window.removeEventListener("message",received),{once:true});
  }
  dialog.append(close,frame);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
 }
 function attach(d,key,item,refresh){
  const title=profiles[key][0],citation=item.citation;
  modal("Сохранить в подборку паспорта",d.title+" · "+title,
   "<strong>"+esc(item.title)+"</strong><p>"+esc(citation)+"</p>"+area("Комментарий","comment",""),async f=>{
    if(getDoc()!==d)throw Error("Паспорт изменился");
    const save=$("#modalForm button[type=submit]");save.disabled=true;
    try{
     ReviewLedger.reference(d,{title:"Научная справка · "+item.title,source:citation,comment:f.comment,fragment:item.note,
      contextRef:{key,section:item.section,id:item.id,label:title},status:"Для проверки"});
     refresh();toast("Ссылка сохранена в подборке");
    }finally{save.disabled=false}
   });
 }
 // A mention belongs to its clause and layer. Keep the catalogue accessible even without a match.
 function topics(input,field,materials=false){
  const found=new Set();
  // Scope incidental stretchers to their own phrase; retain the support.
  input=input.replace(/((?:холст|полотн)[а-яё]*\s+(?:натянут|закрепл|смонтир)[а-яё]*)\s+на\s+[^.;\n]*?подрамник[а-яё]*/giu,"$1.");
  for(const clause of input.replace(/[^.;!\n?]+[?]?/gu,s=>/\?|предположительно|возможно|вероятно|допускается,? что|по предварительной оценке|по описи|по архивным данным|не исключено|в прошлом|ранее|в публикации|в источнике/iu.test(s)?".":s).toLowerCase().replace(/ё/g,"е").split(/[.,;:!?\n]|(?:^|\s)(?:но|однако|тогда как|а также|зато|а)\s/u)){
   const words=clause.match(/[а-я]+/gu)||[];
   const has=re=>words.some(w=>re.test(w));
   if(!words.length||has(/^(?:не|нет|без|исключен[а-я]*|отсутств[а-я]*|возможно|вероятно|предполож[а-я]*|предполага[а-я]*|гипотез[а-я]*|ранее|прежде|историческ[а-я]*|архив[а-я]*|описи|опис[ьи]|упомин[а-я]*)$/))continue;
   if(has(/^(?:подрамник|рам(?:а|ы|у|е|ой|ам|ами|ах)$|обрамлен|багет|инструмент|шпател|палитр|мастерск|кист[ьи]|посуд|стакан|предметно|пробирк|пластинк|пипетк|упаковк|витрин)/))continue;
   const canvas=has(/^(холст|полотн|ткан|нит[ьие]|кромо?к)/);
   const support=field==="support"||has(/^(основ[аыуеой]|панел|доск[аиуе]|дощеч)/);
   const ground=has(/^(грунт|левкас)/)||field==="ground";
   const paint=has(/^(живопис|красочн|краск)/)||field==="paint";
   const coating=has(/^лак(?:[ауеои]|ом|ов[а-я]*|и[рч][а-я]*)?$/)||field==="varnish";
   const loss=has(/^(утрат|восполн|задел|выкрош)/);
   const damage=has(/^(деструкц|деструкт|ослабл|разруш|рыхл|укрепл|трухл)/);
   if(has(/^(?:реставрационн|дублировочн)/)&&has(/^(?:вставк|заплат|добав|грунт|холст|доск)/))continue;
   if(materials){
    if(support){
     for(const [re,id] of [[/^топол/,"poplar-panel"],[/^дубов/,"oak-panel"],[/^липов/,"linden-panel"],[/^соснов/,"pine-panel"]])
      if(has(re))found.add(id);
    }
    if(canvas){
     if(has(/^(льнян|лен$)/))found.add("linen-canvas");
     if(has(/^хлоп/))found.add("cotton-canvas");
    }
    if(has(/^фунори$/))found.add("funori");
    if(has(/^осетров/)&&has(/^кле/))found.add("isinglass");
    if(has(/^шеллак/))found.add("shellac");
    if(has(/^даммар/)&&coating)found.add("dammar-resin");
    if(has(/^левкас/))found.add("levkas");
    continue;
   }
   if(support&&damage&&has(/^(деревянн|древес|доск[ауие]|топол[ея]|липов|дубов)/))found.add("wood");
   if(support&&has(/^стекл/)&&has(/^(чешу|отсло|шелуш)/))found.add("glass");
   if((canvas||field==="support"&&!has(/^(доск|стекл|бумаг|дерев|надпис|этикет|наклей|стикер|пленк)/))&&!ground&&!coating&&has(/^(прорыв|разрыв|разорван)/))found.add("butt");
   if(has(/^кромо?к/)&&(loss||damage||has(/^(деформ|дублир|разрыв)/)))found.add("edge");
   if(canvas&&has(/^дублир/)&&!window.StudioEvidence?.extract(input).some(x=>x.label==="Дублирование"&&x.performed===false))found.add("lining");
   if(ground&&loss)found.add("ground");
   if((paint||ground)&&has(/^кракелюр/)&&has(/^(жестк|приподнят|покороб|домик)/))found.add("cupping");
   if(paint&&has(/^(фактур|рельеф|пастозн)/)&&has(/^(очист|расчист|загрязн)/))found.add("relief");
   if(coating&&has(/^(снят|удален|утоньш|пожелт|потемне|помутне)/))found.add("thin");
   if(has(/^(тониров|ретуш)/)&&(loss||paint||ground))found.add("retouch");
   if(has(/^(запис[ьи]|поновлен)/)&&has(/^(расчист|раскрыт|удален)/))found.add("overpaint");
   if(has(/^тангк/)&&has(/^(укрепл|прокле|оборот)/))found.add("sizeback");
   if(/воско[ -]?смол/.test(clause)&&has(/^(удален|снят|остатк)/))found.add("organogel");
  }
  return [...found];
 }
 const currentRow=new WeakMap();
 const fieldGroups={
  support:["support","supportDamage","edges","edgeDamage","supportDirt","supportSummary"],
  ground:["ground","groundDamage","groundLoss"],
  paint:["paint","paintDamage","paintLoss","overpaint"],
  varnish:["varnish","coatingDamage","deposits"]
 };
 function contextKey(k){
  if(profiles[k])return k;
  if(aliases[k])return aliases[k];
  for(const [section,fields] of Object.entries(fieldGroups))if(fields.includes(k))return section;
  return ({paintRepair:"paint",signature:"paint",coatingRepair:"varnish"})[k]||
   (Object.values(conditionLabels).some(([name])=>name===k)?"support":"museum");
 }
 function relevant(d,key,defaults,materials=false){
  const f=d.form||{}, row=currentRow.get(d);
  if(!["support","ground","paint","varnish","research","work","plan","condition"].includes(key))return defaults;
  if(key==="work"||key==="research"){
   const i=row?.key===key?row.index:0;
   const cells=records(d,key)[i]||[];
   return topics(key==="work"?[d.operationInfo?.[i]?.title,cells[0],materials?cells[2]:"",materials?cells[3]:""].join(". "):cells.join(". "),key,materials);
  }
  const field=last.get(d.id)||key;
  // Never borrow observations from the support for the stretcher, labels or prior interventions.
  if(fieldGroups[key]&&!fieldGroups[key].includes(field))return [];
  const fields=key==="plan"?(f.plan?.trim()?["plan"]:["condition",...Object.values(fieldGroups).flat()]):[field];
  return [...new Set(fields.flatMap(name=>{
   const scope=contextKey(name);
   const area=({edgeDamage:"Кромки ",edges:"Кромки ",overpaint:"Запись "})[name]||"";
   const value=f[name]?.trim();
   return value?topics(area+value,scope,materials):[];
  }))];
 }

 function fill(panel,d,key){
  const [heading,tip,term,ids,treat]=profiles[key];
  panel.dataset.key=key;
  const caption=el("div","context-label",say("Научный контекст","Evidence"));
  const body=el("div","context-content");
  panel.replaceChildren(caption,el("h3","",heading),body);
  const hint=el("details");
  hint.append(el("summary","",say("Подсказка","Guidance")),el("p","context-tip",tip));
  body.append(hint);
  const refresh=()=>fill(panel,d,key);
  const related=el("div","linked-evidence");
  if(key==="after"){
   const results=records(d,"research").filter(row=>row.some(Boolean));
   if(results.length){
    const box=el("details");box.open=true;box.append(el("summary","","Записи паспорта · "+results.length));
    for(const row of results)box.append(el("p","",row.filter(Boolean).join(" · ")));
    related.append(box);
   }
   if(d.form?.condition)related.append(el("strong","","До реставрации"),el("p","",d.form.condition));
  }
  body.append(related);
  StudioResearchStore.get(labKey(d)).then(rows=>{
   if(!related.isConnected)return;
   const linked=[...ReviewLedger.research(d,rows),...(rows||[]).filter(x=>ReviewLedger.legacy(x)==="source"),...(d.readingLinks||[])].filter(r=>key==="after"||key==="research"||r.contextRef?.key===key);
   if(!linked.length)return;
   const box=el("details");box.open=key==="after"||key==="research";
   box.append(el("summary","","Связанные записи · "+linked.length));
   for(const r of linked){
    box.append(el("p","",[r.title,r.location,r.comment,r.source,r.page&&"стр. "+r.page,r.status].filter(Boolean).join(" · ")));
    if(r.contextRef)box.append(openSaved(r.contextRef));
   }
   related.append(box);
  }).catch(()=>related.append(el("p","","Не удалось прочитать исследования")));
  if(term){
   const t=deskCards.find(c=>c[0]===term);
   if(t){
    const detail=el("details");detail.append(el("summary","",t[0]),el("p","",t[2]));
    const [label,url]=deskRefs[t[3]],a=el("a","",label+" ↗");a.href=url;a.target="_blank";a.rel="noopener noreferrer";detail.append(a);body.append(detail);
   }
  }
  function card(item){
   const box=el("details","context-card"),row=el("div","flex");
   const open=control("Карточка и источники",()=>reference(item.section,item.id));
   open.dataset.contextOpen=item.id;
   const save=control("Прикрепить",()=>attach(d,key,item,refresh),"btn secondary small");
   save.dataset.contextSave=item.id;
   row.append(open,save);box.append(el("summary","",item.title),el("p","",item.note),row);body.append(box);
  }
  const methods=ids.split(" ").map(id=>STUDIO_RESEARCH_METHODS.find(m=>m.id===id)).filter(Boolean);
  const addMethods=()=>{
   body.append(el("h4","","Исследования · ограничения"));
   for(const m of methods)card({id:m.id,section:"methods",title:m.title,note:m.limits,
    citation:m.sources.map(k=>STUDIO_RESEARCH_SOURCES[k].title+" · "+STUDIO_RESEARCH_SOURCES[k].url).join("\n")});
  };
  if(key!=="plan"&&key!=="work")addMethods();
  const treatments=relevant(d,key,treat.split(" ").filter(Boolean)).map(id=>StudioTreatments.rows.find(t=>t.id===id)).filter(Boolean);
  if(treatments.length)body.append(el("h4","","Методики · для сопоставления"));
  for(const t of treatments){
   const citation=t.refs.map(k=>{
    if(StudioTreatments.web[k])return StudioTreatments.web[k].join(" · ");
    const {label,page}=StudioTreatments.resolve(k,STUDIO_OPEN_PDF_CATALOG);
    return label+" · стр. "+page;
   }).join("\n");
   card({id:t.id,section:"treatments",title:t.title,note:[t.status==="Описание случая"?"Категория":t.status,t.limit,...t.variants].join(" · "),citation});
  }
  if(key==="plan"||key==="work")addMethods();
  if(["plan","work","support","paint","ground","research","varnish"].includes(key)){
   const list=el("select"),source=el("p"),row=el("div","flex");
   list.style.maxWidth="100%";list.id="publishedProtocol";list.setAttribute("aria-label","Опубликованные методики");
   list.add(new Option("Выбрать методику…",""));
   const related=new Set(treatments.map(t=>t.id));
   for(const r of [...StudioProtocols.methods].sort((a,b)=>Number(related.has(b.op))-Number(related.has(a.op))))
    list.add(new Option((related.has(r.op)?"• ":"")+r.title+" · "+r.publication.year,r.id));
   const current=()=>StudioProtocols.methods.find(r=>r.id===list.value);
   list.onchange=()=>{row.style.display=current()?"flex":"none";source.textContent=current()?current().publication.authors+" · "+current().damage:""};
   const plan=control("В программу",()=>{
    const r=current(),citation=StudioProtocols.cite(r);
    modal("Добавить в программу",d.title,"<p>"+esc(citation)+"</p>"+area("Планируемая операция","step",r.title,true)+area("Обоснование применимости к этому объекту","reason","",true)+'<label><input type="checkbox" required name="confirm"> Подтверждаю выбор методики и обоснование</label>',f=>{
     if(getDoc()!==d||!f.confirm||!f.step.trim()||!f.reason.trim())throw Error("Проверьте паспорт и обоснование");
     const form=d.form||{},append=(k,v)=>[form[k],v].filter(Boolean).join("\n");
     const next={plan:append("plan",f.step.trim()),rationale:append("rationale",r.title+" — "+f.reason.trim()+" · "+citation)};
     if(Object.values(next).some(v=>v.length>40000))throw Error("Превышен размер поля паспорта");
     d.form={...form,...next};audit(d,"В программу добавлена методика · "+r.id);update();
    });
   });
   row.append(control("Открыть",()=>reference("treatments",current().id)),plan);list.onchange();
   body.append(el("h4","","Опубликованные методики"),list,source,row);
  }
  const tools=el("div","flex");
  for(const [section,label] of [["materials","Материалы"],["treatments","Методики"],["library","Библиотека"]])tools.append(control(label,()=>reference(section)));
  tools.append(control("Рецензия паспорта",()=>reviewPanel(d)));
  body.append(tools);
  if(["plan","work"].includes(key)){
   const materials=relevant(d,key,[],true);
   for(const id of materials){
    const material=window.studioMaterials.records.find(m=>m.id===id);
    if(material)tools.append(control(material.name,()=>reference("materials",material.id)));
   }
  }
 }
 function openSaved(ref){
  return control("Открыть источник",()=>reference(ref.section,ref.id));
 }
 function mount(d){
  const main=$("#main"),first=main.querySelector(".form-section");
  if(!first||!d)return;
  const form=first.parentElement;
  form.classList.add("passport-form");
  const toolbar=el("nav","passport-nav"),layout=el("div","passport-space"),panel=el("aside","context-panel");
  panel.id="contextPanel";panel.setAttribute("aria-label","Научный контекст");
  toolbar.setAttribute("aria-label","Разделы паспорта");
  form.before(toolbar,layout);layout.append(form,panel);
  const sectionsInForm=[...form.querySelectorAll(".form-section")];
  const fieldFor=k=>form.querySelector('[data-form="'+k+'"],[data-grid="'+k+'"]');
  let focused;
  const search=control("Литература по выделению",()=>{if(focused)StudioWorkspace.excerpt(d,focused)},"jump");
  search.id="selectionSearch";search.hidden=true;
  const showSearch=input=>{focused=input;search.hidden=!(input?.matches("[data-form],[data-grid]")&&input.selectionEnd>input.selectionStart)};
  form.addEventListener("select",e=>showSearch(e.target),true);
  form.addEventListener("keyup",e=>showSearch(e.target));
  form.addEventListener("mouseup",e=>showSearch(e.target));
  const activate=input=>{
   showSearch(input);
   const k=input.dataset.form||input.dataset.grid||(input.dataset.extra?"work":"museum");
   const key=contextKey(k),previous=last.get(d.id);
   const row=input.dataset.row??input.closest(".operation")?.dataset.operation;
   if(row!=null)currentRow.set(d,{key,index:Number(row)});
   last.set(d.id,k);
   for(const btn of toolbar.querySelectorAll("[data-jump]")){
    const match=fieldFor(btn.dataset.jump);
    const active=btn.dataset.jump===key||(!["plan","research","photos","after"].includes(btn.dataset.jump)&&match?.closest("details")===input.closest("details"))||(btn.dataset.jump==="after"&&key==="storage");
    btn.setAttribute("aria-pressed",String(active));
   }
   if(!panel.hidden&&(panel.dataset.key!==key||previous!==k||key==="work"||key==="research")){fill(panel,d,key);panel.scrollTop=0}
  };
  function jump(key,focus=true){
   const input=fieldFor(key);if(!input)return;
   const section=input.closest(".form-section");
   if(focus&&input.closest(".operation"))input.closest(".operation").open=true;
   for(const item of sectionsInForm)item.open=item===section;
   activate(input);
   if(focus){
    input.focus({preventScroll:true});
    const first=section.querySelector("[data-form],[data-grid]")===input;
    const target=first?section:input;
    const y=target.getBoundingClientRect().top-main.getBoundingClientRect().top-toolbar.offsetHeight-(first?10:48);
    main.scrollTop+=y;
   }
  }
  for(const [key,ru,en] of sections){
   const btn=control(say(ru,en),()=>jump(key),"jump");
   btn.dataset.jump=key;toolbar.append(btn);
  }
  const toggle=control("",()=>{
   collapsed=!collapsed;visibility();
   if(!collapsed&&matchMedia("(max-width:1040px)").matches)
    main.scrollTop+=panel.getBoundingClientRect().top-main.getBoundingClientRect().top-toolbar.offsetHeight-8;
  },"jump context-toggle");
  toggle.dataset.contextToggle="";toggle.setAttribute("aria-controls",panel.id);toolbar.append(search,toggle);
  const visibility=()=>{
   panel.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));
   toggle.textContent=collapsed?"＋ Контекст":"− Контекст";
   if(!collapsed)fill(panel,d,contextKey(last.get(d.id)));
  };
  form.addEventListener("focusin",e=>{if(e.target.matches("[data-form],[data-grid],[data-extra]"))activate(e.target)});
  form.addEventListener("click",e=>{
   const section=e.target.closest(".form-section");
   if(section&&!section.open&&e.target.matches("summary"))activate(section.querySelector("[data-form],[data-grid]"));
  });
  const restore=last.get(d.id)||"museum";
  let timer;
  form.addEventListener("input",event=>{
   if(!event.target.matches("[data-form],[data-grid],[data-extra]"))return;
   clearTimeout(timer);
   const key=panel.dataset.key;
   timer=setTimeout(()=>{
    if(!panel.isConnected||panel.hidden||panel.dataset.key!==key||panel.matches(":focus-within")||panel.querySelector("details[open]"))return;
    if(["plan","work","research","after","condition","support","paint","ground","varnish"].includes(key))fill(panel,d,key);
   },450);
  });
  panel.hidden=true;jump(restore,false);visibility();
 }
 return {topics,mount,openSaved,reference};
})();
