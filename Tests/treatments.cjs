const assert=require("node:assert/strict");
global.window=global;
require("../Resources/research-methods.js");
require("../Resources/treatments.js");
require("../Resources/materials-reference.js");
const t=StudioTreatments;
assert.equal(new Set(t.rows.map(r=>r.id)).size,t.rows.length);
assert.deepEqual(new Set(t.groups),new Set(t.rows.map(r=>r.group)));
for(const r of t.rows){
 for(const field of ["scope","limit","steps","title","alias","result","group"])assert.ok(r[field],r.id+field);
 assert.ok(r.materials.every(id=>studioMaterials.records.some(m=>m.id===id)));
 assert.ok(r.methods.every(id=>STUDIO_RESEARCH_METHODS.some(m=>m.id===id)));
 assert.ok(r.refs.length&&r.refs.every(k=>t.web[k]?.[1].startsWith('https://')||t.books[k[0]]&&Number(k.slice(1))>0));
 assert.ok(!STUDIO_RESEARCH_METHODS.some(m=>m.id===r.id));
}
const sample={title:t.books.M[0],year:2022,pageCount:118};
assert.equal(t.resolve("M52",[sample]).record,sample);
for(const catalog of [[],[sample,sample],[{...sample,year:2020}],[{...sample,pageCount:51}]]){
 assert.equal(t.resolve('M52',catalog).record,null);
}
console.log("Verified",t.rows.length,"treatments and",t.groups.length,"groups");
