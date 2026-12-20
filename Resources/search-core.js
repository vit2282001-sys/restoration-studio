/* Restoration Studio search core 2.0 — offline typo-tolerant search. */
(function(root){
 "use strict";
 const norm=s=>String(s||"").toLowerCase().replace(/ё/g,"е").normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"").replace(/[^a-zа-я0-9]+/g," ").trim().replace(/\b([a-z])\s+(\d+)/g,"$1$2");
 const tokens=s=>norm(s).split(/\s+/u).filter(Boolean);
 const en="qwertyuiop[]asdfghjkl;'zxcvbnm,.`",ru="йцукенгшщзхъ\u0444\u044b\u0432\u0430\u043f\u0440\u043e\u043b\u0434\u0436\u044d\u044f\u0447\u0441\u043c\u0438\u0442\u044c\u0431\u044eё";
 const enToRu=new Map([...en].map((c,i)=>[c,ru[i]||c])),ruToEn=new Map([...ru].map((c,i)=>[c,en[i]||c]));
 function layout(s,map){return [...String(s||"").toLowerCase()].map(c=>map.get(c)||c).join("")}
 function queryForms(s){const n=norm(s);return [...new Set([n,norm(layout(n,enToRu)),norm(layout(n,ruToEn))])].filter(Boolean)}
 function distance(a,b,limit=2){
  if(a===b)return 0;if(Math.abs(a.length-b.length)>limit)return limit+1;
  let prev=Array.from({length:b.length+1},(_,i)=>i),cur=new Array(b.length+1);
  for(let i=1;i<=a.length;i++){
   cur[0]=i;let rowMin=cur[0];
   for(let j=1;j<=b.length;j++){
    cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cur[j]=Math.min(cur[j],prev[j-2]+1);
    rowMin=Math.min(rowMin,cur[j]);
   }
   if(rowMin>limit)return limit+1;[prev,cur]=[cur,prev];
  }
  return prev[b.length];
 }
 function similarity(a,b){
  if(!a||!b)return 0;if(a===b)return 1;
  if(a.length>=3&&b.startsWith(a))return .88;
  if(b.length>=3&&a.startsWith(b))return .82;
  if(Math.min(a.length,b.length)>=4){const d=distance(a,b,Math.max(1,Math.min(2,Math.floor(Math.min(a.length,b.length)/5))));if(d<=1)return .76;if(d===2&&Math.min(a.length,b.length)>=8)return .64}
  const A=new Set(),B=new Set();
  for(let i=0;i<a.length-2;i++)A.add(a.slice(i,i+3));for(let i=0;i<b.length-2;i++)B.add(b.slice(i,i+3));
  if(!A.size||!B.size)return 0;let n=0;for(const x of A)if(B.has(x))n++;return n/Math.sqrt(A.size*B.size);
 }
 function score(query,fields){
  const forms=queryForms(query),q=forms[0],qt=tokens(q);if(!qt.length)return 0;
  const title=norm(fields.title),author=norm(fields.author),meta=norm(fields.meta),body=norm(fields.body),all=[title,author,meta,body].join(" ");
  let bestScore=0;
  for(const form of forms){const terms=tokens(form);let total=0,matched=0;
   for(const term of terms){let best=0;
    for(const [zone,weight] of [[title,8],[author,3.5],[meta,2],[body,1]]){
     if(!zone)continue;let local=0;if((" "+zone+" ").includes(" "+term+" "))local=1;
     else for(const word of zone.split(" "))local=Math.max(local,similarity(term,word));
     best=Math.max(best,local*weight);
    }
    if(best>=.62)matched++;total+=best;
   }
   if(!matched)continue;const phrase=all.includes(form)?5:0,titlePhrase=title.includes(form)?12:0;
   bestScore=Math.max(bestScore,total*(.65+.35*matched/terms.length)+phrase+titlePhrase);
  }
  return bestScore;
 }
 function rank(query,record,body){return score(query,{title:record.title,author:record.author,meta:[record.source,record.tags,record.detail,record.search,record.formula].join(" "),body:body||""})}
 function suggest(query,vocabulary,max=8){
  const q=norm(query);if(!q)return [];const last=q.split(" ").pop();if(!last)return [];
  const out=[];for(const item of vocabulary||[]){const label=typeof item==="string"?item:item.label||item.name||"",n=norm(label),words=n.split(" ");
   const scored=words.map(w=>({w,d:distance(last,w,2)})).sort((a,b)=>a.d-b.d)[0]||{w:"",d:9};
   const d=scored.d;if(n.includes(q)||scored.w.startsWith(last)||d<=Math.min(2,Math.floor(last.length/4)))out.push({label,score:(scored.w.startsWith(last)?10:0)-d+(n.includes(q)?3:0)});
  }
  return out.sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label)).slice(0,max).map(x=>x.label);
 }
 root.StudioSearch=Object.freeze({normalize:norm,tokens,score,rank,suggest,distance,queryForms,similarity});
})(typeof globalThis!=="undefined"?globalThis:this);
