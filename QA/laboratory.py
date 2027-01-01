from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
Path("build/qa-270").mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as td,sync_playwright() as pw:
 ctx=pw.chromium.launch_persistent_context(td,headless=True,args=['--allow-file-access-from-files'])
 p=ctx.new_page()
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e: print(e))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_selector('#ri-personal')
 p.click('[data-action="ri-skip"]')
 p.wait_for_timeout(900)
 p.evaluate('newDoc()')
 p.fill('#modalForm [name=title]','QA 270')
 p.evaluate('document.querySelector("#modalForm").requestSubmit()')
 p.evaluate("nav(state.documents[0].id)")
 p.click('[data-action=tab][data-id=laboratory]')
 p.fill('#lab-form [name=title]','Спектр')
 p.set_input_files('#lab-form input[type=file]',dict(name='test.bin',mimeType='application/octet-stream',buffer=b'\x00\xff123'))
 p.click('#lab-form button')
 p.wait_for_selector('#lab-list button')
 p.reload()
 p.wait_for_timeout(900)
 p.wait_for_function('ready')
 p.evaluate('nav(state.documents[0].id)')
 p.click('[data-action=tab][data-id=laboratory]')
 with p.expect_download() as save:p.locator('#lab-list button',has_text='Сохранить копию').click()
 assert save.value.path().read_bytes()==b'\x00\xff123'
 p.screenshot(path='build/qa-270/13-lab.png')
 p.locator('#lab-list button',has_text='В таблицу исследований').click()
 assert p.input_value('#fld_c0')=='Спектр'
 p.fill('#fld_c1','Результат проверки')
 p.click('#modalForm button[type=submit]')
 assert p.evaluate('getDoc().form.researchRows[0].slice(0,2)')==['Спектр','Результат проверки']
 print('Lab binary roundtrip OK')
 ctx.close()
