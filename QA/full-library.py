from pathlib import Path
import tempfile,json,hashlib,zipfile,sys
from playwright.sync_api import sync_playwright
L=Path.home()/'Library/Application Support/RestorationStudioCommunity/Library-v1'
R=Path.cwd()/'Resources'
out=Path(sys.argv[1])
if out.exists():raise FileExistsError(out)
a=json.loads((L/'catalog.json').read_text())['items']
base=json.loads((R/'open-pdf-catalog.json').read_text())['items']
assert len(a)==162 and len(base)==22
for b in base:assert hashlib.sha256((R/b['file']).read_bytes()).hexdigest()==b['sha256']
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
 for i in [0,1]:
  ctx=pw.chromium.launch_persistent_context(str(Path(td)/str(i)),headless=True,args=['--allow-file-access-from-files'])
  ctx.set_offline(True)
  p=ctx.new_page();p.set_default_timeout(240000)
  p.goto((R/'index.html').as_uri())
  p.wait_for_timeout(1200);assert p.evaluate('ready')
  if i==0:
   p.evaluate('''()=>{let x=document.createElement("input");x.type="file";x.multiple=true;x.id="localInput";document.body.append(x)}''')
   p.set_input_files('#localInput',[L/'catalog.json']+list(L.glob('*.pdf')))
   with p.expect_download() as save:
    p.evaluate('''async()=>{
    const files=new Map([...localInput.files].map(f=>[f.name,f]));
    await StudioLocal.loadManaged(()=>files.get("catalog.json").text());
    rawCall=async(action,{hash})=>labEncode(await files.get(hash+".pdf").arrayBuffer());
    const row={id:"pdf-ui-state",history:{},bookmarks:{}};
    for(const p of STUDIO_OPEN_PDF_CATALOG){row.history[p.id]={lastPage:1};row.bookmarks[p.id]=[{page:1}]}
    await storeRows(await StudioResearchStore.pdfDatabase(),"pdfs",[[row.id,row]]);
    await StudioResearchStore.put("note:sample","QA");
    await doAction("fullZip",{dataset:{}})
    }''')
   save.value.save_as(out);print('export',out.stat().st_size,flush=True)
   with zipfile.ZipFile(out) as z:
    assert z.testzip()==None
    content=json.loads(z.read('workspace.json'))
    assert len(content['bundled'])==22
    byid=dict(content['pdf'])
    for x in a:
     y=byid[x['id']]
     assert hashlib.sha256(z.read(y['blob'])).hexdigest()==x['sha256'] and x['textPages']==y['textPages']
   print('ZIP verified',flush=True)
  else:
   p.evaluate('''()=>{let x=document.createElement("input");x.type="file";x.id="localInput";document.body.append(x)}''')
   p.set_input_files('#localInput',out)
   p.evaluate('async()=>restoreProjects(new Uint8Array(await localInput.files[0].arrayBuffer()))')
   p.reload();p.wait_for_timeout(1200);assert p.evaluate('ready')
   hashes=p.evaluate('''async()=>{
    const all=new Map(await storeRows(await StudioResearchStore.pdfDatabase(),"pdfs")),ui=all.get("pdf-ui-state");
    if(await StudioResearchStore.get("note:sample")!=="QA")throw Error("note");
    const result={};
    for(const p of [...STUDIO_OPEN_PDF_CATALOG,...all.values()]){
     if(p.id==="pdf-ui-state")continue;
     if(!ui.bookmarks[p.id]?.length||ui.history[p.id].lastPage!==1)throw Error("history");
     const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),b=>b.toString(16).padStart(2,"0")).join("");
     result[p.id]=[p.blob?await sha(await p.blob.arrayBuffer()):p.sha256,p.textPages.length,await sha(new TextEncoder().encode(JSON.stringify(p.textPages)))]
    }return result
   }''')
   assert len(hashes)==184
   for x in a:
    h=hashlib.sha256(json.dumps(x['textPages'],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    assert hashes[x['id']]==[x['sha256'],len(x['textPages']),h],x['id']
   print('reopened',len(hashes),sum(x[1] for x in hashes.values()),'history/bookmarks OK')
  ctx.close()
