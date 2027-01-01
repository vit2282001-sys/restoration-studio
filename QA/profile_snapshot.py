"""Cold snapshot of a closed profile. Only restore into a new directory."""
import hashlib, json, os, shutil, sys, tempfile, zipfile
from pathlib import Path

def transfer(src, dst, size):
    h = hashlib.sha256()
    while size:
        data = src.read(min(size, 1024*1024))
        if not data:
            raise ValueError("short file")
        dst.write(data)
        h.update(data)
        size -= len(data)
    if src.read(1):
        raise ValueError("size changed")
    return h.hexdigest()

def check(ok):
    if not ok:
        raise ValueError("Invalid snapshot or destination")

def space(folder, size):
    if shutil.disk_usage(folder).free < size + 64*1024**2:
        raise OSError("Insufficient free space")

def snapshot(root, target):
    check(root.is_dir() and root.resolve() not in target.resolve().parents)
    files = []
    dirs = []
    for f in root.rglob('*'):
        check(not f.is_symlink())
        if f.is_dir():
            dirs.append(str(f.relative_to(root)))
        if f.is_file():
            files.append((f, f.stat().st_size, f.stat().st_mtime_ns))
    space(target.parent, sum(x[1] for x in files))
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        archive = Path(tmp)/'profile.zip'
        records = []
        with zipfile.ZipFile(archive,'x') as z:
            for f,size,stamp in files:
                name = str(f.relative_to(root))
                with f.open('rb') as src, z.open('files/'+name,'w',force_zip64=True) as dst:
                    records.append([name,size,transfer(src,dst,size)])
            check(all(f.stat().st_mtime_ns==stamp for f,_,stamp in files))
            z.writestr('manifest.json',json.dumps(dict(version=1,files=records,dirs=dirs)))
        with zipfile.ZipFile(archive) as z:
            check(z.testzip() is None)
        os.chmod(archive,0o600)
        os.link(archive,target)

def restore(archive, target):
    check(not os.path.lexists(target))
    with zipfile.ZipFile(archive) as z:
        check(z.getinfo('manifest.json').file_size <= 32*1024**2)
        manifest = json.loads(z.read('manifest.json'))
        check(manifest['version']==1)
        rows = manifest['files']
        names = {'files/'+name for name,_,_ in rows}
        check(len(names)==len(rows)==len(z.infolist())-1 and names|{'manifest.json'}==set(z.namelist()))
        for name,size,_ in rows:
            check(not Path(name).is_absolute() and '..' not in Path(name).parts and str(Path(name))==name and chr(92) not in name)
            check(z.getinfo('files/'+name).file_size==size)
        space(target.parent,sum(row[1] for row in rows))
        with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
            root = Path(tmp)/'profile'
            root.mkdir(mode=0o700)
            for name in manifest.get("dirs", []):
                check(not Path(name).is_absolute() and ".." not in Path(name).parts and chr(92) not in name)
                (root/name).mkdir(parents=True,exist_ok=True)
            for name,size,digest in rows:
                f = root/name
                f.parent.mkdir(parents=True,exist_ok=True)
                with z.open('files/'+name) as src, f.open('xb') as dst:
                    check(transfer(src,dst,size)==digest)
            check(not os.path.lexists(target))
            root.rename(target)

if __name__=='__main__':
    op,source,destination=sys.argv[1:]
    {'save':snapshot,'restore':restore}[op](Path(source),Path(destination))
