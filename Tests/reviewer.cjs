"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
global.window=global;global.snowballFactory=require("../Resources/snowball-ru.js");
for(const module of ["materials-reference","research-methods","treatments","reading","protocols","open-pdf-catalog","review-materials","reviewer"])require("../Resources/"+module+".js");
const R=StudioReview;
for(const [text,status] of [
 ["Не обнаружено белил.","отрицание"],["Нет сведений о подрамнике.","нет сведений"],["Присутствие белил возможно.","диагностическая гипотеза"],
 ["Вероятно, утрата.","предположение"],["При осмотре видны складки.","наблюдение"],["В статье описана пропитка.","цитирование"],
 ["Решено не удалять лак.","отказ"],["Проведено укрепление.","выполнено"],["Утверждено укрепление.","утверждено"],
 ["Предложено укрепление.","предложено"],["Вместо расчистки согласовали наблюдение.","изменение программы"],["При прежней реставрации выполнено дублирование.","прежняя реставрация"],
 ["Установлен размер.","утверждение"],["В пробе выявлен свинец.","результат исследования"],["Белила.","упоминание"]
])assert.equal(R.mode(text),status,text);
function run(form,year,ctx){
 const fields=[];
 for(const [key,val] of Object.entries(form)){
  if(typeof val==="string")fields.push({key,label:key,text:val});
  else val.forEach((v,row)=>v.forEach((text,col)=>fields.push({key,label:key,text,row,col})));
 }
 return R.analyze(fields,{year},ctx).tips;
}
assert.equal(run({research:[["РФА","Идентифицирован пигмент."] ]})[0].source.page,7);
assert.equal(run({paint:"В авторском слое установлены титановые белила."},"1830")[0].source.page,38);
assert.equal(run({paint:"В авторском слое обнаружен церулеум."},"1780")[0].source.page,37);
assert.equal(run({paint:"Титановые белила (ZnO)."})[0].code,"formula");
assert.equal(run({work:[["Выполнено по методике Стыковое соединение прорыва на ПВБ","","","ПВБ 7 %"]]})[0].code,"protocol");
assert.equal(run({work:[["Проведено тонирование."]],plan:"Укрепление",deviation:"Утверждено тонирование."}).length,0);
assert.deepEqual(R.statements({text:"Киноварь не выявлена, но обнаружен свинец."}).map(x=>x.status),["отрицание","утверждение"]);
if(!process.argv[2])process.exit(0);
const checks=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
let results=[],stats={};
for(const [group,code,expected,form,year,context] of checks){
 const tips=run(form,year,context),hit=tips.find(t=>t.code===code),actual=!!hit;
 const score=actual?expected?"TP":"FP":expected?"FN":"TN";
 const counts=stats[group]??={TP:0,FP:0,FN:0,TN:0};counts[score]++;
 results.push({group,code,expected,form,year,context,score,reasons:tips.map(x=>x.reason),source:hit?.source});
}
console.log(JSON.stringify({stats,results},null,2));
