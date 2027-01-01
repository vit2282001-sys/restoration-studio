"""Isolated round trip. Set STUDIO_BLANK to additionally generate a synthetic passport."""
from pathlib import Path
import base64,os,zipfile
from playwright.sync_api import sync_playwright
T=Path(os.environ.get("T","build/science-i5"))
(T/"after").mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 errors=[]
 def fresh():
  p=b.new_page(offline=True,viewport=dict(width=1280,height=800))
  p.set_default_timeout(4400)
  p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
  p.goto((Path.cwd()/'Resources/index.html').as_uri())
  p.wait_for_function('()=>ready')
  return p
 p=fresh()
 def shot(k):
  p.wait_for_timeout(240)
  p.screenshot(path=str(T/"after"/(k+".png")))
 p.evaluate("""async()=>{
  state.documents=[{id:'p5',title:'Учебный паспорт',physical:'unknown',stage:'draft',checks:[],issues:[],milestones:[],audit:[],form:{researchRows:[['Проба № 3','В пробе № 3 предположительно обнаружен азурит.','','']],decision:'В пробе № 3 установлен азурит.',support:'Холст натянут на деревянный подрамник.'}}];
  await StudioResearchStore.put("lab:p5",[
   {id:"orig",title:"Отобранный образец № 3",instrument:"Оптика",time:"t0"},
   {id:"past",title:"Отклонить · Холст",source:"Условный источник",time:"t1",fragment:"Холст",limits:"Сверить",status:"упоминание",comment:"LEGACYNOTE"},
   {id:"maybe",title:"Принять · Грунт",instrument:"XRF",time:"t2"}]);
  view='p5';tab='form';render();persist();await saveQueue;
 }""")
 before=p.evaluate("getDoc().form")
 labs=p.evaluate('StudioResearchStore.get("lab:p5")')
 p.click('[data-jump=research]')
 p.click('[data-action=offlineForm]')
 tip=p.locator('.review-item').filter(has_text='на чём основан')
 tip.wait_for()
 tip.locator('[data-peer]').click()
 assert 'предположительно' in p.evaluate("document.activeElement.value")
 shot('review')
 tip.locator('[data-wording-index]:not([data-peer])').click()
 assert 'установлен' in p.evaluate("document.activeElement.value")
 tip.locator('[data-include]').check()
 tip.locator('summary').click()
 tip.locator('[data-review=comment]').click()
 tip.locator('[data-comment]').fill('Сопоставить с протоколом')
 tip.locator('[data-review=verify]').click()
 p.click('[data-review=run]')
 p.locator('.review-tools input:not([data-channel])').check()
 tip.locator('[data-include]').check()
 with p.expect_download() as downloading:p.click('[data-review=word]')
 review=T/'specialist.docx'
 downloading.value.save_as(review)
 with zipfile.ZipFile(review) as z:
  xml=z.read("word/document.xml").decode()
  assert all(t in xml for t in ['Сопоставить с протоколом','предположительно','установлен','Рассмотрено'])
 p.click('#modalForm button[type=submit]')
 assert before==p.evaluate("getDoc().form")
 p.click('[data-jump=support]')
 p.focus('[data-form=support]')
 p.keyboard.press("ControlOrMeta+a")
 p.locator('[data-form=support]').evaluate('e=>e.select()')
 p.click('#selectionSearch')
 p.wait_for_selector('.ri-result')
 assert p.input_value('#ri-text')==before['support']
 p.click('[data-action=ri-back]')
 assert p.evaluate('document.activeElement.selectionEnd>document.activeElement.selectionStart')
 p.evaluate("nav('review')")
 p.select_option('#ri-doc','p5')
 p.click('[data-action=ri-review]')
 p.locator('[data-action=ri-decision]').first.wait_for()
 shot('literature')
 p.locator('[data-action=ri-collect]').first.click()
 reject=p.locator('[data-action=ri-decision]').filter(has_text='Отклонить').first
 reject.click()
 p.click('[data-action=ri-review]')
 undo=p.locator('[data-action=ri-decision]').filter(has_text='Отменить').first
 undo.wait_for()
 p.evaluate("()=>{document.querySelector('.ri-result').scrollIntoView()}")
 shot('decision')
 p.evaluate("()=>saveQueue")
 assert before==p.evaluate("getDoc('p5').form")
 assert labs==p.evaluate('StudioResearchStore.get("lab:p5")')
 p.reload()
 p.wait_for_function('()=>ready')
 p.click('[data-id=review]')
 p.select_option('#ri-doc','p5')
 p.click('[data-action=ri-review]')
 undo.wait_for()
 assert p.evaluate("getDoc('p5').reviewLog.length")==2
 assert p.evaluate("getDoc('p5').readingLinks.length")==1
 if os.environ.get("STUDIO_BLANK"):
  data=base64.b64encode(Path(os.environ["STUDIO_BLANK"]).read_bytes()).decode()
  result=p.evaluate("""async data=>{
    standardBlank={id:'base',name:'Форма 14',data};await saveLibrary([],'base');
    return encodedWord(wordDraft(getDoc('p5')))
  }""",data)
  file=T/'passport-test.docx'
  file.write_bytes(base64.b64decode(result))
  with zipfile.ZipFile(file) as z:
   xml=z.read("word/document.xml").decode()
   assert 'предположительно' in xml and 'установлен' in xml and not any(x in xml for x in ('Отклонить','LEGACYNOTE','Сопоставить с протоколом','Принять · Грунт','Рассмотрено'))
 snapshot=p.evaluate("async()=>Array.from(await projectArchive(false,false,getDoc('p5'),false))")
 p=fresh()
 p.evaluate("async a=>restoreProjects(new Uint8Array(a))",snapshot)
 assert before==p.evaluate("getDoc('p5').form")
 assert labs==p.evaluate('StudioResearchStore.get("lab:p5")')
 assert p.evaluate("getDoc('p5').reviewLog.length===2 && getDoc('p5').readingLinks.length===1")
 p.evaluate("()=>{view='p5';tab='form';render()}")
 p.click('[data-jump=research]')
 p.click('[data-action=offlineForm]')
 p.locator('.review-tools input:not([data-channel])').check()
 p.fill('[data-grid=research][data-row="0"][data-col="1"]','Проба № 4. Вероятно, азурит.')
 p.click('[data-review=run]')
 p.locator('.review-word summary').filter(has_text='Повторная сверка').wait_for()
 assert p.locator('[data-peer]').count()==0
 p.evaluate("""()=>{
 const xml='<body xmlns="urn:i5"><p><t>Лабораторные исследования</t></p><tbl><tr><tc><p><t>Вид исследования</t></p></tc><tc><p><t>Результат исследования</t></p></tc></tr><tr><tc><p><t>Проба № 3</t></p></tc><tc><p><t>Предположительно азурит</t></p></tc></tr></tbl><p><t>Заключение</t></p><p><t>Проба № 3 содержит азурит.</t></p></body>';
 const {fields}=StudioWordReview.parse(new DOMParser().parseFromString(xml,'application/xml'),'urn:i5');
 if(!editorialReview(fields,{}).tips.some(t=>t.code==='hypothesis'))throw Error(JSON.stringify(fields));
 }""")
 assert not errors,errors
 print("Review, addressable pair, selection, grouped literature, DOCX, recheck, stale warning, restore and table OK")
 b.close()
