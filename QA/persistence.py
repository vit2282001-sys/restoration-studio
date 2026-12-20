"""Run with Playwright and Chromium, using a fresh temporary profile."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import shutil,os
url=(Path(__file__).resolve().parents[1]/'Resources/reference.html').as_uri()
with TemporaryDirectory() as profile,sync_playwright() as pw:
 for iteration in range(2):
  ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),headless=True)
  p=ctx.new_page()
  p.goto(url)
  assert p.evaluate("shelfReady")
  if iteration==0:
   assert p.evaluate("""addPaper(['ru','Тест','Редактор','Тестовый источник','https://example.org/test','Проба'],'Контрольная фраза 123456789')""")
  assert p.evaluate("saved.size===1 && [...saved.values()][0].includes('123456789')")
  print('Session',iteration+1,'saved',p.evaluate('saved.size'),'searchable before',p.evaluate('searchable.size'))
  p.click('#shelf');p.fill('#q','123456789')
  assert p.locator('#results article').count()==1
  print('searchable after',p.evaluate('searchable.size'))
  ctx.close()
