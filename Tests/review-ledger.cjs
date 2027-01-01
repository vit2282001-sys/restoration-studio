"use strict";
const assert=require("node:assert/strict");global.window=global;
global.uid=()=>String(++n);let n=0;global.audit=global.persist=()=>{};
global.StudioEvidence={citation:()=> "ref"};
require("../Resources/review-ledger.js");
const d={id:"test",form:{researchRows:[["x"]]}},L=ReviewLedger;
const a={title:"Отклонить · Холст",id:"a",source:"ref",time:"t",fragment:"Холст",status:"упоминание",limits:"Сверить",comment:""};
const b={title:a.title,id:"b",time:"t2",instrument:"Оптика"};
const rows=[a,b,{id:"c",title:"Проба № 2"}],old=JSON.stringify(rows);
assert.equal(L.legacy(a),"decision");assert.equal(L.legacy(b),"uncertain");
L.classify(d,b,"decision");assert.equal(L.research(d,rows).length,1);
L.classify(d,b,"");assert.equal(L.research(d,rows).length,2);
assert.equal(JSON.stringify(rows),old);
for(let i=0;i<2;i++){
 L.reference(d,{source:"ref",page:1});
 L.bibliography(d,{start:1,end:3,label:"Холст",fragment:"Холст"},null,"Холст","Отклонить","");
}
const copy=JSON.parse(JSON.stringify(d));L.validate(copy);
assert.equal(copy.reviewLog.length,1);assert.equal(copy.readingLinks.length,1);
assert.deepEqual(copy.form,{researchRows:[["x"]]});
assert.deepEqual(copy.labRoles,[]);
console.log("Journal, independent source links, reversible classification OK");
