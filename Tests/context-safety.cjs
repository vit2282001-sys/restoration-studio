global.window=global;
require("../Resources/evidence.js");
const assert=require("node:assert/strict");
for(const [text,status] of [
 ["От расчистки отказались после проб.","отрицание"],
 ["Тонирование отменено.","отрицание"],
 ["Согласно предварительной оценке это азурит.","предположение"],
 ["Киноварь не обнаружена.","отрицание"]
]){
 const hits=StudioEvidence.extract(text);
 assert(hits.some(x=>x.status===status),text);
 assert(!hits.some(x=>x.status==="выполнено по тексту"||x.status==="результат"),text)
}
