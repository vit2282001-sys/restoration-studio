"use strict";
(()=>{
const phrases=[
 "на лицевой стороне","на оборотной стороне","в левом верхнем углу","в правом верхнем углу","в левом нижнем углу","в правом нижнем углу","в центральной части композиции","в нижней части изображения","вдоль верхней кромки","вдоль нижней кромки","вдоль левой кромки","вдоль правой кромки","по периметру холста","в местах крепления холста к подрамнику","в местах пересечения нитей основы и утка","в пределах утрат красочного слоя","в пределах авторской живописи","в области прорыва холста","в зоне утраты грунта","на границе красочного слоя и грунта","на границе грунта и основы","состояние сохранности","сохранность авторского красочного слоя","ослабление связи красочного слоя с грунтом","ослабление связи грунта с основой","ослабление натяжения холста","следы предшествующих реставрационных вмешательств","следы предыдущей натяжки","сетка мелкоячеистого кракелюра","выступающие свободные концы нитей холста","локальные утраты красочного слоя","поверхностные загрязнения","деформация холста","гвоздевые отверстия","выходы грунта на кромки","направление нитей основы","характер переплетения нитей","толщина лаковой плёнки","характер люминесценции","при осмотре в рассеянном свете","при осмотре в скользящем свете","при исследовании в ультрафиолетовом излучении","при исследовании в отражённых инфракрасных лучах","по результатам визуального обследования","на основании результатов проб","для уточнения характера повреждения","для определения границ поздних записей","в соответствии с утверждённой программой","согласно решению реставрационного совета","предлагается провести","планируется выполнить","результаты предварительных проб","причины изменения программы","предреставрационное исследование","описание реставрационных мероприятий","укрепление красочного слоя и грунта","устранение деформаций холста","удаление поверхностных загрязнений","восполнение утрат грунта","подведение реставрационного грунта","тонирование в пределах утрат","состояние после реставрации","рекомендации по хранению и экспонированию","на момент осмотра","при сравнении с фотографией","см. картограмму повреждений","при боковом освещении","on the reverse of the canvas","in the upper left corner","in the lower right corner","in raking light","along the tacking margins","losses in the paint layer","condition before treatment","proposed treatment","previous interventions","examination under ultraviolet light",
 ...lexicon.flatMap(([t,en,a])=>[t,en,...a.split("|")])
];
const norm=s=>s.toLowerCase().replace(/ё/g,"е");
const defaults=[...new Set(phrases.map(p=>p.toLowerCase()))];
let active,options=[],cursor=0,start,end,prior;
const box=document.createElement("div");
box.id="completions";box.setAttribute("role","listbox");box.hidden=true;
const hide=()=>{box.hidden=true;active=null};
function draw(){
 box.replaceChildren();
 options.forEach((v,i)=>{
  const item=document.createElement("button");item.type="button";item.tabIndex=-1;
  item.setAttribute("role","option");item.setAttribute("aria-selected",String(i===cursor));
  item.textContent=v;item.onmousedown=e=>e.preventDefault();item.onclick=()=>accept(i);
  box.append(item);
 });
}
function accept(i){
 const t=active,v=options[i];
 if(!t||!t.isConnected||t.value!==prior||t.selectionStart!==end||t.selectionEnd!==end||t.readOnly||t.disabled)return hide();
 hide();t.focus();t.setSelectionRange(start,end);
 if(!document.execCommand?.("insertText",false,v)){
  t.setRangeText(v,start,end,"end");t.dispatchEvent(new Event("input",{bubbles:true}));
 }
 hide();
}
function suggest(e){
 const t=e.target;hide();
 if(e.isComposing||e.inputType?.startsWith("delete")||state.completionOff||!t.matches('#edText,textarea[data-form],textarea[data-grid]:not([data-grid="work"][data-col="1"]),#fld_condition,#fld_evidence,#fld_action,#fld_resolution')||t.readOnly||t.selectionStart!==t.selectionEnd)return;
 end=t.selectionStart;prior=t.value;
 if(/[а-яёa-z]/i.test(prior[end]||""))return;
 const before=prior.slice(Math.max(0,end-120),end);
 const dict=[...new Set([...edTerms().map(x=>x.to.trim()).filter(x=>x&&x.length<=180&&!x.includes("\n")), ...defaults])];
 for(const m of before.matchAll(/(?:^|[^а-яёa-z0-9-])(?=[а-яёa-z])/giu)){
  const input=before.slice(m.index+m[0].length);
  if(input.trim().length<3)continue;
  const prefix=norm(input);
  options=dict.filter(v=>v.length>input.length&&norm(v).startsWith(prefix)&&(t.maxLength<0||prior.length+v.length-input.length<=t.maxLength)).slice(0,4)
   .map(v=>/^[А-ЯЁA-Z]/.test(input)?v[0].toUpperCase()+v.slice(1):v);
  if(!options.length&&window.StudioSearch&&input.length>=4){
   options=window.StudioSearch.suggest(input,dict,4).filter(v=>norm(v)!==prefix).slice(0,4);
  }
  if(options.length){start=end-input.length;break}
 }
 if(!options.length||!options.some(v=>norm(v).startsWith(norm(prior.slice(start,end)))&&end-start>=3))return;
 active=t;cursor=0;
 (t.closest("dialog")||document.body).append(box);draw();box.hidden=false;
 position();
}
function position(){
 if(!active)return;
 const rect=active.getBoundingClientRect();
 if(rect.bottom<0||rect.top>innerHeight)return hide();
 box.style.width=Math.min(innerWidth-24,Math.max(300,Math.min(530,rect.width)))+"px";
 box.style.left=Math.max(8,Math.min(innerWidth-box.offsetWidth-12,rect.left))+"px";
 box.style.top=Math.max(8,rect.bottom+box.offsetHeight+12<innerHeight?rect.bottom+4:rect.top-box.offsetHeight-4)+"px";
}
document.addEventListener("input",e=>{options=[];suggest(e)});
document.addEventListener("keydown",e=>{
 if(!active||active!==e.target||e.isComposing)return;
 if(e.key==="Escape"){e.preventDefault();hide();return}
 if(e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return hide();
 if(e.key==="Tab"){e.preventDefault();accept(cursor)}
 else if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();cursor=(cursor+(e.key==="ArrowUp"?-1:1)+options.length)%options.length;draw()}
 else hide();
},true);
document.addEventListener("pointerdown",e=>{if(!box.contains(e.target))hide()},true);
document.addEventListener("focusout",e=>{if(active===e.target)hide()});
document.addEventListener("scroll",e=>{if(e.target!==box)position()},true);
window.addEventListener("resize",hide);
document.addEventListener("change",e=>{if(e.target.id==="completionToggle"){state.completionOff=!e.target.checked;hide();persist()}});
})();
