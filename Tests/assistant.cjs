const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"../Resources");
const el={},get=k=>el[k]??={innerHTML:"",value:"",dataset:{},classList:{add(){},remove(){}},focus(){},select(){},showModal(){},close(){}};
const calls=[], copied=[];
const ctx=vm.createContext({TextEncoder,window:{},document:{documentElement:{dataset:{}},querySelector:get,addEventListener(){}},
 setTimeout:(f,t)=>t>1000?setTimeout(f,t).unref():setTimeout(f,t),clearTimeout,AbortController,console,navigator:{clipboard:{writeText:async text=>copied.push(text)}},
 fetch:async()=>{calls.push("network");throw Error("Network disabled")}});
const run=code=>vm.runInContext(code,ctx);
(async()=>{
 for(const f of ["seed.js","locale.js","portable.js","activity.js","assistant.js","app.js"]){
  const code=fs.readFileSync(path.join(root,f),"utf8");
  run(code.split("(async()=>{try{await loadPreferences();let saved=await call")[0]);
 }
 run('state.documents=[{id:"one",title:"Этюд",issues:[],physical:"unknown",stage:"draft",sourceText:"Программа работ\\nУкрепление грунта.\\nЖурнал работ\\nПланируется укрепление грунта.\\nРезультаты работ\\nСостояние грунта описано.\\nРазрыв длиной 5см.",sourceBookmark:"secret-link",inventory:"secret-id",form:{image:"Тест"}}];selectReport("one");const card=getDoc("one"),before=JSON.stringify(state)');
 assert.equal(run("deskCards.length"),30);
 for(const [i,c] of run("deskCards").entries()){
  ctx.lookup=c[0];assert.ok(run("deskSearch(lookup)").includes(i),c[0]);
  assert.match(run("deskAnswer(lookup)"),/https:\/\//);
 }
 assert.equal(run("deskSearch('ксеноматериал неизвестного происхождения').length"),0);
 assert.match(run('deskAnswer("трещины и кракелюр")'),/рисунок/);
 assert.equal(run('records({form:{photos:"Example"}},"photos")[0][1]'),"Example");
 assert.throws(()=>run('wordDraft(card)'),/бланк/);
 assert.match(run("draftPanel(card)"),/deskDraft/);
 await run('doAction("deskFull",{})');
 assert.match(run("transcript()"),/Будущее время/);
 assert.match(run("transcript()"),/программа · строка 2, журнал · строка 4, результаты · строка 6/);
 assert.match(run("transcript()"),/5 см/);
 assert.doesNotMatch(run("transcript()"),/secret-id|secret-link/);
 assert.equal(run("JSON.stringify(state)===before"),true);
 run('openLog()');get("#logText").value="edited only";
 await run('logAction("copyLog",{})');assert.deepEqual(copied,["edited only"]);
 run('selectReport("");session().draft="Импасто"');
 await run('doAction("deskQuery",{})');assert.match(run("transcript()"),/фактуру/);
 assert.doesNotMatch(run("transcript()"),/Журнал работ/);
 ctx.testParts=["А".repeat(9000)+"\nШелу","шение.\nМасштаб 3","мм."];
 ctx.readDesk=async(a,{index})=>({index,count:ctx.testParts.length,text:ctx.testParts[index],bytes:Buffer.byteLength(ctx.testParts.join(""))});
 run('selectReport("one");session().turns=[];const originalCall=call;call=readDesk;card.sourceArchiveID="f".repeat(64);card.sourceBytes=new TextEncoder().encode(testParts.join("")).length');
 await run('scanDesk(card)');
 assert.match(run('transcript()'),/Шелушение и утраты/);
 assert.match(run('transcript()'),/3 мм/);
 run('session().turns=[];card.sourceBytes+=2');
 await run('scanDesk(card)');
 assert.match(run('assistantNotice'),/не завершена/);
 assert.equal(run('session().turns.length'),0);
 run('call=originalCall;card.sourceArchiveID="";card.sourceBytes=600000');
 await run('scanDesk(card)');assert.match(run('assistantNotice'),/только начало/);
 await run('scanDesk(card,true)');assert.doesNotMatch(run("transcript()"),/Будущее время/);
 assert.equal(calls.length,0);
 console.log("PASS: 30 indexed topics, traceable findings, all parts, draft isolation, offline operation");
})().catch(e=>{console.error(e);process.exitCode=1});
