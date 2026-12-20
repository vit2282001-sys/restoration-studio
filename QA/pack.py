from pathlib import Path
import re,hashlib,base64
root=Path(__file__).resolve().parents[1]
p=root/"Resources"
s=(p/'reference.html').read_text()
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+(p/'style.css').read_text()+'</style>')
s=s.replace('<script type="module" src="pdf-search.js"></script>','')
hashes=[]
def js(m):
 code=(p/m[1]).read_text()
 if m[1]=='open-pdf-catalog.js':
  code=code.replace('\"file\":\"open-pdfs/', '\"file\":\"Resources/open-pdfs/')
  code=code.replace('"preview":"open-pdfs/', '"preview":"Resources/open-pdfs/')
 if m[1]=='reference.js':
  code=code.replace('$("#close").textContent=say("Закрыть","Close");$("#close").hidden=platform==="mac"||platformName.startsWith("embedded");$("#close").onclick=()=>window.close();','$("#close").textContent=say("English","Русский");$("#close").onclick=()=>location.hash=say("en","ru")+"/system/web";')
 hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()+"'")
 return '<script>'+code+'</script>'
s=re.sub('<script src="(.*?)"></script>',js,s).replace("script-src 'self'","script-src "+" ".join(hashes))
(root/"Restoration-Reference-2.6.0-Windows.html").write_text(s)
