"""Assemble an unpacked Windows x64 app from verified vendor archives without running installers."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / 'Windows/electron'
ELECTRON = '45.8.2'
PDFJS = '6.5.438'
# Official release SHASUMS256.txt and npm registry dist.integrity respectively.
WIN_SHA256 = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
PDF_SHA512 = 'vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA=='


def build(runtime, pdfjs):
    import base64
    package = json.loads((PACKAGE / 'package.json').read_text(encoding='utf-8'))
    if (hashlib.sha256(runtime.read_bytes()).hexdigest() != WIN_SHA256 or
            base64.b64encode(hashlib.sha512(pdfjs.read_bytes()).digest()).decode('ascii') != PDF_SHA512):
        raise ValueError('Dependency integrity check failed')
    if (package['devDependencies']['electron'].lstrip('^') != ELECTRON or
            package['dependencies']['pdfjs-dist'].lstrip('^') != PDFJS):
        raise ValueError('Review the pinned release checksums for the new dependency versions')
    dest = ROOT / 'build' / ('Restoration-Studio-'+package['version']+'-Windows-x64.zip')
    dest.parent.mkdir(exist_ok=True)
    prefix = 'Restoration Studio/'
    app = prefix+'resources/app/'
    assets = subprocess.check_output(['git','ls-files','-z','Resources'],cwd=ROOT).decode('utf-8').split('\0')
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
        with zipfile.ZipFile(runtime) as files:
            for name in files.namelist():
                if name.endswith('/') or name == 'resources/default_app.asar':
                    continue
                target = 'Restoration Studio.exe' if name == 'electron.exe' else name
                out.writestr(prefix+target,files.read(name))
        for name in package['build']['files']:
            if isinstance(name,str):
                out.write(PACKAGE/name,app+name)
        for name in assets:
            if name.startswith('Resources/local-library/'):
                raise ValueError('Private catalogue must not be part of a public build')
            if name:
                out.write(ROOT/name,app+name)
        with tarfile.open(pdfjs) as files:
            for entry in files:
                name = entry.name.removeprefix('package/')
                if not entry.isfile() or '..' in name or name.startswith('/'):
                    continue
                if name in ['build/pdf.mjs','build/pdf.worker.mjs','LICENSE'] or name.startswith(('cmaps/','standard_fonts/','wasm/')):
                    out.writestr(app+'Resources/vendor/'+name.removeprefix('build/'),files.extractfile(entry).read())
    with zipfile.ZipFile(dest) as out:
        assert out.testzip() is None
        assert out.read(prefix+'Restoration Studio.exe')[:2] == b'MZ'
        for name in ('Resources/local-reader.js','main.cjs','preload.cjs','domestic-pdf.cjs','Resources/index.html','Resources/vendor/pdf.mjs','Resources/vendor/pdf.worker.mjs'):
            assert out.getinfo(app+name).file_size > 0
        docs = json.loads(out.read(app+'Resources/open-pdf-catalog.json').decode('utf-8'))['items']
        for doc in docs:
            assert hashlib.sha256(out.read(app+'Resources/'+doc['file'])).hexdigest() == doc['sha256']
            assert out.getinfo(app+'Resources/'+doc['preview']).file_size > 0
    print(dest, dest.stat().st_size, hashlib.sha256(dest.read_bytes()).hexdigest())


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('runtime',type=Path,help='electron-v45.8.2-win32-x64.zip')
    args.add_argument('pdfjs',type=Path,help='pdfjs-dist-6.5.438.tgz')
    opts = args.parse_args()
    build(opts.runtime,opts.pdfjs)
