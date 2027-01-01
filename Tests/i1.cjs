const assert=require("node:assert/strict");
global.window=global;
require("../Resources/reviewer.js");
const r=StudioReview;
for(const [plan,extra,want] of [
 ["Дублирование кромок","Картина дублирована на новый холст","дублирование"],
 ["Укрепление кромок","Укрепление красочного слоя","укрепление"],
 ["Расчистка","Удаление лака","удаление покрытия"],
 ["Удаление лака","Тонирование утрат","тонирование"],
 ["Очистка","Восполнение грунта","восполнение грунта"]
]){
 for(const sep of [". ",".\n","; ",", "," и "]){
  const work="Выполнено "+plan.toLowerCase()+sep+extra+".";
  assert.deepEqual(r.differences(plan,"",work),[want],work);
  assert.deepEqual(r.differences(plan,extra,work),[],work);
 }
 assert.deepEqual(r.differences(plan,"",plan),[]);
}
console.log("25 mixed actions, 25 agreed changes and 5 controls");
