# Windows desktop build

The Windows desktop app wraps the existing local Restoration Studio interface in Electron. It does not send the register or PDF library to a server. Chromium profile data is stored in Electron's local user-data directory.

## Build on Windows 10/11

1. Install Node.js 24 LTS/current from the official Node.js site.
2. Open PowerShell in this folder (`Windows/electron`).
3. Run `npm install`.
4. Run `npm start` for a development launch.
5. Run `npm run dist:win` to produce an NSIS installer and a portable EXE under `dist/windows`.

`postinstall` copies the pinned PDF.js runtime and worker into `Resources/vendor`. The packaged Windows app can then index text-based PDFs page-by-page. Image-only/scanned PDFs still need OCR; import an OCR-produced TXT with form-feed page separators. Do not treat an empty text extraction as evidence that a PDF has no useful content.

The GitHub Actions workflow at `.github/workflows/windows.yml` builds the same artifacts on a Windows runner. A Windows build and runtime test are still required before distribution. No code-signing certificate is configured, so Windows SmartScreen may show an unknown-publisher warning.
