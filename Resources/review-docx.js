"use strict";
// Read-only view. Keep the table coordinates even when the heading is unknown.
window.StudioWordReview=(()=>{
 function parse(doc,ns){
  const body=doc.getElementsByTagNameNS(ns,"body")[0];
  if(!body)throw Error("Основная часть Word не найдена.");
  const text=node=>Array.from(node.getElementsByTagNameNS(ns,"*"),n=>n.localName==="t"?n.textContent:["br","cr","tab"].includes(n.localName)?" ":"").join("").trim();
  const children=(n,k)=>Array.from(n.children).filter(x=>x.localName===k);
  const fields=[],tables=[];
  let key="notes",section="Сведения",n=0,length=0;
  function add(k,label,v,extra={}){
   if(!v)return;
   length+=v.length;
   if(length>1000000||fields.length>15000)throw Error("Документ превышает объём построчной проверки.");
   fields.push({key:k,section,label,text:v,...extra});
  }
  // Match semantic titles first. Section numbers differ between institutions.
  const headings=[
   [/^(?:(?:вид|тип|характер) памятника|типологическая принадлежность)/,"kind","Вид памятника"],
   [/^(?:каталожн|уч[её]тн|паспортн|основные сведения|место (?:постоянного )?хранения)/,"notes","Учётные сведения"],
   [/^(?:основани|причин).*(?:реставрац|передач)/,"basis","Основания"],
   [/^(?:сведения об истории|истори|бытование)/,"history","История"],
   [/^описание (?:изображения|памятника|произведения)/,"image","Описание"],
   [/^(?:состояние.*при поступлен|описание состояния сохранности$|сохранност.*до реставрац|.*при поступлении в реставрац)/,"condition","Сохранность"],
   [/^(?:лабораторные исследования|исследования|результаты исследований)/,"research","Исследования"],
   [/^(?:изменени.*программ|отклонени.*программ)/,"deviation","Изменения"],
   [/^(?:программ[аы] (?:проведен|реставрац|мероприяти|работ)|план работ)/,"plan","Программа"],
   [/^обосновани[ея](?: программ| выбора)?/,"rationale","Обоснование"],
   [/^(?:проведение реставрационных мероприятий|ход работ|выполненные операции)/,"work","Ход работ"],
   [/^(?:иллюстративный материал|фотофиксация)/,"photos","Иллюстрации"],
   [/^(?:результат.*(?:работ|мероприяти|реставрац)|описание изменени)/,"after","Результат"],
   [/^(?:заключение(?:.*совет|$)|выводы$|выписка из протокола)/,"decision","Заключение"],
   [/^рекомендац.*хранен/,"storage","Хранение"],
   [/^(?:приложени[яе]|перечень приложений)/,"appendix","Приложения"],
   [/^наблюдени.*состояни/,"observations","Последующие наблюдения"]
  ];
  const service=v=>/^(?:искусства\s+археологич\.?\s*$|место печати|укажите|указать|привести сведения|описать |заполняет|заполнить|подчеркнуть|нужное подчеркнуть|инструкция)[\s\S]*$|^(?:ф\.\s*и\.\s*о\.|подпись исполнителя|_{3,}|\(.*(?:указать|заполняется|перечислить).*\)$)/iu.test(v);
  function paragraph(node){
   const value=text(node);if(!value)return;
   const title=value.split(":")[0].trim();
   const normalized=title.replace(/^\s*\d{1,2}(?:[.)]\s*|\s+)/,"").replace(/\s+/g," ").toLowerCase();
   const style=node.getElementsByTagNameNS(ns,"pStyle")[0]?.getAttributeNS(ns,"val")||"";
   const styled=/heading|заголов/i.test(style)||node.getElementsByTagNameNS(ns,"outlineLvl").length;
   const assertion=/\s(?:был[аои]?|составля[ею]т|содержит|предусматривает|обнаружен[аоы]?|выполнен[аоы]?|подтвержда[ею]т|выявлен[аоы]?|показал[аио]?)\s/i.test(title);
   const match=!assertion&&title.length<200&&headings.find(([r])=>r.test(normalized));
   const label="Абзац · "+n;
   if(match||styled){
    if(match)[,key,section]=match;
    add("header",label,title,{role:"heading"});
    const rest=value.slice(value.indexOf(":")+1).trim();
    if(value.includes(":")&&rest)add(key,label,rest,{role:service(rest)?"instruction":"content"});
    return;
   }
   if(/^подрамник\s*[:.]/i.test(value)){key="condition";section="Сохранность"}
   add(key,label,value,{role:service(value)?"instruction":"content"});
  }
  for(const node of body.children){
   n++;
   if(node.localName!=="tbl"){
    paragraph(node);continue;
   }
   const tr=children(node,"tr");
   const rows=children(node,"tr").map(r=>children(r,"tc").map(c=>Array.from(c.getElementsByTagNameNS(ns,"p")).map(text).join("\n").trim()));
   const head=rows[0]?.join(" ")||"";
   const kind=/вид\s*исследован|результат.*исследован/i.test(head)?"research":/описание\s*операци|описание\s*процесс/i.test(head)?"work":/иллюстратив|наименование.*с[ъь][её]м/i.test(head)?"photos":"table";
   const table=tables.length+1;
   tables.push({table,kind,rows:rows.length,cells:rows.reduce((s,r)=>s+r.length,0)});
   const prior=section;
   if(kind!=="table")section=({work:"Ход работ",photos:"Иллюстрации",research:"Исследования"})[kind];
   rows.forEach((cells,i)=>{
    const label=cells[0]||"";
    const k=/^размер/i.test(label)?"size":/^материал/i.test(label)?"materials":kind;
    cells.forEach((v,j)=>{
     if(!v)return;
     const col=kind==="work"&&cells.length===5?[null,0,2,1,4][j]:j-1;
     const header=tr[i].getElementsByTagNameNS(ns,"tblHeader").length>0||kind!=="table"&&(!i||!j&&/^[№\d .)]+$/.test(v)||i===1&&cells.every(c=>!c||/^[\d .№)]+$/.test(c)));
     const caption=j===0&&kind==="table"&&/^(?:наименован|техник|материал|размер|основа|автор|датировк|место хранен|организаци|инвентарн|год создан)/i.test(v);
     const role=header?"tableHeader":caption?"label":service(v)?"instruction":"content";
     add(header?"header":j===0&&kind==="table"?"table":kind==="table"&&k==="table"&&["plan","rationale","deviation","decision","after","research"].includes(key)?key:k,"Таблица "+table+" · строка "+(i+1)+" · столбец "+(j+1),v,{table,row:i,col,role});
    });
   });
   section=prior;
   if(kind==="photos"){key="after";section="Результат"}
  }
  return {fields,tables,length};
 }
 async function open(){
  const input=document.createElement("input");input.type="file";input.accept=".docx";
  input.onchange=async()=>{
   try{
    const file=input.files[0];if(!file)return;
    const {fields,tables}=await readDocx(file,true);
    const {tips}=editorialReview(fields,{},{});
    const rows=ReviewGroups.html(tips,(t,i)=>'<details class="review-item"><summary>'+esc(t.field.label)+" · "+esc(t.reason)+'</summary><blockquote>'+esc(t.quote)+'</blockquote><p>'+esc(t.basis||t.kind||t.field.section)+'</p><p>'+esc(t.advice||t.replacement||"Сверьте с оригиналом.")+'</p>'+ (t.source?'<button type="button" class="btn small" data-ref="'+i+'">'+esc(t.source.title)+'</button>':"")+'</details>').join("");
    modal("Проверка копии DOCX","Таблиц · "+tables.length+" · Фрагментов · "+fields.length+" · Замечаний · "+tips.length,ReviewGroups.filters(tips)+rows.join(""),()=>{});
    ReviewGroups.bind($("#modalBody"));
    $("#modalForm button[type=submit]").textContent="Закрыть";
    for(const b of document.querySelectorAll("#modalBody [data-ref]"))b.onclick=()=>{const r=tips[+b.dataset.ref].source;PassportSpace.reference(r.section,r.id,r.page)};
   }catch(e){toast(e.message)}
  };
  input.click();
 }
 return {parse,open};
})();
