"""I.2. Two launches, same disposable Chromium profile. Never use live state."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from itertools import product

with TemporaryDirectory() as folder, sync_playwright() as pw:
 errors=[]
 def launch():
  ctx=pw.chromium.launch_persistent_context(folder,offline=True,args=['--allow-file-access-from-files'])
  p=ctx.new_page()
  p.set_default_timeout(6000)
  p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto((Path.cwd()/'Resources/index.html').as_uri())
  p.wait_for_selector('#ri-personal,.passport-header')
  p.locator('#saveLabel').wait_for()
  assert p.locator("#passportBody").is_hidden()
  return ctx,p
 ctx,p=launch()
 p.click('[data-action=addDoc]')
 p.fill('#fld_title','Учебный паспорт')
 p.click('#modalForm button[type=submit]')
 work='[data-passport-status=physical]'
 doc='[data-passport-status=stage]'
 assert p.input_value(work)=='not_started' and p.input_value(doc)=='draft'
 assert p.locator(work+' option').count()==5 and p.locator(doc+' option').count()==4
 p.evaluate("""()=>{
  const d=getDoc(); d.statusEvidence="Архив 18";
  d.issues.push({id:"crit",title:"Контроль",category:categories[0],priority:"critical",status:"open"});
  d.physical="unknown";d.stage="pre_signature";render()
 }""")
 assert p.input_value(work)=='unknown' and p.input_value(doc)=='pre_signature'
 p.locator('[data-form=paint]').evaluate("x=>{x.value='Ввод';x.dispatchEvent(new Event('input',{bubbles:true}))}")
 for a,b in product(['paused','completed','not_started','research','in_progress'],['signed','draft','revision','pre_signature']):
  p.select_option(work,a)
  p.select_option(doc,b)
  assert [a,b]==p.evaluate('()=>[getDoc().physical,getDoc().stage]')
  assert not p.locator('dialog[open]').count()
 assert p.input_value('[data-form=paint]')=='Ввод'
 p.select_option(doc,'signed')
 p.click('[data-action=tab][data-id=checks]')
 assert not p.locator('.optional-checks').evaluate('e=>e.open')
 p.click('.optional-checks summary')
 p.locator('[data-check]').first.check()
 p.locator('[data-check]').nth(1).check()
 p.locator('[data-check]').nth(1).uncheck()
 assert p.input_value(doc)=='signed'
 p.click('[data-action=tab][data-id=audit]')
 assert 'Архив 18' in p.inner_text('#auditEntries')
 p.select_option(work,'paused')
 assert 'Приостановлена' in p.inner_text('#auditEntries')
 p.locator('[data-action=statusNote]').first.click()
 p.fill('#fld_comment','Плановая пауза')
 p.click('#modalForm button[type=submit]')
 assert p.evaluate('()=>getDoc().audit[0].statusComment')=='Плановая пауза'
 p.evaluate("""()=>{reviseSource(getDoc(),'Учебное изменение','QA');update()}""")
 assert p.locator('#statusRisk .notice').count()==1
 p.click('[data-action=editDoc]')
 assert not p.locator('#fld_statusEvidence,#fld_stage,#fld_physical').count()
 p.click('#modalForm button[type=submit]')
 p.evaluate('()=>saveQueue')
 old=p.evaluate('()=>validate(clone(state)).documents[0]')
 assert len([r for r in old['audit'] if 'from' in r])==27
 assert old['checks'][0]['done'] and old['issues'][0]['status']=='open'
 assert old['stage']=='signed' and old['physical']=='paused'
 ctx.close()
 ctx,p=launch()
 p.click('#passportToggle')
 p.locator('#passportList .doc').first.click()
 assert p.evaluate('()=>getDoc()')==old
 assert p.input_value(work)=='paused' and p.input_value(doc)=='signed'
 assert not errors,errors
 ctx.close()
 print('20 combinations, 27 transitions, independent checklist, signature warning and restart OK')
