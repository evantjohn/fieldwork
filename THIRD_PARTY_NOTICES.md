# Third-party notices and source access

The root MIT licence applies to original Fieldwork contributions only. The complete distribution is not MIT-only. Preserve these notices when redistributing the site or source package.

Pyodide is MPL-2.0 licensed. Its exact 0.28.3 source, build files and CPython patch set are available at https://github.com/pyodide/pyodide/tree/0.28.3. The shipped runtime is unchanged from that official distribution. The incorporated hiwire library is also MPL-2.0 licensed; obtain its exact corresponding source at https://github.com/hoodmane/hiwire/tree/6a1e67280a15d929ebeceee54a6358c9c8d5f697. Files delivered to a browser are distributed software; keep this source access notice with them.

| Component | Version | Licence |
| --- | --- | --- |
| Fieldwork original contributions | public-candidate-2026-11-12 | MIT (original contributions only) |
| Pyodide | 0.28.3 | MPL-2.0 |
| CPython | 3.13.2 (Pyodide build) | PSF-2.0 and incorporated licences |
| Expat incorporated in CPython | version pinned by CPython 3.13.2 | MIT |
| libmpdec incorporated in CPython | version pinned by CPython 3.13.2 | BSD-2-Clause |
| HACL incorporated in CPython | version pinned by CPython 3.13.2 | MIT |
| Emscripten runtime support | 4.0.9 | MIT OR NCSA, plus incorporated licences |
| musl in Emscripten | version pinned by Emscripten 4.0.9 | MIT and incorporated notices |
| compiler-rt, libc++, libc++abi and libunwind | versions pinned by Emscripten 4.0.9 | Apache-2.0 WITH LLVM-exception and upstream retained notices |
| libffi | f08493d249d2067c8b3207ba46693dd858f95db3 | MIT |
| hiwire | 6a1e67280a15d929ebeceee54a6358c9c8d5f697 | MPL-2.0 |
| zlib | 1.3.1 | Zlib |
| bzip2 | 1.0.6 | bzip2-1.0.6 licence (BSD-style) |
| MiniLZ4 | version pinned by Emscripten 4.0.9 | MIT |
| NumPy | 2.2.5 | BSD-3-Clause; bundled Zlib and NCSA/BSD notices |
| pandas | 2.3.1 | BSD-3-Clause |
| python-dateutil | 2.9.0.post0 | BSD-3-Clause selected for redistribution; upstream also offers Apache-2.0 for portions |
| pytz | 2025.2 | MIT |
| six | 1.17.0 | MIT |
| IANA timezone data | 2024a and 2025b | Public domain for timezone data; see distribution notices |
| DM Sans | google/fonts c30b221beb0c1da59d563feb91ec8656a1fa972a | OFL-1.1 |
| Libre Caslon Display | google/fonts c30b221beb0c1da59d563feb91ec8656a1fa972a | OFL-1.1 |
| Lucide icons, including Feather-derived glyphs | c55aab36b553a7de50a0050e7042fd7b2d64664e | ISC and MIT for the Feather-derived subset |

## Complete notices

Full upstream notices are in `dist/licenses/`; the site links to them through `dist/licenses.html`. The unmodified wheels retain their own metadata, copyright statements, sources and embedded licence files. `Python-package-notices.txt` also extracts all eight licence files found inside those wheels.

Research articles are referenced by hyperlinks; their papers, course lessons and exercise banks are not redistributed. The example CSV and curriculum fixtures are invented programming examples. No NHS extract, external user repository or real learner progress is included.

Java is planned and no Java compiler, runtime or class library is bundled. The SQL foundation and its audited SQLite distribution are described below.


## SQL foundation follow-up

The SQL foundation ships unchanged `sqlite3.js` and `sqlite3.wasm` from the official
SQLite 3.54.1 WebAssembly distribution:
https://sqlite.org/2026/sqlite-wasm-3540100.zip

SQLite code is public domain; Emscripten-generated runtime support has separate
terms. Preserve `dist/licenses/SQLite-3.54.1.txt`, `Emscripten-5.0.1.txt`,
`Emscripten-5.0.1-musl.txt`, `Emscripten-5.0.1-compiler-rt.txt`, and
`Emscripten-5.0.1-dlmalloc.txt`. The exact source/compiler versions, hashes and
notice sources are in `audit/sqlite-runtime-verification.json` and the component
register. The public licence page links these notices and corresponding sources.
No sql.js, contributed extension-functions.c, Java compiler or class library is
shipped. Original SQL lessons and invented fixtures are Fieldwork contributions;
that does not relicense SQLite or its compiled support.

## Manrope UI font

Manrope is self-hosted under SIL OFL-1.1. Upstream Google Fonts revision `83c62e30d87daa70216dab6b984d00d20d96d585`; exact shipped WOFF2 hash is recorded in the component register. [Full notice](dist/licenses/Manrope-OFL.txt). Existing DM Sans and Libre Caslon files and notices remain for compatibility; the Studio interface uses Manrope.
