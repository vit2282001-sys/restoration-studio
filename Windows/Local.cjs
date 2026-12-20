// Optional local origin for browser profiles using a dedicated registry.
// Only fixed interface assets are served. No document or inference proxy.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files=new Map(['index.html','style.css','activity.js','app.js','locale.js','portable.js','seed.js','assistant.js','reference.html','reference.js','catalog.js','materials-reference.js','materials-import.js','pdf-search.js','lexicon.js','search-core.js','completion.js'].map(f=>['/'+f,fs.readFileSync(path.join(__dirname,'..','Resources',f))]));
const host='127.0.0.1',port=18746;
http.createServer((req,res)=>{
 const file=req.url==='/'?'/index.html':req.url;
 if(req.method!=='GET'||req.headers.host!==host+':'+port||!files.has(file)){res.writeHead(404);res.end();return;}
 const mime=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
 res.end(files.get(file));
}).listen(port,host,()=>console.log('Restoration Studio — http://'+host+':'+port+'/  (Ctrl+C to stop)'));
