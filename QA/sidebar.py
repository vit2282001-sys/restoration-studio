from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--allow-file-access-from-files'])
    page = browser.new_page()
    page.goto((Path.cwd() / 'Resources/index.html').as_uri())
    page.wait_for_function('() => ready')
    expect(page.locator('#passportBody')).to_be_hidden()
    for name in ['archive','library','materials','methods','overview']:
        page.click('[data-action=nav][data-id="'+name+'"]')
        expect(page.locator('#passportToggle')).to_have_attribute('aria-expanded','false')
    page.click('#passportToggle')
    page.evaluate('async()=>{render();persist();await saveQueue}')
    expect(page.locator('#passportBody')).to_be_visible()
    for width, height in [(1440, 900), (1024, 700), (780, 450), (650, 650), (390, 520)]:
        page.set_viewport_size({'width': width, 'height': height})
        for count in (3, 10, 50, 100):
            page.evaluate("""count => {
                state.documents = Array.from({length:count}, (_,index)=>({
                    id:'qa-'+index,title:index===count-1?'Портрет Алёна '+('Длинное название '.repeat(32)):'Паспорт '+index,
                    issues:[],physical:'unknown'
                }));
                renderSidebar();
            }""", count)
            assert page.locator('#passportList .doc').count() == count
            assert page.evaluate("""() => {
                const rect = s=>document.querySelector(s).getBoundingClientRect();
                const a=rect('.passport-add'), l=rect('#passportList'), f=rect('.sidebar-bottom'), side=rect('#sidebar');
                return a.right<=side.right && a.top>=side.top && a.bottom<=l.top && l.bottom<=f.top+1 && f.bottom<=side.bottom+1 && l.height>=27;
            }"""), (width,height,count)
            page.locator('#passportSearch').fill('портрет алена')
            expect(page.locator('#passportList .doc:visible')).to_have_count(1)
            page.locator('#passportSearch').clear()
            page.locator('#passportToggle').click()
            expect(page.locator('#passportBody')).to_be_hidden()
            expect(page.get_by_role('button', name='Добавить паспорт')).to_be_visible()
            page.locator('#passportToggle').click()
            page.locator('#passportList .doc').last.scroll_into_view_if_needed()
            assert page.evaluate("""() => {
                const row = document.querySelector('#passportList .doc:last-of-type');
                const label = row.querySelector('.name');
                return label.scrollWidth>label.clientWidth &&
                    row.getBoundingClientRect().bottom <= document.querySelector('#passportList').getBoundingClientRect().bottom+1;
            }"""), (width,height,count)
    page.click('#passportToggle')
    page.get_by_role('button', name='Добавить паспорт').click()
    expect(page.locator('#modalForm [name=title]')).to_be_visible()
    browser.close()
print('Sidebar: 20 combinations, search, collapse, last row and Add')
