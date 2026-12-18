// Exercise ZIP reading and decompression independently of a browser DOM.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),zlib=require("node:zlib");
const xml='<w:document><w:p><w:t>Тестовый текст ё</w:t></w:p></w:document>';
const name=Buffer.from("word/document.xml");
const ctx=vm.createContext({TextDecoder,DecompressionStream,language:"en",DOMParser:class {
 parseFromString(decoded){
  assert.equal(decoded,xml);
  return {querySelector:()=>null,documentElement:{localName:"document"},getElementsByTagNameNS:()=>[{getElementsByTagNameNS:()=>[{localName:"t",textContent:"Тестовый текст ё"}]}]};
 }
}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../Resources/portable.js"),"utf8"),ctx);
function sample(method){
 const body=method===8?zlib.deflateRawSync(xml):Buffer.from(xml);
 const local=Buffer.alloc(30),dir=Buffer.alloc(46),end=Buffer.alloc(22);
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(name.length,26);
 dir.writeUInt32LE(0x02014b50);dir.writeUInt16LE(method,10);dir.writeUInt32LE(body.length,20);dir.writeUInt32LE(Buffer.byteLength(xml),24);dir.writeUInt16LE(name.length,28);
 end.writeUInt32LE(0x06054b50);end.writeUInt32LE(dir.length+name.length,12);end.writeUInt32LE(local.length+name.length+body.length,16);
 return new Blob([local,name,body,dir,name,end]);
}
(async()=>{
 for(const method of [0,8])assert.equal(await ctx.readDocx(sample(method)),"Тестовый текст ё\n");
 await assert.rejects(ctx.readDocx(sample(99)));
 await assert.rejects(ctx.readDocx(new Blob(["invalid"])));
 console.log("ZIP extraction, UTF-8 and rejection tests passed");
})().catch(e=>{console.error(e);process.exitCode=1});
