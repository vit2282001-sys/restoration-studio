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
  modal("Прикрепить к исследованиям",d.title+" · "+title,
   "<strong>"+esc(item.title)+"</strong><p>"+esc(citation)+"</p>"+area("Комментарий","comment",""),async f=>{
    if(getDoc()!==d)throw Error("Паспорт изменился");
    const save=$("#modalForm button[type=submit]");save.disabled=true;
    try{
     await addLab(d,{title:"Научная справка · "+item.title,source:citation,comment:f.comment,fragment:item.note,
      contextRef:{key,section:item.section,id:item.id,label:title},status:"Для проверки"});
     refresh();toast("Ссылка сохранена в исследованиях");
    }finally{save.disabled=false}
   });
 }
 function relevant(d,key,defaults){
  if(!["plan","work","research"].includes(key))return defaults;
  const selected=document.activeElement?.closest?.(".operation")?.dataset.operation;
  const text=key==="work"&&selected!=null?records(d,"work")[+selected].join(" "):[d.form?.materials,d.form?.condition,d.form?.paint,d.form?.support,d.form?.plan,d.form?.rationale,d.form?.varnish,...records(d,"work").flat()].join(" ");
  const links=[[/тангк/iu,"sizeback"],[/воско.смол/iu,"organogel"],[/деструкц.{0,30}древес/iu,"woodpair"],[/прорыв|разрыв/iu,"butt"],[/кромк/iu,"edge"],[/(?:^|[^а-яё])лак(?:[а-яё]*)(?:$|[^а-яё])/iu,"thin"],[/стекл/iu,"glass"],[/деревянн[а-яё]*\s+(?:основ|панел|доск)|основ[а-яё]*\s*(?:из древесин|[·:—-]?\s*доск)|(?:^|[^а-яё])доск[аиу]\s+(?:из|состоит)/iu,"wood"],[/кракелюр/iu,"cupping"],[/тониров/iu,"retouch"],[/дублиров/iu,"lining"]];
  return [...new Set([...links.filter(([pattern])=>pattern.test(text)).map(x=>x[1]),...(text.trim()?[]:defaults)])].slice(0,3);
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
   const linked=(rows||[]).filter(r=>key==="after"||key==="research"||r.contextRef?.key===key);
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
   const materials=[...new Set(treatments.flatMap(r=>r.materials))];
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
  const activate=input=>{
   const k=input.dataset.form||input.dataset.grid;
   const detail=Object.entries(conditionLabels).find(([,v])=>v[0]===k);
   const key=profiles[k]?k:aliases[k]||(detail?(+detail[0]<45?"support":+detail[0]<48?"ground":+detail[0]<54?"paint":"varnish"):"museum");
   last.set(d.id,k);
   for(const btn of toolbar.querySelectorAll("[data-jump]")){
    const match=fieldFor(btn.dataset.jump);
    const active=btn.dataset.jump===key||(!["plan","research","photos","after"].includes(btn.dataset.jump)&&match?.closest("details")===input.closest("details"))||(btn.dataset.jump==="after"&&key==="storage");
    btn.setAttribute("aria-pressed",String(active));
   }
   if(!panel.hidden&&(panel.dataset.key!==key||key==="work")){fill(panel,d,key);panel.scrollTop=0}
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
  toggle.dataset.contextToggle="";toggle.setAttribute("aria-controls",panel.id);toolbar.append(toggle);
  const visibility=()=>{
   panel.hidden=collapsed;toggle.setAttribute("aria-expanded",String(!collapsed));
   toggle.textContent=collapsed?"＋ Контекст":"− Контекст";
   if(!collapsed)fill(panel,d,aliases[last.get(d.id)]|| (profiles[last.get(d.id)]?last.get(d.id):"museum"));
  };
  form.addEventListener("focusin",e=>{if(e.target.matches("[data-form],[data-grid]"))activate(e.target)});
  form.addEventListener("click",e=>{
   const section=e.target.closest(".form-section");
   if(section&&!section.open&&e.target.matches("summary"))activate(section.querySelector("[data-form],[data-grid]"));
  });
  const restore=last.get(d.id)||"museum";
  let timer;
  form.addEventListener("input",event=>{
   if(!event.target.matches("[data-form],[data-grid]"))return;
   clearTimeout(timer);
   const key=panel.dataset.key;
   timer=setTimeout(()=>{
    if(!panel.isConnected||panel.hidden||panel.dataset.key!==key||panel.matches(":focus-within")||panel.querySelector("details[open]"))return;
    if(["plan","work","research","after"].includes(key))fill(panel,d,key);
   },450);
  });
  panel.hidden=true;jump(restore,false);visibility();
 }
 return {mount,openSaved,reference};
})();
