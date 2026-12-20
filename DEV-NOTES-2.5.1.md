# Restoration Studio 2.5.1 — development notes

- Main navigation routes Materials, Research and Library through the same embedded reference frame. The unused second-window Swift article reader was removed.
- Research methods are an offline, structured catalogue with institutional citations; no numeric precision claims are made without an instrument-specific validation context.
- Europe PMC is the only connected open-access discovery/download service in this release. Article XML is checked for an explicit Creative Commons licence before PDF retrieval. Other index records are never treated as permission to redistribute.
- Personal PDFs, bookmarks and reading history remain in the existing studio-reference-texts IndexedDB v2 database. The main portable registry is upgraded in place from v1 to v2 by creating a settings store only when absent.
- On macOS, the persistent Word template is stored beside the existing state file under Application Support/RestorationStudioCommunity; the registry file is not rewritten for template changes.
- The standalone Windows reference HTML is generated from current Resources files by QA/pack.py.
