# Restoration Studio 2.4.4 — development handoff

## What changed

- Materials reference: 114 records, 47 sources. Data migrated from the latest 2.4.3 standalone reference into `source/Resources/materials-reference.js`.
- Bibliographic catalogue remains 805 records; annotated reading list remains 106 entries.
- Material filters now derive all group names from the live dataset.
- `search-core.js` supports bounded Damerau-Levenshtein typo matching, keyboard-layout alternatives, compact product/chemical notation matching (e.g. B-72/B72), ranking and suggestions.
- `completion.js` adds fuzzy phrase/term fallback to the existing writing suggestions.
- CSS refinements improve focus visibility, button states, card surfaces, search chips and spacing while retaining themes and responsive layouts.
- Windows desktop project: `source/Windows/electron/`. Uses Electron 45.8.2, electron-builder 26.18.1 and PDF.js 6.5.438. Build outputs are NSIS setup and portable EXE.
- Windows workflow: `source/.github/workflows/windows.yml`.

## Windows build

On Windows 10/11 with Node.js 24:

```powershell
cd source/Windows/electron
npm install
npm start
npm run dist:win
```

The install step copies PDF.js and its worker into `source/Resources/vendor`. The desktop package indexes text-based PDFs locally, page-by-page. Scanned PDFs need OCR; import TXT with form-feed page separators. No publisher-owned PDFs are redistributed.

The actual Windows binary was not built or runtime-tested in this Linux environment. The repository includes a Windows CI workflow to produce the installer and portable EXE on a Windows runner. Code signing is not configured.

## Verification performed here

- `Tests/clean.cjs` passed.
- `Tests/portable.cjs` passed.
- `Tests/assistant.cjs` passed.
- `Tests/search-core.cjs` passed (including typo, transposition, keyboard-layout and suggestion checks).
- `Tests/knowledge-catalog.cjs` passed (114 material cards and source references).
- `Tests/pdf-backup.cjs` passed.
- `Tests/windows-build.cjs` passed (package metadata, Electron security settings, PDF.js hook and CI workflow).
- `node --check` passed for changed JavaScript modules.
- `swiftc -frontend -parse App/main.swift` passed (syntax parse only, not a macOS SDK build).

A Chromium visual screenshot run did not complete in this container. Visual refinements were reviewed at source/CSS level; a real UI pass is still needed on macOS and Windows.
