from playwright.sync_api import sync_playwright
from pathlib import Path
import os
T=Path(os.environ.get("T","build/science-i5"))/"after"
T.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=["--allow-file-access-from-files"])
 p=b.new_page(offline=True,viewport=dict(width=1280,height=800))
 p.set_default_timeout(3700)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)),print(e)))
 p.goto((Path.cwd()/"Resources/index.html").as_uri())
 p.wait_for_function("()=>ready")
 def shot(k):
  p.wait_for_timeout(240)
  p.screenshot(path=str(T/(k+".png")))
 p.evaluate("""localStorage.setItem('studio.catalog.v1.materials',JSON.stringify({mode:'cards',hide:[2],group:false}))""")
 p.click('[data-id=materials]')
 f=p.frame_locator('#referenceFrame').locator
 f('.material-card').first.wait_for()
 print("all",f('.material-card').count())
 shot('first')
 f('button[data-type=pigments][data-color=""]').click()
 f('button[data-color="Синие"]').click()
 shot('blue')
 def size():
  return f('#results').evaluate("e=>[e.childElementCount,e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth,document.body.scrollWidth,innerWidth]")
 print("fit",size(),flush=True)
 f('.entry-title').filter(has_text='Смальта').first.click()
 shot('detail')
 print('split',size())
 assert size()[0]==12 and size()[1]==size()[2] and size()[5]==size()[6]
 f('.entry-title').filter(has_text='Смальта').first.press("ArrowDown")
 assert "Берлинская" in f('#readTitle').inner_text()
 p.keyboard.press("ArrowUp")
 assert "Смальта" in f('#readTitle').inner_text()
 f('.observations summary').filter(has_text='поляризованный').click()
 shot('detail')
 f('#jumpEvidence').click()
 f('.observations').hover()
 p.mouse.wheel(0,142)
 shot('source')
 f('#dismiss').click()
 assert f('.material-card[aria-current=true]').count()==1
 for w,h in [(1440,900),(820,740),(390,680),(1280,800)]:
  p.set_viewport_size(dict(width=w,height=h))
  f('html').evaluate("""(e,w)=>{e.dataset.theme=w==1440?'dark':'light';e.style.fontSize=w==820?'125%':''}""",w)
  f('.entry-title').filter(has_text='Смальта').first.click()
  print(w,size(),flush=True)
  assert size()[5]==size()[6]
  assert f('#dismiss').bounding_box()['x']<w
  if w!=1280:shot('width-'+str(w))
  f('#dismiss').click()
 f('.catalog-switch button').last.click()
 assert f('.sample-entry').count()==12
 p.click('[data-id=treatments]')
 f('.treatment-card').first.wait_for()
 shot('methods')
 print('method count',f('.treatment-card').count())
 for k in ('surovov-1979','pvb-butt'):
  f('.protocol-card:has([data-treatment="'+k+'"]) input').check()
 f('[data-treatment=pvb-butt]').click()
 f('.methodTabs').wait_for()
 f('#dismiss').click()
 f('.compare-bar button').first.click()
 assert f('.protocol-grid article').count()==2
 f('#dismiss').click()
 p.click('[data-id=materials]')
 f('.sample-entry').first.wait_for()
 assert f('.sample-entry').count()==57
 assert not errors
 b.close()
