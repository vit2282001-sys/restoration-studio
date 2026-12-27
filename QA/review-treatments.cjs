// Offline review of an isolated library copy. Never write into the repository.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
global.window=global;
require("../Resources/treatments.js");
const lib=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const repo=fs.realpathSync(path.resolve(__dirname,".."));
const inside=(dir,file)=>file===dir||file.startsWith(dir+path.sep);
assert(!inside(repo,out)&&!inside(lib,out),"Use a separate private export directory");
fs.mkdirSync(out,{mode:0o700,recursive:true});
assert(!inside(repo,fs.realpathSync(out))&&!inside(fs.realpathSync(lib),fs.realpathSync(out)));
const load=p=>JSON.parse(fs.readFileSync(path.join(lib,p),"utf8"));
const cat=load("catalog.json").items;
const unique=new Map(),origins=new Set(),pages=[],counts={};
const focus=["Методики","Исторические технологии","Исторические рецептуры","Ограничения","Совместимость"];
const themes={
 "Укрепление":/укрепл|консолид|consolidat|отслоен|flaking/,
 "Ткань":/кромк|прорыв|холст|дублиров|canvas|lining|tear mend/,
 "Дерево":/дос[ок]|древес|деревян|wood|panel/,
 "Покрытия":/лак[а-я]*|покровн|varnish|coating/,
 "Восполнение":/тониров|мастиков|восполн|retouch|inpaint|filling/,
 "Расчистка":/расчист|удалени|загрязнен|cleaning|removal/,
 "Сохранность":/плесен|биопораж|хранени|влажност|humidity|mould/,
 "Фактура":/рельеф|фактур|impasto/
};
let count=0;
for(const name of fs.readdirSync(path.join(lib,"Notes")).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
 for(const note of load("Notes/"+name)){
  assert.equal(note.view+".json",name);
  assert(note.source&&note.page>0&&note.status==="Требует проверки");
  count++;origins.add(note.source);
  // Preserve numbers, signs and units in the equality key.
  const signature=note.text.normalize("NFC").replace(/\s+/g," ").trim();
  if(!unique.has(signature))unique.set(signature,{text:note.text,refs:[],categories:new Set()});
  const group=unique.get(signature);
  group.refs.push({source:note.source,title:note.title,page:note.page,locator:note.locator,context:note.context,ocr:note.ocr});
  for(const tag of note.categories)group.categories.add(tag);
 }
}
const groups=[...unique.values()];
for(const g of groups){
 g.categories=[...g.categories];
 g.focus=g.categories.some(c=>focus.includes(c));
 g.themes=Object.keys(themes).filter(k=>themes[k].test(g.text.toLowerCase().replace(/ё/g,"е")));
 g.status="Требует проверки";
 for(const k of g.categories)counts[k]=(counts[k]||0)+1;
}
const refs=new Set(StudioTreatments.rows.flatMap(r=>r.refs));
for(const ref of refs){
 if(StudioTreatments.web[ref])continue;
 const {record,page,chapter}=StudioTreatments.resolve(ref,cat);
 assert(record,ref);
 const p=record.textPages.find(p=>p.page===page);
 assert(p?.text.trim(),ref);
 pages.push({ref,sha256:record.sha256,title:record.title,author:record.author,year:record.year,page,chapter,ocr:p.ocr,excerpt:p.text});
}
// Only identical explicit subjects and predicates can raise a polarity flag.
const polarity=new Map(),flags=[];
for(const g of groups){
 const m=g.text.toLowerCase().match(/^([а-яёa-z0-9-]+(?: [а-яёa-z0-9-]+){0,2}?) (не )?(растворим[аы]? в|совместим[аы]? с|рекомендуется для|пригод[еа]н для) ([а-яёa-z-]+)/);
 if(!m)continue;
 const key=[m[1],m[3],m[4]].join(" ");
 for(const other of polarity.get(key)||[])if(other.negative!==!!m[2]&&other.g.refs[0].source!==g.refs[0].source)flags.push([other.g,g]);
 if(!polarity.has(key))polarity.set(key,[]);
 polarity.get(key).push({g,negative:!!m[2]});
}
const summary={count,documents:origins.size,unique:groups.length,focus:groups.filter(g=>g.focus).length,counts,flags:flags.length,pages:pages.length,variants:StudioTreatments.rows.reduce((n,r)=>n+r.variants.length,0)};
for(const [file,value] of Object.entries({summary,groups,pages,flags})){
 const dest=path.join(out,file+".json");
 fs.writeFileSync(dest+".part",JSON.stringify(value),{mode:0o600,flag:"wx"});fs.renameSync(dest+".part",dest);
}
console.log(summary);
