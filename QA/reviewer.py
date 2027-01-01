"""Offline UI round trip on synthetic documents, no user profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1366,'height':768})
 p.set_default_timeout(6000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('dialog',lambda dialog:dialog.accept())
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_function('()=>ready')
 p.evaluate("""()=>{
 const doc={id:"H",title:"Учебная картина",year:"1850",physical:"unknown",stage:"draft",checks:[],issues:[],milestones:[],audit:[],sourceText:"",form:{
  supportDamage:"Разрыв длинной 9 мм.",researchRows:[["РФА","Однозначно идентифицирован пигмент киноварь.","",""]],
  workRows:[["Планируется укрепление.","08.05.2024 — 02.05.2024","Клей 5 %","Клей 8 %","",""]],
  after:"См. фото 17.",albumRows:[["","Фото 1.","1","test"]],albumReferences:[{book:"x",id:"y",field:"supportDamage",index:-1,last:" (Фото 1)"}]}};
 state.documents=[doc];validate(state);view=doc.id;tab='issues';render();
 }""")
 p.locator('[data-action=reviewPassport]').click()
 cards=p.locator('.review-item')
 item=cards.filter(has_text='переход от элемента')
 item.locator('summary').click()
 folder=Path("build/qa-H");folder.mkdir(exist_ok=True,parents=True)
 p.screenshot(path=str(folder/'panel.png'))
 item.locator('[data-review=source]').click()
 frame=p.frame_locator('#referenceFrame')
 expect(frame.locator('#pdfViewer')).to_have_attribute("open","")
 expect(p.locator('#referenceFrame')).to_have_attribute('data-review-page','7')
 expect(frame.locator('#pdfPage')).to_have_value('7')
 p.locator('#contextClose').click()
 item.locator('[data-review=comment]').click()
 item.locator('[data-comment]').fill("Сверить протокол.")
 item.locator('[data-review=verify]').click()
 expect(item).to_have_count(0)
 p.locator('[data-review=run]').click()
 p.locator('.review-tools input:not([data-channel])').check()
 expect(item.locator('[data-comment]')).to_have_value('Сверить протокол.')
 typo=cards.filter(has_text='протяжённости')
 typo.locator('summary').click()
 typo.locator('[data-review=apply]').click()
 expect(p.locator('[data-form=supportDamage]')).to_have_value("Разрыв длиной 9 мм.")
 p.locator('.review-tools > details:not(.review-filters)').last.locator('summary').first.click()
 p.locator('[data-review=undo]').click()
 expect(p.locator('[data-form=supportDamage]')).to_have_value("Разрыв длинной 9 мм.")
 p.wait_for_selector('.review-tools')
 assert p.evaluate("()=>validate(state).documents[0].reviewHistory[0].undone")
 assert not errors,errors
 print('H offline UI OK')
