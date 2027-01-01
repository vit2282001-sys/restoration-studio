"""Anonymous browser profile, no requests to external sources."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path.cwd()
before = '--before' in sys.argv
folder = root/'build/UX'/('before' if before else 'after')
folder.mkdir(exist_ok=True,parents=True)
src = Path(sys.argv[-1]).resolve() if before else root/'Resources'
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--allow-file-access-from-files'])
    p=browser.new_page(offline=True,viewport={'width':1440,'height':900})
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto((src/'index.html').as_uri())
    p.wait_for_function('()=>ready')
    p.evaluate("""()=>{
      const doc={id:"test-e",title:"Портрет в синем",subtitle:"Неизвестный художник",year:"XIX век",inventory:"УЧ-018",physical:"unknown",stage:"draft",checks:[],issues:[],milestones:[],audit:[],sourceText:"",form:{
       materials:"Холст, масло",size:"62 × 48 см",support:"На нижней кромке холста справа от центра разрыв длиной 12 мм. Края разрыва смещены относительно друг друга.",ground:"Грунт светлый, тонкий. Вдоль линии разрыва видны локальные утраты грунта до нитей основы.",paint:"В нижней части изображения наблюдается мелкосетчатый кракелюр. При осмотре в скользящем свете различимы приподнятые края трещин.",plan:"Сопоставить результаты проб с картой повреждений.",varnish:"Неравномерный блеск в правой части фона."}};
      state.documents=[doc];view=doc.id;tab='form';render();
    }""")
    def snap(name):
        p.screenshot(path=str(folder/(name+'.png')),animations="disabled")
    p.wait_for_selector("#operations",state="hidden")
    snap("passport")
    if before:
        p.evaluate("""()=>{const f=document.querySelector('[data-form=paint]');f.closest('details').open=true; f.closest('details').scrollIntoView();f.focus({preventScroll:true})}""")
    else:
        p.click('[data-jump="support"]')
        p.locator('[data-form=paint]').focus()
    snap("condition")
    if not before:
        p.click('[data-context-toggle]')
        assert not p.locator('#contextPanel').is_visible()
        p.click('[data-context-toggle]')
        for key in ['research','plan','work','photos','after']:
            p.click('[data-jump="'+key+'"]')
            p.wait_for_function('k=>document.querySelector("#contextPanel").dataset.key===k',arg=key)
        p.click('[data-jump=plan]')
        p.locator('#contextPanel .context-card summary').first.click()
        p.locator('[data-context-open]:visible').first.click()
        p.frame_locator('#referenceFrame').locator('#reader[open]').wait_for()
        p.click('#contextClose')
        p.click('[data-context-save]:visible')
        p.fill('#fld_comment','Проверить по изданию')
        p.click('#modalForm button[type=submit]')
        p.wait_for_function('async()=>getDoc().readingLinks?.length===1 && !(await StudioResearchStore.get("lab:test-e"))?.length')
        p.click('[data-jump=support]')
        p.fill('[data-form=paint]','Осмотр. '*2200)
        p.click('[data-jump=photos]')
        p.click('[data-more=photos]')
        assert p.locator('[data-grid=photos][data-row="1"]').count()==4
        p.click('[data-jump=support]')
        assert len(p.input_value('[data-form=paint]'))==17600
        p.fill('[data-form=paint]','Кракелюр в нижней части изображения.')
        p.click('[data-jump=after]')
        p.locator('#contextPanel').get_by_text('Проверить по изданию',exact=False).first.wait_for()
        p.wait_for_selector("#toast.show",state="detached")
        for w,h in [(1280,720),(1024,768),(820,600),(650,650),(390,650)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.click('[data-jump=support]')
            snap('condition-'+str(w))
            assert p.evaluate("()=>{const m=document.querySelector('#main');return m.scrollWidth<=m.clientWidth+2}"),w
        p.set_viewport_size(dict(width=1440,height=900))
    p.evaluate("nav('materials')")
    frame=p.frame_locator('#referenceFrame')
    frame.locator('.material-card').first.wait_for()
    frame.locator('button[data-type=pigments][data-color=""]').click()
    assert frame.locator("body").evaluate("el=>el.scrollWidth<=el.clientWidth+2")
    snap("pigments")
    if not before:
        frame.locator('button[data-color="Синие"]').click()
        assert frame.locator('.material-card').count()>1
        frame.locator('#q').fill("азурит")
        frame.locator('.material-card').filter(has_text="Азурит").first.wait_for()
        frame.locator('#clear').click()
        for w in [1024,780,390]:
            p.set_viewport_size(dict(width=w,height=700))
            frame.locator('button[data-type=pigments][data-color=""]').click()
            snap('pigments-'+str(w))
            assert frame.locator('body').evaluate('el=>el.scrollWidth<=el.clientWidth+2'),w
        for w in [1440,1024,820,650,390]:
            p.set_viewport_size(dict(width=w,height=760))
            for view in ["overview","allIssues","editor","assistant","archive","profile","materials","methods","treatments","review","monitor","library","settings","test-e"]:
                p.evaluate('v=>nav(v)',view)
                if view in ["materials","methods","treatments","library"]:
                    frame=p.frame_locator('#referenceFrame')
                    frame.locator('#results > *').first.wait_for()
                    delta=frame.locator('body').evaluate('el=>el.scrollWidth-el.clientWidth')
                else:
                    delta=p.locator('#main').evaluate('el=>el.scrollWidth-el.clientWidth')
                assert delta<=2,(w,view,delta)
                if w==1440 and view in ["overview","assistant","library"]:snap(view)
            for tab in ["issues","checks","source","audit","laboratory","form"]:
                p.evaluate('k=>{tab=k;render()}',tab)
                delta=p.locator('#main').evaluate('el=>el.scrollWidth-el.clientWidth')
                assert delta<=2,(w,tab,delta)
    assert not errors,errors
    print('Workspace OK',folder)
    browser.close()
