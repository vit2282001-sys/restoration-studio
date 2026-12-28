const assert=require("node:assert/strict");
global.window=global;
require("../Resources/treatments.js");
require("../Resources/reading.js");
require("../Resources/protocols.js");
require("../Resources/materials-reference.js");
const t=StudioTreatments,p=StudioProtocols,m=p.methods;
const ids=[...p.operations,...m].map(r=>r.id);
assert.equal(ids.length,new Set(ids).size);
const catalog=process.argv[2]?JSON.parse(require("fs").readFileSync(process.argv[2])).items:null;
for(const r of m){
 assert(r.publication.authors&&r.publication.edition&&r.publication.year&&r.facts.length);
 assert(r.materials.every(id=>studioMaterials.records.some(x=>x.id===id)));
 for(const f of r.facts)assert(f.name&&f.text&&r.refs.includes(f.ref));
 for(const k of r.refs){
  if(t.web[k])continue;
  assert(t.books[k[0]]&&Number(k.slice(1))>0);
  if(catalog)assert(t.resolve(k,catalog).record,k);
 }
}
for(const c of [...p.cases,...p.changes])assert(m.find(r=>r.id===c.method).refs.includes(c.ref));
assert(m.some(r=>r.source==="early"&&r.refs.includes("J120")));
assert.equal(t.groups.filter(g=>m.some(r=>r.group===g)).length,17);
assert(m.every(r=>r.proof.length===7&&!r.proof[6]));
assert.equal(p.locator("J120"),"с. 118");
assert.equal(m.find(r=>r.id==="pvb-butt").task,m.find(r=>r.id==="heiber-suture").task);
console.log({operations:p.operations.length,methods:m.length,changes:p.changes.length,cases:p.cases.length,composition:m.filter(r=>r.composition).length,measured:m.filter(r=>r.measured).length,publications:new Set(m.map(r=>r.source)).size});
