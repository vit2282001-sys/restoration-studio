// Read the main story of Word 97–2003 documents, per MS-CFB and MS-DOC 2.4.1.
// No macros, linked files, images or embedded objects are executed or exported.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <vector>
#include <algorithm>
#include <stdexcept>
#include <sys/stat.h>
#include <sys/mman.h>
#include <fcntl.h>
#include <unistd.h>
using namespace std;
using U=uint32_t;
using Byte=unsigned char;
using Bytes=vector<Byte>;
void requireOK(bool b){if(!b)throw runtime_error("Unsupported or malformed Word stream");}
U get(const Byte* p){return U(p[0])|(U(p[1])<<8)|(U(p[2])<<16)|(U(p[3])<<24);}
U shortAt(const Byte* p){return U(p[0])|(U(p[1])<<8);}
struct File{
 const Byte *base; size_t size,sector,N; vector<U> fat,miniFat; Bytes dir,mini;
 const Byte* block(U n){requireOK(n<N);return base+(size_t(n)+1)*sector;}
 Bytes chain(U start,size_t len,bool small=false){
  auto &table=small?miniFat:fat;
  const size_t unit=small?64:sector;
  requireOK(len<=size);
  vector<bool> seen(table.size());
  Bytes out;
  for(U n=start;n!=0xfffffffe && out.size()<len;n=table[n]){
   requireOK(n<table.size()&&!seen[n]);seen[n]=true;
   if(small)requireOK((size_t(n)+1)*64<=mini.size());
   auto p=small?mini.data()+size_t(n)*64:block(n);
   out.insert(out.end(),p,p+min(unit,len-out.size()));
  }
  return out;
 }
 Bytes entry(const Byte *p,bool root=false){
  U len=get(p+120);auto r=chain(get(p+116),len,!root&&len<4096);
  requireOK(r.size()==len);return r;
 }
 Bytes stream(const char* name){
  for(size_t i=0;i+128<=dir.size();i+=128){
   auto p=dir.data()+i;
   if(p[66]!=2||shortAt(p+64)!=2*(strlen(name)+1))continue;
   size_t j=0;while(name[j]&&shortAt(p+2*j)==U(name[j]))++j;
   if(!name[j])return entry(p);
  }throw runtime_error("Stream missing");
 }
 File(const Byte* b,size_t sz):base(b),size(sz){
  requireOK(sz>=512&&!memcmp(b,"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1",8));
  U shift=shortAt(b+30);requireOK(shift==9||shift==12);sector=1u<<shift;
  requireOK(size>=sector*2);N=size/sector-1;
  U count=get(b+44);requireOK(count>0&&count<=(N+sector/4-1)/(sector/4)+16);
  vector<U> ids;
  for(int i=0;i<109&&ids.size()<count;i++)ids.push_back(get(b+76+4*i));
  U next=get(b+68);
  while(ids.size()<count){auto p=block(next);for(size_t j=0;j+4<sector&&ids.size()<count;j+=4)ids.push_back(get(p+j));next=get(p+sector-4);}
  for(U id:ids){auto p=block(id);for(size_t j=0;j<sector;j+=4)fat.push_back(get(p+j));}
  dir=chain(get(b+48),min(size,size_t(32*1024*1024)));
  requireOK(dir.size()>=128&&dir[66]==5);
  if(get(b+64)){
   auto m=chain(get(b+60),size_t(get(b+64))*sector);
   for(size_t j=0;j+4<=m.size();j+=4)miniFat.push_back(get(m.data()+j));
   mini=entry(dir.data(),true);
  }
 }
};
void put(U c){
 if(c<128)putchar(c);
 else if(c<2048){putchar(192|(c>>6));putchar(128|(c&63));}
 else if(c<65536){putchar(224|(c>>12));putchar(128|((c>>6)&63));putchar(128|(c&63));}
 else{putchar(240|(c>>18));putchar(128|((c>>12)&63));putchar(128|((c>>6)&63));putchar(128|(c&63));}
}
void extract(File& f){
 auto w=f.stream("WordDocument");auto h=w.data();
 requireOK(w.size()>=426&&shortAt(h)==0xa5ec&&!(shortAt(h+10)&0x8100));
 auto table=f.stream((shortAt(h+10)&512)?"1Table":"0Table");
 size_t pos=get(h+418),end=pos+get(h+422);
 requireOK(end<=table.size());
 while(pos<end&&table[pos]==1){requireOK(pos+3<=end);pos+=3+shortAt(table.data()+pos+1);}
 requireOK(pos+5<=end&&table[pos]==2);
 size_t bytes=get(table.data()+pos+1);pos+=5;
 requireOK(pos+bytes<=end&&bytes>=16&&(bytes-4)%12==0);
 size_t n=(bytes-4)/12;auto cp=table.data()+pos;
 U limit=get(h+76);requireOK(limit>0&&limit<=w.size()&&get(cp)==0&&get(cp+n*4)>=limit);
 vector<bool> fields;int hidden=0;U high=0;
 for(size_t i=0;i<n;i++){
  U a=get(cp+i*4),b=min(limit,get(cp+i*4+4));if(a>=limit)break;
  requireOK(b>=a);U raw=get(cp+4*(n+1)+8*i+2);
  bool compressed=raw&0x40000000;
  size_t off=raw&0x3fffffff;if(compressed)off/=2;
  requireOK(off+size_t(b-a)*(compressed?1:2)<=w.size());
  for(U j=a;j<b;j++){
   U c=compressed?h[off]:shortAt(h+off);off+=compressed?1:2;
   if(compressed&&c>=128){static const U specials[]={0x20ac,0x81,0x201a,0x192,0x201e,0x2026,0x2020,0x2021,0x2c6,0x2030,0x160,0x2039,0x152,0x8d,0x17d,0x8f,0x90,0x2018,0x2019,0x201c,0x201d,0x2022,0x2013,0x2014,0x2dc,0x2122,0x161,0x203a,0x153,0x9d,0x17e,0x178};if(c<160)c=specials[c-128];}
   if(c==19){fields.push_back(true);hidden++;continue;}
   if(c==20&&!fields.empty()){if(fields.back())hidden--;fields.back()=false;continue;}
   if(c==21&&!fields.empty()){if(fields.back())hidden--;fields.pop_back();continue;}
   if(hidden)continue;
   if(c>=0xd800&&c<=0xdbff){high=c;continue;}
   if(c>=0xdc00&&c<=0xdfff){if(!high)continue;c=65536+((high-0xd800)<<10)+(c-0xdc00);}
   high=0;
   if(c==7||c==9)put(9);else if(c>=10&&c<=13)put(10);else if(c==30)put(45);else if((c>=32&&c<0xfffe) || c>=65536)put(c);
  }
 }
}
int main(int argc,char**argv){
 if(argc!=2)return 2;
 int fd=open(argv[1],O_RDONLY);struct stat st;
 if(fd<0||fstat(fd,&st)||!S_ISREG(st.st_mode)||st.st_size<512||st.st_size>500000000)return 2;
 auto mem=mmap(nullptr,st.st_size,PROT_READ,MAP_PRIVATE,fd,0);close(fd);if(mem==MAP_FAILED)return 2;
 int rc=0;try{File f((const Byte*)mem,st.st_size);extract(f);if(fflush(stdout)||ferror(stdout))rc=3;}catch(...){rc=1;}
 munmap(mem,st.st_size);return rc;
}
