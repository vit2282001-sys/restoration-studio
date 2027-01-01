"use strict";
// Use native focus containment. Protect edits on cancel without intercepting successful submissions.
(()=>{
 const dirty=new WeakSet();
 const track=e=>{
  const d=e.target.closest("dialog");
  if(d&&e.target.matches("textarea,input:not([type=search]),[contenteditable=true],select")&&(d.id==="modal"||d.id==="reader"&&e.target.matches("textarea,[contenteditable=true]")))dirty.add(d);
 };
 document.addEventListener("input",track,true);document.addEventListener("change",track,true);
 function mayClose(d){return !dirty.has(d)||confirm("Закрыть окно и отменить несохранённые изменения?")}
 document.addEventListener("cancel",e=>{if(e.target.matches("dialog")&&!mayClose(e.target))e.preventDefault()},true);
 document.addEventListener("click",e=>{
  const b=e.target.closest("#cancelModal,#dismiss,[data-action=closeLog]");if(!b)return;
  if(!mayClose(b.closest("dialog"))){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 document.addEventListener("beforetoggle",e=>{
  if(e.newState==="open")dirty.delete(e.target);
 },true);
 document.addEventListener("close",e=>{if(!e.target.open)dirty.delete(e.target)},true);
})();
