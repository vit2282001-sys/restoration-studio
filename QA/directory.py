from pathlib import Path
import json
from playwright.sync_api import sync_playwright,expect
root=Path.cwd()
data=json.loads((root/'Resources/library-manifest.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--allow-file-access-from-files'])
 p=b.new_page(viewport={'width':1420,'height':1000})
 p.on("dialog",lambda d:d.accept())
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'Resources/reference.html').as_uri()+'#ru/system/web/library')
 p.click('#directoryOpen')
 expect(p.locator('.directory-row')).to_have_count(len(data['organizations']))
 p.fill('#directoryQuery','ГосНИИР')
 Path('build/qa-270').mkdir(exist_ok=True,parents=True)
 p.screenshot(path='build/qa-270/15-directory.png')
 p.click('#directoryClose');p.click('#dirGos')
 expect(p.locator('#count')).to_contain_text('ГосНИИР')
 print('GosNIIR',p.locator('.d-row').count())
 assert p.locator('.d-row').count()>=170
 p.screenshot(path='build/qa-270/16-gos.png')
 p.click('#directoryOpen')
 p.click('#dirAll')
 expect(p.locator('.open-candidate')).to_have_count(5)
 p.click('#closeOpenLibrary')
 p.evaluate("""async()=>{const data={...directory,revision:directory.revision+1};
 const checksum=await pdfHash(new Blob([JSON.stringify(data)]));
 try {await updateDirectory({...data,revision:data.revision+1,checksum}); throw Error('accepted corruption')}
 catch(e){if(!e.message.includes('SHA-256')) throw e}
 await updateDirectory({...data,checksum})}""")
 p.reload();p.click('#directoryOpen');expect(p.locator('#dirUndo')).to_be_visible()
 p.click('#dirUndo');expect(p.locator('#dirUndo')).to_be_hidden()
 assert p.evaluate("directory.revision")==data['revision']
 assert not errors,errors
 print('Update and rollback OK')
 b.close()
