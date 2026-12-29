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
  const headings=[
   [/изменени.*программ|отклонени.*программ/i,"deviation","Изменения"],
   [/программ.*(?:проведен|реставрац|мероприяти)|план работ/i,"plan","Программа"],
   [/^подрамник\s*[:.]|при поступлении в реставрац|состояни.*при поступлен|сохранност.*до реставрац/i,"condition","Сохранность"],
   [/описани[ея] (?:изображения|памятника|произведения)/i,"image","Описание"],
   [/результат.*(?:работ|реставрац)|описание изменени/i,"after","Результат"],
   [/заключение.*совет|выписка из протокола/i,"decision","Заключение"],
   [/рекомендац.*хранен/i,"storage","Хранение"],[/приложени.*паспорт/i,"appendix","Приложения"]
  ];
  for(const node of body.children){
   n++;
   if(node.localName!=="tbl"){
    const v=text(node);
    const heading=v.length<200&&headings.find(([r])=>r.test(v));
    if(heading)[,key,section]=heading;
    add(key,"Абзац · "+n,v);continue;
   }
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
     const header=kind!=="table"&&(!i||!j||i===1&&cells.every(c=>!c||/^[\d .№)]+$/.test(c)));
     add(header?"header":j===0&&kind==="table"?"table":k,"Таблица "+table+" · строка "+(i+1)+" · столбец "+(j+1),v,{table,row:i,col});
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
    const rows=tips.map((t,i)=>'<details class="review-item"><summary>'+esc(t.field.label)+" · "+esc(t.reason)+'</summary><blockquote>'+esc(t.quote)+'</blockquote><p>'+esc(t.basis||t.kind||t.field.section)+'</p><p>'+esc(t.advice||t.replacement||"Сверьте с оригиналом.")+'</p>'+ (t.source?'<button type="button" class="btn small" data-ref="'+i+'">'+esc(t.source.title)+'</button>':"")+'</details>').join("");
    modal("Проверка копии DOCX","Таблиц · "+tables.length+" · Фрагментов · "+fields.length+" · Замечаний · "+tips.length,rows,()=>{});
    $("#modalForm button[type=submit]").textContent="Закрыть";
    for(const b of document.querySelectorAll("#modalBody [data-ref]"))b.onclick=()=>{const r=tips[+b.dataset.ref].source;PassportSpace.reference(r.section,r.id,r.page)};
   }catch(e){toast(e.message)}
  };
  input.click();
 }
 return {parse,open};
})();
