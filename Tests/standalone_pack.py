"""Verify the shipped HTML against both LF and CRLF source checkouts."""
import base64
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
HTML = 'Restoration-Reference-2.7.0-Windows.html'


class StandaloneTest(unittest.TestCase):
    def test_reproducible_utf8_html(self):
        expected = (ROOT / HTML).read_bytes()
        self.assertNotIn(b'\r', expected)
        self.assertIn((ROOT / 'Resources/fflate-LICENSE.txt').read_text(encoding='utf-8').encode('utf-8'), expected)
        self.assertIn('Материалы и хронология', expected.decode('utf-8'))
        # CSP hashes must match the actual embedded bytes after newline normalization.
        scripts = re.findall(rb'<script>(.*?)</script>', expected, re.S)
        self.assertTrue(scripts)
        for script in scripts:
            digest = base64.b64encode(hashlib.sha256(script).digest())
            self.assertIn(b"'sha256-" + digest + b"'", expected)

        for eol in (b'\n', b'\r\n'):
            with self.subTest(eol=eol), TemporaryDirectory() as work:
                tmp = Path(work)
                (tmp / 'QA').mkdir()
                (tmp / 'Resources').mkdir()
                shutil.copyfile(ROOT / 'QA/pack.py', tmp / 'QA/pack.py')
                for source in (ROOT / 'Resources').iterdir():
                    if source.suffix in ('.html', '.css', '.js') or source.name == 'fflate-LICENSE.txt':
                        text = source.read_text(encoding='utf-8')
                        data = text.encode('utf-8').replace(b'\n', eol)
                        (tmp / 'Resources' / source.name).write_bytes(data)
                options = ['-X', 'utf8=0']
                if sys.version_info >= (3, 10):
                    options += ['-X', 'warn_default_encoding', '-W', 'error::EncodingWarning']
                subprocess.run([sys.executable, *options, 'QA/pack.py'], cwd=tmp,
                               env=dict(os.environ, LC_ALL='C', PYTHONCOERCECLOCALE='0'), check=True)
                actual = (tmp / HTML).read_bytes()
                self.assertEqual(hashlib.sha256(actual).digest(), hashlib.sha256(expected).digest())


if __name__ == '__main__':
    unittest.main()
