from pathlib import Path
import re,hashlib,base64
# Universal newline reads normalize CRLF before CSP hashing. Always emit UTF-8 / LF.
root=Path(__file__).resolve().parents[1]
p=root/"Resources"
s=(p/'reference.html').read_text(encoding='utf-8')
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+(p/'style.css').read_text(encoding='utf-8')+'</style>')
s=s.replace('<script type="module" src="pdf-search.js"></script>','')
# Preserve third-party attribution even when the offline file travels alone.
s=s.replace("</head>","<!-- fflate 0.8.2\n"+(p/"fflate-LICENSE.txt").read_text(encoding="utf-8")+"-->\n</head>",1)
hashes=[]
def js(m):
 code=(p/m[1]).read_text(encoding='utf-8')
 if m[1]=='open-pdf-catalog.js':
  code=code.replace('\"file\":\"open-pdfs/', '\"file\":\"Resources/open-pdfs/')
  code=code.replace('"preview":"open-pdfs/', '"preview":"Resources/open-pdfs/')
 if m[1]=='reference.js':
  code=code.replace('$("#close").textContent=say("Закрыть","Close");$("#close").hidden=platform==="mac"||platformName.startsWith("embedded");$("#close").onclick=()=>window.close();','$("#close").textContent=say("English","Русский");$("#close").onclick=()=>location.hash=say("en","ru")+"/system/web";')
 hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(code.encode('utf-8')).digest()).decode('ascii')+"'")
 return '<script>'+code+'</script>'
s=re.sub('<script src="(.*?)"></script>',js,s).replace("script-src 'self'","script-src "+" ".join(hashes))
(root/"Restoration-Reference-2.7.0-Windows.html").write_bytes(s.encode('utf-8'))
