from pathlib import Path
from playwright.sync_api import sync_playwright, expect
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
  p.locator('.d-row').first.wait_for()
  p.evaluate("""()=>{
    const issue=STUDIO_DOMESTIC.find(x=>x.id==='ru-900020');
    q.value=issue.title;
    return renderPdfLibrary();
  }""")
  p.get_by_role('button',name='Скачать PDF',exact=True).click()
  record=p.evaluate("""async()=>{
    await startOpenDownload();
    const r=(await pdfAll()).find(r=>r.sourceId==='ru-900020');
    if(!r)throw Error(JSON.stringify(openQueue?.errors));
    if(r.pageCount!==372||!r.textPages.some(p=>p.page===209&&/Scythian Animal Style/i.test(p.text)))throw Error('PDF index');
    return [r.sha256,r.size,r.textPages.length];
  }""")
  print(record,flush=True)
  p.reload()
  p.locator('.d-row').first.wait_for()
  p.evaluate("""async()=>{
    const record=(await pdfAll()).find(r=>r.sourceId==='ru-900020');
    q.value=record.title;await renderPdfLibrary();
  }""")
  p.get_by_text('Содержание выпуска',exact=True).click()
  p.get_by_role('button',name='Scythian Animal Style in Traditional Forms of Folk Art of Tuvans · стр. 209').click()
  expect(p.locator('#pdfPage')).to_have_value('209')
  print('Opened actual article on page 209',flush=True)
  b.close()
 finally:s.terminate();s.wait()
