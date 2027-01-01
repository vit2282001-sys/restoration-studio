from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, TemporaryDirectory() as td:
    for step in range(2):
        ctx = pw.chromium.launch_persistent_context(td, args=['--allow-file-access-from-files'])
        p = ctx.new_page()
        p.set_default_timeout(8000)
        p.goto((Path.cwd()/'Resources/reference.html').as_uri()+'#ru/system/web/library')
        p.locator('.d-row').first.wait_for()
        if step == 0:
            for i in range(2):
                p.locator('.desk-line input').nth(i).check()
            for action, name in [('Новая коллекция','Живопись'), ('Создать вложенную','Лаки')]:
                p.get_by_text('Действия', exact=True).first.click()
                p.locator('dialog[open]').get_by_text(action,exact=True).click()
                p.locator('dialog[open] input').fill(name)
                p.locator('dialog[open] input').press('Enter')
                p.get_by_text(name+' · 2',exact=True).wait_for()
        else:
            p.get_by_text('Лаки · 2',exact=True).click()
            assert p.locator('.d-row').count()==2
            print(p.evaluate("""async()=>{
              const rows=Array.from({length:5000},(_,i)=>({id:String(i),title:'Длинное название научной статьи '+i,year:2000+i%25}));
              await StudioResearchStore.put('desk',{});
              const t=performance.now();await deskRender(document.querySelector('#results'),rows,{},pdfRenderToken);
              if(document.querySelectorAll('.d-row').length!==300)throw Error('pagination');
              return ['5000',Math.round(performance.now()-t),'ms']
            }"""))
        ctx.close()
