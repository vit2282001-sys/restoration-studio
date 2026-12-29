"""Offline regression for section boundaries, trial records and confirmed whitespace edits."""
from h1 import setup, sync_playwright
from playwright.sync_api import expect

with sync_playwright() as pw:
 p=setup(pw)
 p.set_default_timeout(4500)
 p.on('dialog',lambda dialog:dialog.accept())
 p.evaluate("""()=>{
 const r=StudioReview,field={key:"work"};
 const roles=["Лабораторная проба","Отбор образца",...r.trials];
 const samples=["Лабораторная проба №1","Отобран образец материала №2","Пробное укрепление","Пробная расчистка","Проба растворимости","Пробный участок","Подбор клея","Апробация методики","Контрольный образец"];
 samples.forEach((s,i)=>{if(r.sampleKind(s,field)!==roles[i])throw Error(s)});
 if(r.sampleKind("Проба №1",field)!=="Назначение не установлено"||r.sampleKind("Проба №1",field,"Подбор состава")!==roles[6])throw Error("context");
 if(r.differences("Тонирование","","Ретушь").length||!r.differences("Очистка","","Дублирование холста").length)throw Error("plan");
 const heads=["ТИПОЛОГИЧЕСКАЯ ПРИНАДЛЕЖНОСТЬ","МЕСТО постоянного хранения","Основания реставрации","История","Описание произведения","Состояние при поступлении","Лабораторные исследования","Программа работ","Изменения программы","Ход работ","Иллюстративный материал","Результат реставрации","Заключение совета","Рекомендации по хранению"];
 const xml='<body xmlns="urn:h2">'+heads.map((s,i)=>'<p><t>'+(i+1)+'.'+s+'</t></p><p><t>Указать сведения</t></p><p><t>Текст</t></p>').join("")+'</body>';
 const {fields}=StudioWordReview.parse(new DOMParser().parseFromString(xml,'application/xml'),'urn:h2');
 if(fields.length!==42||fields.some((f,i)=>f.role!==["heading","instruction","content"][i%3])||new Set(fields.filter(f=>f.role==="content").map(f=>f.key)).size!==14)throw Error("sections");
 state.documents=[{id:'H2',title:'QA',physical:'unknown',stage:'draft',checks:[],issues:[],milestones:[],audit:[],sourceText:'',form:{paint:'Утрата 5мм и 7мм.'}}];view='H2';tab='form';render()
 }""")
 def click(s):p.locator(s).first.evaluate('el=>el.click()')
 click('[data-action=offlineForm]')
 expect(p.locator('[data-channel]')).to_have_count(6)
 group=p.locator('[data-review-group="5"]')
 expect(group.locator("article")).to_have_count(2)
 click('.review-filters summary')
 click('[data-channel="5"]')
 expect(group).to_be_hidden()
 click('[data-channel="5"]')
 expect(group).to_be_visible()
 paint=p.locator('[data-form=paint]')
 for button in ['button','.primary']:
  click('[data-review=batch]')
  expect(p.locator('dialog[open] h3').last).to_contain_text('Пробелы · 2')
  expect(paint).to_have_value('Утрата 5мм и 7мм.')
  p.locator('dialog[open]').last.locator(button).first.click()
  p.wait_for_function('()=>document.querySelectorAll("dialog[open]").length<2')
 expect(paint).to_have_value('Утрата 5 мм и 7 мм.')
 click('[data-review=undo]')
 expect(paint).to_have_value('Утрата 5мм и 7мм.')
 p.evaluate('()=>document.querySelector("#modal").close()')
 click('[data-action=workTrial]')
 p.fill('#fld_result','Участок А')
 p.click('#modalForm [type=submit]')
 p.wait_for_function('()=>getDoc().form.workRows?.some(row=>row[0].includes("Участок А"))')
 assert not p.evaluate('()=>getDoc().form.researchRows?.some(row=>row.join("").includes("Участок А"))')
 print("H.2 offline OK")
 for key in ["work","workRows"]:
  assert p.evaluate("""key=>{
    const form={plan:"Дублирование кромок"};
    const text="Выполнено дублирование кромок. Картина дублирована на новый холст.";
    form[key]=key==="work"?text:[[text,"","","","",""]];
    const d={form};
    const fields=key==="work"?[{key:"plan",text:form.plan},{key:"work",text}]:wordingFields(d);
    return editorialReview(fields,d,{}).tips.some(t=>t.code==="change"&&t.basis.includes(form.plan)&&t.basis.includes(text))
  }""",key), key
