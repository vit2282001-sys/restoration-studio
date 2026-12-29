// Local origin for browser profiles and UI verification. Only fixed app assets,
// the pinned PDF.js runtime and the packaged open-access PDFs are exposed.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const resourceRoot=path.resolve(__dirname,'..','Resources');
const names=['album.css','album.js','fflate.js','modal.js','panzoom.min.js','passport-space.js','photos.css','photos.js','profile-stream.js','protocols.js','reader.js','reading.js','review-docx.js','review-materials.js','reviewer.js','science.js','snowball-ru.js','treatments.js','library-manifest.js','domestic.js','local-reader.js','research-store.js','research-workspace.js','scholar.js','evidence.js','index.html','style.css','activity.js','app.js','locale.js','portable.js','seed.js','assistant.js','reference.html','reference.js','catalog.js','open-pdf-catalog.js','pdf-library.js','materials-reference.js','material-ui.js','materials-import.js','pdf-search.js','open-library.js','research-methods.js','lexicon.js','search-core.js','completion.js'];
const files=new Map(names.map(name=>['/'+name,path.join(resourceRoot,name)]));
const host='127.0.0.1',port=18746;
function asset(pathname){
 if(files.has(pathname))return files.get(pathname);
 if(!/^\/(?:open-pdfs|vendor)\/[A-Za-z0-9._/-]+$/.test(pathname))return null;
 const file=path.resolve(resourceRoot,'.'+pathname);
 return file.startsWith(resourceRoot+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;
}
const domesticPDF=require('./electron/domestic-pdf.cjs');
http.createServer(async(req,res)=>{
 let pathname;try{pathname=new URL(req.url,'http://'+host+':'+port).pathname}catch{res.writeHead(400);res.end();return}
 if(/^\/domestic\/(?:ru-\d+|PMC[\d.a-z]+)$/.test(pathname)&&req.method==='GET'&&req.headers.host===host+':'+port&&
    req.headers['x-studio-request']==='domestic'&&req.headers['sec-fetch-site']==='same-origin'){
  try{
   const bytes=await domesticPDF(resourceRoot,pathname.split('/').pop());
   res.writeHead(200,{'Content-Type':'application/pdf','Cache-Control':'no-store','Content-Length':bytes.length});
   res.end(bytes);
  }catch(e){res.writeHead(502);res.end(e.message)}
  return;
 }
 if(pathname==='/')pathname='/index.html';
 const file=req.method==='GET'&&req.headers.host===host+':'+port?asset(pathname):null;
 if(!file){res.writeHead(404);res.end();return}
 const ext=path.extname(file).toLowerCase(),mime=ext==='.js'||ext==='.mjs'?'text/javascript':ext==='.css'?'text/css':ext==='.jpg'?'image/jpeg':ext==='.pdf'?'application/pdf':ext==='.wasm'?'application/wasm':ext==='.json'?'application/json':'text/html';
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Content-Length':fs.statSync(file).size});
 fs.createReadStream(file).pipe(res);
}).listen(port,host,()=>console.log('Restoration Studio — http://'+host+':'+port+'/  (Ctrl+C to stop)'));
