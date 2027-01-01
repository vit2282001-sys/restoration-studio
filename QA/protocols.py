from pathlib import Path
from playwright.sync_api import sync_playwright
src=Path.cwd()/'Resources'
out=Path.cwd()/'build'/'protocol-review'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1450,'height':1000})
 p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
 p.goto((src/'reference.html').as_uri()+'#ru/light/embedded-mac/treatments')
 p.wait_for_selector('.treatment-card')
 assert p.locator('.treatment-card').count()==p.evaluate("StudioProtocols.methods.length")
 print(p.evaluate('()=>[document.querySelector("#treatmentTools").offsetHeight,document.body.scrollWidth]'))
 p.screenshot(path=str(out/'catalog.png'))
 p.click("#filtersToggle")
 p.click(".protocol-advanced summary")
 p.select_option('#protocol-author',label='Л. И. Яшкина')
 p.wait_for_timeout(450)
 assert p.locator(".treatment-card").count()==5
 p.select_option('#protocol-author','')
 p.wait_for_timeout(450)
 p.add_style_tag(content='#reader[open]{position:absolute;inset:0 auto auto 0!important;top:0;margin:0 auto;max-height:none!important;height:auto!important;overflow:visible!important}#reading{max-height:none!important;height:auto!important;overflow:visible!important}')
 def shot(name):
  p.locator("#reader[open]").wait_for();p.set_viewport_size({"width":1450,"height":4500})
  p.evaluate('window.scrollTo(0,0)')
  print(name,p.locator("#reader").bounding_box());p.locator('#reader').screenshot(path=str(out/(name+'.png')))
  p.evaluate('document.querySelector("#reader").close()');p.set_viewport_size({"width":1450,"height":1000})
 for id in ['surovov-1979','filatov-transfer','pvb-butt','ak-edge','wood-two','mc-paste']:
  p.click('[data-treatment="'+id+'"]')
  shot(id)
 for name,ids in [('tear',['surovov-1979','pvb-butt']),('wood',['wood-two','wood-regal'])]:
  for id in ids:p.locator('.protocol-card:has([data-treatment="'+id+'"]) input').check()
  p.get_by_text('Сопоставить · 2',exact=True).click()
  shot(name)
  p.get_by_text('Сбросить выбор',exact=True).click()
 p.select_option('#treatmentStatus','operations')
 p.wait_for_timeout(450)
 assert p.locator(".treatment-card").count()==58==p.evaluate("StudioProtocols.operations.length")
 p.goto((src/'index.html').as_uri())
 p.wait_for_function('()=>ready')
 p.evaluate("""()=>{state.documents=[{id:'d1',title:'Учебный',physical:'unknown',stage:'draft',checks:[],issues:[],milestones:[],audit:[],sourceText:'',form:{support:'Прорыв',plan:'Сохранить',rationale:'Исходное'}}];view='d1';tab='form';render()}""")
 p.click('[data-jump=plan]')
 p.select_option('#publishedProtocol','pvb-butt')
 p.get_by_text('В программу',exact=True).click()
 p.click('#cancelModal')
 assert p.evaluate('getDoc().form.plan')=='Сохранить'
 p.get_by_text('В программу',exact=True).click()
 p.fill('#fld_reason','По пробе № 1')
 p.check('[name=confirm]')
 p.click('#modalForm button[type=submit]')
 f=p.evaluate('getDoc().form')
 assert f['plan'].startswith('Сохранить\n') and 'Яшкина' in f['rationale'] and 'По пробе' in f['rationale'] and not f.get('work')
 assert not errors,errors
 print('passed')
