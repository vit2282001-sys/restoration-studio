"""Science review and cross-module regression on a fresh offline browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
out=Path('build/science-i4')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1366,'height':860})
 p.set_default_timeout(5500)
 err=[]
 p.on('pageerror',lambda e:err.append(str(e)))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_function('()=>ready')
 assert p.evaluate("!!window.StudioReview.trials && !!window.StudioScienceReview.ledger")
 assert p.locator('#passportBody').is_hidden()
 p.screenshot(path=str(out/'sidebar.png'))
 p.locator('[data-action=addDoc]').first.click()
 p.fill('#fld_title','Проверка контекста')
 p.click('#modalForm [type=submit]')
 p.click('[data-jump=support]')
 def active(op,yes=True):
  expect(p.locator('#contextPanel [data-context-open="'+op+'"]')).to_have_count(int(yes))
 p.fill('[data-form=support]','Разрыв холста.')
 active('butt')
 p.focus('[data-form=stretcher]')
 active('butt',False)
 p.fill('[data-form=groundDamage]','Выявлен жёсткий кракелюр.')
 active('cupping')
 p.click('[data-context-toggle]')
 p.click('[data-context-toggle]')
 active('cupping')
 p.click('[data-jump=work]')
 p.fill('[data-extra=title]','Удаление лака')
 active('thin')
 p.click('[data-more=work]')
 p.locator('.operation[open] [data-extra=title]').last.fill('Восполнение утрат грунта')
 active('ground')
 active('thin',False)
 p.goto((Path.cwd()/'Resources/reference.html').as_uri()+'#ru/light/embedded-mac/materials')
 p.wait_for_selector('.material-card')
 assert p.evaluate("""()=>{
  for(const t of StudioMaterialUI.entries(studioMaterials.records,'technology')){
   if(t.claims||t.verification!=='Не проверено'||!t.technologyBase.claims)throw Error(t.id);
  }
  for(const m of studioMaterials.records){
   openMaterial(m);
   if(!document.querySelector("#reading .observations")||!document.querySelector("#reading").textContent.includes("Основания сверки"))throw Error(m.id);
   document.querySelector("#reader").close()
  }
  for(const m of STUDIO_RESEARCH_METHODS){
   openResearchMethod(m);
   if(!document.querySelector("#reading").textContent.includes(m.claims[0].text))throw Error(m.id);
   document.querySelector("#reader").close()
  }
  return true;
 }""")
 p.click('#filtersToggle')
 for key,n in [('independent',14),('conflict',2),('plates',4),('unresolved',48),('',109)]:
  p.select_option('#materialStatus',key)
  expect(p.locator('.material-card')).to_have_count(n)
 for w,k in [(1366,'spruce-panel'),(1040,'chrome-green'),(1230,'funori'),(1000,'rabbit-skin-glue'),(900,'hplc'),(1260,'mixed-funori')]:
  p.set_viewport_size({'width':w,'height':840})
  p.evaluate("""k=>{
   const rec=resolveMaterial(k),m=STUDIO_RESEARCH_METHODS.find(r=>r.id===k);
   if(rec)openMaterial(rec);else if(m)openResearchMethod(m);else openProtocol(StudioProtocols.methods.find(x=>x.id===k));
   const target=[...document.querySelectorAll('#reading details')].find(x=>x.firstElementChild.textContent.includes(k==="spruce-panel"?"Микрофотографии в издании":"Основания сверки"));
   if(target){target.open=true;target.scrollIntoView({block:'center'})}
   else document.querySelector("#reading").scrollTop=0;
  }""",k)
  assert p.evaluate("()=>document.querySelector('#reading').scrollWidth<=document.querySelector('#reading').clientWidth+2"),k
  p.locator('#reader').screenshot(path=str(out/(k+'.png')))
  p.click('#dismiss')
 p.click('#diagnosticSearch')
 p.select_option('#sign-element','Co')
 assert p.locator('.matches').count()>0
 p.locator('#sign-element + select').select_option('ambiguous')
 assert not p.locator('.matches').count()
 assert 'Результат неоднозначен' in p.inner_text('#reading')
 assert not err,err
 b.close()
 print('109 materials, 29 methods, 6 views, collapsed folder, review module and ambiguous observation OK')
