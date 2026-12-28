from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--allow-file-access-from-files'])
    page = browser.new_page(offline=True)
    page.goto((Path.cwd()/'Resources/index.html').as_uri())
    page.wait_for_function('() => ready')
    fixtures = [
        ({},'', 'Нет текста для проверки', 0),
        ({'condition':'На кромке холста зафиксирован разрыв длиной 4 мм.'},'', 'Проверка формулировок', 0),
        ({'condition':'Грунт плохо держится.', 'researchRows':[['XRF','Очевидно, присутствует свинец.','','']], 'workRows':[['Подкрасить кромку','']], 'decision':'Как новая.'},'', 'Проверка формулировок', 4),
        ({},'На кромке торчащие нити.', 'Проверка формулировок', 1)
    ]
    for index,(form,source,title,count) in enumerate(fixtures):
        page.evaluate("""([form,source,index])=>{
            const id='wording-'+index;
            const doc={id,title:'QA '+index,physical:'unknown',stage:'draft',issues:[],checks:[],milestones:[],audit:[],form,sourceText:source};
            state.documents.push(doc);view=id;tab='form';render();
        }""",[form,source,index])
        page.get_by_role('button',name='Проверить формулировки').click()
        expect(page.locator('#modalBody h3')).to_have_text(title)
        expect(page.locator('#modalBody .modal-scroll > p')).to_contain_text('Замечаний: '+str(count))
        if count:
            page.get_by_role('button',name='Перейти к фрагменту').first.click()
            assert page.evaluate("document.activeElement.value.slice(document.activeElement.selectionStart,document.activeElement.selectionEnd)")
            assert page.evaluate('getDoc().sourceText') == source
        else:
            page.get_by_role('button',name='Закрыть',exact=True).click()
    page.evaluate("""()=>{getDoc().sourceText='\\u0000'.repeat(40);tab='form';render()}""")
    page.get_by_role('button',name='Проверить формулировки').click()
    expect(page.locator('#modalBody h3')).to_have_text('Ошибка анализа')
    browser.close()
