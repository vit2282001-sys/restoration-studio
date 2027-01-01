global.window=global;
const assert=require("node:assert/strict"),db=new Map();
global.StudioResearchStore={get:async k=>structuredClone(db.get(k)),put:async(k,v)=>db.set(k,structuredClone(v)),remove:async k=>db.delete(k)};
require("../Resources/open-library.js");
(async()=>{
 const {run,createQueue}=StudioOpenLibrary;
 const one={id:"one"},two={id:"two"};
 await run(createQueue([one,two]),async item=>{if(item===one)throw Error("HTTP 429")});
 assert.deepEqual(db.get("pendingPDF"),["one"]);
 assert.equal(db.get("downloadJournal")[0].status,"unavailable");
 await run(createQueue([one]),async()=>({record:{sha256:"test"}}));
 assert.equal(db.get("downloadJournal").find(x=>x.id==="one").attempts,2);
 assert(!db.has("pendingPDF"))
})().catch(e=>{console.error(e);process.exitCode=1})
