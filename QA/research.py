"""Run Chromium against a disposable copy of the Windows origin. Set STUDIO_LIVE=1 for public API/download checks."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
import hashlib, os, shutil, subprocess, time, zipfile
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
output = root / 'build' / 'qa-270'
output.mkdir(exist_ok=True, parents=True)
live = os.getenv('STUDIO_LIVE') == '1'
sample = 'Проведена Raman-спектроскопия киновари.'
url = 'http://127.0.0.1:18746/'

def wait_for(predicate, seconds=12):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(.15)
    raise AssertionError('Condition timed out')

def test(tmp, pw):
    errors, public = [], []
    def open_session():
        context = pw.chromium.launch_persistent_context(tmp / 'profile', headless=True,
            viewport={'width': 1460, 'height': 1040}, accept_downloads=True)
        page = context.new_page()
        page.set_default_timeout(12000)
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.on('request', lambda r: public.append(r.url) if r.url.startswith('https:') else None)
        page.on('dialog', lambda d: d.accept())
        page.goto(url)
        return context, page

    ctx, p = open_session()
    def nav(name):
        p.click('#sidebar [data-id="'+name+'"]')
    def action(name):
        p.click('[data-action="ri-'+name+'"]')
    def shot(name):
        p.wait_for_timeout(250)
        p.screenshot(path=output / (name+'.png'),animations='disabled')

    p.wait_for_selector('#ri-personal')
    p.check('input[value="Иконопись"]')
    p.check('input[value="Станковая живопись"]')
    p.fill('#ri-materials','Киноварь, левкас')
    p.fill('#ri-methods','Raman, XRF')
    p.uncheck('#ri-auto')
    shot('01-profile')
    action('saveArchive')
    p.wait_for_selector('#ri-stage')
    folder = tmp / 'archive'
    folder.mkdir()
    original = folder / 'Паспорт 01.txt'
    original.write_text('1. Исследования\n'+sample+'\nВыполнена расчистка на пробном участке.\n10.3390/min14060557', encoding='utf-8')
    (folder / 'Паспорт 02.md').write_text('Икона. Древесина и левкас. Обнаружен кракелюр.\nПланируется укрепление.', encoding='utf-8')
    digest = hashlib.sha256(original.read_bytes()).digest()
    with p.expect_file_chooser() as picker:
        action('folder')
    picker.value.set_files(folder)
    expect(p.locator('#ri-import')).to_contain_text('Добавлено 2')
    assert digest == hashlib.sha256(original.read_bytes()).digest()
    p.locator('.ri article summary').first.click()
    shot('02-archive')
    nav('review')
    p.fill('#ri-text',sample)
    action('review')
    expect(p.locator('.ri-result').first).to_contain_text('стр. 17')
    shot('03-review')
    p.locator('.ri-result').first.scroll_into_view_if_needed()
    shot('04-evidence')
    with p.expect_download() as download:
        action('export')
    report = output / 'Review.docx'
    download.value.save_as(report)
    with zipfile.ZipFile(report) as z:
        doc = ''.join(ElementTree.fromstring(z.read('word/document.xml')).itertext())
        assert 'Литература' in doc and '10.3390/min14060557' in doc and 'стр. 17' in doc
    nav('archive')
    p.select_option('#ri-stage','working')
    files = [original,report]
    if os.getenv('QA_PDFJS'):
        files.append(next((tmp/'Resources/open-pdfs').glob('ru-nt66-003.pdf')))
    with p.expect_file_chooser() as picker:
        action('files')
    picker.value.set_files(files)
    expect(p.locator('#ri-import')).to_contain_text('Добавлено %d · пропущено 1 · ошибок 0'%(len(files)-1))
    assert not public, public
    print('Local review, Word, folder, archive formats, deduplication, privacy OK', flush=True)
    nav('monitor')
    p.wait_for_selector('.ri-post')
    if live:
        action('refresh')
        wait_for(lambda:p.evaluate("StudioResearchStore.get('monitor').then(x=>x?.history?.length===1)"),60)
        status=p.evaluate("StudioResearchStore.get('monitor').then(x=>x.status)")
        print('Live digest',status,flush=True)
        assert p.evaluate("StudioResearchStore.get('monitor').then(x=>x.items.length>0)"),status
        p.select_option('#ri-day',index=1)
    shot('05-monitor')
    p.locator('[data-action="ri-bookmark"]').first.click()
    p.click('[data-action="ri-filter"][data-key=saved]')
    expect(p.locator('.ri-post')).to_have_count(1)
    assert all('Паспорт' not in x and '01.txt' not in x for x in public)
    if live:
        nav('review')
        p.fill('#ri-text',sample+' Инвентарный код PRIVATE731.')
        action('review')
        action('online')
        wait_for(lambda: 'Crossref' in p.inner_text('#ri-network'),60)
        assert not any('PRIVATE731' in x for x in public)
        print('Live review',p.inner_text('#ri-network'),flush=True)
    nav('library')
    f = p.frame_locator('#referenceFrame')
    expect(f.locator('.d-row').first).to_be_visible()
    f.locator('#pdfScope').select_option('all')
    expect(f.locator('.pdf-card')).to_have_count(22)
    f.locator('#pdfScope').select_option('ru')
    expect(f.locator('.pdf-card')).to_have_count(16)
    wait_for(lambda: f.locator('.pdf-cover img').first.evaluate('x=>x.naturalHeight>0'))
    shot('06-library')
    f.locator('#catalogMode').select_option('list')
    expect(f.locator('.compact-entry')).to_have_count(16)
    expect(f.locator('.pdf-cover')).to_have_count(0)
    shot('07-list')
    f.locator('#catalogMode').select_option('cards')
    f.locator('#pdfScope').select_option('saved')
    expect(f.locator('.pdf-card')).to_have_count(1)
    f.locator('#pdfScope').select_option('all')
    f.locator('#domesticDownload').click()
    expect(f.locator('.open-candidate')).to_have_count(p.evaluate('STUDIO_DOMESTIC.length'))
    shot('08-downloads')
    if live:
        frame = next(frame for frame in p.frames if 'reference.html' in frame.url)
        frame.evaluate("openLibraryResults.querySelectorAll('input').forEach((el,i)=>{if(i>0)el.click()})")
        f.locator('#startOpenDownload').click()
        wait_for(lambda:frame.evaluate("!!openQueue && !openQueue.running"),60)
        msg=f.locator('#openLibraryStatus').inner_text()
        print('Live PDF',msg,flush=True)
        assert 'добавлено 1' in msg,msg
        if os.getenv('QA_PDFJS'):
            assert frame.evaluate("pdfAll().then(rows=>rows[0].textPages.length>0 && rows[0].preview.startsWith('data:image/jpeg'))")
        assert frame.evaluate("pdfAll().then(async rows=>rows.length===1 && rows[0].blob instanceof Blob && await pdfHash(rows[0].blob)===STUDIO_DOMESTIC[0].sha256)")
        f.locator('#startOpenDownload').click()
        expect(f.locator('#openLibraryStatus')).to_contain_text('уже есть 1')
    f.locator('#closeOpenLibrary').click()
    nav('profile')
    shot('09-preferences')
    nav('settings')
    p.locator('.ri summary').click()
    p.locator('#key-core').scroll_into_view_if_needed()
    shot('10-settings')
    ctx.close()
    ctx,p = open_session()
    p.wait_for_selector('#sidebar [data-id=archive]')
    nav('archive')
    expect(p.locator('.ri article')).to_have_count(1+len(files))
    nav('profile')
    expect(p.locator('input[name=specialties]:checked')).to_have_count(2)
    assert not p.is_checked('#ri-auto')
    if live:
        nav('library')
        p.frame_locator('#referenceFrame').locator('#pdfScope').select_option('all')
        expect(p.frame_locator('#referenceFrame').locator('.pdf-card')).to_have_count(23)
    # Exercise upgrade and daily scheduling in this temporary profile only.
    p.goto(url+'reference.html')
    p.evaluate("""async()=>{
      const record=STUDIO_OPEN_PDF_CATALOG[0];
      const blob=await (await fetch(record.file)).blob();
      await pdfPut({id:"old",blob,filename:"legacy.pdf",title:record.title,sha256:record.sha256,custom:"preserved"});
      const state=await getPdfUiState();
      state.history.old={lastPage:3};state.bookmarks.old=[{page:2}];await setPdfUiState(state);
      const old=await StudioResearchStore.get("profile");
      await StudioResearchStore.put("profile",{...old,auto:true});
      await StudioResearchStore.put("monitor",{history:[],items:[],lastDay:"2000-01-01"});
    }""")
    requests=[]
    def api(route):
        requests.append(route.request.url)
        route.fulfill(json={'results':[]},headers={'Access-Control-Allow-Origin':'*'})
    import re
    p.route(re.compile("^https://"),api)
    p.evaluate("""async()=>{
      for(const id of Object.keys(StudioScholar.providers))
        await StudioResearchStore.remove("search|"+id+"|true");
    }""")
    p.goto(url)
    wait_for(lambda: p.evaluate("StudioResearchStore.get('monitor').then(x=>x.lastDay===StudioScholar.today())"))
    assert len(requests)==4,(requests,p.evaluate("StudioResearchStore.get('monitor').then(x=>x.status)"),public)
    p.reload()
    p.wait_for_selector('#sidebar [data-id=profile]')
    p.wait_for_timeout(350)
    assert len(requests)==4
    nav("profile")
    action("clear")
    wait_for(lambda:p.evaluate("StudioResearchStore.get('profile').then(x=>!x.personal&&!x.auto&&!x.specialties.length)"))
    nav('archive')
    expect(p.locator('.ri article')).to_have_count(1+len(files))
    p.locator('[data-action="ri-remove"]').first.click()
    expect(p.locator('.ri article')).to_have_count(len(files))
    assert original.exists() and digest==hashlib.sha256(original.read_bytes()).digest()
    p.goto(url+'reference.html')
    assert p.evaluate("""async()=>{
       const record=(await pdfAll()).find(x=>x.id==="old"),state=await getPdfUiState();
       return record.custom==="preserved" && record.blob.size===STUDIO_OPEN_PDF_CATALOG[0].size &&
           state.history.old.lastPage===3 && state.bookmarks.old[0].page===2;
    }""")
    print("Missed check, same-day restart, clear profile, remove index, preserved PDF/history/bookmarks OK")
    p.goto((root/'Restoration-Reference-2.7.0-Windows.html').as_uri())
    p.click('#pdfs')
    p.wait_for_selector('.d-row')
    p.select_option('#pdfScope','all')
    p.wait_for_selector('.pdf-card')
    wait_for(lambda:p.locator('.pdf-cover img').first.evaluate('x=>x.naturalHeight>0'))
    print('Restart and standalone OK',errors,flush=True)
    p.click('#materials')
    p.click('#filtersToggle')
    p.select_option('#materialStatus','Проверено по источникам')
    p.fill('#q','Фунори')
    expect(p.locator('.material-card')).to_have_count(0)
    p.select_option('#materialStatus','Частично подтверждено')
    expect(p.locator('.material-card').first).to_be_visible()
    p.locator('.material-card').first.click()
    expect(p.locator('#reading')).to_contain_text('Gloiopeltis')
    expect(p.locator('#reading')).to_contain_text('Swider')
    expect(p.locator('#reading')).to_contain_text('Основания сверки')
    expect(p.locator('#reading')).to_contain_text('PDF 24')
    shot('12-material')
    p.click('#dismiss')
    p.select_option('#materialStatus','')
    p.fill('#q','prussian-blue-detail')
    expect(p.locator('.material-card')).to_have_count(1)
    p.click('.material-card')
    expect(p.locator('#readTitle')).to_contain_text('Берлинская')
    p.click('#dismiss')
    p.click('#research')
    p.fill('#q','Дендрохронология')
    expect(p.locator('.research-method-card')).to_have_count(1)
    p.click('.research-method-card')
    expect(p.locator('#reading')).to_contain_text('Dendrochronology')
    shot('11-validation')
    ctx.close()
    assert not errors,errors

with TemporaryDirectory() as work, sync_playwright() as pw:
    tmp = Path(work)
    shutil.copytree(root/'Resources',tmp/'Resources')
    shutil.copytree(root/'Windows',tmp/'Windows',ignore=shutil.ignore_patterns('node_modules'))
    if os.getenv('QA_PDFJS'):
        shutil.copytree(os.environ['QA_PDFJS'],tmp/'Resources/vendor',dirs_exist_ok=True)
    server=subprocess.Popen(['node',str(tmp/'Windows/Local.cjs')],stdout=subprocess.PIPE,encoding='utf-8')
    try:
        assert url in server.stdout.readline()
        test(tmp,pw)
    finally:
        server.terminate()
        server.wait()
