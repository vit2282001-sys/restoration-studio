from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
with sync_playwright() as pw,TemporaryDirectory() as td:
 browser=pw.chromium.launch(headless=True,args=['--allow-file-access-from-files'])
 for i in [0,1]:
  ctx=browser.new_context(viewport={'width':1400,'height':1000})
  p=ctx.new_page();p.set_default_timeout(6000)
  p.on("pageerror",lambda e: print(e))
  p.goto((Path.cwd()/'Resources/index.html').as_uri())
  p.wait_for_selector('#ri-personal');p.click('[data-action="ri-skip"]');p.wait_for_timeout(800)
  if not i:
   p.evaluate('newDoc()');p.fill('#modalForm [name=title]','QA');p.evaluate('document.querySelector("#modalForm").requestSubmit()')
   p.evaluate("""async()=>{await addLab(state.documents[0],{title:"XRF",attachment:new File(["abc"],"sample.bin")})}""")
   p.evaluate('nav("library")')
   f=p.frame_locator('#referenceFrame')
   f.locator('#pdfScope').select_option('desk')
   f.locator('.d-row').first.wait_for()
   print("rows",f.locator('.d-row').count())
   p.screenshot(path='build/qa-270/14-desk.png')
   title=f.locator('.d-row.chosen').inner_text()
   f.get_by_text("К паспорту",exact=True).first.click()
   p.wait_for_selector('#fld_doc')
   assert p.locator('#fld_doc option').count()==1
   target=p.locator('#fld_target option').filter(has_text='Исследование · XRF')
   p.select_option('#fld_target',target.get_attribute('value'))
   p.evaluate('document.querySelector("#modalForm").requestSubmit()')
   p.wait_for_timeout(500)
   assert p.evaluate("StudioResearchStore.get(labKey(state.documents[0])).then(rows=>rows.length===1&&state.documents[0].readingLinks[0].publicationTarget.id===rows[0].id)")
   p.evaluate("nav(state.documents[0].id);tab='laboratory';render()")
   p.locator('#lab-list summary').filter(has_text='Подборка источников').click()
   p.get_by_text("К публикации",exact=True).click()
   f.locator(".d-row.chosen").wait_for()
   assert f.locator(".d-row.chosen").inner_text()==title
   data=p.evaluate('async()=>Array.from(await projectArchive(true))')
  else:
   result=p.evaluate("""async a=>{await restoreProjects(new Uint8Array(a));const rows=await StudioResearchStore.get(labKey(state.documents[0]));return [rows.length, state.documents[0].readingLinks[0].publicationTarget.id===rows[0].id,new TextDecoder().decode(rows.at(-1).attachment.bytes)]}""",data)
   print(result);assert result==[1,True,"abc"]
  ctx.close()
