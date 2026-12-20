const assert=require("node:assert/strict");
require("../Resources/search-core.js");
const S=global.StudioSearch;
assert.ok(S.score("кракелюр",{title:"Кракелюр",meta:"трещины"} )>0);
assert.ok(S.score("кракелюр",{title:"Трещины красочного слоя",meta:"сетчатое растрескивание"} )>0);
assert.ok(S.score("lining",{title:"Canvas lining",meta:"дублирование холста"} )>0);
assert.equal(S.score("азурит",{title:"Желатин",meta:"клей"}),0);
assert.ok(S.score("Paraloid B72",{title:"Paraloid B-72",meta:"акриловая смола"})>
          S.score("Paraloid B72",{title:"Paraloid B-66",meta:"акриловая смола"}));
assert.ok(S.score("дублированее",{title:"Дублирование холста",meta:"lining"})>0);
assert.ok(S.score("дублирвоание",{title:"Дублирование холста",meta:"mist-lining"})>0);
assert.ok(S.score("руддщ",{title:"hello",meta:"greeting"})>0);
assert.ok(S.suggest("дублирвоание",["Дублирование холста","Кракелюр"]).includes("Дублирование холста"));
console.log("Search core tests passed (typos, layout variants and suggestions)");
