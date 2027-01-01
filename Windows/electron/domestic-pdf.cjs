'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports=async function domesticPDF(resources,id){
 if(typeof id!=='string')throw Error('ID');
 if(/^PMC\d{1,10}\.(?:index|\d{1,4}\.(?:json|xml|pdf))$/.test(id)){
  const [pmc,version,ext]=id.split('.');
  const suffix=version==='index'?'?list-type=2&delimiter=%2F&prefix='+pmc+'.&max-keys=100':
    pmc+'.'+version+'/'+id;
  return boundedDownload('https://pmc-oa-opendata.s3.amazonaws.com/'+suffix,
     ext==='pdf'?32*1024*1024:8*1024*1024);
 }
 const rows=JSON.parse(fs.readFileSync(path.join(resources,'domestic.json'),'utf8'));
 const item=rows.find(p=>p.id===id);
 const verifiedIssue=id==='ru-900020'&&item?.publisherPdfUrl==='https://www.eurasia-art.ru/art/ru/issue/download/20/18';
 if(!item||(!verifiedIssue&&!/^https:\/\/www\.eurasia-art\.ru\/art\/ru\/article\/download\/\d+\/\d+$/.test(item.publisherPdfUrl))||item.size>(verifiedIssue?28000000:12000000))
  throw Error('Нет в проверенном каталоге');
 const bytes=await boundedDownload(item.publisherPdfUrl,item.size,verifiedIssue);
 if(crypto.createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('SHA-256 не совпадает');
 return bytes;
};
async function boundedDownload(url,limit,longDownload=false){
 const res=await fetch(url,{signal:AbortSignal.timeout((longDownload||url.endsWith(".pdf"))?120000:45000),redirect:'error',credentials:'omit'});
 if(!res.ok)throw Error('HTTP '+res.status);
 let total=0;const chunks=[];
 for await(const part of res.body){
  total+=part.length;
  if(total>limit)throw Error('Размер PDF изменился');
  chunks.push(part);
 }
 return Buffer.concat(chunks);
}
