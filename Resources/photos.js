"use strict";
window.PhotoDesk=(()=>{
 const db=()=>window.StudioResearchStore,key=d=>"photos:"+d.id,asset=h=>"original:"+h;
 const meta={stage:["Этап","До","В процессе","После"],view:["Вид","Общий вид","Фрагмент","Оборот","Кромки","Торцы","Другое"],spectrum:["Диапазон / режим","Видимый","УФ-люминесценция","Отражённый УФ","ИК","Другое"],excitation:["Источник возбуждения"],emission:["Регистрируемое излучение"],path:["Ход света","Отражённый","Проходящий"],polarization:["Поляризация","Параллельная","Скрещённая","Без поляризации","Другое"],wavelength:["Длина волны с единицами"],filters:["Фильтры"],conditions:["Дополнительные условия"],light:["Освещение","Прямое","Рассеянное","Боковое","Скользящее","Проходящее","УФ","ИК","Другое"],direction:["Направление"],site:["Участок"],date:["Дата"],author:["Фотограф"],notes:["Примечание"]};
 const names=["Основа","Грунт","Красочный слой","Покровные слои","Записи и поновления","Лабораторные пробы","Исследования","Вмешательства"];
 const palette=["#f8c440","#43cebc","#f56065","#83b2ff","#e999f8","#ffffff","#92ef78","#fe973d"];
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
 let backCache=null,current,request,queue=Promise.resolve(),importing=false;
 const report=e=>toast(e.message||String(e));
 function close(){current?.dispose();current=null;backCache=null}
 async function archive(records,entries){
  if(importing)throw Error("Дождитесь завершения импорта");
  await queue;
  for(const entry of records)if(String(entry[0]).startsWith("research:original:")){
   const name="photos/"+entry[0].split(":")[2],blob=entry[1];
   entries.push({name,data:await blob.arrayBuffer()});entry[1]={name,type:blob.type};
  }
 }
 async function restore(rows,get,existing){
  const found=new Set();
  for(const entry of rows){
   const k=String(entry[0]);
   if(k.startsWith("research:photos:")&&existing.has(k))throw Error("Фототека уже существует");
   if(!k.startsWith("research:original:"))continue;
   const h=k.slice("research:original:".length),b=get("photos/"+h);
   if(await hash(b)!==h||found.has(h))throw Error("Неверная контрольная сумма фотографии");
   if(existing.has(k)&&await hash(await existing.get(k).arrayBuffer())!==h)throw Error("Конфликт оригиналов");
   found.add(h);entry[1]=new Blob([b],{type:entry[1].type});
  }
  for(const [k,list] of rows)if(String(k).startsWith("research:photos:"))
   for(const p of list){
    if(!found.has(p.hash))throw Error("В архиве отсутствует фотография");
    if(!Array.isArray(p.shapes)||!Array.isArray(p.layers)||!Array.isArray(p.links)||!Number.isSafeInteger(p.w)||!Number.isSafeInteger(p.h)||p.w<1||p.h<1||
      p.shapes.some(s=>!p.layers.some(l=>l.id===s.layer)||!Array.isArray(s.points)||!s.points.length||s.points.some(pt=>!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isFinite)||pt[0]<0||pt[1]<0||pt[0]>p.w||pt[1]>p.h)))throw Error("Неверная геометрия картограммы");
   }
 }
 const linked=(p,k)=>p.links.includes(k)||p.shapes.some(s=>s.links.includes(k));
 function jump(d,k){request={doc:d.id,k};tab="photos";render();$("#photoDesk")?.scrollIntoView()}
 function attach(node,k,list){
  const n=list.filter(p=>linked(p,k)).length;
  if(n&&!node.querySelector("[data-photo-back]"))node.insertAdjacentHTML("beforeend",button("Фото · "+n,"photoLinks","btn small",'data-photo-back data-record="'+esc(k)+'"'));
 }
 async function backlinks(d,p){await queue;if(!p.isConnected)return;backCache??=db().get(key(d));attach(p,p.dataset.photoRecord,await backCache||[])}
 function recordsFor(d,labs){
  const out=[];
  for(const l of ReviewLedger.research(d,labs))if(l.id)out.push(["lab:"+l.id,"Проба / исследование · "+l.title,[l.location,l.instrument,l.fragment,l.comment,l.status,l.source,l.page&&"стр. "+l.page,l.quote,l.limits].filter(Boolean).join("\n"),l]);
  for(const i of d.issues)out.push(["issue:"+i.id,"Замечание · "+i.title,i.evidence]);
  for(const k of ["work","research","photos"])records(d,k).forEach((row,i)=>{
   if(row.some(v=>v.trim()))out.push([k+":"+(k==="work"?d.operationInfo?.[i]?.id??i:i),({work:"Операция",research:"Исследование",photos:"Иллюстрация"})[k]+" "+(i+1)+" · "+row.filter(Boolean)[0].slice(0,70),row.filter(Boolean).join("\n")]);
  });
  return out;
 }
 async function mount(d){
  const root=$("#photoDesk"),main=$("#main"),page=tab;
  await queue;
  const list=await db().get(key(d))||[];
  if(tab!==page||getDoc()?.id!==d.id)return;
  if(!root){
   for(const i of d.issues){const node=document.getElementById("issue-"+i.id);if(node)attach(node,"issue:"+i.id,list)}
   for(const e of main.querySelectorAll("[data-grid][data-col='0']"))attach(e.parentElement,e.dataset.grid+":"+(e.dataset.grid==="work"?d.operationInfo?.[e.dataset.row]?.id??e.dataset.row:e.dataset.row),list);
   for(const e of main.querySelectorAll('[data-grid="photos"][data-col="1"]')){
    const link=d.illustrationLinks?.find(l=>l.text===e.value&&l.file===records(d,"photos")[+e.dataset.row][3]);
    if(link&&list.some(x=>x.id===link.id)){
     const open=document.createElement("button");open.type="button";open.className="btn small";open.textContent="Открыть кадр";
     open.onclick=()=>{PhotoDesk.target=link.id;tab="photos";render()};
     e.parentElement.after(open);
    }
   }
   return;
  }
  const labs=await db().get(labKey(d))||[];
  if(!root.isConnected)return;
  if(importing){root.textContent="Импорт фотографий…";return}
  const links=recordsFor(d,labs);
  let linkFilter=request?.doc===d.id?request.k:"";request=null;
  let p=list.find(x=>x.id===PhotoDesk.target)||list.find(x=>linked(x,linkFilter))||list[0],compare="",tool="pan",points=[],selected=p?.shapes.find(s=>s.links.includes(linkFilter))?.id||"",layer=selected?p.layers.findIndex(l=>l.id===p.shapes.find(s=>s.id===selected).layer):0,sort="",query="",filter={},cleanup=[],version=0;
  const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const opt=(v,s,active)=>'<option value="'+esc(v)+'" '+(active===v?'selected':'')+'>'+esc(s)+'</option>';
  const btn=(k,s,active=false)=>'<button type="button" class="btn small '+(active?'primary':'')+'" data-f="'+esc(k)+'">'+esc(s)+'</button>';
  const choices=(rows,active,empty)=>opt("",empty,active)+rows.map(([k,title])=>opt(k,title,active)).join("");
  const input=(k,title,v="",type="text")=>'<label>'+esc(title)+'<input type="'+type+'" data-meta="'+k+'" '+(k==="direction"?'list="directions"':"")+' value="'+esc(v)+'"></label>';
  const options=(k,value,any)=>choices(meta[k].slice(1).map(s=>[s,s]),value,any?meta[k][0]:"Не указано");
  function release(){version++;cleanup.splice(0).forEach(fn=>fn())}
  current={dispose(){release();root.onclick=root.onchange=root.oninput=null}};
  function save(){
   const snapshot=structuredClone(list);
   queue=queue.catch(()=>{}).then(()=>db().put(key(d),snapshot));
   queue.catch(e=>report(Error("Не сохранено: "+e.message)));
   return queue;
  }
  function selectPhoto(x){p=x;selected=p?.shapes.find(s=>s.links.includes(linkFilter))?.id||"";points=[];layer=selected?p.layers.findIndex(l=>l.id===mark().layer):0;tool="pan";if(compare===p?.id)compare="";draw()}
  function visible(){
   const a=list.filter(x=>(!linkFilter||linked(x,linkFilter))&&Object.entries(filter).every(([k,v])=>!v||x[k]===v)&&[x.name,...Object.keys(meta).map(k=>x[k])].join(" ").toLowerCase().includes(query.toLowerCase()));
   if(sort)a.sort((x,y)=>sort==="stage"?meta.stage.indexOf(x.stage)-meta.stage.indexOf(y.stage):(x[sort]||"").localeCompare(y[sort]||"","ru",{numeric:true}));
   return a;
  }
  function strip(){
   q(".pStrip").innerHTML=visible().map(x=>'<button class="pThumb" data-f="pick:'+esc(x.id)+'" aria-current="'+(x===p)+'"><img loading="lazy" alt="" src="'+esc(x.thumb)+'">'+esc([x.name,x.stage,x.light].filter(Boolean).join(" · "))+'</button>').join("")||"Нет снимков";
   q("#pCount").textContent=visible().length+" / "+list.length;
  }
  const get=id=>list.find(x=>x.id===id);
  const mark=()=>p.shapes.find(x=>x.id===selected);
  const icons={pan:"Рука",point:"Точка",line:"Линия",polygon:"Контур",text:"Подпись",number:"Номер"};
  function tools(){
   q("#pTools").innerHTML=Object.entries(icons).map(([k,v])=>btn("tool:"+k,v,k===tool)).join("")+btn("undo","Отменить узел")+btn("finish","Завершить")+btn("rotate","↻ 90°")+(p.crop?btn("uncrop","Весь кадр"):"")+btn("fit","Вписать")+btn("actual","1:1")+btn("in","+")+btn("out","−");
  }
  const viewers=[];
  function rotate(v){
   const angle=(v.photo.turn||0)*90,rotated=angle%180!==0;
   const {clientWidth:w,clientHeight:h}=v.box,inner=v.box.querySelector(".pRaster");
   Object.assign(inner.style,{width:(rotated?h:w)+"px",height:(rotated?w:h)+"px",transform:"translate(-50%,-50%) rotate("+angle+"deg)"});
   if(v.photo.crop){
    const [x,y,r,b]=v.photo.crop,W=inner.clientWidth,H=inner.clientHeight,k=Math.min(W/v.photo.w,H/v.photo.h);
    const dx=(W-k*v.photo.w)/2,dy=(H-k*v.photo.h)/2;
    inner.style.clipPath="inset("+[dy+y*k,W-dx-r*k,H-dy-b*k,dx+x*k].map(x=>x+"px").join(" ")+")";
   }
  }
  function conflicts(){
   const msg=q("#conflicts");if(!msg)return;
   const byHash=new Map(),bad=[];
   for(const x of list){
    if(!byHash.has(x.hash))byHash.set(x.hash,[]);
    const prior=byHash.get(x.hash);
    for(const y of prior){
     const diff=Object.keys(meta).filter(k=>!["notes","site","author"].includes(k)&&x[k]&&y[k]&&x[k]!==y[k]);
     if(diff.length)bad.push((list.indexOf(y)+1)+" и "+(list.indexOf(x)+1)+" · "+diff.map(k=>meta[k][0]).join(", "));
     if(bad.length>=20)break;
    }
    prior.push(x);if(bad.length>=20)break;
   }
   msg.textContent=bad.length?"Одинаковый файл. Сверьте позиции фототеки · "+bad.join(" / "):"";
  }
  function draw(){
   release();viewers.length=0;
   root.innerHTML='<div class="pTools"><label class="btn primary">+ Импорт фото<input id="pFiles" hidden type="file" multiple accept="image/jpeg,image/png,image/webp,image/tiff,image/avif,image/heic,image/heif,.heic,.heif"></label><button class="btn" data-f="album">Сформировать фотоприложение</button><b id="pCount"></b><input id="pSearch" style="width:145px" placeholder="Поиск по описанию" value="'+esc(query)+'">'+["stage","view","light","spectrum","path","polarization"].map(k=>'<select aria-label="'+meta[k][0]+'" data-filter="'+k+'">'+options(k,filter[k],true)+'</select>').join("")+'<select id="pSort">'+choices([["name","Имя"],["date","Дата"],["stage","Этап"]],sort,"Вручную")+'</select>'+btn("clear",linkFilter?"Все связи":"Сбросить")+btn("full",root.classList.contains("full")?"Свернуть":"Во весь экран")+'</div><div role="status" id="pStatus"></div><div class="pLayout"><div class="pStrip"></div><div style="min-width:0">'+(p?'<div class="pTools">'+btn("up","↑")+btn("down","↓")+'<select style="max-width:45%" id="pCompare">'+choices(list.filter(x=>x!==p).map(x=>[x.id,[x.stage,x.light,x.name].filter(Boolean).join(" · ")]),compare,"Сопоставить с…")+'</select>'+btn("export","Картограмма SVG")+btn("original","Оригинал")+'</div><div class="pViews"></div><div id="pTools" class="pTools"></div><div class="pCaption"></div>':'<h3>Фотодокументация</h3>Выберите один или несколько снимков. Оригиналы сохраняются без изменений.')+'</div><aside class="pProps"></aside></div>';
   q(".pTools").insertAdjacentHTML("beforeend",'<button class="btn small" data-op="list">Перечень иллюстраций</button><button class="btn small" data-op="map">Картограммы</button><datalist id="directions">'+["Слева","Справа","Сверху","Снизу","Комбинированное"].map(v=>'<option>'+v+'</option>').join("")+'</datalist>');
   q("#pStatus").insertAdjacentHTML("afterend",'<div id="conflicts" role="status"></div>');
   conflicts();strip();if(!p)return;
   tools();props();stage(p,true).catch(report);if(get(compare))stage(get(compare),false).catch(report);
  }
  async function stage(photo,primary){
   const v=version,box=document.createElement("div");
   box.className="pStage";
   box.innerHTML='<span>'+esc([photo.name,photo.stage,photo.light,photo.w+" × "+photo.h].filter(Boolean).join(" · "))+'</span><div class="pPlane"><div class="pRaster"><img draggable="false" alt=""><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+Number(photo.w)+' '+Number(photo.h)+'"></svg></div></div>';
   q(".pViews").append(box);
   const plane=box.lastChild,img=plane.querySelector("img"),svg=plane.querySelector("svg");
   const blob=await db().get(asset(photo.hash));if(version!==v)return;
   if(!blob)throw Error("Оригинал отсутствует");
   const url=URL.createObjectURL(blob);img.src=url;
   const pan=Panzoom(plane,{pinchAndPan:true,minScale:0.1,maxScale:128,disablePan:primary&&tool!=="pan",animate:false});
   box.tabIndex=0;box.setAttribute("aria-label","Просмотр фотографии");
   const wheel=e=>{
    if(nativeScale||e.metaKey&&!e.ctrlKey)return;
    if(!e.cancelable)return;
    e.preventDefault();
    const unit=e.deltaMode===1?16:e.deltaMode===2?box.clientHeight:1;
    const dx=e.deltaX*unit,dy=e.deltaY*unit;
    if(e.ctrlKey||e.deltaMode!==0||(!dx&&Number.isInteger(dy)&&Math.abs(dy)>=100&&dy%10===0)){
     pan.zoomToPoint(pan.getScale()*Math.exp(-Math.max(-.32,Math.min(.32,dy*(e.ctrlKey?.009:.002)))),e,{animate:false});
    }else pan.pan(-dx/pan.getScale(),-dy/pan.getScale(),{relative:true,force:true,animate:false});
   };
   let nativeScale=0;
   box.addEventListener("gesturestart",e=>{
    if(fingers.size>1||!e.cancelable)return;
    nativeScale=pan.getScale();e.preventDefault();
   });
   box.addEventListener("gesturechange",e=>{
    if(!nativeScale||!e.cancelable||!(e.scale>0))return;
    e.preventDefault();
    const rect=box.getBoundingClientRect();
    pan.zoomToPoint(nativeScale*e.scale,{clientX:e.clientX??rect.left+rect.width/2,clientY:e.clientY??rect.top+rect.height/2},{animate:false});
   });
   box.addEventListener("gestureend",()=>{nativeScale=0});
   const keys=e=>{
    if(e.altKey||e.target!==box)return;
    if(e.key==="+"||e.key==="=")pan.zoomIn();
    else if(e.key==="-")pan.zoomOut();
    else if(e.key==="0")pan.reset({animate:false});
    else if(["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)){
     pan.pan((Number(e.key==="ArrowLeft")-Number(e.key==="ArrowRight"))*40/pan.getScale(),(Number(e.key==="ArrowUp")-Number(e.key==="ArrowDown"))*40/pan.getScale(),{relative:true,force:true});
    }else return;
    e.preventDefault();
   };
   const fingers=new Set();let ignoreClick=false;
   box.addEventListener("pointerdown",e=>{box.focus({preventScroll:true});fingers.add(e.pointerId);ignoreClick=fingers.size>1},{capture:true});
   const up=e=>fingers.delete(e.pointerId);
   for(const type of ["pointerup","pointercancel"])window.addEventListener(type,up);
   box.addEventListener("click",e=>{if(ignoreClick)e.stopImmediatePropagation()},true);
   box.addEventListener("keydown",keys);
   box.addEventListener("wheel",wheel,{passive:false});
   cleanup.push(()=>{for(const type of ["pointerup","pointercancel"])window.removeEventListener(type,up);pan.destroy();box.removeEventListener("wheel",wheel);URL.revokeObjectURL(url)});
   const viewer={pan,box,photo,svg,primary};viewers.push(viewer);
   const observer=new ResizeObserver(()=>rotate(viewer));observer.observe(box);rotate(viewer);
   cleanup.push(()=>observer.disconnect());
   svg.innerHTML=overlay(photo,primary);
   if(primary)plane.addEventListener("click",e=>{
    if(tool==="pan"){
     const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
     const snap=10/Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b);
     const hit=photo.shapes.slice().reverse().find(s=>photo.layers.some(l=>l.id===s.layer&&l.visible)&&s.points.some(pt=>distance(pt,[pos.x,pos.y])<snap));
     if(hit){selected=hit.id;layer=photo.layers.findIndex(l=>l.id===hit.layer);props();q("#pLinks").scrollIntoView({block:"nearest"})}
     return;
    }
    const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const bounds=photo.crop||[0,0,photo.w,photo.h];
    if(a.x<bounds[0]||a.x>bounds[2]||a.y<bounds[1]||a.y>bounds[3])return;
    if(!p.layers[layer].visible)return report(Error("Включите видимость слоя"));
    points.push([a.x,a.y]);
    if(["line","polygon"].includes(tool))paint();else finish();
   });
  }
  function overlay(photo,primary=false,suffix=""){
   const u=Math.max(photo.w,photo.h)/750;
   const shapes=[...photo.shapes];
   if(primary&&points.length)shapes.push({layer:p.layers[layer].id,points,type:tool});
   return photo.layers.map((l,i)=>{
    if(!l.visible)return "";
    const id="h"+photo.id.replace(/[^\w-]/g,"")+i+suffix,c=/^#[0-9a-f]{6}$/i.test(l.color)?l.color:"#fff";
    return '<defs><pattern id="'+id+'" width="'+10*u+'" height="'+10*u+'" patternUnits="userSpaceOnUse"><path d="M0 '+10*u+'L'+10*u+' 0'+(l.hatch==="Сетка"?' M0 0L'+10*u+' '+10*u:'')+'" stroke="'+c+'" stroke-width="'+u+'"/></pattern></defs>'+
    shapes.filter(s=>s.layer===l.id).map(s=>{
     const [x,y]=s.points[0].map(Number),r=5*u;
     const stroke=' stroke="'+c+'" stroke-width="'+u*(primary&&s.id===selected?4:2)+'"';
     const pts=esc(s.points.map(t=>t.join(",")).join(" "));
     let shape=s.type==="polygon"?'<polygon points="'+pts+'" fill="'+(l.hatch==="Нет"?"none":"url(#"+id+")")+'"'+stroke+'/>':s.type==="line"?'<polyline points="'+pts+'" fill="none"'+stroke+'/>':"";
     if(!shape||!s.id)shape+=l.symbol==="■"?'<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'" fill="'+c+'"/>':l.symbol==="×"?'<path d="M'+(x-r)+' '+(y-r)+'l'+2*r+' '+2*r+'m0 '+(-2*r)+'l'+(-2*r)+' '+2*r+'"'+stroke+'/>':'<circle cx="'+(+x)+'" cy="'+(+y)+'" r="'+r+'" fill="'+c+'" stroke="#222" stroke-width="'+u+'"/>';
     if(s.label)shape+='<text x="'+(+x+8*u)+'" y="'+(+y-4*u)+'" font-size="'+15*u+'" fill="'+c+'" paint-order="stroke" stroke="#111" stroke-width="'+2*u+'">'+esc(s.label)+'</text>';
     return shape;
    }).join("");
   }).join("");
  }
  function paint(){
   for(const v of viewers)if(v.primary)v.svg.innerHTML=overlay(p,true);
   const cap=q(".pCaption");if(cap)cap.textContent=points.length?"Узлов: "+points.length+" · Завершите построение":tool==="pan"?"":"Слой: "+p.layers[layer].name;
  }
  function finish(){
   if(points.length<(tool==="polygon"?3:tool==="line"?2:1))return report(Error("Недостаточно узлов"));
   const add=label=>{
    selected=uid();p.shapes.push({id:selected,points,type:tool,label,links:[],layer:p.layers[layer].id});
    points=[];save();props();paint();
   };
   if(tool==="text"){
    const pt=points.at(-1);points=[];
    modal("Подпись на карте","",field("Текст","caption","","text",true),f=>{points=[pt];add(f.caption)});
   }else add(tool==="number"?String(p.shapes.length+1):"");
  }
  function distance(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1])}
  function simplePolygon(a){
   const n=a.length,cross=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
   for(let i=0;i<n;i++){
    const u=a[i],v=a[(i+1)%n];
    if(!distance(u,v))return false;
    for(let j=i+2;j<n;j++){
     if(!i&&j===n-1)continue;
     const w=a[j],z=a[(j+1)%n];
     if([0,1].some(k=>Math.max(u[k],v[k])<Math.min(w[k],z[k])||Math.min(u[k],v[k])>Math.max(w[k],z[k])))continue;
     if(cross(u,v,w)*cross(u,v,z)<=0&&cross(w,z,u)*cross(w,z,v)<=0)return false;
    }
   }
   return true;
  }
  function measurement(s){
   if(!s||!["polygon","line"].includes(s.type))return "";
   const c=p.calibration,pts=s.points;
   const scale=c?.hash===p.hash&&c.plane&&c.ref?.length===2?c.mm/distance(...c.ref):0;
   if(!Number.isFinite(scale)||scale<=0)return "Без калибровки · задайте эталон линией из двух точек.";
   if(s.type==="line")return "Длина ≈ "+(pts.slice(1).reduce((sum,b,i)=>sum+distance(b,pts[i]),0)*scale).toFixed(2)+" мм";
   if(!simplePolygon(pts))return "Исправьте самопересечение или совпадающие узлы.";
   const twice=pts.reduce((sum,[x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];return sum+x*v-y*u},0);
   return twice?"Площадь ≈ "+(Math.abs(twice)*scale*scale/2).toFixed(2)+" мм²":"Площадь не определена";
  }
  function calibrate(){
   const s=mark();
   if(s?.type!=="line"||s.points.length!==2||!distance(...s.points))throw Error("Нужна линия между двумя разными точками");
   modal("Масштаб одного снимка","Подходит только для плоского объекта без перспективного искажения. При изменении линии исходная калибровка остаётся независимой.",
    field("Длина эталона, мм","mm","","text",true)+field("Источник и точность эталона","ref","","text",true)+
    '<label><input required type="checkbox" name="plane"> Подтверждаю единый масштаб по всему полю и расположение эталона в плоскости объекта.</label>',f=>{
     const mm=Number(f.mm.replace(",","."));
     if(!f.plane||!Number.isFinite(mm)||mm<=0||!f.ref.trim())throw Error("Проверьте эталон");
     p.calibration={hash:p.hash,ref:structuredClone(s.points),mm,source:f.ref,plane:true};
     save();props();
    });
  }
  function props(){
   const l=p.layers[layer],s=mark(),owner=s||p;
   const side=q(".pProps"),expanded=[...side.querySelectorAll("details[id][open]")].map(e=>e.id);
   const refs=STUDIO_RESEARCH_METHODS.map(m=>["methods:"+m.id,m.title]).concat(StudioTreatments.rows.map(t=>["treatments:"+t.id,t.title]));
   const fields=Object.entries(meta).map(([k,[name,...opts]])=>opts.length?'<label>'+name+'<select data-meta="'+k+'">'+options(k,p[k],false)+'</select></label>':input(k,name,p[k],k==="date"?"date":"text")).join("");
   side.innerHTML='<b>'+esc(p.name)+'</b><details id="pMeta" '+(!s?'open':'')+'><summary>Сведения о съёмке</summary>'+fields+btn("batch","Применить к выборке")+'</details>'+
   '<details id="pLayers" open><summary>Слои · '+p.shapes.length+' отметок</summary>'+p.layers.map((a,i)=>'<div class="pLayer"><input type="checkbox" aria-label="Видимость '+esc(a.name)+'" data-visible="'+i+'" '+(a.visible?"checked":"")+'><i style="background:'+esc(a.color)+'"></i>'+btn("layer:"+i,a.name,i===layer)+'</div>').join("")+btn("new","＋ Свой слой")+'</details>'+
   '<details id="pStyle"><summary>Легенда и источники</summary><label>Название<input data-style="name" value="'+esc(l.name)+'"></label><label>Цвет<input data-style="color" type="color" value="'+esc(l.color)+'"></label>'+
   [["hatch","Штриховка","Нет","Косая","Сетка"],["symbol","Знак","●","■","×"]].map(([k,title,...a])=>'<label>'+title+'<select data-style="'+k+'">'+a.map(v=>opt(v,v,l[k])).join("")+'</select></label>').join("")+
   '<label>Термин<select data-style="term">'+choices(lexicon.map(x=>[x[0],x[0]]),l.term,"Словарь")+'</select></label><small>'+esc(lexicon.find(x=>x[0]===l.term)?.[3])+'</small><label>Научная карточка<select data-style="source">'+choices(refs,l.source,"Выбрать метод или методику")+'</select></label><div id="pSource"></div></details>'+
   '<label>Отметка<select id="pMark">'+choices(p.shapes.map((a,i)=>[a.id,(i+1)+" · "+(a.label||icons[a.type])+" · "+p.layers.find(x=>x.id===a.layer)?.name]),selected,"Весь снимок")+'</select></label>'+
   (s?'<label>Подпись<input id="pLabel" value="'+esc(s.label)+'"></label>'+(s.points.length>1?btn("crop","Кадр по границам"):"")+btn("nodes","Координаты")+btn("delete","Удалить отметку"):'')+
   '<div class="pMeasure">'+esc(measurement(s))+'</div>'+
   (s?.type==="line"&&s.points.length===2?btn("calibrate","Задать эталон"):"")+
   (p.calibration?'<small>'+esc("Эталон "+p.calibration.mm+" мм · "+p.calibration.source)+'</small>'+btn("uncalibrate","Снять масштаб"):"")+
   '<h4>Связи · '+(s?"отметка":"снимок")+'</h4><label>Добавить запись<select id="pLink">'+choices(links.filter(a=>!owner.links.includes(a[0])),"","Выбрать запись")+'</select></label><div id="pLinks"></div>'+
   (s?'<label>Фото фрагмента<select id="pDetail">'+choices(list.filter(x=>x!==p).map(x=>[x.id,x.name]),s.detail,"Нет")+'</select></label>'+(s.detail?btn("pick:"+s.detail,"Открыть фрагмент"):""):"")+
   list.flatMap(x=>x.shapes.filter(a=>a.detail===p.id).map(a=>btn("origin:"+x.id+":"+a.id,"На общем виде · "+x.name))).join("");
   for(const id of expanded)q("#"+id).open=true;
   if(l.source){const [section,id]=l.source.split(":");q("#pSource").append(PassportSpace.openSaved({section,id}))}
   for(const k of owner.links){
    const row=links.find(x=>x[0]===k),box=document.createElement("details");box.open=true;
    box.innerHTML="<summary>"+esc(row?.[1]||"Запись недоступна")+"</summary><small>"+esc(row?.[2])+"</small><br>"+btn("go:"+k,"В паспорт")+btn("unlink:"+k,"Отвязать");
    if(row?.[3]?.contextRef)box.append(PassportSpace.openSaved(row[3].contextRef));
    if(row?.[3]?.publicationKey)box.append(PassportSpace.openSaved({section:"library",id:row[3].publicationKey}));
    if(s&&l.source){const [section,id]=l.source.split(":");box.append(PassportSpace.openSaved({section,id}))}
    q("#pLinks").append(box);
   }
   if(s)q("#pMeta").open=false;
   paint();
  }
  function reset(){filter={};linkFilter=query=sort=""}
  function go(k){
   const [kind,keyId]=k.split(":");
   const index=kind==="work"?d.operationInfo?.findIndex(x=>String(x.id)===keyId):-1;
   const id=index>=0?String(index):keyId;
   tab=kind==="issue"?"issues":kind==="lab"?"laboratory":"form";
   render();
   const find=()=>kind==="lab"?[...document.querySelectorAll("[data-photo-record]")].find(x=>x.dataset.photoRecord===k):kind==="issue"?document.getElementById("issue-"+id):document.querySelector('[data-grid="'+kind+'"][data-row="'+id+'"]');
   let n=0;
   function locate(){const node=find();if(!node){if(n++<40)setTimeout(locate,60);return}
    for(let section=node.closest("details");section;section=section.parentElement.closest("details"))section.open=true;
    node.focus();node.scrollIntoView({block:"center"});node.animate([{outline:"3px solid #e8ad41"},{outline:"3px solid transparent"}],1800);
   }locate();
  }
  async function action(k){
   const [cmd,arg,extra]=k.split(":");
   if(cmd==="album"){await PhotoDesk.flush();return Album.open(d,list,links,overlay)}
   if(cmd==="clear"){reset();draw();return}
   if(cmd==="full"){
    root.classList.toggle("full");q('[data-f="full"]').textContent=root.classList.contains("full")?"Свернуть":"Во весь экран";return;
   }
   if(cmd==="pick"||cmd==="origin"){
    selectPhoto(get(arg));
    if(extra){selected=extra;layer=p.layers.findIndex(l=>l.id===mark().layer);props()}
    return;
   }
   if(cmd==="tool"){
    tool=arg;points=[];for(const v of viewers)if(v.primary)v.pan.setOptions({disablePan:tool!=="pan"});
    tools();paint();return;
   }
   if(cmd==="undo"){points.pop();paint();return}
   if(cmd==="finish")return ["line","polygon"].includes(tool)&&finish();
   if(cmd==="crop"){
    const pts=mark()?.points;
    if(!pts||pts.length<2)return;
    const xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1]);
    p.crop=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
    if(p.crop[0]===p.crop[2]||p.crop[1]===p.crop[3])delete p.crop;
    save();draw();return;
   }
   if(cmd==="uncrop"){delete p.crop;save();draw();return}
   if(cmd==="rotate"){
    p.turn=((p.turn||0)+1)%4;save();for(const v of viewers)rotate(v);return;
   }
   if(["actual","fit","in","out"].includes(cmd)){
    for(const {pan,box,photo} of viewers){
     if(cmd==="fit")pan.reset({animate:false});
     else if(cmd==="actual")pan.zoom(Math.max(photo.w/box.querySelector(".pRaster").clientWidth,photo.h/box.querySelector(".pRaster").clientHeight));
     else if(cmd==="in")pan.zoomIn();else pan.zoomOut();
    }return;
   }
   if(cmd==="export"||cmd==="original")return output(cmd);
   if(cmd==="go")return go(k.slice(3));
   if(cmd==="unlink"){const o=mark()||p;o.links=o.links.filter(x=>x!==k.slice(7))}
   if(cmd==="layer"){layer=+arg;points=[];selected=""}
   if(cmd==="new"){
    return modal("Свой слой","",field("Название","name","","text",true),f=>{
     layer=p.layers.push(makeLayer(f.name,p.layers.length))-1;selected="";points=[];save();props();
    });
   }
   if(cmd==="calibrate")return calibrate();
   if(cmd==="uncalibrate")delete p.calibration;
   if(cmd==="nodes"&&mark()){
    const m=mark();
    return modal("Узлы · пиксели оригинала","По одной паре X Y на строку. Начало координат в левом верхнем углу.",area("Координаты","coords",m.points.map(pt=>pt.join(" ")).join("\n")),f=>{
     const pts=f.coords.trim().split(/\n/).map(line=>line.trim().split(/\s+/).map(Number));
     if(pts.some(a=>a.length!==2||!a.every(Number.isFinite)||a[0]<0||a[1]<0||a[0]>p.w||a[1]>p.h)||(m.type==="line"?pts.length<2:m.type==="polygon"?pts.length<3:pts.length!==1))throw Error("Проверьте координаты и количество узлов");
     m.points=pts;save();props();
    });
   }
   if(cmd==="delete"){if(!confirm("Удалить отметку и её связи?"))return;p.shapes=p.shapes.filter(x=>x.id!==selected);selected=""}
   if(cmd==="batch"){
    const rows=visible(),keys=Object.keys(meta).filter(k=>p[k]);
    if(!keys.length)throw Error("Сначала заполните сведения о выбранном кадре");
    return modal("Изменить выборку · "+rows.length,"Отметьте поля для замены у всех снимков текущей выборки.",
     keys.map(k=>'<label style="display:block"><input type="checkbox" name="'+k+'"> '+esc(meta[k][0])+' · '+esc(p[k])+'</label>').join(""),async f=>{
      for(const x of rows)for(const k of keys)if(f[k])x[k]=p[k];
      await save();strip();conflicts();
     });
   }
   if(cmd==="up"||cmd==="down"){
    const i=list.indexOf(p),j=i+(cmd==="up"?-1:1);
    if(!list[j])return;
    [list[i],list[j]]=[list[j],list[i]];reset();save();draw();return;
   }
   save();strip();props();
  }
  root.onclick=e=>{const b=e.target.closest("[data-f]");if(b)action(b.dataset.f).catch(report)};
  root.oninput=e=>{
   const t=e.target;
   if(t.id==="pSearch"){query=t.value;strip()}
   if(t.id==="pLabel"){mark().label=t.value;paint();save()}
   if(t.dataset.meta){
    p[t.dataset.meta]=t.value;conflicts();strip();save();
    const label=q(".pStage span");if(label)label.textContent=[p.name,p.stage,p.light,p.w+" × "+p.h].filter(Boolean).join(" · ");
   }
  };
  root.onchange=e=>{
   const t=e.target,k=t.dataset;
   if(t.id==="pFiles"){importFiles([...t.files]).catch(report);return}
   if(t.id==="pCompare"){compare=t.value;draw();return}
   if(t.id==="pSort"){sort=t.value;strip();return}
   if(k.filter){filter[k.filter]=t.value;strip();return}
   if(t.id==="pLabel"){q("#pMark").selectedOptions[0].textContent=t.value||icons[mark().type];return}
   if(k.meta||t.id==="pSearch")return;
   if(k.style)p.layers[layer][k.style]=t.value;
   if(k.visible!=null)p.layers[+k.visible].visible=t.checked;
   if(t.id==="pMark"){selected=t.value;if(mark())layer=p.layers.findIndex(l=>l.id===mark().layer)}
   if(t.id==="pLink"&&t.value)(mark()||p).links.push(t.value);
   if(t.id==="pDetail")mark().detail=t.value;
   save();props();
  };
  function makeLayer(name,i){return {id:uid(),name,color:palette[i%8],visible:true,symbol:["●","■","×"][i%3],hatch:i%2?"Косая":"Нет"}}
  async function importFiles(files){
   if(importing)return report(Error("Идёт импорт"));
   importing=true;let done=0,errors=[];
   try{
    for(const file of files){
     if(!root.isConnected&&!files.fromDocx)break;
     if(root.isConnected)q("#pStatus").textContent="Импорт · "+file.name;
     try{
      if(/\.nef$/i.test(file.name))throw Error("Для NEF выберите проявленный TIFF или JPEG");
      const data=await file.arrayBuffer(),h=await hash(data),type=media(data);
      const blob=new Blob([data],{type}),url=URL.createObjectURL(blob);
      try{
       const img=new Image();await loadImage(img,url);
       const w=img.naturalWidth,hgt=img.naturalHeight,ratio=Math.min(1,300/Math.max(w,hgt)),c=document.createElement("canvas");
       c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(hgt*ratio));c.getContext("2d").drawImage(img,0,0,c.width,c.height);
       const item={schema:1,id:uid(),hash:h,name:file.name,notes:file.caption||"",w,h:hgt,thumb:c.toDataURL("image/jpeg",.8),links:[],layers:names.map(makeLayer),shapes:[]};
       if(!await db().get(asset(h)))await db().put(asset(h),blob);
       list.push(item);try{await save()}catch(e){list.pop();throw e}done++;
      }finally{URL.revokeObjectURL(url)}
     }catch(e){errors.push(file.name+" · "+e.message)}
    }
   }finally{
    importing=false;
    if(!root.isConnected&&getDoc()?.id===d.id&&tab==="photos")render();
    if(root.isConnected){reset();selectPhoto(p||list[0]);q("#pStatus").textContent="Добавлено: "+done+(errors.length?" · Пропущено: "+errors.join(", "):"")}
   }
  }
  async function output(cmd){
   const photo=p,blob=await db().get(asset(photo.hash)),data=await blob.arrayBuffer();
   if(await hash(data)!==photo.hash)throw Error("Контрольная сумма оригинала не совпадает");
   const filename=photo.name.replace(/[\\/:*?"<>|]/g,"-");
   if(cmd==="original")return call("export",{filename,text:encodedWord(new Uint8Array(data)),binary:true});
   if(!confirm("SVG включает изображение целиком, видимые слои и подписи. Поворот, кадрирование и увеличение относятся только к просмотру. Продолжить?"))return;
   const w=Number(photo.w),h=Number(photo.h),u=Math.max(w,h)/750;
   const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
   const img=new Image(),url=URL.createObjectURL(blob);
   try{await loadImage(img,url);canvas.getContext("2d").drawImage(img,0,0,w,h)}finally{URL.revokeObjectURL(url)}
   const raster=canvas.toDataURL("image/png");
   if(!raster.startsWith("data:image/png"))throw Error("Превышен размер холста экспорта");
   const layers=photo.layers.filter(l=>l.visible&&photo.shapes.some(s=>s.layer===l.id));
   const lines=layers.flatMap(l=>{
    const a=photo.shapes.filter(s=>s.layer===l.id);
    return [[l.color,l.symbol+" "+l.name+" · "+l.hatch+" · "+a.length],...a.filter(s=>s.label).map(s=>["#eeeeee","    "+s.label])];
   });
   const width=Math.max(w,...lines.map(x=>x[1].length*14*u+40*u),filename.length*14*u+40*u);
   const text='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+(h+(lines.length+2)*22*u)+'"><rect width="100%" height="100%" fill="#1e2828"/><image width="'+w+'" height="'+h+'" href="'+raster+'"/>'+overlay(photo,false,"export")+
    [["white",filename],...lines].map(([color,label],i)=>'<text x="'+12*u+'" y="'+(h+(i+1)*22*u)+'" font-size="'+14*u+'" font-family="sans-serif" fill="'+esc(color)+'">'+esc(label)+'</text>').join("")+'</svg>';
   return call("export",{filename:filename+".svg",text});
  }
  draw();
  delete PhotoDesk.target;const destination=PhotoDesk.destination;delete PhotoDesk.destination;
  if(PhotoDesk.pendingWork){
   const target=PhotoDesk.pendingWork;
   const connect=document.createElement("button");connect.className="btn small";
   connect.textContent="Привязать выбранный снимок к операции";
   connect.onclick=()=>{if(p&&!p.links.includes(target)){p.links.push(target);save();props();toast("Снимок привязан")}};
   q(".pTools").append(connect);
   delete PhotoDesk.pendingWork;
  }
  if(destination==="album")await action("album");
  if(destination==="map")q("#pTools")?.scrollIntoView({block:"center"});
  if(PhotoDesk.incoming?.id===d.id){
   const files=PhotoDesk.incoming.files;delete PhotoDesk.incoming;files.fromDocx=true;await importFiles(files);
  }
 }
 function loadImage(img,url){
  return new Promise((ok,fail)=>{
   img.onload=()=>ok();
   img.onerror=()=>fail(Error("Формат или размер изображения не поддерживается"));
   img.src=url;
  });
 }
 function media(data){
  const b=new Uint8Array(data,0,Math.min(data.byteLength,12)),s=String.fromCharCode(...b);
  if(b[0]===255&&b[1]===216&&b[2]===255)return "image/jpeg";
  if(b[0]===137&&s.slice(1,4)==="PNG")return "image/png";
  if(s.startsWith("RIFF")&&s.slice(8)==="WEBP")return "image/webp";
  if(/^ftyp(heic|heix|mif1|hevc)/.test(s.slice(4)))return "image/heic";
  if(s.slice(4)==="ftypavif")return "image/avif";
  if(s.startsWith("II*")||s.startsWith("MM\x00*"))return "image/tiff";
  throw Error("Неподдерживаемый формат");
 }
 return {mount,close,archive,restore,jump,backlinks,flush:async()=>{if(importing)throw Error("Дождитесь завершения импорта");await queue}};
})();
