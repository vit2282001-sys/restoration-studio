"use strict";
(()=>{
 const categories=[
  {id:"pigments",ru:"Пигменты",en:"Pigments",className:"pigments"},
  {id:"grounds",ru:"Грунты и наполнители",en:"Grounds and fillers",className:"grounds"},
  {id:"binders",ru:"Связующие",en:"Binders",className:"binders"},
  {id:"supports",ru:"Волокна и основы",en:"Fibres and supports",className:"supports"},
  {id:"wood",ru:"Древесина",en:"Wood",className:"wood"},
  {id:"adhesives",ru:"Клеи",en:"Adhesives",className:"adhesives"},
  {id:"varnishes",ru:"Лаки и смолы",en:"Varnishes and resins",className:"varnishes"},
  {id:"analysis",ru:"Методы анализа",en:"Analysis methods",className:"analysis"},
  {id:"technology",ru:"Исторические технологии",en:"Historical technologies",className:"technology"},
  {id:"materials",ru:"Другие материалы",en:"Other materials",className:"materials"}
 ];
 const catById=Object.fromEntries(categories.map(x=>[x.id,x]));
 const analysis=[
  ["XRF","Рентгенофлуоресцентный анализ","X-ray fluorescence analysis",/\b(?:µ\s*)?XRF\b/i,"Элементный скрининг без отбора пробы; интерпретируется вместе со стратиграфией и другими методами."],
  ["XRD","Рентгеновская дифракция","X-ray diffraction",/\bXRD\b/i,"Сопоставление кристаллических фаз, в том числе минеральных компонентов пигментов и грунтов."],
  ["Raman","Рамановская спектроскопия","Raman spectroscopy",/\bRaman\b/i,"Колебательные спектры помогают различать некоторые неорганические и органические материалы."],
  ["FTIR","ИК-Фурье спектроскопия","FTIR spectroscopy",/\bFTIR\b/i,"ИК-спектры применяются для исследования функциональных групп и ряда органических и неорганических компонентов."],
  ["SEM-EDS","СЭМ-ЭДС","SEM-EDS",/\bSEM[-– ]?ED[XS]\b/i,"Микроструктура и элементный состав исследуются на поперечных шлифах и малых пробах."],
  ["PLM","Поляризационная микроскопия","Polarized light microscopy",/\bPLM\b|поляризац(?:ионная|ионной) микроскоп/i,"Морфология и оптические свойства частиц используются при исследовании пигментов и волокон."],
  ["GC-MS","ГХ-МС","GC-MS",/\bGC[-– ]?MS\b/i,"Хроматография с масс-спектрометрией применяется к отдельным органическим компонентам после подготовки пробы."],
  ["LC-MS/MS","ЖХ-МС/МС и протеомика","LC-MS/MS and proteomics",/\bLC[-– ]?MS(?:\/MS)?\b|протеомик/i,"Масс-спектрометрическое исследование белков помогает уточнять состав белковых связующих."],
  ["HPLC","ВЭЖХ","HPLC",/\bHPLC\b|высокоэффективн.*хроматограф/i,"Разделение компонентов применяют, в частности, при исследовании органических красителей."],
  ["FORS","Спектроскопия отражения FORS","FORS reflectance spectroscopy",/\bFORS\b/i,"Волоконно-оптическая отражательная спектроскопия сопоставляет спектральные признаки поверхности."],
  ["Microscopy","Микроскопия и поперечные шлифы","Microscopy and cross-sections",/микроскоп|шлиф|срез/i,"Наблюдение частиц и послойного строения; само по себе не устанавливает химический состав."]
 ];
 const technologies=[
  ["egg-yolk","Яичная темпера","Egg tempera","egg-yolk","Историческая живописная техника с яичным желтком как связующим; состав и рецепт требуют проверки для конкретного объекта."],
  ["casein-paint","Казеиновая живопись","Casein paint","casein-paint","Техника на казеиновом белковом связующем; ручные и промышленные рецептуры различаются."],
  ["levkas","Левкас","Levkas","levkas","Иконный грунт; состав и последовательность слоёв определяются по конкретному памятнику."],
  ["gesso-grosso","Gesso grosso","Gesso grosso","gesso-grosso","Грубый гипсовый слой в некоторых системах подготовки деревянной панели."],
  ["gesso-sottile","Gesso sottile","Gesso sottile","gesso-sottile","Тонкий верхний гипсовый слой в некоторых исторических системах подготовки панели."],
  ["double-ground","Двухслойная система грунта","Two-layer ground system","double-ground","Сводная технологическая карточка по указанным в источнике двум слоям gesso grosso / sottile."],
  ["red-bole","Водное золочение с болюсом","Water gilding with bole","red-bole","Технология нанесения золотого листа на подготовленный грунт с железистой глиной под золочение."],
  ["oil-ground","Масляный грунт","Oil ground","oil-ground","Подготовительный слой на масляном связующем; датировка и рецепт зависят от произведения и региона."]
 ];
 function classify(r){
  if(r.category&&catById[r.category])return r.category;
  const g=String(r.group||"");
  if(["Белые","Синие","Зелёные","Жёлтые","Красные","Красные органические","Чёрные","Коричневые","Фиолетовые","Синие органические","Оранжевые"].includes(g))return "pigments";
  if(g.includes("Грунт")||g.includes("наполнитель"))return "grounds";
  if(g.includes("Связующ"))return "binders";
  if(g.includes("Ткан"))return "supports";
  if(g.includes("Дерев"))return "wood";
  if(g.includes("Кле"))return "adhesives";
  if(g.includes("Лак")||g.includes("смол"))return "varnishes";
  return "materials";
 }
 function analysisEntries(records){
  return analysis.map(([id,ru,en,rx,summary])=>{
   const support=records.filter(r=>rx.test(String(r.methods||"")));
   if(!support.length)return null;
   return {id:"analysis-"+id.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name:ru,latinName:"",group:en,category:"analysis",summary,formula:"Метод исследования",origin:summary,period:"Метод не датирует объект сам по себе.",dating:"Результат оценивают в контексте слоёв и других данных.",methods:support.slice(0,8).map(r=>r.name).join(" · "),limits:"Метод применим только в пределах своей чувствительности и не заменяет контекстное исследование.",notes:support.length+" материальных карточек упоминают этот метод.",dateOrder:null,source:support[0].source,support,analysisName:id};
  }).filter(Boolean);
 }
 function technologyEntries(records){
  return technologies.map(([id,ru,en,baseId,summary])=>{
   const base=records.find(r=>r.id===baseId);if(!base)return null;
   // Evidence about the base material is accessible through its own card.
   const {claims,bibliography,verification,auditScope,reviewHistory,review,plates,microchemical,powderPlate,...fields}=base;
   return {...fields,verification:"Не проверено",auditScope:"Подтверждение свойств материала не распространяется на историческую технологию.",bibliography:[],id:"technology-"+id,name:ru,category:"technology",technologyBase:base,summary,group:"Историческая технология",origin:base.origin,notes:base.notes};
  }).filter(Boolean);
 }
 function entries(records,category=""){
  const source=records.map(r=>({...r,category:classify(r)}));
  const all=[...source,...analysisEntries(source),...technologyEntries(source)];
  return category?all.filter(r=>r.category===category):all;
 }
 function label(category,english){const c=catById[category]||catById.materials;return english?c.en:c.ru}
 window.StudioMaterialUI={categories,classify,entries,label,analysis,technologies};
})();
