from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse,parse_qs
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page()
 errors=[];requests=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(5000)
 p.goto((Path(__file__).resolve().parents[1] / 'Restoration-Reference-2.7.0-Windows.html').as_uri())
 print('topics',p.evaluate('wikiQueue("all",["ru","en"],0,"wikipedia","").tasks.length'))
 p.click('#filtersToggle')
 p.get_by_text('Wikimedia · загрузить').click()
 assert 'Общая химия' in p.inner_text('#reader')
 p.click('#dismiss')
 def wiki(route):
  q=parse_qs(urlparse(route.request.url).query)
  requests.append(q)
  if 'list' in q:
   data={'query':{'categorymembers':[{'ns':0,'title':'Азурит'},{'ns':0,'title':'Азурит'}]}}
  else:data={'parse':{'title':'Азурит','pageid':5,'revid':4,'text':'<p>Природный карбонат меди</p><script>window.evil=1</script><img src="bad"><p>Синий пигмент</p>'}}
  route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Api-User-Agent'})
 p.route('https://ru.wikipedia.org/**',wiki)
 p.evaluate('runWiki({tasks:[{host:"ru.wikipedia.org",title:"Пигменты",depth:1,k:1}],added:0,skipped:0,index:0})')
 assert len(requests)==2,requests
 print(p.inner_text('#importStatus'))
 p.reload();p.click('#shelf');p.fill("#q","карбонат химия");p.wait_for_selector("article")
 card=p.locator('#results article').filter(has_text='Азурит')
 card.get_by_role('button',name='Читать',exact=True).click()
 p.locator('#pdfViewer[open] #bookText').filter(has_text='Природный карбонат меди').wait_for()
 assert 'evil' not in p.inner_text('#bookText')
 assert not p.evaluate('Boolean(window.evil)')
 p.click('#pdfDismiss')
 card.locator('details > summary').filter(has_text='Ещё').click()
 card.locator('details[open]').get_by_role('button',name='Читать',exact=True).click()
 assert 'evil' not in p.inner_text('#reading')
 assert 'Авторы' in p.inner_text('#reading')
 p.click('#dismiss')
 p.route('https://en.wikibooks.org/**',lambda r:r.fulfill(status=429,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Api-User-Agent'}))
 p.evaluate('runWiki({tasks:[{host:"en.wikibooks.org",title:"Chemistry",k:5}],added:0,skipped:0,index:0})')
 print(p.inner_text('#importStatus'))
 p.reload()
 p.route('https://en.wikibooks.org/**',wiki)
 p.click('#filtersToggle')
 p.get_by_text('Продолжить · 0/1').click()
 for _ in range(100):
  if p.evaluate('!activeDownload'):break
  p.wait_for_timeout(50)
 assert p.evaluate('!activeDownload')
 assert p.evaluate('wikiState()') is None
 print('resume OK')
 xml='<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><GetRecord><record><metadata><article xmlns="https://jats.nlm.nih.gov/ns/archiving/1.3/"><front><article-meta><article-title>Linseed</article-title><contrib contrib-type="author"><name><surname>Test</surname></name></contrib><permissions><license href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><sec><p>'+'varnish and tempera '*60+'</p></sec></body></article></metadata></record></GetRecord></OAI-PMH>'
 p.route('https://www.ebi.ac.uk/**',lambda r:r.fulfill(status=503,headers={'Access-Control-Allow-Origin':'*'}))
 p.route('https://pmc.ncbi.nlm.nih.gov/**',lambda r:r.fulfill(body=xml,headers={'Access-Control-Allow-Origin':'*'}))
 p.evaluate('pmcList.splice(1)')
 p.evaluate('downloadSet(false)')
 print(p.inner_text("#importStatus"))
 assert 'Linseed' in p.evaluate('[...customs.values()].map(x=>x.title)'),errors
 print('fallback 503 OK',errors)
 assert not errors
 def commons(route):
  q=parse_qs(urlparse(route.request.url).query)
  if 'list' in q:
   data={'query':{'categorymembers':[{'ns':6,'title':'File:Azurite.jpg'}]}}
  else:data={'query':{'pages':[{'imageinfo':[{'descriptionurl':'https://commons.wikimedia.org/wiki/File:Azurite.jpg','extmetadata':{'Artist':{'value':'<b>Artist Test</b>'},'LicenseShortName':{'value':'CC BY 4.0'},'ImageDescription':{'value':'Azurite pigment'}}}]}]}}
  route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Api-User-Agent'})
 p.route('https://commons.wikimedia.org/**',commons)
 p.evaluate('runWiki({tasks:[{host:"commons.wikimedia.org",title:"Pigments",depth:1,k:1}],added:0,skipped:0,index:0})')
 assert p.evaluate('[...customs.values()].some(r=>r.author==="Artist Test")'),p.inner_text('#importStatus')
 print('Commons OK',errors)
 assert not errors
 p.unroute('https://ru.wikipedia.org/**')
 hits=[]
 def mixed(route):
  q=parse_qs(urlparse(route.request.url).query)
  title=(q.get('page') or q.get('titles'))[0];hits.append(title)
  if title=='Missing':data={'error':{'code':'missingtitle'}}
  elif 'titles' in q:data={'query':{'pages':[{'pageid':54,'lastrevid':100,'title':'Azurite fallback' if title=='Fallback' else title,'extract':'Полный текст.'}]}}
  elif title=='Fallback':data={'parse':{'title':title,'text':'','pageid':54}}
  else:data={'parse':{'title':'Azurite sample' if title=='New' else title,'revid':56,'pageid':21,'text':'<p>Пигмент</p>'}}
  route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Api-User-Agent'})
 p.route('https://ru.wikipedia.org/**',mixed)
 p.evaluate('''async()=>{const tasks=[];for(let i=0;i<27;i++){
 const title="Saved"+i;
 await addPaper(["ru",title,"Автор","Источник","https://ru.wikipedia.org/w/index.php?oldid="+(i+111),"Теги"],"Пример текста");
 tasks.push({title,host:"ru.wikipedia.org",k:0})}
 for(const title of ["New","Fallback","Missing"])tasks.push({title,host:"ru.wikipedia.org",k:0});
 await runWiki({tasks,index:0,added:0,skipped:0});}''')
 print(p.inner_text('#importStatus'),hits)
 assert hits==['New','Fallback','Fallback','Missing']
 assert 'уже есть 27' in p.inner_text('#importStatus') and 'добавлено 2' in p.inner_text('#importStatus')
 p.reload()
 p.click('#filtersToggle')
 p.locator('details:has(pre) summary').first.click()
 assert 'Нет страницы · Missing' in p.inner_text('details pre')
 p.get_by_text('Повторить недостающие').click()
 for _ in range(100):
  if p.evaluate('!activeDownload'):break
  p.wait_for_timeout(50)
 assert p.evaluate('!activeDownload')
 assert hits[4:]==['Missing'],hits
 print('retry OK',errors)
 assert not errors
