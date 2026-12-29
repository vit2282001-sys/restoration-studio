"""Run once per build. Every extra finding counts, including editorial ones."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
def setup(pw):
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True)
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_function('()=>ready')
 return p
if __name__=="__main__":
 with sync_playwright() as pw:
  p=setup(pw)
  data=json.loads(Path('Tests/h1-cases.json').read_text())
  out=p.evaluate('''cases=>cases.map(([group,code,form,year])=>{
    const d={form,year}, {tips}=editorialReview(wordingFields(d),d,{});
    const results=tips.map(t=>({code:t.code||t.kind||"editorial",reason:t.reason,source:t.source?.title}));
    const tp=Number(!!code&&results.some(x=>x.code===code));
    return {group,code,form,year,results,tp,fp:results.length-tp,fn:Number(!!code)-tp};
   })''',data)
  with open(sys.argv[1],'x') as f:json.dump(out,f,ensure_ascii=False,indent=2)
  print(len(out),[sum(x[k] for x in out) for k in ('tp','fp','fn')])
