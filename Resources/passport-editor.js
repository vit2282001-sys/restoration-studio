"use strict";
window.PassportEditor=(()=>{
 const btn=(k,s)=>'<button type="button" class="btn small" data-op="'+k+'">'+s+'</button>';
 const photoNav='<div class="flex">'+btn("library","Фототека")+btn("list","Перечень иллюстраций")+btn("map","Картограммы")+btn("album","Фотоприложение")+'</div>';
 const meta=(d,i)=>d.operationInfo?.[i]||{};
 const title=(m,r)=>m.title||r[0].split("\n")[0].slice(0,120)||"Операция";
 function editor(d,k,open=0){
  const work=k==="work";
  const cards=records(d,k).map((r,i)=>{
   const m=meta(d,i);
   const item=(j,label=grids[k][1][j],wide=false)=>`<label class="${wide?'wide':''}">${label}<textarea maxlength="40000" rows="2" data-grid="${k}" data-row="${i}" data-col="${j}">${esc(r[j])}</textarea></label>`;
   if(!work)return '<div class="record">'+r.map((v,j)=>item(j,undefined,j===1)).join("")+'</div>';
   const extra=(key,label,value=m[key]||"")=>`<label>${label}<textarea rows="1" maxlength="40000" data-extra="${key}">${esc(value)}</textarea></label>`;
   return `<details class="operation" data-operation="${i}" ${i===open?'open':''}><summary><strong>${i+1}. <span>${esc(title(m,r))}</span></strong><span>${esc(r[1])}</span><span>${esc(r[4])}</span></summary>
   <div class="record"><div class="flex wide">${btn("up","↑ Выше")+btn("down","↓ Ниже")+btn("copy","Дублировать")+btn("plan","Сопоставить с программой")}</div>
   ${extra("title","Название операции")}<div>${item(1,"Дата или период в документе")}<details><summary>Начало и окончание отдельно</summary>
   <label>Начало<input data-start value="${esc(r[1].split(/\s+[–—-]\s+/)[0])}"></label>
   <label>Окончание<input data-end value="${esc(r[1].split(/\s+[–—-]\s+/).slice(1).join(" – "))}"></label></details></div>
   <div class="operation-body wide">${item(0,"Полное описание")}<aside hidden></aside></div>
   ${item(2)}${item(3,"Рецептура и параметры")}${item(4)}${item(5)}
   <div class="wide flex">${btn("research","Связанные исследования")+btn("library","Фотографии")+btn("references","Источники и методики")}</div>
   ${extra("trial","Реставрационные пробы")}${extra("sources","Источники и методики")}
   <div class="wide linked"></div></div></details>`;
  }).join("");
  return '<div class="entries">'+(k==="photos"?photoNav:"")+cards+'<div class="flex"><button type="button" class="btn secondary" data-more="'+k+'">'+(work?"+ Операция":"+ Строка")+'</button>'+(work?button("+ Реставрационная проба","workTrial","btn secondary"):"")+'</div></div>';
 }
 function info(d){
  d.operationInfo=records(d,"work").map((_,i)=>({...meta(d,i),id:meta(d,i).id??i}));
  return d.operationInfo;
 }
 function links(box,d,key){
  const i=+box.dataset.operation,aside=box.querySelector("aside");
  const values=key==="plan"?formValue(d,"plan").split("\n"):records(d,"research").map(r=>r.join(" · "));
  const selected=meta(d,i)[key]||[];
  aside.hidden=false;resize(box.querySelector('[data-col="0"]'));
  aside.innerHTML='<b>'+(key==="plan"?"Программа":"Исследования")+'</b>'+btn("hide","Скрыть");
  const numbered=values.map((v,j)=>v.trim()&&!/^[ ·]*$/.test(v)?(j+1)+". "+v:"").filter(Boolean);
  for(const s of new Set([...numbered,...selected])){
   const label=document.createElement("label"),c=document.createElement("input");
   c.type="checkbox";c.checked=selected.includes(s);
   label.append(c,(numbered.includes(s)?"":"Текст изменён, сверьте · ")+s);
   aside.append(label);
   c.onchange=()=>{
    const m=info(d)[i],prev=m[key]||[];
    m[key]=c.checked?[...prev,s]:prev.filter(x=>x!==s);
    linked(box,m);persist();
   };
  }
 }
 function linked(box,m){box.querySelector(".linked").textContent=[...(m.plan||[]),...(m.research||[])].join("\n")}
 function resize(x){
  if(!x.clientWidth)return;
  const pos=$("#main").scrollTop;
  x.style.height="auto";x.style.height=(x.scrollHeight+4)+"px";
  $("#main").scrollTop=pos;
 }
 function setup(root,d){
  for(const card of root.querySelectorAll(".operation"))linked(card,meta(d,+card.dataset.operation));
  for(const x of root.querySelectorAll("textarea[data-grid],textarea[data-form],textarea[data-extra]")){
   x.before(Object.assign(document.createElement("button"),{type:"button",className:"expand-text",textContent:"Развернуть",onclick:()=>{
    const dialog=document.createElement("dialog"),area=document.createElement("textarea");
    dialog.className="large-field";area.value=x.value;area.maxLength=x.maxLength;
    const close=document.createElement("button");close.textContent="Готово";close.className="btn primary";close.onclick=()=>dialog.close();
    dialog.append(x.parentElement.firstChild.textContent,area,close);document.body.append(dialog);
    area.oninput=()=>{x.value=area.value;x.dispatchEvent(new Event("input",{bubbles:true}))};
    dialog.onclose=()=>{dialog.remove();x.focus({preventScroll:true});x.setSelectionRange(area.selectionStart,area.selectionEnd)};
    dialog.showModal();area.focus();area.setSelectionRange(x.selectionStart,x.selectionEnd);
   }}));
   resize(x);
  }
 }
 let observer;
 function mount(d){
  const root=$(".passport-space");
  if(!root)return;
  if(d.unmapped){
   const details=document.createElement("details");
   details.innerHTML="<summary>Данные DOCX для ручного сопоставления</summary>";
   const x=document.createElement("textarea");x.value=d.unmapped;x.maxLength=1000000;x.rows=12;
   x.oninput=()=>{d.unmapped=x.value;persist()};
   details.append(x);root.querySelector(".passport-tools").after(details);
  }
  const label=document.createElement("label"),check=document.createElement("input");
  check.type="checkbox";check.checked=!!d.keepFormBreaks;
  check.onchange=()=>{d.keepFormBreaks=check.checked;persist()};
  label.append(check," Сохранить исходные разрывы перед разделами 5 и 14");
  if(formFile?.fixed)root.querySelector(".blank-info").append(label);
  setup(root,d);observer?.disconnect();
  const fit=()=>root.querySelectorAll(".form-section[open] textarea").forEach(resize);
  let width;
  observer=new ResizeObserver(()=>{const w=root.firstElementChild.clientWidth;if(w!==width){width=w;fit()}});
  observer.observe(root.firstElementChild);
  root.addEventListener("toggle",fit,true);
  root.addEventListener("input",e=>{
   const x=e.target;
   if(x.matches(".form-section textarea"))resize(x);
   const box=x.closest(".operation");if(!box)return;
   const i=+box.dataset.operation;
   if(x.dataset.extra){info(d)[i][x.dataset.extra]=x.value;persist()}
   if(x.matches("[data-start],[data-end]")){
    const period=box.querySelector('[data-col="1"]');
    period.value=[box.querySelector("[data-start]").value,box.querySelector("[data-end]").value].join(" – ");
    period.dispatchEvent(new Event("input",{bubbles:true}));
   }else if(x.dataset.col==="1"){
    const dates=x.value.split(/\s+[–—-]\s+/);
    box.querySelector("[data-start]").value=dates[0];
    box.querySelector("[data-end]").value=dates.slice(1).join(" – ");
   }
   const labels=box.querySelectorAll("summary span");
   const value=j=>box.querySelector('[data-col="'+j+'"]').value;
   labels[0].textContent=title(meta(d,i),[value(0)]);labels[1].textContent=value(1);labels[2].textContent=value(4);
  });
 }
 function reorder(d,el,k,cmd){
  const box=el.closest(".entries"),rows=records(d,k),ops=k==="work"?info(d):[];
  let j=rows.length;
  if(cmd==="add")rows.push(grids[k][1].map(()=>""));
  else{
   const i=+el.closest(".operation").dataset.operation;
   if(cmd==="copy"){
    j=i+1;rows.splice(j,0,[...rows[i]]);
    ops.splice(j,0,{...ops[i],id:uid()});
   }else{
    j=i+(cmd==="up"?-1:1);if(!rows[j])return;
    for(const a of [ops,rows])[a[i],a[j]]=[a[j],a[i]];
   }
   const shift=n=>cmd==="copy"?n>i?n+1:n:n===i?j:n===j?i:n;
   for(const link of d.form?.albumReferences||[])link.index=shift(link.index);
   for(const h of d.reviewHistory||[])if(h.selector.includes('data-grid="work"'))h.selector=h.selector.replace(/data-row="(\d+)"/,(_,n)=>'data-row="'+shift(+n)+'"');
  }
  d.form={...d.form,[k+"Rows"]:rows};persist();
  const wrap=document.createElement("div");wrap.innerHTML=editor(d,k,j);
  const next=wrap.firstChild;box.replaceWith(next);setup(next,d);
  next.querySelector('[data-row="'+j+'"]').focus();PhotoDesk.mount(d).catch(e=>toast(e.message));
 }
 document.addEventListener("click",e=>{
  const el=e.target.closest("[data-op]"),d=getDoc();if(!el)return;
  const cmd=el.dataset.op,box=el.closest(".operation");
  if(["copy","up","down"].includes(cmd))return reorder(d,el,"work",cmd);
  if(cmd==="hide"){box.querySelector("aside").hidden=true;resize(box.querySelector('[data-col="0"]'));return}
  if(["plan","research"].includes(cmd))return links(box,d,cmd);
  if(cmd==="references"){
   const control=box.querySelector('[data-extra="sources"]');
   const options=StudioProtocols.methods.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.title+" · "+m.publication.year)+'</option>').join("");
   modal("Источники операции","Выберите публикацию для сверки.",'<select name="source">'+options+'</select><p id="methodCitation"></p>'+btn("read","Читать публикацию"),f=>{
    const method=StudioProtocols.methods.find(m=>m.id===f.source);
    const value=[control.value,method.title+" · "+StudioProtocols.cite(method)].filter(Boolean).join("\n");
    if(value.length>40000)throw Error("Превышен размер поля");
    control.value=value;control.dispatchEvent(new Event("input",{bubbles:true}));
   });
   const select=$("#modalForm [name=source]");
   select.onchange=()=>$("#methodCitation").textContent=StudioProtocols.cite(StudioProtocols.methods.find(m=>m.id===select.value));
   select.onchange();
   $("#modalForm [data-op=read]").onclick=()=>PassportSpace.reference("treatments",select.value);
   return;
  }
  if(cmd==="list"){tab="form";render();$("[data-jump=photos]").click();return}
  if(cmd==="library"||cmd==="album"||cmd==="map"){
   if(box)PhotoDesk.pendingWork="work:"+(meta(d,+box.dataset.operation).id??box.dataset.operation);
   PhotoDesk.destination=cmd;tab="photos";render();return;
  }
  if(cmd==="import")importDocument();
  if(cmd==="preset")preset(d);
  if(cmd==="project")single(d);
 });
 const org=["museum","owner","repository","department","education","client","staff","supervisor","conservator"];
 function preset(d){
  const key="form-"+(formFile?.id||"base"),presets=state.institutionPresets||{};
  modal("Реквизиты","Выберите набор. Применение заполняет только пустые поля.",'<select name="mode"><option value="org">Применить организацию</option><option value="template">Применить из шаблона</option><option value="save">Запомнить для организации</option><option value="bind">Запомнить для шаблона</option></select>'+field("Название набора","name",formValue(d,"museum"))+'<p>'+esc(Object.keys(presets).filter(k=>k.startsWith("org-")).map(k=>k.slice(4)).join(" · "))+'</p>',f=>{
   const id=["template","bind"].includes(f.mode)?key:"org-"+f.name;
   if(["save","bind"].includes(f.mode)){
    if(presets[id]&&!confirm("Заменить набор реквизитов?"))return false;
    (state.institutionPresets??={})[id]=Object.fromEntries(org.map(k=>[k,formValue(d,k)]));
   }else{
    if(!presets[id])throw Error("Набор не найден");
    for(const k of org)if(!formValue(d,k)&&presets[id][k])(d.form??={})[k]=presets[id][k];
   }
   update();
  });
 }

 function single(d){
  modal("Архив произведения",d.title,'<label><input name="form" type="checkbox" checked> Включить активный бланк Word с настройкой полей</label><p>Паспорт, исследования, фото, картограммы и макеты. Внешние файлы и общая библиотека не включаются.</p>',f=>doAction("projectsZip",{dataset:{},singleDoc:d,includeForm:!!f.form}));
 }
 async function parse(file){
  const parts=await unpackForm(new Uint8Array(await file.arrayBuffer()),true);
  const xml=k=>new DOMParser().parseFromString(new TextDecoder().decode(parts[k]),"application/xml");
  const doc=xml("word/document.xml"),ns=doc.documentElement.namespaceURI;
  const {fields,tables}=StudioWordReview.parse(doc,ns);
  const all=(n,k)=>Array.from(n.getElementsByTagNameNS("*",k));
  const txt=n=>all(n,"*").map(t=>t.localName==="t"?t.textContent:["br","cr"].includes(t.localName)?"\n":t.localName==="tab"?" ":"").join("").trim();
  const byParagraph=new Map(fields.filter(f=>!f.table).map(f=>[f.label,f]));
  const out={},images=[],source=[],unknown=[];
  const set=(k,x)=>{if(x)out[k]=[out[k],x].filter(Boolean).join("\n")};
  const rels=new Map(all(xml("word/_rels/document.xml.rels"),"Relationship").map(x=>[x.getAttribute("Id"),x.getAttribute("Target")]));
  const blocks=[...all(doc,"body")[0].children];
  const labels={title:/^наименован|^название/i,subtitle:/^автор/i,year:/^время создания|^датиров/i,materials:/^материал/i,technique:/^техника/i,size:/^размер/i,inventory:/^инвентарн/i};
  let table=0,mode="";
  for(const [index,b] of blocks.entries()){
   const text=txt(b);
   for(const node of [...all(b,"blip"),...all(b,"imagedata")]){
    const id=[...node.attributes].find(a=>["embed","id"].includes(a.localName))?.value;
    const target=rels.get(id),data=parts["word/"+target];
    const caption=[blocks[index-1],blocks[index+1]].filter(Boolean).map(txt).filter(x=>/^(?:фото|общий вид|фрагмент|иллюстрац|рис\.)/i.test(x)).join("\n");
    images.push({target,data,caption});
   }
   if(b.localName==="tbl"){
    const rows=[...b.children].filter(x=>x.localName==="tr").map(r=>[...r.children].filter(c=>c.localName==="tc").map(c=>all(c,"p").map(txt).filter(Boolean).join("\n")));
    const head=rows[0]||[],detect=tables[table++].kind;
    const kind=detect!=="table"?detect:/описание работ|содержание работ|выполненные работы/i.test(head.join(" "))?"work":/метод исследования|исследования.*результат/i.test(head.join(" "))?"research":detect;let section="";
    source.push(rows.map(r=>r.join(" | ")).join("\n"));
    for(const [j,row] of rows.entries()){
     const line=row.join(" | ");
     if(!row.some(Boolean))continue;
     if(kind==="table"){
      const k=Object.keys(labels).find(k=>labels[k].test(row[0]));
      if(k){
       const value=row[0].replace(/^(наименование|название|автор|время создания|датировка|материал(?:,\s*основа)?|техника(?: исполнения)?|размеры?|инвентарный(?: номер| №)?)\s*[:.]?\s*/i,"").trim();
       set(k,value||row[1]);for(const note of row.slice(value?1:2))set("notes",note);
      }else{
       unknown.push(line);
       for(const c of row){
        if(/инвентарн/i.test(c)&&c.includes("\n"))set("inventory",c.split("\n").slice(1).join(" "));
        if(/год\s*поступления/i.test(c))set("arrival",c.match(/\d{4}/)?.[0]);
       }
      }
      continue;
     }
     if(j===1&&row.every(x=>!x||/^(?:\d+[.)]?|рецептура|материалы)$/i.test(x)))continue;
     if(!j||row.every(x=>!x||/^[№\d .)]+$/.test(x)))continue;
     const offset=/№|п\.\s*п/.test(head[0])?1:0;
     let cells=row.slice(offset);
     if(kind==="photos"){
      if(cells.filter(Boolean).length===1&&cells[1]?.endsWith(":")){section=cells[1];continue}
      if(section)cells[1]=section+"\n"+cells[1];
     }
     if(kind==="work"){
      const split=cells.length===4&&head.length===4&&/рецептур|материал/i.test(rows[1]?.[2]);
      const col=re=>head.findIndex(h=>re.test(h.trim()));
      const get=re=>row[col(re)]||"";
      const names=get(/^(?:подпис|исполнител)/i);
      const boss=names.match(/руководитель[^:\n]*:\s*([^\n]+)/i);
      const performer=names.match(/исполнитель[^:\n]*:\s*([^\n]+)/i);
      const description=get(/описани|операци|процесс/i)||cells[0];
      cells=[description,split?cells[2]:get(/дат|срок/i),get(/^(?:материал|применяемые материал)/i),split?cells[1]:get(/^рецептур/i),performer?.[1]||names,boss?.[1]||get(/^руководитель/i)];
      if(split||row.some(x=>x&&!cells.includes(x)))unknown.push(line);
     }
     if(cells.length!==grids[kind][1].length){unknown.push(line);continue}
     (out[kind+"Rows"]??=[]).push(cells);
    }
    continue;
   }
   if(!text)continue;
   source.push(text);
   if(/наименование учреждения.*реставраци/i.test(text)){set("museum",txt(blocks[index-1]||b));continue}
   if(/^наименование отдела/i.test(text)){set("department",txt(blocks[index-1]||b));continue}
   if(/место.*хранения.*владелец памятника/i.test(text)){set("owner",text.split(/владелец памятника/i).pop().replace(/^[:\s]+/,""));continue}
   const paired=text.match(/^([^:\n]{2,45}):\s*(.+)$/s);
   const named=paired&&Object.keys(labels).find(k=>labels[k].test(paired[1]));
   if(named&&!mode){set(named,paired[2]);continue}
   const h=text.replace(/^[а-я][.)]\s*/i,"").replace(/^\d+[.)]?\s*/,"").replace(/\s+/g," ").trim();
   if(/^(?:состав и последовательность|перечень (?:предлагаемых|планируемых))/i.test(h)){mode="plan";continue}
   if(/^особые условия/i.test(h)){mode="special";continue}
   if(/^программа составлена/i.test(h)){mode="rationale";set(mode,text);continue}
   if(/^программа утверждена|^утверждение программы/i.test(h)){mode="approval";if(h.length>35)unknown.push(text);continue}
   if(/^изменения программы утверждены|^согласование изменений/i.test(h)){mode="";unknown.push(text);continue}
   if(/^программа (?:проведения|работ)/i.test(h)){mode="rationale";continue}
   if(/^состояние .*при поступлен/i.test(h)){mode="condition";continue}
   if(/^основные сведения по истории/i.test(h)){mode="history";continue}
   if(/^изменени[ея] программы/i.test(h)){mode="deviation";continue}
   if(/^проведение реставрац|^иллюстративный материал|^исполнители работ/i.test(h)){mode="";continue}
   if(/^результаты провед/i.test(h)){mode="after";continue}
   if(/^заключение реставрационного/i.test(h)){mode="decision";continue}
   if(/^рекомендации по услов/i.test(h)){mode="storage";continue}
   if(/^основание для реставрации/i.test(h)){mode="basis";continue}
   if(/^описание изображения$/i.test(h)){mode="image";continue}
   if(/^памятник передан в реставрацию/i.test(h)){unknown.push(text);continue}
   const part=[["stretcher",/^подрамник:?$/i],["support",/^основа:?$/i],["edges",/^кромки:?$/i],["ground",/^грунт:?$/i],["paint",/^красочный слой:?$/i],["varnish",/^покрывной слой:?$/i],["condition",/общее состояние сохранности.*:$/i]].find(x=>x[1].test(h));
   if(part){mode=part[0];continue}
   if(/^заседание .*совет/i.test(h)){set("protocol",text);continue}
   if(/^дата |^«\s*(?:\d+|\s*)»|^руководитель работ|^после реставрации памятник/i.test(h)){
    if(mode==="approval"&&/^«\d+/.test(h))set("approval",text);
    else unknown.push(text);
    mode="";continue;
   }
   if(/^(?:_{3}|ф\.\s*и\.|дата\b|наименование коллегиального|руководитель работы|исполнитель работы|после реставрации памятник передан|копии паспорта|подпись$)/i.test(h)){unknown.push(text);if(!/^_|^наименование/i.test(h))mode="";continue}
   const field=byParagraph.get("Абзац · "+(index+1));
   if(/^\(руководитель работ\)|^Ф\.\s*И\.\s*О\.|^подпись|^Печать\s*:/i.test(text)){unknown.push(text);continue}
   const key=mode||(field?.key==="plan"?"":field?.key);
   if(key&&draftFields.some(([k])=>k===key)&&!Object.hasOwn(grids,key)&&field?.role!=="instruction"&&(mode||field?.role==="content"))set(key,text);
   else unknown.push(text);
  }
  if(source.join("\n").length>1000000)throw Error("Слишком большой текст. Разделите документ.");
  return {out,source:source.join("\n"),unknown:unknown.join("\n"),images};
 }
 function importDocument(){
  const picker=document.createElement("input");picker.type="file";picker.accept=".docx";
  picker.onchange=async()=>{
   try{
    const file=picker.files[0];if(!file)return;
    const {out,source,unknown,images}=await parse(file);
    const all=[...templateFields(),["unmapped","Для ручного сопоставления"]];
    out.unmapped=unknown;
    const rows=all.map(([k,label])=>{
     if(k in grids)return (out[k+"Rows"]||[]).map((row,i)=>'<details><summary>'+groupNames[k]+' · '+(i+1)+'</summary>'+row.map((v,j)=>area(grids[k][1][j],k+"_"+i+"_"+j,v)).join("")+'</details>').join("");
     return area(label,k,out[k]||"",k==="title");
    }).join("");
    const photos=images.map(({target,caption,data},i)=>'<label><input type="checkbox" name="img'+i+'" '+(data?"checked":"disabled")+'> '+esc(target||"Нет файла")+'</label>'+area("Подпись · сверить","caption"+i,caption)).join("");
    modal("Новый паспорт из DOCX","Проверьте распределение. Оригинальный текст сохранится отдельно. Фотографии · "+images.length,'<div class="distribution"><pre>'+esc(source)+'</pre><div>'+rows+photos+'</div></div>',async f=>{
     const title=f.title.trim();if(!title)throw Error("Нужно название");
     const form={};
     for(const [k] of all){
      if(k in grids){
       if(out[k+"Rows"])form[k+"Rows"]=out[k+"Rows"].map((r,i)=>r.map((_,j)=>f[k+"_"+i+"_"+j]));
      }else if(!keysForCard.includes(k)&&k!=="unmapped"&&f[k])form[k]=f[k];
     }
     const d={id:uid(),title,subtitle:f.subtitle,year:f.year,inventory:f.inventory,form,sourceName:file.name,sourceText:source,sourceLink:"",unmapped:f.unmapped,physical:"not_started",stage:"draft",notes:"",statusEvidence:"",issues:[],checks:NEW_TEMPLATE.checks.map(c=>({...c,done:false,evidence:""})),milestones:NEW_TEMPLATE.milestones.map(m=>({label:m.label,status:"unknown",evidence:""})),audit:[]};
     validate({schema:1,documents:[d]});
     const files=images.flatMap(({data,target},i)=>f["img"+i]?[Object.assign(new File([data],target.split("/").pop()),{caption:f["caption"+i]})]:[]);
     state.documents.push(d);audit(d,"Перенос из DOCX");view=d.id;tab=files.length?"photos":"form";
     if(files.length)PhotoDesk.incoming={id:d.id,files};
     update();
    });
   }catch(e){toast(e.message)}
  };
  picker.click();
 }
 return {editor,mount,reorder,photoNav,parse};
})();
