from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('build/diagnostic-review')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1280,'height':800})
 p.set_default_timeout(6000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('Error',e)))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_selector('#ri-personal')
 p.evaluate("""async()=>{
 const d={id:"demo",title:"Учебный паспорт",audit:[],milestones:[],issues:[],checks:[],physical:'unknown',stage:'draft',form:{}};
 state.documents=[d];await StudioResearchStore.put('lab:demo',[{id:'s1',title:'Проба № 1',location:'Жёлтый участок',fragment:'Сохранить'}]);nav('materials')
 }""")
 f=p.frame_locator('#referenceFrame')
 f.locator('#diagnosticSearch').click()
 f.locator('#sign-color').select_option('Жёлтые')
 f.locator('#sign-element').select_option('Sb')
 f.get_by_text('К лабораторной пробе…',exact=True).first.click()
 p.select_option('#modalBody select','0')
 p.fill('#fld_note','Сопоставить с данными шлифа')
 p.once('dialog',lambda d:d.dismiss())
 p.keyboard.press('Escape')
 assert p.is_visible('#modal')
 p.check('#modalBody input[name=confirmed]')
 p.screenshot(path=str(out/'confirm.png'))
 p.click('#modalForm button[type=submit]')
 p.wait_for_selector('#modal',state='hidden')
 rows=p.evaluate("StudioResearchStore.get('lab:demo')")
 assert rows[0]['fragment']=='Сохранить' and rows[0]['hypotheses'][0]['materialId']=='naples-yellow'
 p.evaluate("""()=>modal('Длинная запись','Тест',area('Запись','reason','')+'<p>Описание</p>'.repeat(100),()=>true)""")
 y=p.locator('#cancelModal').bounding_box()['y']
 p.locator('.modal-scroll').evaluate('e=>e.scrollTop=850')
 assert p.locator('#cancelModal').bounding_box()['y']==y
 p.keyboard.press('Escape')
 p.wait_for_selector("#modal",state="hidden")
 assert not errors
 print('Attach OK')
