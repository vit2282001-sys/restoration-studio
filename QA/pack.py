from pathlib import Path
import re,hashlib,base64
p=Path("Resources")
s=(p/'reference.html').read_text()
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+(p/'style.css').read_text()+'</style>')
s=s.replace('<script type="module" src="pdf-search.js"></script>','')
hashes=[]
def js(m):
 code=(p/m[1]).read_text()
 if m[1]=='reference.js':
  code=code.replace('$("#close").textContent=say("Закрыть","Close");$("#close").hidden=platform==="mac";$("#close").onclick=()=>window.close();','$("#close").textContent=say("English","Русский");$("#close").onclick=()=>location.hash=say("en","ru")+"/system/web";')
 hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()+"'")
 return '<script>'+code+'</script>'
s=re.sub('<script src="(.*?)"></script>',js,s).replace("script-src 'self'","script-src "+" ".join(hashes))
Path("../Restoration-Reference-2.4.4-Windows.html").write_text(s)
