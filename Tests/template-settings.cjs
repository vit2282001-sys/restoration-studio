const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.resolve(__dirname,"../Resources/portable.js"),"utf8");
const stores={records:new Map([["registry",{schema:1,documents:[{id:"old"}]}]])},db={version:1,objectStoreNames:{contains:name=>stores[name] instanceof Map},createObjectStore(name){stores[name]=new Map();return stores[name]},close(){},transaction(name,mode){
 const tx={error:null,objectStore(){return {put(value,key){stores[name].set(key,value);return {result:key}},get(key){return {result:stores[name].get(key)}},delete(key){stores[name].delete(key);return {result:undefined}}}}};
 queueMicrotask(()=>tx.oncomplete?.());return tx;
}};
const indexedDB={open(name,version){assert.equal(name,"restoration-studio-1");const req={result:db};queueMicrotask(()=>{if(version>db.version){db.version=version;req.onupgradeneeded?.()}req.onsuccess?.()});return req}};
const ctx=vm.createContext({indexedDB});vm.runInContext(source,ctx);
(async()=>{
 const existing={schema:1,documents:[{id:"existing"}]};await ctx.portableRegistry("save",existing);
 const template={name:"museum-form.docx",data:"UEsDBA==",choices:["title","year"]};
 await ctx.portableTemplate("templateSave",template);
 assert.deepEqual(JSON.parse(JSON.stringify(await ctx.portableTemplate("templateLoad"))),template,"saved template and mapping survive a fresh database connection");
 assert.deepEqual(JSON.parse(JSON.stringify(await ctx.portableRegistry("load"))),existing,"the prior registry survives IndexedDB v1-to-v2 migration");
 assert.equal(db.version,2);assert.ok(stores.records.has("registry"));assert.ok(stores.settings.has("word-template"));
 await ctx.portableTemplate("templateClear");assert.equal(await ctx.portableTemplate("templateLoad"),null);
 const app=fs.readFileSync(path.resolve(__dirname,"../Resources/app.js"),"utf8"),swift=fs.readFileSync(path.resolve(__dirname,"../App/main.swift"),"utf8");
 assert.match(app,/async function restoreTemplate\(/);assert.match(app,/templateSave/);assert.match(app,/id="wordTemplateSettings"/);
 for(const action of ["templateLoad","templateSave","templateClear"])assert.match(swift,new RegExp('case "'+action+'"'));
 console.log("Word template: independent settings migration, save/reload/clear and legacy registry preservation passed");
})().catch(e=>{console.error(e);process.exitCode=1});
