const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const install=fs.readFileSync(path.join(root,'install-macos.command'),'utf8');
assert.doesNotMatch(fs.readFileSync(path.join(root,'App/main.swift'),'utf8'),/final class ArticleReader/,'no second-window article WebView remains');
assert.match(install,/ditto Resources \"\$app\/Contents\/Resources\"/,'macOS app bundles the full current Resources tree');
const plist=fs.readFileSync(path.join(root,'App/Info.plist'),'utf8');
assert.match(plist,/<key>CFBundleShortVersionString<\/key>\s*<string>2\.6\.0<\/string>/);
const ref=fs.readFileSync(path.join(root,'Resources/reference.html'),'utf8');
const localScripts=[...ref.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]).filter(x=>!/^https?:/.test(x));
for(const file of localScripts)assert.ok(fs.existsSync(path.join(root,'Resources',file)),`macOS app resource exists: ${file}`);
for(const file of ['materials-reference.js','material-ui.js','pdf-library.js','open-pdf-catalog.js','materials-import.js','pdf-search.js','open-library.js','research-methods.js','search-core.js'])
  assert.ok(localScripts.includes(file),`embedded reference loads ${file}`);
for(const file of ['buse-otero-melo-2019-copper-greens.pdf','klisinska-kopacz-2023-boznanska-palette.pdf','fioretti-2023-apulian-pigments.pdf','clerici-et-al-2023-pigment-discoloration.pdf','gueli-et-al-2024-red-pigment-raman.pdf','innocenti-et-al-2024-raman-pigments.pdf'])
  assert.ok(fs.statSync(path.join(root,'Resources/open-pdfs',file)).size>100_000,`full bundled PDF exists: ${file}`);
console.log('macOS packaging includes integrated reference, dependencies and real PDFs');
