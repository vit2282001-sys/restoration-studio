from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,shutil,subprocess,os,time
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
 t=Path(td)
 for d in ['Resources','Windows']:shutil.copytree(d,t/d,ignore=shutil.ignore_patterns('node_modules'))
 shutil.copytree(os.environ['QA_PDFJS'],t/'Resources/vendor',dirs_exist_ok=True)
 s=subprocess.Popen(['node',str(t/'Windows/Local.cjs')],stdout=subprocess.PIPE)
 try:
  time.sleep(1)
  b=pw.chromium.launch(headless=True);p=b.new_page()
  p.on("dialog",lambda d:d.accept())
  p.goto('http://127.0.0.1:18746/reference.html#ru/system/web/library')
  p.click('#directoryOpen');p.click('#dirAll')
  p.wait_for_selector('#openLibraryResults input');print(p.locator('#openLibraryResults input').count(),flush=True)
  for j in p.evaluate("openCandidates.map((x,i)=>x.id==='ru-396'?-1:i).filter(i=>i>=0)"):
   p.locator('#openLibraryResults input').nth(j).uncheck(timeout=3500)
  assert p.locator("#openLibraryResults input:checked").count()==1
  for i in range(2):
   p.click('#startOpenDownload')
   for _ in range(120):
    if p.evaluate('!!openQueue&&!openQueue.running'):break
    time.sleep(1)
   print(p.inner_text('#openLibraryStatus')[:250],flush=True)
   assert p.evaluate("pdfAll().then(async rows=>rows.length===1 && rows[0].textPages.length>0 && await pdfHash(rows[0].blob)===STUDIO_DOMESTIC.find(x=>x.id==='ru-396').sha256)")
  p.reload();assert p.evaluate("pdfAll().then(rows=>rows.length===1)")
  b.close()
 finally:s.terminate();s.wait()
