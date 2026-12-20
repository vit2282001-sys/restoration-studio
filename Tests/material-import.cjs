const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'../Resources');
const context={window:null};context.window=context;
vm.runInNewContext(fs.readFileSync(path.join(root,'materials-import.js'),'utf8'),context);
const {classify,pageCount}=context.StudioMaterialImport;
assert.equal(classify('Азурит'),'Пигменты');
assert.equal(classify('Хронология открытия химических элементов'),null);
assert.equal(classify('Список химических элементов'),null);
assert.equal(classify('Америций'),null);
assert.equal(classify('Актиний'),null);
assert.equal(classify('Азот'),null);
assert.equal(pageCount(0,16),0);
assert.equal(pageCount(17,16),2);
const ref=fs.readFileSync(path.join(root,'reference.js'),'utf8');
assert.match(ref,/async function addPaper/);
assert.match(ref,/saved\.has\(key\)\|\|allPapers\(\)\.some/); // duplicate guard
assert.match(ref,/function restoreCopy/); // persisted records rebuild cards on load
assert.match(ref,/await storeText\(key,text\);restoreCopy\(key,text\)/);
assert.match(ref,/setTimeout\(\(\)=>controller\.abort\(\),25000\)/); // bounded network request
assert.match(ref,/errors\.push\(\(i\?"PMC ":"Europe PMC "\)/); // endpoint failures retained in status
assert.match(ref,/activeDownload\.stop\)return null/); // explicit cancellation stays local
assert.match(ref,/node\("h2",r\.name\)/); // material card rendering
console.log('Materials classification, duplicate guard, persistence, timeout and empty pagination checks passed');
