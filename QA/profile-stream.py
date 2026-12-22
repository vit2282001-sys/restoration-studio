"""Offline independent profiles. Empty DB, attachment, notes and a multi-frame PDF."""
from pathlib import Path
from playwright.sync_api import sync_playwright

uri=(Path(__file__).resolve().parents[1]/'Resources/profile-import.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--allow-file-access-from-files'])
    def profile():
        page=browser.new_context(offline=True).new_page()
        page.goto(uri)
        return page
    src=profile()
    frames=src.evaluate("""async()=>{
      const bytes=new Uint8Array(1048579).fill(99);
      await StudioResearchStore.put("lab:test",[{attachment:{bytes:bytes.buffer},source:"test"}]);
      await StudioResearchStore.put("note:doc:4","hello");
      await StudioResearchStore.put("collections",[{id:"c",items:["doc"]}]);
      const db=await StudioResearchStore.pdfDatabase();
      await new Promise((ok,fail)=>{
       const t=db.transaction(["pdfs","articles"],"readwrite"),s=t.objectStore("pdfs");
       s.add({id:"doc",blob:new Blob([bytes],{type:"application/pdf"}),textPages:[{page:4,text:"a".repeat(150000)}]});
       s.add({id:"pdf-ui-state",history:{doc:{lastPage:4}},bookmarks:{doc:[{page:4}]}});
       t.objectStore("articles").add({tag:"test"},"key");
       t.oncomplete=ok;t.onabort=fail
      });
      db.close();
      ProfileStream.start();let frames=[],f;
      while(f=await ProfileStream.next())frames.push(f);
      return frames
    }""")
    assert max(map(len,frames))<1024*1024
    dest=profile()
    dest.evaluate('async frames=>{for(const f of frames)await ProfileStream.accept(f)}',frames)
    assert dest.evaluate('ProfileStream.complete()')
    dest.reload()
    assert dest.evaluate("""async()=>{
      const db=await StudioResearchStore.pdfDatabase();
      const get=(s,k)=>new Promise((ok,fail)=>{
       const req=db.transaction(s).objectStore(s).get(k);
       req.onsuccess=()=>ok(req.result);req.onerror=fail
      });
      const doc=await get("pdfs","doc"),ui=await get("pdfs","pdf-ui-state");
      const bytes=new Uint8Array((await StudioResearchStore.get("lab:test"))[0].attachment.bytes);
      return bytes.length===1048579&&bytes.every(x=>x===99)&&
       (await StudioResearchStore.notes("doc"))[0].text==="hello"&&
       (await StudioResearchStore.get("collections"))[0].items[0]==="doc"&&
       (await get("articles","key")).tag==="test"&&ui.history.doc.lastPage===4&&ui.bookmarks.doc[0].page===4&&
       doc.textPages[0].text.length===150000&&doc.blob.size===1048579&&
       new Uint8Array(await doc.blob.arrayBuffer()).every(x=>x===99)
    }""")
    bad=profile()
    assert bad.evaluate("""async frames=>{
     try{for(const f of frames.filter((s,i)=>i!==frames.findIndex(x=>JSON.parse(x)[0]==='bin')))await ProfileStream.accept(f)}
     catch(e){return !ProfileStream.complete()}return false
    }""",frames)
    browser.close()
    print("Independent offline profiles and truncated attachment OK")
