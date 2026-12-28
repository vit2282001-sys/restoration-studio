from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('build/protocol-review')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_context(offline=True,viewport=dict(width=1440,height=960)).new_page()
 p.set_default_timeout(18000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_selector('#ri-personal')
 p.evaluate('nav("monitor")')
 p.select_option('#feed-source','local')
 p.select_option('#feed-interval','7')
 p.click('[data-action=ri-refresh]')
 p.wait_for_function('async()=> (await StudioResearchStore.get("feed-log"))?.length===2')
 p.wait_for_selector('[data-action=ri-refresh]:has-text("Обновить сейчас")')
 p.get_by_text("Очередь и научные фрагменты",exact=False).first.click()
 p.locator('[data-action=ri-reject]').first.locator('..').locator('summary').first.click()
 p.screenshot(path=str(out/'monitor.png'))
 print(p.evaluate('StudioResearchStore.get("feed-log")'))
 p.click('[data-action=ri-pause]')
 p.wait_for_function('async()=> (await StudioResearchStore.get("feed-settings")).paused')
 p.click('[data-action=ri-pause]')
 p.wait_for_function('async()=> (await StudioResearchStore.get("feed-log"))?.length===4')
 assert 'Обработано 0 ' in p.evaluate('StudioResearchStore.get("feed-log")')[0]
 p.evaluate('nav("methods")')
 p.frame_locator('#referenceFrame').locator('#treatments').click()
 p.wait_for_selector('.nav-row.active[data-id=treatments]')
 assert not errors
 print("D2 OK")
