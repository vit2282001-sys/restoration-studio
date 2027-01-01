"""Offline photos, source pixels, reference links and two independent restores."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,time,hashlib,base64,xml.etree.ElementTree as ET
out=Path('build/qa-F')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 errors=[]
 def page():
  p=b.new_context(offline=True,viewport=dict(width=1480,height=960)).new_page()
  p.set_default_timeout(16000)
  p.on('pageerror',lambda e: (errors.append(str(e)),print('ERROR',e,flush=True)))
  p.goto((Path.cwd()/'Resources/index.html').as_uri())
  p.wait_for_selector('#ri-personal')
  return p
 p=page()
 p.evaluate("""async()=>{
  state.documents=[{id:'photo-test',title:'Учебный образец · контрольная сетка',stage:'draft',physical:'unknown',issues:[],checks:[],audit:[],milestones:[],form:{workRows:[['Осмотр правой кромки','2026','','','Тест','']]}}];
  await StudioResearchStore.put("lab:photo-test",[{id:'probe',title:'Проба 4',location:'Правый край',comment:'Результат 4',source:'Учебный протокол'}]);
  view='photo-test';tab='photos';render()
 }""")
 def img(i):
  data=p.evaluate("""i=>{
   const c=document.createElement("canvas");c.width=6000;c.height=4000;
   const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,6000,4000);
   grad.addColorStop(0,'#643e2a');grad.addColorStop(1,i?'#c29762':'#946c48');
   g.fillStyle=grad;g.fillRect(0,0,6000,4000);g.fillStyle='#fffa';
   for(let j=0;j<6000;j+=500){g.fillRect(j,0,5,4000);g.fillRect(0,j,6000,5)}
   g.font="130px Georgia";g.fillText(i?"После":"До",320,380);
   g.beginPath();g.arc(3000,2000,980,0,Math.PI*2);g.strokeStyle='#e5c185';g.lineWidth=28;g.stroke();
   if(!i){g.beginPath();g.moveTo(3000,2000);g.lineTo(3700,2600);g.lineTo(3600,2900);g.strokeStyle='#321';g.stroke()}
   return c.toDataURL('image/jpeg',.97).split(',')[1];
  }""",i)
  return base64.b64decode(data)
 a,c=img(0),img(1)
 start=time.monotonic()
 p.set_input_files('#pFiles',[dict(name=n+'.jpg',mimeType='image/jpeg',buffer=x) for n,x in [('01',a),('02',c),('03',a)]])
 p.wait_for_selector('.pThumb')
 print('import',len(a),len(c),round(time.monotonic()-start,2),flush=True)
 assert p.locator('.pThumb').count()==3
 click=lambda k:p.click('[data-f="'+k+'"]')
 def meta(k,v):p.select_option('[data-meta='+k+']',label=v)
 meta('stage','До');meta('view','Общий вид');meta('light','Скользящее')
 p.fill('[data-meta=author]','Учебная мастерская')
 click('batch')
 p.check('#modalForm [name=author]')
 p.click('#modalForm [type=submit]')
 p.locator('.pThumb').nth(2).click();meta('stage','В процессе');meta('view','Фрагмент');meta('light','УФ')
 assert p.input_value('[data-meta=author]')=='Учебная мастерская'
 click('up');click('down')
 p.select_option('[data-filter=stage]',label='В процессе')
 assert p.locator('.pThumb').count()==1
 click('clear')
 p.select_option('#pSort','name')
 p.locator('.pThumb').nth(1).click();meta('stage','После');meta('view','Общий вид');meta('light','Прямое')
 p.locator('.pThumb').first.click()
 p.wait_for_selector('.pPlane img')
 def dot(x,y):
  pos=p.evaluate("""([x,y])=>{const s=document.querySelector('.pPlane svg'),a=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [a.x,a.y]}""",[x,y])
  p.mouse.click(*pos)
 click('layer:0');click('tool:line');dot(3000,2000);dot(3700,2600);dot(3600,2900);click('finish')
 p.select_option('#pDetail',p.locator('#pDetail option').nth(2).get_attribute('value'))
 click('crop');p.wait_for_selector('.pPlane');click('uncrop')
 click('tool:line');dot(1500,1000);dot(2500,1000);click('finish')
 assert 'Без калибровки' in p.inner_text('.pMeasure')
 click('calibrate')
 p.fill('#fld_mm','100');p.fill('#fld_ref','Контрольная сетка ±1 мм')
 p.check('[name=plane]');p.click('#modalForm [type=submit]')
 assert '100.00 мм' in p.inner_text('.pMeasure')
 click('layer:2');click('tool:polygon')
 for point in [(2400,1600),(3650,1600),(3600,2650)]:dot(*point)
 click('finish')
 assert 'мм²' in p.inner_text('.pMeasure')
 p.select_option('#pLink','work:0')
 click('layer:5');click('tool:point');dot(3000,2000)
 p.select_option('#pLink','lab:probe')
 p.fill('#pLabel','П4')
 p.click('#pStyle summary')
 p.select_option('[data-style=term]',index=1)
 p.select_option('[data-style=source]',index=1)
 assert p.locator('#pSource button').count()==1
 p.click('#pStyle summary')
 click('in');click('rotate');p.wait_for_timeout(200)
 p.set_viewport_size(dict(width=1170,height=800))
 p.wait_for_timeout(200)
 dot(3000,2000)
 p.wait_for_timeout(250)
 assert p.evaluate("""()=>{
  const svg=document.querySelector('.pPlane svg'),img=document.querySelector('.pPlane img');
  const box=img.getBoundingClientRect(),pt=svg.querySelector('polygon').points[0],a=pt.matrixTransform(svg.getScreenCTM());
  const scale=Math.min(box.width/4000,box.height/6000);
  return Math.hypot(a.x-box.x-box.width/2+(pt.y-2000)*scale,a.y-box.y-box.height/2-(pt.x-3000)*scale)<0.2
 }""")
 assert p.evaluate("""()=>{
  const svg=document.querySelector('.pPlane svg'),img=document.querySelector('.pPlane img');
  const box=img.getBoundingClientRect(),center=new DOMPoint(3000,2000).matrixTransform(svg.getScreenCTM());
  return Math.abs(center.x-box.x-box.width/2)<.1&&Math.abs(center.y-box.y-box.height/2)<.1
 }""")
 items=p.evaluate('StudioResearchStore.get("photos:photo-test")')
 print([(s['type'],s['points'][0]) for s in items[0]['shapes']],flush=True)
 assert all(abs(v-expected)<16 for s in items[0]['shapes'][3:] for v,expected in zip(s['points'][0],[3000,2000]))
 assert items[0]['shapes'][2]['links']==['work:0'] and items[0]['shapes'][3]['links']==['lab:probe']
 for _ in range(3):click('rotate')
 click('fit')
 p.set_viewport_size(dict(width=1540,height=980))
 click('tool:pan')
 p.select_option('#pCompare',items[1]['id'])
 p.locator(".pStage img").nth(1).wait_for();p.evaluate("Promise.all([...document.querySelectorAll('.pStage img')].map(i=>i.decode()))".replace("\'",chr(39)))
 p.locator('#photoDesk').evaluate('e=>e.scrollIntoView()')
 p.screenshot(path=str(out/'compare.png'))
 stage=p.locator('.pStage').first
 stage.focus()
 before=stage.locator('.pPlane').bounding_box()
 stage.dispatch_event('wheel',dict(deltaY=-30,ctrlKey=True,clientX=before['x']+200,clientY=before['y']+100,cancelable=True))
 p.wait_for_timeout(200)
 after=stage.locator('.pPlane').bounding_box()
 assert after['width']>before['width']
 assert abs(after['x']+200*after['width']/before['width']-before['x']-200)<2
 stage.dispatch_event('wheel',dict(deltaX=22.5,deltaY=8.4,cancelable=True))
 p.wait_for_timeout(150)
 moved=stage.locator('.pPlane').bounding_box()
 assert abs(moved['x']-after['x']+22.5)<2 and abs(moved['width']-after['width'])<1
 stage.press('Control+0')
 p.wait_for_timeout(180)
 assert abs(stage.locator('.pPlane').bounding_box()['width']-before['width'])<1
 p.select_option('#pMark',items[0]['shapes'][3]['id'])
 p.locator('#pLinks').scroll_into_view_if_needed()
 p.screenshot(path=str(out/'links.png'))
 p.once("dialog",lambda dlg:dlg.accept())
 with p.expect_download() as save:click('export')
 save.value.save_as(out/'map.svg')
 svg=ET.parse(out/'map.svg').getroot()
 assert len(svg.findall('.//{*}polygon'))==1
 with p.expect_download() as save:click('original')
 assert save.value.path().read_bytes()==a
 p.select_option('#pMark',items[0]['shapes'][3]['id'])
 click('go:lab:probe')
 p.click('#lab-list [data-photo-back]')
 p.wait_for_selector('.pThumb')
 assert p.locator('.pThumb').count()==1
 p.click('[data-action=tab][data-id=form]')
 p.wait_for_selector('[data-record="work:0"]',state='attached')
 if os.environ.get("STUDIO_I1"):
  folder=Path(os.environ["STUDIO_I1"])
  p.evaluate("()=>nav('materials')")
  p.frame_locator('#referenceFrame').locator('#diagnosticSearch').wait_for()
  f=next(x for x in p.frames if 'reference.html' in x.url)
  f.fill('#q','Неаполитанская')
  f.locator('.material-card').first.wait_for()
  f.click('#clear');f.click('#diagnosticSearch')
  f.select_option('#sign-color','Жёлтые')
  f.select_option('#sign-element','Sb')
  assert 'Неаполитанская' in f.locator('.matches button').first.inner_text()
  p.keyboard.press('Escape')
  f.evaluate('document.querySelector("#publications").click()')
  f.evaluate("""async()=>{await addPaper(['ru','Исследование микрошлифа','Автор','Учебное издание','https://example.org/qa',''],'Микрошлиф. Первый фрагмент. Второй фрагмент.');search()}""")
  f.fill('#q','Исследование микрошлифа')
  f.locator('#results button',has_text='Читать').first.click()
  f.wait_for_selector('#bookText')
  f.click('#readerLink')
  f.fill('.library-actions input','Первый фрагмент')
  f.click('.library-actions button[type=submit]')
  p.select_option('#fld_doc','photo-test')
  p.click('#modalForm button[type=submit]')
  p.wait_for_function("async()=> getDoc('photo-test').readingLinks.some(x=>x.quote==='Первый фрагмент')")
  f.click('#pdfDismiss')
  f.evaluate('document.querySelector("#treatments").click()')
  f.click('[data-treatment="banner-consolidation"]')
  f.locator('.methodTabs button',has_text='Методика').click()
  title=f.inner_text('#readTitle')
  f.click('#dismiss')
  p.evaluate("""async ([data,title])=>{
   standardBlank={id:'base',name:'Форма 14',data};await saveLibrary([],'base');
   view='photo-test';tab='form';
   const d=getDoc();Object.assign(d,{year:'2020',inventory:'Т-1',subtitle:'Учебный объект'});
   Object.assign(d.form,{paint:'Утрата 5мм.',condition:'Разрыв у кромки.',materials:'Холст, масло',history:'Длинное описание. '.repeat(1850),plan:'Дублирование кромок',rationale:title,deviation:'Согласовано укрепление красочного слоя',after:'Заключение учебной проверки'});
   d.form.workRows.push(['Выполнено дублирование кромок. Картина дублирована на новый холст.','','','','','']);
   const list=await StudioResearchStore.get("photos:photo-test");
   await StudioResearchStore.put("albums:photo-test",[{name:'Тест',id:uid(),t:Album.defaults(),items:list.map(p=>({id:uid(),photo:p.id,section:Album.defaults().sections[0]}))}]);
   render()
  }""",[base64.b64encode((folder/'base.docx').read_bytes()).decode(),title])
  p.locator('[data-action=workTrial]').evaluate("x=>x.click()")
  p.fill('#fld_result','Участок А')
  p.click('#modalForm [type=submit]')
  p.wait_for_function('()=>getDoc().form.workRows.length===3')
  p.locator('[data-action=offlineForm]').evaluate('x=>x.click()')
  p.locator('.review-item',has_text='Сверьте с программой').first.wait_for()
  p.evaluate('()=>document.querySelector("#modal").close()')
  for mode in ['passport','album','combined']:
   start=time.monotonic()
   raw=p.evaluate("""async mode=>{
    const d=structuredClone(getDoc()),list=await StudioResearchStore.get("photos:photo-test"),[a]=await StudioResearchStore.get("albums:photo-test");
    const model=Album.plan(a,list,d,[]);Album.sync(d,model);
    return encodedWord(mode==='passport'?wordDraft(d):await Album.build(model,d,null,mode==='combined'))
   }""",mode)
   (folder/(mode+'.docx')).write_bytes(base64.b64decode(raw))
   print(mode,time.monotonic()-start,flush=True)
  p.evaluate("()=>persist()")
  p.wait_for_function("()=>saveQueue.then(()=>!saveFault)")
  start=time.monotonic()
 p.evaluate("""async()=>{
  const bytes=await projectArchive(false);
  if([...zipUnpack(bytes).keys()].filter(k=>k.startsWith('photos/')).length!==2)throw Error('dedup');
  window.qaZIP=encodedWord(bytes);
 }""")
 items=p.evaluate('StudioResearchStore.get("photos:photo-test")')
 snap=p.evaluate('qaZIP')
 (out/'demo.zip').write_bytes(base64.b64decode(snap))
 # Native snapshots pair state.json with WebKit frames. Browser storage keeps the registry separately.
 registry=p.evaluate("()=>call('load')")
 frames=p.evaluate('async()=>{ProfileStream.start();let a=[],f;while(f=await ProfileStream.next())a.push(f);return a}')
 for mode in ['zip','frames']:
  dest=page()
  if mode=='zip':dest.evaluate('async s=>restoreProjects(Uint8Array.from(atob(s),x=>x.charCodeAt(0)))',snap)
  else:dest.evaluate('async fs=>{for(const f of fs)await ProfileStream.accept(f);if(!ProfileStream.complete())throw Error("frames")}',frames)
  assert dest.evaluate('StudioResearchStore.get("photos:photo-test")')==items
  assert any(x['id']=='probe' for x in dest.evaluate('StudioResearchStore.get("lab:photo-test")'))
  for x in [a,c]:
   h=hashlib.sha256(x).hexdigest()
   assert dest.evaluate('async h=>encodedWord(new Uint8Array(await (await StudioResearchStore.get("original:"+h)).arrayBuffer()))',h)==base64.b64encode(x).decode()
  if os.environ.get("STUDIO_I1"):
   assert dest.evaluate("async()=> (await StudioResearchStore.get('lab:photo-test')).some(x=>x.quote==='Первый фрагмент')")
   assert dest.evaluate("async()=> (await StudioResearchStore.get('albums:photo-test'))[0].items.length===3")
   if mode=="frames":dest.evaluate("state=>call('save',{state})",registry)
   dest.reload();dest.wait_for_function("()=>ready")
   assert dest.evaluate("()=>state.documents[0].form.workRows.length===3 && state.documents[0].form.history.length>30000")
   dest.evaluate("()=>{view='photo-test';tab='form';render()}")
   dest.locator('[data-form=paint]').evaluate("x=>{x.value='После восстановления';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))}")
   dest.wait_for_function("()=>getDoc().form.paint==='После восстановления'")
  print(mode,'OK',flush=True)
 assert not errors,errors
