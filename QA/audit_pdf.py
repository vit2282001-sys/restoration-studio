"""Check actual PDF pages against a standalone export of the catalogue. Never writes PDF data."""
import argparse, csv, hashlib, json, re, unicodedata
from pathlib import Path
import fitz

def norm(text):
    return re.sub(r'\W+', '', unicodedata.normalize("NFKC", text or '').lower().replace('ё','е'))

def words(text):
    return re.findall(r'[а-яa-z]{4,}', (text or '').lower().replace('ё','е'))

def audit(book, root):
    f = root/book['file']
    if not f.exists():
        raise FileNotFoundError(f)
    if f.stat().st_size != book['size'] or hashlib.sha256(f.read_bytes()).hexdigest() != book['sha256']:
        raise ValueError(f'file digest: {f}')
    pages = {p["page"]:p for p in book['textPages']}
    if len(pages)!=len(book['textPages']) or len(pages)!=book.get('indexedPageCount',len(pages)):
        raise ValueError(f'index count: {f}')
    bad, empty, ocr, first, last = [], [], [], [], []
    with fitz.open(f) as doc:
        if doc.needs_pass or len(doc)!=book['pageCount'] or not all(1<=n<=len(doc) for n in pages):
            raise ValueError(f'page count: {f}')
        for i,p in enumerate(doc,1):
            text=p.get_text().strip().replace('\x00','')
            row=pages.get(i,{})
            if row.get('ocr'):ocr.append(i)
            elif not text and not row:empty.append(i)
            elif not row.get('text') or norm(row['text'])!=norm(text):bad.append(i)
            if i<=min(len(doc),6): first.append(text)
            if i>=len(doc)-1:last.append(text)
        field='\n'.join(first+last)
        clean=norm(field)
        title,author=book['title'],book.get('author','')
        doi=book.get('doi') or ''
        def missing(value):
            return ' '.join(x for x in words(value) if x not in clean)
        return [book['id'],title,author,doi,len(doc),len(pages),len(ocr),len(empty),len(bad),' '.join(map(str,bad)),missing(title),missing(author),('found' if norm(doi) in clean else 'check') if doi else 'unspecified',book.get('sourceUrl',''),book['sha256']]

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument("export",type=Path)
    arg.add_argument("resources",type=Path)
    arg.add_argument("report",type=Path)
    a=arg.parse_args()
    books=json.loads(a.export.read_text(encoding="utf-8"))
    rows=[audit(b,a.resources) for b in books]
    with a.report.open('w',encoding='utf-8-sig',newline='') as dst:
        writer=csv.writer(dst,delimiter=';')
        writer.writerow("ID;Название;Автор;DOI;Страниц;В индексе;OCR;Без текста;Расхождений;Сверить страницы;Сверить название;Сверить автора;DOI в тексте;Источник;SHA256".split(';'))
        writer.writerows(rows)
    print(len(rows),[sum(r[i] for r in rows) for i in range(4,9)],'pages indexed ocr empty mismatch')
    if any(r[8] for r in rows):raise SystemExit(1)
