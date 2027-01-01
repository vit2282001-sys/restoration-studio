"use strict";
window.Album=(()=>{
 const sections=["До реставрации","В процессе реставрации","После реставрации","Научные исследования","Картограммы"];
 const layouts=["Авто","Один снимок","Два по вертикали","Рядом","Общий и детали","Четыре фрагмента","Сравнение","Последовательность","Своя сетка"];
 const defaults=()=>({sections:[...sections],cover:true,title:"Приложение. Фотофиксация",left:30,right:15,top:20,bottom:20,font:"Times New Roman",size:14,interval:1.16,prefix:"Фото",header:"",footer:"",layout:0,cols:2,rows:2,landscape:false,pattern:"{вид} {этап}. {участок}. {операция}. {освещение}.",quality:"Оригинал",ppi:240});
 const db=()=>StudioResearchStore,copy=x=>JSON.parse(JSON.stringify(x));
 const mm=25.4/72,measure=document.createElement("canvas").getContext("2d");
 function caption(x,p,d,links,t){
  const linked=[...new Set([...p.links,...p.shapes.flatMap(s=>s.links)])];
  const info=k=>linked.filter(id=>id.startsWith(k+":")).map(id=>links.find(a=>a[0]===id)?.[1]?.split(" · ").at(-1)).filter(Boolean).join(", ");
  const side=x.side|| (p.view==="Оборот"?"оборотной стороны":"");
  const kind=x.map?"Картограмма":x.kind||(p.view==="Оборот"?"Общий вид":p.view==="Другое"?"":p.view)||"";
  const values={вид:[kind,side].filter(Boolean).join(" "),этап:({До:"до реставрации","В процессе":"в процессе реставрации",После:"после реставрации"})[p.stage]||"",участок:p.site,операция:info("work"),повреждение:info("issue"),проба:info("lab"),освещение:({Прямое:"Прямое освещение",Скользящее:"Скользящее освещение",Проходящее:"Проходящий свет",УФ:"УФ",ИК:"ИК"})[p.light]||"",направление:p.direction,дата:p.date,фотограф:p.author,автор:d.subtitle,название:d.title,датировка:d.year,масштаб:x.scale};
  if(values.освещение&&p.direction&&!t.pattern.includes("{направление}"))values.освещение+=" "+p.direction;
  const base=t.pattern.replace(/\{([^}]+)\}/g,(_,k)=>values[k]||"").split(/\.\s+|\.$/).map(s=>s.trim()).filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1)+".").join(" ");
  return [base,p.spectrum,p.excitation&&"Возбуждение · "+p.excitation,p.emission&&"Регистрация · "+p.emission,p.path,p.polarization,p.wavelength,p.filters,p.conditions].filter(Boolean).join(" · ");
 }
 function wrap(text,width,t){
  measure.font=t.size+"pt "+t.font;
  let lines=[];
  for(const block of text.split("\n")){
   let row="";
   for(let word of block.split(/\s+/)){
    const fits=s=>measure.measureText(s).width*25.4/96<width*.92;
    if(row&&!fits(row+" "+word)){lines.push(row);row=""}
    if(!fits(word)){for(const ch of word){if(!fits(row+ch)){lines.push(row);row=""}row+=ch}}
    else row+=(row?" ":"")+word;
   }
   if(row)lines.push(row);
  }
  return lines;
 }
 function plan(a,list,d,links){
  const t=a.t;
  if(!["Arial","Times New Roman","Georgia","Calibri"].includes(t.font)||a.items.some(x=>x.align&&!["left","right","center"].includes(x.align)))throw Error("Некорректное оформление");
  const W=t.landscape?297:210,H=t.landscape?210:297,w=W-t.left-t.right,h=H-t.top-t.bottom,line=t.size*mm*t.interval;
  if(w<80||h<80||line<3||!Number.isFinite(w+h+line)||![t.cols,t.rows].every(v=>Number.isInteger(v)&&v>0&&v<=5))throw Error("Проверьте поля и размер шрифта");
  const pages=[],items=[],errors=[],seen=new Set();
  for(const x of t.original?a.items:t.sections.flatMap(section=>a.items.filter(i=>i.section===section))){
   const section=x.section;
   const p=list.find(p=>p.id===x.photo);
   if(!p||seen.has(x.id)){errors.push("Недоступный снимок или повтор ID · "+x.id);continue}
   seen.add(x.id);
   const legend=x.map?p.layers.filter(l=>l.visible&&p.shapes.some(s=>s.layer===l.id)).map(l=>l.symbol+" "+l.name).join(" · "):"";
   const n=items.length+1,auto=caption(x,p,d,links,t)+(legend?" "+legend:"");
   items.push({x,p,n,auto,section,label:t.prefix+" "+n+". "+(x.manual??auto)});
  }
  if(a.items.length!==items.length)errors.push("Проверьте разделы и пропущенные снимки");
  for(const link of d.form?.albumReferences||[])if(link.book===a.id&&!seen.has(link.id))errors.push("Ссылка без фотографии · "+link.last);
  if(t.cover){
   const lines=[t.title,d.title,d.subtitle,d.year,...["materials","size","museum"].map(k=>d.form?.[k]),d.inventory].filter(Boolean).flatMap(v=>wrap(String(v),w,t));
   if(lines.length*(line+3)>h-10)errors.push("Титул не помещается");
   pages.push({cover:lines,rows:[]});
  }
  for(let i=0;i<items.length;){
   const first=items[i],mode=first.x.layout??t.layout;
   let group=items.slice(i,i+({0:2,1:1,2:2,3:2,4:3,5:4,6:2,7:3,8:t.rows*t.cols}[mode]));
   const stop=group.findIndex((v,j)=>j&&(v.x.break||v.x.layout!=null||v.x.lock||v.section!==first.section&&mode!==6&&mode!==7));
   if(stop>0)group.length=stop;
   if(first.x.lockCount)group.length=Math.min(group.length,first.x.lockCount);
   const title=[t.header,first.section===group.at(-1).section?first.section:"Сопоставление этапов",d.title].filter(Boolean).flatMap(v=>wrap(v,w,t));
   const space=h-(title.length+1)*line-18;
   let rows;
   for(;;){
    let cols=mode===8?t.cols:[3,5,6].includes(mode)?2:mode===7?3:mode===0&&group.every(({p})=>p.h>p.w)?2:1;
    rows=[];
    for(let j=0;j<group.length;){
     const count=mode===4?j===0?1:2:cols;
     rows.push(group.slice(j,j+count));j+=count;
    }
    const ok=rows.every((row,index)=>{
     const width=w/row.length-5,height=space/rows.length;
     return row.every(v=>{
      v.lines=wrap(v.label,width,t);
      const max=height-line*v.lines.length-8;
      const factor=Math.min(width/v.p.w,max/v.p.h)*(v.x.percent||100)/100;
      v.width=v.p.w*factor;v.height=v.p.h*factor;v.ppi=Math.floor(25.4/factor);
      return max>=24&&Math.max(v.width,v.height)>=24;
     });
    });
    if(ok)break;
    if(group.length===1||first.x.lock)throw Error("Фото "+first.n+" · измените размер, подпись или макет");
    group.pop();
   }
   pages.push({title,rows,mode});i+=group.length;
  }
  return {pages,items,errors,W,H,w,h,line,t};
 }
 async function image(v,t,overlay){
  const p=v.p,b=await db().get("original:"+p.hash);
  if(!b)throw Error("Нет файла · "+p.name);
  const bytes=new Uint8Array(await b.arrayBuffer());
  const h=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  if(h!==p.hash)throw Error("Изменён оригинал · "+p.name);
  const ppi=({"Печать":300,"Компактный":144,"Оригинал":Infinity})[t.quality]||t.ppi;
  const ratio=Math.min(1,ppi*v.width/25.4/p.w);
  if(!v.x.map&&ratio===1&&["image/jpeg","image/png"].includes(b.type))return {bytes,ext:b.type==="image/png"?"png":"jpg"};
  const c=document.createElement("canvas");c.width=Math.max(1,Math.round(p.w*ratio));c.height=Math.max(1,Math.round(p.h*ratio));
  const ctx=c.getContext("2d",{colorSpace:"srgb"});
  async function draw(blob){
   const img=new Image(),url=URL.createObjectURL(blob);
   try{img.src=url;await img.decode();ctx.drawImage(img,0,0,c.width,c.height)}finally{URL.revokeObjectURL(url)}
  }
  await draw(b);
  if(v.x.map)await draw(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+c.width+'" height="'+c.height+'" viewBox="0 0 '+p.w+' '+p.h+'">'+overlay(p,false,"print")+'</svg>'],{type:"image/svg+xml"}));
  const ext=t.quality==="Оригинал"||v.x.map?"png":"jpg";
  const out=await new Promise(r=>c.toBlob(r,ext==="png"?"image/png":"image/jpeg",t.quality==="Компактный"?.8:.96));
  if(!out)throw Error("Не удалось подготовить "+p.name);
  c.width=1;return {ext,bytes:new Uint8Array(await out.arrayBuffer())};
 }
 const xml=s=>esc(String(s)).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,""),tw=n=>Math.round(n*1440/25.4);
 const ns="http://schemas.openxmlformats.org/",wNs=ns+"wordprocessingml/2006/main",rNs=ns+"officeDocument/2006/relationships",pkg=ns+"package/2006/relationships";
 const rel=(id,type,target)=>'<Relationship Id="'+id+'" Type="'+rNs+'/'+type+'" Target="'+target+'"/>';
 function sync(d,model){
  const f=d.form??={},rows=records(d,"photos").filter(r=>r.some(Boolean));
  for(const old of f.albumRows||[]){
   const i=rows.findIndex(r=>JSON.stringify(r)===JSON.stringify(old));if(i>=0)rows.splice(i,1);
  }
  f.albumRows=model.items.map(v=>[v.p.date||"",v.label,"1",v.p.name]);
  f.photosRows=rows.concat(f.albumRows);
  d.illustrationLinks=model.items.map(v=>({id:v.p.id,text:v.label,file:v.p.name}));
  for(const link of f.albumReferences||[]){
   const target=model.items.find(v=>v.x.id===link.id);
   if(!target)throw Error("Разорвана ссылка на иллюстрацию · "+link.last);
   const row=link.index<0?f:f.workRows?.[link.index],k=link.index<0?link.field:0;
   if(!row||!row[k]?.endsWith(link.last))throw Error("Текст со ссылкой изменён · проверьте "+link.last);
   const next=" ("+model.t.prefix+" "+target.n+")";
   row[k]=row[k].slice(0,-link.last.length)+next;link.last=next;
  }
 }
 async function build(model,d,overlay,combined=false,progress=()=>{}){
  if(model.errors.length||!model.items.length)throw Error(model.errors.join(", ")||"Выберите снимки");
  const {t,W,H,w,line}=model,files={},media=new Map();
  let body="",rels="",id=0;
  const text=(s,bold=false)=>'<w:r><w:rPr><w:rFonts w:ascii="'+xml(t.font)+'" w:hAnsi="'+xml(t.font)+'"/>'+(bold?'<w:b/>':'')+'<w:sz w:val="'+Math.round(t.size*2)+'"/></w:rPr><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r>';
  const para=(v,align="center",height=line)=>'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="'+tw(height)+'" w:lineRule="exact"/><w:jc w:val="'+align+'"/></w:pPr>'+v+'</w:p>';
  const pic=(v,rid)=>{
   const x=Math.round(v.width*36000),y=Math.round(v.height*36000);
   return '<w:r><w:drawing><wp:inline xmlns:wp="'+ns+'drawingml/2006/wordprocessingDrawing" xmlns:a="'+ns+'drawingml/2006/main" xmlns:pic="'+ns+'drawingml/2006/picture" xmlns:r="'+rNs+'"><wp:extent cx="'+x+'" cy="'+y+'"/><wp:docPr id="'+(100000+v.n)+'" name="Photo '+v.n+'"/><a:graphic><a:graphicData uri="'+ns+'drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+v.n+'" name="Photo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+x+'" cy="'+y+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  for(const [j,page] of model.pages.entries()){
   if(j)body+=para('<w:r><w:br w:type="page"/></w:r>',"center",1);
   if(page.cover)body+=para("", "center",Math.max(1,(model.h-page.cover.length*(line+3))/2))+page.cover.map((s,i)=>para(text(s,!i),"center",line+3)).join("");
   else{
    body+=page.title.map((s,i)=>para(text(s,!i))).join("")+para("","center",3);
    for(const row of page.rows){
     const cw=Math.floor(tw(w)/row.length);
     body+='<w:tbl><w:tblPr><w:tblW w:w="'+cw*row.length+'" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+('<w:gridCol w:w="'+cw+'"/>').repeat(row.length)+'</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>';
     for(const v of row){
      await progress(v.n,model.items.length);
      const key=v.p.hash+":"+(v.x.map?v.p.id:"")+":"+(t.quality==="Оригинал"?"":v.width);
      if(!media.has(key)){
       const {bytes,ext}=await image(v,t,overlay),rid="rAlbum"+(++id),path="media/album-"+id+"."+ext;
       files["word/"+path]=bytes;rels+=rel(rid,"image",path);media.set(key,rid);
      }
      body+='<w:tc><w:tcPr><w:tcW w:w="'+cw+'" w:type="dxa"/></w:tcPr>'+para(pic(v,media.get(key)),v.x.align||"center",1).replace('w:lineRule="exact"','w:lineRule="atLeast"')+v.lines.map(s=>para(text(s))).join("")+'</w:tc>';
     }
     body+='</w:tr></w:tbl>'+para("","center",3);
    }
    body+=para(text([t.footer,j+1].filter(Boolean).join("   ")));
   }
  }
  const parts=combined?wordParts(d):{},read=k=>typeof parts[k]==="string"?parts[k]:new TextDecoder().decode(parts[k]);
  const name="word/document.xml",link="word/_rels/document.xml.rels",type="[Content_Types].xml";
  let doc=parts[name]?read(name):'<w:document xmlns:w="'+wNs+'"><w:body></w:body></w:document>';
  if(combined){
   const pos=doc.lastIndexOf("<w:sectPr"),end=doc.indexOf("</w:sectPr>",pos);
   if(pos<0||end<0)throw Error("Проверьте секцию основного бланка");
   doc=doc.slice(0,pos)+'<w:p><w:pPr>'+doc.slice(pos,end+11)+'</w:pPr></w:p>'+doc.slice(end+11);
  }
  const section='<w:sectPr><w:pgSz w:w="'+tw(W)+'" w:h="'+tw(H)+'" w:orient="'+(t.landscape?"landscape":"portrait")+'"/><w:pgMar w:top="'+tw(t.top)+'" w:left="'+tw(t.left)+'" w:right="'+tw(t.right)+'" w:bottom="'+tw(t.bottom)+'" w:header="300" w:footer="300" w:gutter="0"/></w:sectPr>';
  parts[name]=doc.replace("</w:body>",()=>body+section+"</w:body>");
  const relationships='<Relationships xmlns="'+pkg+'"></Relationships>';
  parts[link]=(parts[link]?read(link):relationships).replace("</Relationships>",rels+"</Relationships>");
  if(!combined)parts["_rels/.rels"]=relationships.replace("</Relationships>",rel("rDoc","officeDocument",name)+"</Relationships>");
  let types=parts[type]?read(type):'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
  for(const ext of ["jpg","png"])if(!types.includes('Extension="'+ext+'"'))types=types.replace("</Types>",'<Default Extension="'+ext+'" ContentType="image/'+(ext==="jpg"?"jpeg":"png")+'"/></Types>');
  parts[type]=types;await progress(model.items.length,model.items.length);
  return packWord({...parts,...files});
 }
 function question(title,value,choices){
  return new Promise(resolve=>{
   const dialog=document.createElement("dialog"),form=document.createElement("form");
   dialog.className="library-actions";form.method="dialog";
   const input=document.createElement(choices?"select":"input");
   if(choices)choices.forEach((s,i)=>input.add(new Option(s,String(i+1))));
   input.value=value;input.style.width="100%";input.required=true;
   const ok=document.createElement("button"),cancel=document.createElement("button");
   ok.value="save";ok.className="btn primary";ok.textContent="Применить";
   cancel.type="button";cancel.textContent="Отмена";cancel.className="btn";cancel.onclick=()=>dialog.close();
   form.append(title,input,ok,cancel);dialog.append(form);document.body.append(dialog);
   dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="save"?input.value.trim():null)};
   dialog.showModal();input.focus();
  });
 }
 async function open(d,list,links,overlay){
  const key="albums:"+d.id,store=db(),templates=await store.get("albumTemplates")||[];
  const fresh=name=>({id:uid(),name,t:defaults(),items:[]});
  const books=await store.get(key)||[fresh("Основное")];
  const dialog=document.createElement("dialog");dialog.id="album";
  dialog.innerHTML='<header></header><main><aside></aside><div id="sheets"></div><aside></aside></main><footer></footer>';
  document.body.append(dialog);dialog.showModal();
  const q=s=>dialog.querySelector(s),left=q("aside"),right=q("aside:last-child"),center=q("#sheets"),status=q("footer");
  let a=books[0],model,selected="",stage="",kind="",zoom=.73,undo=[],redo=[],busy=false,cancel=false,drag="",saving=Promise.resolve();
  const btn=(cmd,s)=>'<button class="btn small" data-g="'+cmd+'">'+esc(s)+'</button>';
  const options=(arr,val)=>arr.map((v,i)=>'<option value="'+i+'" '+(i===val?"selected":"")+'>'+esc(v)+'</option>').join("");
  const pick=(k,label,arr,i)=>'<label>'+label+'<select data-param="'+k+'">'+options(arr,i)+'</select></label>';
  const field=(k,label,v,num=false)=>'<label>'+label+'<input data-param="'+k+'" '+(num?'type="number" step="any"':'')+' value="'+esc(v)+'"></label>';
  const chosen=()=>a.items.find(x=>x.id===selected);
  function save(){
   const data=copy(books);
   saving=saving.catch(()=>{}).then(()=>store.put(key,data));
   saving.catch(e=>status.textContent="Не сохранено · "+e.message);
  }
  function update(fn){undo.push(copy(a));if(undo.length>45)undo.shift();redo=[];fn();save();renderBook()}
  const visible=()=>list.filter(p=>(!stage||p.stage===stage||stage==="Исследования"&&p.links.some(l=>/^(lab|research):/.test(l))||stage==="Картограммы"&&p.shapes.length)&&(!kind||p.view===kind));
  function add(p,map=false){
   const section=map?sections[4]:p.links.some(l=>/^(lab|research):/.test(l))?sections[3]:sections[["До","В процессе","После"].indexOf(p.stage)]||"Без указанного этапа";
   if(!a.t.sections.includes(section))a.t.sections.push(section);const item={id:uid(),photo:p.id,map,section};
   a.items.push(item);selected=item.id;
  }
  function renderBook(){
   const t=a.t,x=chosen(),y=center.scrollTop,rl=right.scrollTop,ll=left.scrollTop;
   q("header").innerHTML=btn("left","☰")+'<select data-param="book">'+options(books.map(b=>b.name),books.indexOf(a))+'</select>'+btn("new","+ Вариант")+btn("undo","↶")+btn("redo","↷")+btn("minus","−")+Math.round(zoom*100)+"%"+btn("plus","+")+btn("sync","В паспорт")+btn("docx","DOCX")+(native?btn("pdf","PDF"):"")+btn("right","Параметры")+btn("close","Закрыть");
   const stages=["","До","В процессе","После","Исследования","Картограммы"],kinds=["",...new Set(list.map(p=>p.view).filter(Boolean))];
   left.innerHTML='<h3>Структура</h3>'+t.sections.map((s,i)=>'<div>'+esc(s)+btn("up:"+i,"↑")+btn("down:"+i,"↓")+'</div>').join("")+'<h3>Фототека</h3>'+pick("stage","Этап",["Все",...stages.slice(1)],stages.indexOf(stage))+pick("kind","Съёмка",["Все",...kinds.slice(1)],kinds.indexOf(kind))+btn("order",t.original?"По порядку добавления":"По этапам")+btn("add","Добавить выборку")+'<div class="gList">'+visible().map(p=>'<div><button data-g="image:'+list.indexOf(p)+'"><img loading="lazy" src="'+esc(p.thumb)+'">'+esc(p.name)+'</button>'+(p.shapes.length?btn("map:"+list.indexOf(p),"+ Картограмма"):"")+'</div>').join("")+'</div>';
   left.scrollTop=ll;right.scrollTop=rl;model=null;
   try{model=plan(a,list,d,links)}catch(e){status.textContent=e.message}
   const item=model?.items.find(i=>i.x===x);
   const fonts=["Times New Roman","Arial","Georgia","Calibri"],qualities=["Оригинал","Печать","Компактный","Своё"];
   right.innerHTML=(x?'<h3>Иллюстрация '+(item?.n||"")+'</h3>'+btn("prev","←")+btn("next","→")+btn("remove","Исключить")+pick("section","Раздел",t.sections,t.sections.indexOf(x.section))+'<label>Подпись<textarea rows="4" data-param="manual">'+esc(x.manual??item?.auto)+'</textarea></label>'+btn("auto","Из метаданных")+field("role","Вид / деталь",x.kind)+pick("side","Сторона",["Не задана","лицевой стороны","оборотной стороны"],["","лицевой стороны","оборотной стороны"].indexOf(x.side||""))+field("scale","Подтверждённый масштаб",x.scale)+field("percent","Размер, %",x.percent||100,true)+pick("align","Выравнивание",["Слева","По центру","Справа"],["left","center","right"].indexOf(x.align||"center"))+pick("page","Макет с этого снимка",["По шаблону",...layouts],(x.layout??-1)+1)+btn("break",x.break?"Снять разрыв":"Новая страница")+btn("lock",x.lock?"Открепить":"Закрепить страницу")+btn("deletePage","Убрать страницу")+btn("ref","Ссылка в состояние")+btn("operation","Ссылка в работу"):"")+
    '<h3>Документ</h3>'+field("name","Вариант",a.name)+pick("quality","Качество",qualities,qualities.indexOf(t.quality))+(t.quality==="Своё"?field("ppi","ppi",t.ppi,true):"")+btn("combine",a.combined?"✓ Вместе с паспортом":"Отдельное приложение")+
    '<h3>Оформление</h3>'+pick("template","Шаблон",["По образцу",...templates.map(x=>x.name)],-1)+btn("template","Сохранить оформление")+btn("cover",t.cover?"✓ Титульный лист":"Без титула")+field("title","Заголовок",t.title)+pick("layout","Макет",layouts,t.layout)+(t.layout===8?field("cols","Колонки",t.cols,true)+field("rows","Строки",t.rows,true):"")+btn("landscape",t.landscape?"Альбомная A4":"Книжная A4")+pick("font","Шрифт",fonts,fonts.indexOf(t.font))+field("size","Кегль",t.size,true)+field("interval","Интервал",t.interval,true)+field("prefix","Нумерация",t.prefix)+field("pattern","Подпись",t.pattern)+'<small>{вид} {этап} {участок} {операция} {повреждение} {проба} {освещение} {направление} {дата} {фотограф} {масштаб} {автор} {название} {датировка}</small>'+field("header","Верхняя строка",t.header)+field("footer","Нижняя строка",t.footer)+["left","right","top","bottom"].map((k,i)=>field(k,["Слева","Справа","Сверху","Снизу"][i]+", мм",t[k],true)).join("");
   if(!model){center.replaceChildren();return}
   const {pages,items,W,H,line}=model;
   center.innerHTML=pages.map((page,j)=>'<section style="zoom:'+zoom+';width:'+W+'mm;height:'+H+'mm;padding:'+t.top+'mm '+t.right+'mm '+t.bottom+'mm '+t.left+'mm;font:'+t.size+'pt/'+t.interval+' '+t.font+'">'+(page.cover?'<div style="display:grid;align-content:center;height:100%;gap:3mm">'+page.cover.map(s=>'<div>'+esc(s)+'</div>').join("")+'</div>':page.title.map(esc).join("<br>")+'<div style="height:3mm"></div>'+page.rows.map(row=>'<div class="gRow">'+row.map(v=>'<figure draggable="true" data-id="'+esc(v.x.id)+'" class="'+(v.x===x?"gSelected":"")+'"><div style="text-align:'+(v.x.align||"center")+'"><div style="position:relative;display:inline-block;width:'+v.width+'mm;height:'+v.height+'mm"><img src="'+esc(v.p.thumb)+'">'+(v.x.map?'<svg viewBox="0 0 '+v.p.w+' '+v.p.h+'">'+overlay(v.p,false,"preview"+v.n)+'</svg>':"")+'</div></div><figcaption>'+v.lines.map(esc).join("<br>")+'</figcaption><small>'+v.ppi+' ppi</small></figure>').join("")+'</div>').join("")+esc(t.footer)+" "+(j+1))+'</section>').join("");
   center.scrollTop=y;
   const low=items.filter(v=>v.ppi<300);
   status.textContent=model.errors.join(" · ")||items.length+" фото · "+pages.length+" стр. · "+(low.length?"Ниже 300 ppi · "+low.length+" из "+items.length+" (№ "+low.slice(0,8).map(v=>v.n).join(", ")+(low.length>8?"…":"")+")":"Разрешение исходников от 300 ppi");
  }
  function move(x,target){
   if(!target||target===x||!x)return;
   const index=a.items.indexOf(target);
   update(()=>{a.items.splice(a.items.indexOf(x),1);x.section=target.section;a.items.splice(index,0,x)});
  }
  center.ondragstart=e=>{drag=e.target.closest("figure")?.dataset.id;e.dataTransfer.setData("text/plain",drag||"")};
  center.ondragover=e=>e.preventDefault();
  center.ondrop=e=>{e.preventDefault();const x=a.items.find(x=>x.id===drag);if(x&&!busy)move(x,a.items.find(i=>i.id===e.target.closest("figure")?.dataset.id))};
  dialog.onchange=e=>{
   const k=e.target.dataset.param,v=e.target.value,i=Number(v),x=chosen(),t=a.t;
   if(!k||busy)return;
   if(k==="book"){a=books[i];undo=[];redo=[];selected="";renderBook();return}
   if(k==="stage"||k==="kind"){const text=i?e.target.selectedOptions[0].textContent:"";if(k==="stage")stage=text;else kind=text;renderBook();return}
   update(()=>{
    if(k==="template"){a.t=copy(i?templates[i-1].t:defaults());for(const item of a.items)if(!a.t.sections.includes(item.section))a.t.sections.push(item.section)}
    else if(k==="name")a.name=v;
    else if(k==="section")x.section=t.sections[i];
    else if(k==="page"){if(i)x.layout=i-1;else delete x.layout}
    else if(k==="align")x.align=["left","center","right"][i];
    else if(k==="side")x.side=i?e.target.selectedOptions[0].textContent:"";
    else if(k==="role")x.kind=v;
    else if(["manual","scale"].includes(k))x[k]=v;
    else if(k==="percent")x.percent=Math.min(100,Math.max(20,i));
    else if(["quality","font"].includes(k))t[k]=e.target.selectedOptions[0].textContent;
    else if(k==="layout")t.layout=i;
    else if(typeof t[k]==="number"){
     const [lo,hi]=({rows:[1,5],cols:[1,5],size:[9,24],interval:[1,2],ppi:[72,600]})[k]||[5,55];
     t[k]=Math.max(lo,Math.min(hi,k==="interval"?i:Math.round(i)));
    }else t[k]=v;
   });
  };
  async function execute(cmd){
   const [k,arg]=cmd.split(":"),i=Number(arg),x=chosen(),t=a.t;
   if(k==="cancel"){cancel=true;return}
   if(busy)return;
   if(k==="close"){await saving;dialog.close();return}
   if(k==="left"||k==="right"){(k==="left"?left:right).hidden=!(k==="left"?left:right).hidden;return}
   if(k==="plus"||k==="minus"){zoom=Math.max(.3,Math.min(2,zoom+(k==="plus"?.1:-.1)));renderBook();return}
   if(k==="new"){const name=await question("Новый вариант",a.name+" · копия");if(name){a={...copy(a),id:uid(),name};books.push(a);undo=[];redo=[];save();renderBook()}return}
   if(k==="template"){const name=await question("Название оформления");if(name){templates.push({name,t:copy(t)});await store.put("albumTemplates",templates);renderBook()}return}
   if(k==="undo"||k==="redo"){
    const from=k==="undo"?undo:redo,to=k==="undo"?redo:undo;
    if(from.length){to.push(copy(a));books[books.indexOf(a)]=a=from.pop();save();renderBook()}return
   }
   if(["sync","ref","operation","docx","pdf"].includes(k)){
    if(!model||model.errors.length||!model.items.length)throw Error("Проверьте макет и наличие снимков");
    const doc=copy(d);
    if(k==="sync"||a.combined||k==="ref"||k==="operation")sync(doc,model);
    if(k==="ref"||k==="operation"){
     const f=doc.form,index=k==="ref"?-1:Number(await question("Операция","1",records(doc,"work").map((r,i)=>(i+1)+" · "+r[0].slice(0,65))))-1;
     if(k==="operation"){f.workRows=records(doc,"work");if(index<0||!f.workRows[index])return}
     if((f.albumReferences||[]).some(r=>r.index===index))throw Error("У поля уже есть ссылка");
     const targets=Object.values(conditionLabels);
     const field=index<0?targets[Number(await question("Раздел сохранности","1",targets.map(r=>r[1])))-1]?.[0]:0;
     if(field==null)return;
     const row=index<0?f:f.workRows[index],last=" ("+t.prefix+" "+model.items.find(v=>v.x===x).n+")";
     row[field]=(row[field]||"")+last;(f.albumReferences??=[]).push({index,field,book:a.id,id:x.id,last});
    }
    if(!["docx","pdf"].includes(k)){d.form=doc.form;persist();await saveQueue;if(saveFault)throw Error("Паспорт не сохранён");status.textContent="Перечень сохранён в паспорте";return}
    busy=true;cancel=false;
    try{
     const bytes=await build(model,doc,overlay,a.combined,async(n,total)=>{
      status.innerHTML="Подготовка "+n+" / "+total+btn("cancel","Отменить");await new Promise(r=>setTimeout(r,5));if(cancel)throw Error("Экспорт отменён");
     });
     const pdf=k==="pdf",binary=encodedWord(bytes);
     status.textContent="Сохранение…";
     const text=pdf?await call("wordPDF",{text:binary,preview:false,album:true}):binary;
     await call("export",{text,filename:"Фотофиксация — "+a.name.replace(/[\\/:*?"<>|]/g,"-")+"."+k,binary:pdf,docx:!pdf});
     renderBook();
    }finally{busy=false}
    return
   }
   if(k==="order"&&a.items.length&&!confirm("Перестроить порядок и нумерацию иллюстраций?"))return;
   update(()=>{
    if(k==="order")t.original=!t.original;
    if(k==="add")for(const p of visible()){if(!a.items.some(v=>!!v.map===(stage==="Картограммы")&&v.photo===p.id))add(p,stage==="Картограммы")}
    if(k==="image"||k==="map")add(list[i],k==="map"||stage==="Картограммы");
    if(k==="remove")a.items.splice(a.items.indexOf(x),1);
    if(k==="auto")delete x.manual;
    if(k==="break")x.break=!x.break;
    if(k==="combine")a.combined=!a.combined;
    if(k==="cover"||k==="landscape")t[k]=!t[k];
    if(k==="up"||k==="down"){const j=i+(k==="up"?-1:1);if(t.sections[j])[t.sections[i],t.sections[j]]=[t.sections[j],t.sections[i]]}
    if(k==="deletePage"||k==="lock"){
     const page=model.pages.find(p=>p.rows.flat().some(v=>v.x===x)),group=page.rows.flat().map(v=>v.x);
     if(k==="deletePage")a.items=a.items.filter(v=>!group.includes(v));
     else{
      const head=group[0];selected=head.id;
      if(head.lock){delete head.lock;delete head.lockCount;delete head.layout;delete head.break}
      else{head.lock=true;head.lockCount=group.length;head.break=true;head.layout=page.mode;const next=model.items[group.length+model.items.findIndex(v=>v.x===head)];if(next)next.x.break=true}
     }
    }
   });
  }
  dialog.onclick=e=>{
   const el=e.target.closest("figure"),cmd=e.target.closest("[data-g]")?.dataset.g;
   if(el&&!busy){selected=el.dataset.id;renderBook();right.hidden=false;right.scrollTop=0;return}
   if(!cmd)return;
   if(cmd==="prev"||cmd==="next"){const x=chosen();if(!busy)move(x,a.items[a.items.indexOf(x)+(cmd==="prev"?-1:1)]);return}
   execute(cmd).catch(e=>status.textContent=e.message);
  };
  dialog.oncancel=e=>{e.preventDefault();execute(busy?"cancel":"close").catch(e=>status.textContent=e.message)};
  dialog.onclose=()=>dialog.remove();
  renderBook();
 }
 return {open,build,plan,defaults,sync,caption};
})();
