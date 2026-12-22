"use strict";
global.window=global;
for(const name of ["evidence","open-pdf-catalog"])require("../Resources/"+name+".js");
const E=StudioEvidence,books=STUDIO_OPEN_PDF_CATALOG;
const tests=[];
const add=(terms,templates)=>terms.forEach(term=>templates.forEach(([status,s,level])=>tests.push({term,status,text:s.replace("@",term.toLowerCase()),level})));
add(["Киноварь","Азурит","Малахит","Ультрамарин","Охра","Берлинская лазурь","Лазурит","Смальта","Сажа","Индиго"],[
 ["результат","В зёрнах пробы № 16 идентифицирован пигмент @.",1],
 ["отрицание","В двух пробах пигмент @ не найден.",1],
 ["предположение","В подмалёвке, вероятно, присутствует @.",2],
 ["литература","Пигмент @ описан в литературе о копиях.",1],
 ["план","Предстоит установить, использовался ли пигмент @.",2],
 ["результат","Связующее не выявлено, но обнаружен пигмент @.",3],
 ["отрицание","Первый анализ дал сигнал, однако @ не обнаружена.",3],
 ["предположение","Допускается, что это @.",2]
]);
add(["Укрепление","Дублирование","Тонирование","Восполнение","Удаление лака"],[
 ["план","На следующий этап запланировано @.",1],
 ["выполнено по тексту","После проб мастер завершил @.",2],
 ["отрицание","В данном сезоне @ не проводилось.",1],
 ["выполнено по тексту","Предлагалась промывка, однако выполнено только @.",3]
]);
for(const text of ["Лист каталога утрачен","Полотно с изображением лазурного берега","Киноварный оттенок стен","Охристый тон","Индиговый фон","Ультрамариновое небо","Черный цвет рамки","Красная этикетка","Зелёные блики","Голубая полоса"])tests.push({text,level:3});
const score={};
function mark(key,truth,actual){
 const x=score[key]||= {tp:0,fp:0,fn:0};
 if(truth&&actual)x.tp++;else if(truth)x.fn++;else if(actual)x.fp++;
}
const misses=[];
for(const c of tests){
 const entities=E.extract(c.text),e=entities.find(x=>x.label===c.term);
 const pigment=entities.filter(x=>x.kind==="pigment");
 if(!c.term||tests.indexOf(c)<80){
  mark("пигмент",!!c.term,!!e);
  for(const x of pigment)if(x.label!==c.term)mark("пигмент",false,true)
 }
 for(const s of ["план","отрицание","результат","литература","предположение","выполнено по тексту"])mark(s,c.status===s,e?.status===s);
 if(c.term?e?.status!==c.status:pigment.length)misses.push([c.text,c.term,c.status,e?.status])
}
for(const v of Object.values(score)){
 const {tp,fp,fn}=v;
 v.precision=tp/(tp+fp);v.recall=tp/(tp+fn);v.F1=2*tp/(2*tp+fp+fn)
}
let total=0,top5=0,top1=0,exact=0,quoted=0,found=0;
const old=new Set(require("../Tests/scientific-cases.json").map(x=>x.id));
for(const p of books.filter(x=>!old.has(x.id))){
 for(const page of p.textPages.slice(1,5)){
  total++;
  const q=page.text.slice(0,420);
  const h=E.review(q,books).findings.find(x=>x.hit);
  if(!h)continue;
  found++;
  if([h.hit.record,...h.alternatives].includes(p))top5++;
  if(h.hit.record===p){top1++;if(h.hit.page===page.page)exact++}
  if(h.hit.record.textPages.some(r=>r.page===h.hit.page&&r.text.includes(h.hit.quote)))quoted++;
 }
}
console.log(JSON.stringify({n:tests.length,errors:misses.length,score,total,found,top5,top1,exact,quoted,misses},null,2));
