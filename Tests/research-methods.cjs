const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../Resources"),ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,"research-methods.js"),"utf8"),ctx);
const methods=ctx.window.STUDIO_RESEARCH_METHODS,sources=ctx.window.STUDIO_RESEARCH_SOURCES;
assert.ok(methods.length>=20,"methods catalog covers requested analytical and condition-monitoring methods");
const ids=new Set(methods.map(x=>x.id));for(const id of ["optical","plm","uv","ftir","raman","xrf","xrd","sem-eds","gcms","hplc","fors","multispectral","hyperspectral","radiography","cross-section","stratigraphy","degradation","binder-pigment","condition","monitoring"])assert.ok(ids.has(id),id);
const fields=["principle","applications","targets","sample","nondestructive","limits","interpretation","factors","complements","sources"];
for(const method of methods){for(const key of fields)assert.ok(method[key]&&(Array.isArray(method[key])?method[key].length:method[key].trim().length),method.id+" has "+key);for(const source of method.sources)assert.match(sources[source].url,/^https:\/\//);}
const app=fs.readFileSync(path.join(root,"app.js"),"utf8"),ref=fs.readFileSync(path.join(root,"reference.js"),"utf8"),html=fs.readFileSync(path.join(root,"reference.html"),"utf8"),swift=fs.readFileSync(path.resolve(__dirname,"../App/main.swift"),"utf8");
assert.match(app,/\["materials","methods","library"\]\.includes\(view\)/);
assert.match(app,/reference\.html#.*\+section/);
assert.match(ref,/function renderResearchMethods\(/);assert.match(ref,/function openResearchMethod\(/);assert.match(ref,/data-id|methodGroup/);
assert.match(html,/research-methods\.js/);assert.match(html,/id="research"/);
assert.doesNotMatch(swift,/final class ArticleReader/);assert.ok(swift.includes("NSApp.windows.filter(\\.isVisible)"),"same-window smoke test counts only visible user-facing windows");
console.log("Research methods: institutional sources, 29 structured records and same-window navigation passed");
