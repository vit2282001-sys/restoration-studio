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
for(const text of ["Нет оснований считать, что расчистка выполнена.","Не установлено, была ли выполнена расчистка.","От укрепления не отказались."]){
 assert.equal(StudioEvidence.extract(text)[0].status,"требует проверки",text)
}
for(const [text,expected] of [
 ["Расчистка выполнена, а от тонирования отказались.",["выполнено по тексту","отрицание"]],
 ["Охра обнаружена, но киноварь не выявлена.",["результат","отрицание"]]
])assert.deepEqual(StudioEvidence.extract(text).map(x=>x.status),expected);
