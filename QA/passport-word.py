"""Run with the path to a private fixture directory containing base.docx. Writes synthetic exports only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys
folder=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--allow-file-access-from-files'])
 p=b.new_page(offline=True)
 p.on('pageerror',lambda e: print(e,flush=True))
 p.goto((Path.cwd()/'Resources/index.html').as_uri())
 p.wait_for_function('()=>ready',timeout=8000)
 data=base64.b64encode((folder/'base.docx').read_bytes()).decode()
 p.evaluate("""async data=>{
  standardBlank={id:'base',name:'Форма 14',data};
  await saveLibrary([],'base');
  if(!formFile.fixed)throw Error('blank');
 }""",data)
 for n in [1,6,24]:
  result=p.evaluate("""async n=>{
   const rows=fn=>Array.from({length:n},(_,i)=>fn(i+1));
   const d={id:"test",title:"Учебный паспорт "+n+" · Берег реки",subtitle:"Учебная мастерская",year:"2020",inventory:"УЧ-"+n,
   form:{museum:"Учебное собрание",owner:"Мастерская",basis:"Учебный осмотр",kind:"Живопись",kindCode:"1",arrival:"12.03.2026",accession:"Т-"+n,
    materials:"Холст",technique:"Масло",size:"42 × 60 см",history:"Учебный объект. Данные и фамилии условные.",image:"На переднем плане изображён берег реки.",
    stretcher:"Деревянный, с клиньями.",support:"Холст полотняного переплетения.",edges:"Сохранились по четырём сторонам.",ground:"Светлый, тонкий.",
    paint:rows(i=>"Участок "+i+". В скользящем свете различима фактура мазков. На границе неба и воды заметна сеть тонких трещин без видимого смещения краёв.").join("\\n"),
    varnish:"Неравномерный блеск.",condition:"Отмечены локальные потёртости по краям.",plan:"Составить схему повреждений.\\nСопоставить результаты осмотра с фотографиями.",special:"Работа под наблюдением руководителя.",
    deviation:"Изменена последовательность фотофиксации из-за доступности оборудования.",decision:"Рассмотреть серию контрольных снимков на заседании.",after:"Завершено описание поверхности, составлена карта повреждений.",storage:"Сохранять вертикальное положение.",appendix:"Карта повреждений.",conservator:"А. А. Тестов",supervisor:"И. И. Образцов",
    researchRows:rows(i=>["Осмотр "+i,"Исследование "+i+". Выявлены различия в блеске поверхности.","Архив "+i,"А. Тестов"]),
    workRows:rows(i=>["Операция "+i+". Перенесены границы участка на схему.","12.03.26","Бумага, графит","","А. Тестов","И. Образцов"]),
    photosRows:rows(i=>["12.03.26","До реставрации. Снимок "+i,"1","Фонд "+i]),
    observationsRows:rows(i=>["14.03.26","Контроль "+i+". Без видимых изменений.","А. Тестов"])}};
   await previewWord(d,"wordForm");
   document.querySelector("#modal").close();
   return encodedWord(wordDraft(d));
  }""",n)
  (folder/f'test-{n}.docx').write_bytes(base64.b64decode(result))
 print('generated',flush=True)
 p.evaluate("""async()=>{
  const keys=templateFields().map(x=>x[0]).filter(k=>!(k in grids));
  const fields=Object.fromEntries(keys.map(k=>[k,"["+k+"]"]));
  const values=Object.fromEntries(Object.entries(grids).map(([k,[,cols]])=>[k+"Rows",[cols.map((_,j)=>"["+k+j+"]")]]));
  const model={...fields,form:{...fields,...values}};
  const xml=model14(formFile.parts,model)["word/document.xml"];
  for(const key of [...keys,...Object.values(values).flat(2).map(s=>s.slice(1,-1))])if(!xml.includes("["+key+"]"))throw Error("missing "+key);
  const bytes=wordDraft({title:'QA',form:{support:'Осмотр. '.repeat(4500)+'КОНЕЦТЕКСТА',workRows:[['Операция. '.repeat(3200)+'КОНЕЦРАБОТ','2026']]}});
  window.testLong=encodedWord(bytes);
  const base=formFile.parts;
  const xml2='<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>{{Назва</w:t></w:r><w:r><w:t>ние}}</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:tbl><w:tr><w:tc><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr></w:tbl><w:p/></w:tc></w:tr></w:tbl><w:sectPr/></w:body></w:document>';
  const bytes2=packWord({...base,'word/document.xml':xml2});
  const parts=await unpackForm(bytes2),{slots}=scanForm(parts);
  if(slots.length!==3)throw Error('mapping '+slots.length);
  mapForm(null,{slots,parts,bytes:bytes2,name:"QA.docx",choices:["title","research:0","research:1"]});
 }""")
 (folder/'stress.docx').write_bytes(base64.b64decode(p.evaluate('window.testLong')))
 p.click('#modalForm button[type=submit]')
 p.wait_for_function('()=>formFile.name==="QA.docx"',timeout=4000)
 p.reload()
 p.wait_for_function('()=>ready')
 p.evaluate("""async()=>{
  if(formFile.name!=="QA.docx")throw Error("not saved");
  const d={title:'Проверка',form:{researchRows:[['Метод А','Результат 1','',''],['Метод Б','Результат 2','','']]}};
  const xml=new TextDecoder().decode((await unpackForm(wordDraft(d)))["word/document.xml"]);
  if(!['Проверка','Метод А','Метод Б','Результат 1','Результат 2'].every(t=>xml.includes(t)))throw Error(xml.slice(0,800));
  await saveLibrary([...wordLibrary.items,{...wordLibrary.items[0],name:"Second",id:"two"}],"two");
  if(formFile.name!=="Second"||wordLibrary.items.length!==2)throw Error("switch");
 }""")
 print('all fields, nested template, save and switch OK')
