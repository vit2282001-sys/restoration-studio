"""Offline I.3 regression. Empty, disposable browser. No museum data."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--allow-file-access-from-files'])
    p=browser.new_page(offline=True)
    p.set_default_timeout(6500)
    errors=[]
    p.on('pageerror', lambda e:errors.append(str(e)))
    p.goto((Path.cwd()/'Resources/index.html').as_uri())
    p.wait_for_function('()=>ready')
    p.locator('[data-action=addDoc]').first.click()
    p.fill('#fld_title','Учебный паспорт')
    p.click('#modalForm [type=submit]')
    p.click('[data-jump=plan]')
    p.fill('[data-form=plan]','Осмотр\nФотофиксация')
    p.click('[data-jump=work]')
    assert not p.input_value('[data-grid=work][data-col="0"]')
    p.fill('[data-grid=work][data-col="0"]','Мастерская по деревообработке. Профилактическая заклейка.')
    p.fill('[data-extra=title]','Осмотр')
    p.fill('[data-grid=work][data-col="4"]','Фамилия исполнителя '*8)
    p.fill('[data-grid=work][data-col="3"]','Состав\n'*50)
    p.wait_for_timeout(650)
    assert 'Тополевая доска' not in p.inner_text('#contextPanel')
    for w,h in [(1280,800),(1440,950),(1470,956),(1024,700)]:
        p.set_viewport_size(dict(width=w,height=h))
        for _ in range(2):
            p.wait_for_timeout(200)
            assert p.evaluate("""()=>[...document.querySelectorAll('.operation textarea')].every(x=>{
             const r=x.getBoundingClientRect(),box=x.closest('.operation').getBoundingClientRect();
             return r.right<=box.right && x.scrollWidth<=x.clientWidth+2 && x.scrollHeight<=x.clientHeight+3
            })""")
            p.click('[data-context-toggle]')
    p.click('[data-op=plan]')
    for x in p.locator('.operation aside input').all():
        x.check()
    p.click('[data-op=hide]')
    p.click('[data-op=copy]')
    p.fill('.operation[open] [data-extra=title]','Снимок')
    p.click('.operation[open] [data-op=up]')
    assert p.evaluate('()=>getDoc().operationInfo.map(x=>[x.title,x.plan.length])')==[['Снимок',2],['Осмотр',2]]
    p.click('.operation[open] [data-op=references]')
    p.click('#modalForm [type=submit]')
    assert p.input_value('.operation[open] [data-extra=sources]')
    p.click('.operation[open] .operation-body .expand-text')
    p.fill('.large-field textarea','Строка 1\nСтрока 2')
    p.click('.large-field button')
    assert p.evaluate('()=>getDoc().form.workRows[0][0]')=='Строка 1\nСтрока 2'
    p.click('[data-more=work]')
    assert p.locator('.operation').count()==3
    p.evaluate('async()=>{await saveQueue;validate(state)}')
    assert not errors,errors
    browser.close()
    print('I.3 operations, layout, links, validation OK')
