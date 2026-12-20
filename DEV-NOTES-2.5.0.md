# Restoration Studio 2.5.0 — development notes

- Reference is embedded in the main Studio view as the referenceFrame iframe; reference.html and its data sources stay in the same Resources folder.
- The material dataset retains all 114 records and adds optional category, summary, Latin/scientific name, and approximate pigment swatch fields.
- PDF storage remains IndexedDB database studio-reference-texts, version 2. Existing articles and pdfs stores are not recreated or cleared.
- Three complete CC BY 4.0 PDFs are listed in Resources/open-pdf-catalog.json; open-pdf-catalog.js includes extracted page text for offline full-text search.
- QA/pack.py generates standalone Windows reference HTML from current Resources source files.
- Windows/Local.cjs serves the main UI and whitelisted bundled PDF/PDF.js assets from a same-origin local port.
