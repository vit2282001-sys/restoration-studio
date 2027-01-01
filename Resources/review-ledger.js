"use strict";
// Review events, source links and laboratory records have separate lifecycles.
// The first two live on the document so both project and full backups preserve them.
window.ReviewLedger=(()=>{
 const now=()=>new Date().toISOString();
 function legacy(r){
  if(r.publicationKey||r.contextRef)return "source";
  if(!/^(Принять|Отклонить|Изменить) · .+/.test(r.title||""))return "";
  return r.id&&r.time&&["source","fragment","limits","status"].every(k=>typeof r[k]==="string"&&r[k].trim())&&
   !r.attachment&&!r.instrument&&!r.location?"decision":"uncertain";
 }
 const kind=(doc,r)=>doc.labRoles?.find(x=>x.id===r.id&&x.time===r.time)?.role||legacy(r);
 function classify(doc,r,role){
  if(!r.id||!["decision","lab",""].includes(role))return;
  const roles=(doc.labRoles||[]).filter(x=>x.id!==r.id||x.time!==r.time);
  if(role)roles.push({id:r.id,time:r.time,role});
  doc.labRoles=roles;
  audit(doc,(role==="lab"?"Оставлено в исследованиях":role?"Отнесено к решениям":"Отмена классификации")+" · "+r.title);persist();
 }
 function research(doc,rows){
  return (rows||[]).filter(r=>["","lab","uncertain"].includes(kind(doc,r)));
 }
 function reference(doc,data){
  const key=JSON.stringify([data.source,data.publicationKey,data.page,data.publicationLocation,data.quote,data.publicationTarget,data.contextRef,data.fragment]);
  const rows=doc.readingLinks||=[];
  if(rows.some(x=>x.key===key&&x.comment===data.comment))return false;
  rows.push({...data,key,id:uid(),time:now()});persist();return true;
 }
 function event(doc,entry,status,comment=""){
  const log=doc.reviewLog||=[],prior=log.find(x=>x.key===entry.key);
  if(prior?.status===status&&prior.comment===comment)return prior;
  const row={...entry,status,comment,id:uid(),time:now()};
  log.unshift(row);persist();return row;
 }
 function citationEntry(doc,entry,hit,version,location){
  const source=hit?StudioEvidence.citation(hit.record):"",page=hit?.page,quote=hit?.quote||"";
  const key=JSON.stringify([doc.id,location,entry.start,entry.end,entry.label,entry.fragment,source,page,quote,version,hit?.record?.sha256,hit?.record?.edition,entry.status,entry.layer]);
  return {key,scope:"literature",location,version,label:entry.label,fragment:entry.fragment,start:entry.start,source,page,quote};
 }
 function bibliography(doc,entry,hit,version,choice,comment,location=""){
  return event(doc,citationEntry(doc,entry,hit,version,location),choice,comment);
 }
 function validate(doc){
  for(const name of ["readingLinks","reviewLog","labRoles"]){
   const list=doc[name];if(list===undefined)continue;
   if(!Array.isArray(list)||list.some(x=>!x||typeof x.id!=="string"||(name==="labRoles"?!["decision","lab"].includes(x.role):typeof x.key!=="string")))throw Error("Некорректная запись журнала "+name);
  }
 }
 function show(doc,list,rows){
  const groups=new Map(),add=(label,title,body)=>{
   if(!groups.has(label)){
    const box=document.createElement("details"),head=document.createElement("summary");
    box.append(head);list.append(box);groups.set(label,box);
   }
   const box=groups.get(label),p=document.createElement("p");
   p.textContent=[title,body].filter(Boolean).join(" · ");box.append(p);
   box.firstChild.textContent=label+" · "+(box.children.length-1);return p;
  };
  const button=(p,label,fn)=>{const b=document.createElement("button");b.type="button";b.className="btn small";b.textContent=label;b.onclick=fn;p.append(b)};
  for(const row of rows){
   const code=legacy(row);if(!code||code==="source")continue;
   const manual=(doc.labRoles||[]).some(x=>x.id===row.id&&x.time===row.time);
   const p=add(manual?"Классификация пользователя":code==="decision"?"Прежние решения · совпадает структура записи":"Нужна сверка · неоднозначные записи",row.title,[row.time,row.fragment,row.comment,row.source,row.page,row.quote,row.limits].filter(Boolean).join(" · "));
   if(!row.id)continue;
   const change=role=>{classify(doc,row,role);render()};
   if(manual)button(p,"Отменить",()=>change(""));
   else{
    button(p,"Отнести к решениям",()=>change("decision"));
    button(p,"Оставить исследованием",()=>change("lab"));
   }
  }
  for(const r of doc.reviewLog||[])add("Журнал рецензирования",r.label,[r.time,r.status,r.comment,r.fragment,r.basis,r.source,r.page&&"стр. "+r.page].filter(Boolean).join(" · "));
  for(const r of [...(doc.readingLinks||[]),...rows.filter(x=>legacy(x)==="source")]){
   const p=add("Подборка источников",r.title,[r.source,r.page&&"стр. "+r.page,r.publicationTarget?.label,r.comment,r.quote].filter(Boolean).join(" · "));
   if(r.contextRef)p.append(PassportSpace.openSaved(r.contextRef));
   if(r.publicationKey)button(p,"К публикации",async()=>{
    await StudioResearchStore.put("desk",{...await StudioResearchStore.get("desk"),path:[],filter:"",returnKey:r.publicationKey});nav("library");
   });
   if(r.articleID)button(p,"Открыть источник",()=>PassportSpace.reference("library",r.articleID,r.page));
  }
 }
 return {citationEntry,legacy,kind,classify,research,reference,event,bibliography,validate,show};
})();
