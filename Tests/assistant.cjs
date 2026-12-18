const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"../Resources");
const el={},get=k=>el[k]??={innerHTML:"",value:"",dataset:{},classList:{add(){},remove(){}},focus(){},select(){},showModal(){},close(){}};
const calls=[], copied=[];
const ctx=vm.createContext({window:{},document:{documentElement:{dataset:{}},querySelector:get,addEventListener(){}},
 setTimeout:(f,t)=>setTimeout(f,t).unref(),clearTimeout,AbortController,console,navigator:{clipboard:{writeText:async text=>copied.push(text)}},
 fetch:async(url,opt)=>{
  assert.ok(["http://127.0.0.1:11434/api/tags","http://127.0.0.1:11434/api/chat"].includes(url));
  assert.equal(opt.redirect,"error");assert.equal(opt.credentials,"omit");
  calls.push([url,opt.body]);return fetch(url.replace(":11434/",":"+server.address().port+"/"),opt);
 }});
let mode="ready";
const server=http.createServer((req,res)=>{
 req.resume();
 if(mode==="hang")return;
 res.setHeader("Content-Type","application/json");
 res.end(JSON.stringify(req.url==="/api/tags"?{models:mode==="missing"?[]:[{name:"qwen3:4b"}]}:{message:{content:"Ответ <example>"}}));
});
const run=s=>vm.runInContext(s,ctx);
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 for(const f of ["seed.js","locale.js","portable.js","activity.js","assistant.js","app.js"]){
  const code=fs.readFileSync(path.join(root,f),"utf8");assert.doesNotMatch(code,/api\.openai|chatgpt\.com|keyInput/i);
  run(code.split("(async()=>{try{await loadPreferences();let saved=await call")[0]);
 }
 run('state.documents=[{id:"one",title:"Private",issues:[],physical:"unknown",stage:"draft",sourceText:"secret-text"+"Я".repeat(9600),sourceBookmark:"secret-link",inventory:"secret-id"}];selectReport("one");session().draft="Вопрос"');
 assert.equal(calls.length,0);
 await run('doAction("askLocal",{dataset:{}})');
 assert.equal(calls.length,2);
 assert.match(calls[1][1],/secret-text/);assert.doesNotMatch(calls[1][1],/secret-id|secret-link/);
 assert.match(run('transcript()'),/Вопрос/);assert.doesNotMatch(run('transcript()'),/Private|secret/);
 assert.match(run('assistant()'),/&lt;example&gt;/);
 assert.doesNotMatch(run("JSON.stringify(state)"),/Вопрос|example/);
 run('selectReport("")');assert.equal(run("transcript()"),"");
 run('selectReport("one");session().draft="draft";openLog()');
 assert.doesNotMatch(get("#modalBody").innerHTML,/secret-text|draft/);
 get("#logText").value="edited only";
 await run('logAction("copyLog",{})');
 assert.deepEqual(copied,["edited only"]);assert.equal(calls.length,2);
 assert.ok(!run('transcript().includes("edited only")'));
 await run('assistantAction("nextPage",{})');
 assert.doesNotMatch(run('localContext()'),/secret-text/);
 run('session().useText=false');assert.doesNotMatch(run('localPrompt()'),/ЯЯЯ/);
 mode="missing";await run('assistantAction("askLocal",{})');assert.equal(run('session().draft'),"draft");assert.equal(run('session().turns.length'),2);
 mode="hang";const pending=run('assistantAction("askLocal",{})');await run('assistantAction("stopLocal",{})');await pending;
 assert.equal(run('session().draft'),"draft");assert.equal(run("assistantBusy"),"");
 run('modal=(title,desc,body,submit)=>submit()');
 await run('assistantAction("clearChat",{})');assert.equal(run("transcript()"),"");
 assert.equal(copied.length,1);
 console.log("PASS: loopback chat simulation, isolation, excerpt limits, log redaction, cancellation and missing model");
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.closeAllConnections();server.close()});
