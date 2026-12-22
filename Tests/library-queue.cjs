const assert=require('node:assert/strict');
const http=require('node:http');
const db=new Map();
global.window={StudioResearchStore:{
 get:async k=>structuredClone(db.get(k)),
 put:async(k,v)=>db.set(k,structuredClone(v)),remove:async k=>db.delete(k)
}};
require('../Resources/open-library.js');
const api=window.StudioOpenLibrary;
require('../Resources/scholar.js');
const requests=[];
const server=http.createServer((req,res)=>{
 requests.push(req.url);
 if(req.url==='/range'){
  if(req.headers.range==='bytes=5-'&&req.headers['if-range']==='"v1"'){
   res.writeHead(206,{'ETag':'"v1"','Content-Range':'bytes 5-7/8'});
   return res.end('1.7')
  }
  res.writeHead(200,{'Accept-Ranges':'bytes','ETag':'"v1"','Content-Length':8});
  res.write('%PDF-');setTimeout(()=>res.destroy(),50);return
 }
 if(req.url==='/disconnect')return res.destroy();
 if(req.url==='/busy')res.statusCode=503;
 res.end(req.url==='/bad'?'html':'%PDF-1.7\n%%EOF');
});
server.listen(0,'127.0.0.1',async()=>{
 try{
  const bytes=await api.receive('http://127.0.0.1:'+server.address().port+'/range','file',new AbortController().signal,()=>{});
  assert.equal(new TextDecoder().decode(bytes),'%PDF-1.7');
  assert.equal(db.has('partialPDF:file'),false);
  const worker=async({id},signal,q)=>{
   const r=await fetch('http://127.0.0.1:'+server.address().port+'/'+id,{signal});
   if(!r.ok)throw Error(String(r.status));
   await q.stage('verifying');
   if(!api.validPdf(await r.arrayBuffer()))throw Error('invalid');
   await q.stage('indexing');
  };
  const q=api.createQueue(['busy','bad','disconnect','skip','ok'].map(id=>({id})));
  api.cancel(q,['skip']);
  await api.run(q,worker);
  assert.deepEqual(db.get('downloadJournal').map(x=>x.status),['unavailable','failed','failed','cancelled','complete']);
  assert.deepEqual(db.get('pendingPDF'),['busy','bad','disconnect']);
  assert(!requests.includes('/skip'));
  const retry=api.createQueue([{id:'busy'}]);
  await api.run(retry,worker);
  assert.equal(db.get('downloadJournal').at(-1).attempts,2);
  assert.equal(db.get('downloadJournal').length,5);
 }finally{server.close()}
});
