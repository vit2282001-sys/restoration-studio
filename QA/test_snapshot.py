from profile_snapshot import *
from unittest.mock import patch

with tempfile.TemporaryDirectory() as tmp:
    base = Path(tmp)
    src, archive, dst = [base/k for k in ('src','test.zip','dst')]
    src.mkdir()
    (src/'empty').mkdir()
    (src/'test').write_bytes(b'abc')
    snapshot(src,archive)
    for op in (snapshot,restore):
        for where,err in [('profile_snapshot.space',OSError),('profile_snapshot.transfer',KeyboardInterrupt)]:
            with patch(where,side_effect=err):
                try: op(src if op==snapshot else archive,dst)
                except err: pass
                else: raise AssertionError()
                assert not dst.exists()
    restore(archive,dst)
    assert (dst/'empty').is_dir() and (dst/'test').read_bytes()==b'abc'
    for name in ['../escape','/absolute','bad-hash']:
        with zipfile.ZipFile(archive,'w') as z:
            z.writestr('manifest.json',json.dumps(dict(version=1,files=[[name,1,'bad']])))
            z.writestr('files/'+name,'a')
        try: restore(archive,base/'other')
        except ValueError: pass
        else: raise AssertionError()
        assert not (base/'other').exists()
