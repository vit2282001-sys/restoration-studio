"""Offline acceptance. STUDIO_BLANK is the clean 14-section DOCX. STUDIO_ALBUM_TEST contains public Met JPEG files with numeric names and matching JSON. Run with counts 10 50 150."""
from pathlib import Path
import base64,os,sys,time,json,zipfile,hashlib,xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
T=Path(os.environ['STUDIO_ALBUM_TEST']);files=sorted(T.glob('4*.jpg'),reverse=True)
files=[p for p in files if p.read_bytes()[:3]==b'\xff\xd8\xff' and json.loads(p.with_suffix(".json").read_text())['isPublicDomain']]
seen=set()
def unique(f):
 h=hashlib.sha256(f.read_bytes()).digest()
 if h in seen:return False
 seen.add(h);return True
files=[f for f in sorted(files,key=lambda x:(int(x.stem)>436535,-int(x.stem))) if unique(f)]
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1366,'height':768})
 p.on("pageerror",lambda e: print('ERROR',e))
 p.set_default_timeout(12000)
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_selector('#ri-personal')
 p.evaluate("""async raw=>{
 formFile=await decodeTemplate({name:'Учебный',data:raw});
 state.documents=[{id:'gdemo',title:'Учебная подборка · живопись',subtitle:'The Metropolitan Museum of Art · Open Access',stage:'draft',physical:'unknown',issues:[],checks:[],audit:[],milestones:[],form:{workRows:[['Учебное сопоставление','','','','','']]}}];
 view='gdemo';tab='photos';render()
 }""",base64.b64encode(Path(os.environ['STUDIO_BLANK']).read_bytes()).decode())
 p.wait_for_selector('#pFiles',state='attached')
 for n in map(int,sys.argv[1:]):
  pick=sorted(files,key=lambda x:(int(x.stem)>436535,-int(x.stem)))[:n]
  if n==10:
   pick=sorted(files,key=lambda f:not (T/("big"+f.name)).exists())[:n]
   pick=[(T/('big'+f.name)) if (T/('big'+f.name)).exists() else f for f in pick]
  assert len(pick)==n,len(pick)
  (T/(str(n)+'.sources')).write_text('\n'.join(f.name for f in pick))

  p.evaluate("async()=>{await StudioResearchStore.put('photos:gdemo',[]);render()}")
  p.wait_for_timeout(200)
  start=time.time()
  p.set_input_files('#pFiles',pick)
  for _ in range(1200):
   if p.evaluate("async()=> (await StudioResearchStore.get('photos:gdemo')).length")==n:break
   p.wait_for_timeout(150)
  else:raise Exception(p.inner_text("#pStatus"))
  print('import',n,time.time()-start)
  p.evaluate("""async n=>{
   const list=await StudioResearchStore.get("photos:gdemo");
   for(const [i,p] of list.entries()){p.stage=['До','В процессе','После'][Math.floor(i*3/n)];p.view="Общий вид";p.site='Met · '+p.name.replace(/[^0-9]/g,'');}
   await StudioResearchStore.put("photos:gdemo",list);
   await StudioResearchStore.put("albums:gdemo",[{name:'Демонстрация',id:uid(),t:{...Album.defaults(),layout:n>10?5:0},items:list.map((p,i)=>({id:uid(),photo:p.id,section:Album.defaults().sections[Math.floor(i*3/n)]}))}]);render();
  }""",n)
  p.click('[data-f=album]');p.wait_for_timeout(450);p.wait_for_selector("#sheets figure")
  p.locator('#sheets figure').first.click()
  p.fill('[data-param=manual]','Учебный снимок. Проверка сохранения длинной подписи при переносе между страницами, сопоставлении разных пропорций и повторном формировании документа.')
  p.locator('[data-param=manual]').blur()
  p.click('[data-g=next]');p.click('[data-g=undo]');p.click('[data-g=redo]')
  p.screenshot(path=str(T/f'editor{n}.png'))
  p.click('[data-g=close]')
  p.wait_for_selector('#album',state='detached')
  p.click('[data-f=album]');p.wait_for_timeout(450);p.wait_for_selector("#sheets figure")
  assert 'Учебный снимок' in p.locator('#sheets figure').nth(1).inner_text()
  for mode in (["original","combined","compact","print"] if n==10 else ["original"]):
   result=p.evaluate("""async mode=>{
    const d=structuredClone(getDoc()),list=await StudioResearchStore.get("photos:gdemo"),[a]=await StudioResearchStore.get("albums:gdemo");
    const combined=mode==="combined";
    if(mode==="compact")a.t.quality="Компактный";
    if(mode==="print")a.t.quality="Печать";
    const model=Album.plan(a,list,d,[]);Album.sync(d,model);
    const start=performance.now();
    const data=await Album.build(model,d,null,combined);
    window.testBytes=data;
    return {size:data.length,time:performance.now()-start,pages:model.pages.length,ppi:model.items.map(v=>v.ppi),captions:model.items.map(v=>v.label)};
   }""",mode)
   name=mode if mode!='original' else str(n)
   f=T/(name+'.docx')
   with f.open('wb') as out:
    for i in range(0,result['size'],1000000):
     out.write(base64.b64decode(p.evaluate('i=>encodedWord(testBytes.slice(i,i+1000000))',i)))
   (T/(name+'.json')).write_text(json.dumps(result,ensure_ascii=False))
   print(name,result['pages'],result['time'],result['size'])
   with zipfile.ZipFile(f) as z:
    for k in z.namelist():
     if k.endswith(('.xml','.rels')):ET.fromstring(z.read(k))
    if mode in ["original","combined"]:assert {hashlib.sha256(f.read_bytes()).digest() for f in pick}=={hashlib.sha256(z.read(k)).digest() for k in z.namelist() if k.startswith('word/media/album')}
  p.click('[data-g=close]');p.wait_for_selector('#album',state='detached')
