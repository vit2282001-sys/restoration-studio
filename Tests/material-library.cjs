const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../Resources"),ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,"materials-reference.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"material-ui.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"search-core.js"),"utf8"),ctx);
const records=ctx.window.studioMaterials.records,ui=ctx.window.StudioMaterialUI,search=ctx.StudioSearch;
assert.equal(records.length,114,"all existing material records remain");
assert.ok(records.every(x=>x.id&&x.name&&x.group&&x.summary&&x.category));
assert.equal(records.filter(x=>x.category==="pigments").length,62);
const swatches=records.filter(x=>x.pigmentColor);
assert.equal(swatches.length,62,"every pigment has an approximate swatch");
assert.equal(new Set(swatches.map(x=>x.pigmentColor.cssName)).size,62,"pigment swatches are individual");
assert.ok(swatches.every(x=>x.pigmentColor.approximate===true&&x.pigmentColor.note&&/^[a-z]+$/i.test(x.pigmentColor.cssName)));
for(const category of ui.categories){
 const rows=ui.entries(records,category.id);
 assert.ok(rows.length>0,category.id+" category has visible cards");
 assert.ok(rows.every(x=>ui.classify(x)===category.id),category.id+" filter is isolated");
}
const azurite=records.find(x=>x.id==="azurite");
assert.ok(azurite.latinName&&azurite.summary);
assert.ok(search.score("азурит",{title:azurite.name,meta:[azurite.category,azurite.formula].join(" ")})>0,"material search ranks a matching record");
assert.ok(ui.entries(records,"analysis").some(x=>x.analysisName==="XRF"));
assert.ok(ui.entries(records,"technology").some(x=>x.id==="technology-egg-yolk"));
const app=fs.readFileSync(path.resolve(__dirname,"../Resources/app.js"),"utf8");
assert.match(app,/function renderReference()/);assert.match(app,/id="referenceFrame"/);assert.doesNotMatch(app,/window\.open\(["']reference\.html/);
const ref=fs.readFileSync(path.join(root,"reference.js"),"utf8");
assert.match(ref,/function openMaterial\(/);assert.match(ref,/material-card/);assert.match(ref,/card\.addEventListener\("click"/);
assert.match(ref,/dialog\.showModal\(\)/);
console.log("Material UI: embedded route, search, 10 categories, details and 62 individual swatches passed");
