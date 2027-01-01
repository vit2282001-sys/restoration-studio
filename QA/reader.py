"""Offline flow with an isolated, synthetic document and no network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('build/reader-review')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True,viewport={'width':1366,'height':768})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_selector('#ri-personal')
 p.evaluate("""async()=>{
  state.documents=[{id:'demo',title:'Учебный паспорт',audit:[],milestones:[],issues:[],checks:[],physical:'unknown',stage:'draft',form:{}}];
  nav('materials')
 }""")
 p.frame_locator('#referenceFrame').locator('#diagnosticSearch').wait_for()
 f=next(x for x in p.frames if 'reference.html' in x.url)
 f.evaluate('document.querySelector("#publications").click()')
 assert f.evaluate("""async()=>{
 const x=Reader.extract('<main><iframe src="https://invalid.invalid/"></iframe><script>alert()</script><a href="javascript:alert(1)">Проверка</a><p onmouseover="alert()">Текст</p></main>',"https://example.org/");
 if(/iframe|script|onmouseover|javascript:/.test(x.html))return false;
 if(records.some(x=>x.author.includes('Бринцев')&&x.medium.includes('architecture')))return false;
 if(!records.some(x=>x.title.includes('зданиях')&&x.medium.includes('architecture')))return false;
 await addPaper(['ru','Исследование микрошлифа','Автор','Учебное издание','https://example.org/qa',''], 'Микрошлиф. Первый фрагмент. Второй фрагмент. Сопоставление слоёв.');
 search();return true;
 }""")
 f.fill('#q','Исследование микрошлифа')
 f.locator('#results button',has_text='Читать').first.click()
 f.wait_for_selector('#bookText')
 f.fill('#pdfFind','фрагмент')
 f.click('#pdfFindNext');f.click('#pdfFindNext')
 assert '2 / 2' in f.inner_text('#pdfReadStatus')
 f.click('#pdfBookmark')
 f.locator('#pdfTextHits button').first.wait_for()
 f.click('#readerNote')
 f.fill('.library-actions input','Проверить слой')
 f.click('.library-actions button[type=submit]')
 f.wait_for_function("async()=>await StudioResearchStore.get('note:'+activePdfRecord.id+':1')==='Проверить слой'")
 f.click('#readerLink')
 f.fill('.library-actions input','Первый фрагмент')
 f.click('.library-actions button[type=submit]')
 p.wait_for_selector('#fld_doc')
 p.select_option('#fld_doc','demo')
 p.screenshot(path=str(out/'link.png'))
 p.click('#modalForm button[type=submit]')
 p.wait_for_function("async()=>getDoc('demo').readingLinks?.[0]?.quote==='Первый фрагмент' && !(await StudioResearchStore.get('lab:demo'))?.length")
 f.click('#pdfDismiss')
 assert f.input_value('#q')=='Исследование микрошлифа'
 f.evaluate('document.querySelector("#treatments").click()')
 f.click('[data-treatment="banner-consolidation"]')
 f.wait_for_selector('.methodTabs')
 f.locator('.methodTabs button',has_text='Связанные материалы').click()
 assert 'Хоругвь' in f.inner_text('#reading')
 f.locator('.methodTabs button',has_text='Методика').click()
 assert 'Нанесение' in f.inner_text('#reading')
 f.click('#dismiss')
 assert not errors,errors
 print('Reader QA passed')
