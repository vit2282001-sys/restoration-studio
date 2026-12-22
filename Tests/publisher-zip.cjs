const fs=require("node:fs"),assert=require("node:assert/strict");
const s=fs.readFileSync("Resources/reference.js","utf8");
const {File}=require("node:buffer");
const test=new Function("File","directory",s.slice(s.indexOf("function zipCrc32("),s.indexOf("async function pdfBackupDownload("))+s.slice(s.indexOf("async function* publisherFiles"),s.indexOf('$("#publisherFolder").onchange'))+";return {publisherFiles,zipPack}");
const {publisherFiles,zipPack}=test(File,{publications:[{expectedSize:3}]});
(async()=>{
 const files=[];
 const zip=zipPack([{name:"nested/doc.pdf",data:new Uint8Array([1,2,3])}]);
 for await(const f of publisherFiles([new File([zip],"test.zip")]))files.push(f.name);
 assert.deepEqual(files,["doc.pdf"])
})().catch(e=>{console.error(e);process.exitCode=1});
