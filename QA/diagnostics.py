from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path("build/diagnostic-review")
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1280,'height':800})
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('error',e)))
 p.set_default_timeout(4000)
 p.goto((Path.cwd()/'Resources/reference.html').as_uri()+'#ru/light/embedded-mac/materials')
 def shot(k):p.screenshot(path=str(out/(k+'.png')))
 p.wait_for_selector('.material-card')
 print(p.locator('.material-card').count())
 p.click('#filtersToggle')
 p.select_option('#catalogMode','list')
 shot('list')
 p.check('#catalogGrouping')
 p.locator('.catalog-group summary').first.click()
 assert not p.locator('.catalog-group').first.evaluate('e=>e.open')
 p.select_option('#catalogMode','palette');shot('palette')
 p.select_option('#catalogMode','table')
 p.click('.columns summary')
 p.locator('.columns input').last.uncheck()
 assert p.locator('table').first.locator('th').count()==4
 p.reload()
 p.wait_for_selector('table')
 p.click('#filtersToggle')
 assert p.input_value('#catalogMode')=='table'
 p.uncheck('#catalogGrouping')
 shot('table')
 p.select_option('#catalogMode','list')
 for key in ['naples-yellow','lead-tin-yellow','egyptian-blue','smalt','azurite','lapis','lead-white','zinc-white','titanium-white','chalk','gypsum','animal-glue','linseed-oil','cotton-canvas']:
  p.fill('#q',key);p.locator('.entry-title').first.click()
  assert p.locator('#readTitle').inner_text()==p.evaluate('k=>resolveMaterial(k).name',key)
  assert p.locator('#reading .observations').count()
  y=p.locator('#dismiss').bounding_box()['y']
  if key=='naples-yellow':shot('opening')
  p.locator('#reading').evaluate('e=>e.scrollTop=e.querySelector(".observations").offsetTop-110')
  assert abs(p.locator('#dismiss').bounding_box()['y']-y)<1
  shot(key)
  p.keyboard.press('Escape')
  assert not p.locator('#reader').is_visible() and p.input_value('#q')==key
 p.click('#clear');p.click('#diagnosticSearch')
 p.select_option('#sign-color','Жёлтые')
 p.select_option('#sign-element','Sb')
 assert 'Неаполитанская' in p.locator('.matches button').first.inner_text()
 shot('reverse')
 p.locator('.matches button').first.click()
 p.click('#jumpEvidence')
 p.click('#readingBack')
 assert p.input_value('#sign-element')=='Sb'
 p.keyboard.press('Escape')
 for k in ['micro','research','treatments','publications','pdfs']:
  p.click('#'+k)
  if k!='pdfs':p.click('#filtersToggle')
  p.select_option('#catalogMode','table')
  p.wait_for_selector('#results tbody tr')
  print(k,p.locator('tbody tr').count())
  shot(k)
  p.select_option('#catalogMode','list')
  p.wait_for_selector('.compact-entry')
  p.locator('.entry-title').first.click()
  p.wait_for_selector('#reader[open]')
  p.keyboard.press('Escape')
  if k=='pdfs':p.select_option('#catalogMode','cards')
 for w,h in [(1440,900),(1024,680),(760,620),(390,720)]:
  p.set_viewport_size({'width':w,'height':h});p.evaluate('document.querySelector("#materials").click()')
  print(w,p.evaluate('document.documentElement.scrollWidth'))
  p.locator('.entry-title').first.click()
  assert p.locator('#dismiss').bounding_box()['x']<w
  p.keyboard.press('Escape')
 assert not errors
 print('OK')
