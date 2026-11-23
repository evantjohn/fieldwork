# SQLite browser foundation: source, licence and execution

Reviewed locally on 12 November 2026. This is an inventory and distribution
review, not a reproducible-build claim or universal security certification.

## Selected distribution

The shipped files are unchanged `jswasm/sqlite3.js` and `jswasm/sqlite3.wasm` from
[the official SQLite 3.54.1 WebAssembly archive](https://sqlite.org/2026/sqlite-wasm-3540100.zip).
The complete archive matches the SHA3-256 published on the
[SQLite download page](https://sqlite.org/download.html):
`87e24f6a4588692310b7942dc2fa7c7275bb9ba2e01d553e4115aa4a904a0050`.
Individual SHA-256 hashes, archive-member names and retrieved notice sources are
recorded in `audit/sqlite-runtime-verification.json` and checked on release.

The distribution header declares SQLite 3.54.1, source ID
`2026-10-16 14:45:20 555e07ef33f69a0957d24d8e555b702464a131d6f1607f4c3c1e4551e8e6ca76`,
and Emscripten SDK 5.0.1. The tests instantiate these exact WASM bytes and check
the reported SQLite version, rather than substituting the operating system's
SQLite. Source access: [exact SQLite revision](https://sqlite.org/src/info/555e07ef33f69a0957d24d8e555b702464a131d6f1607f4c3c1e4551e8e6ca76)
and [Emscripten 5.0.1](https://github.com/emscripten-core/emscripten/tree/5.0.1).

Only the two runtime files are copied. No npm wrapper, contributed sql.js
extension, demo, OPFS helper, remote API or database server is added. The static
path is versioned: `runtime/sqlite-3.54.1/`. Its immutable cache rule is safe only
while those bytes never change; use a new version path for any upgrade.

## Licences and notices

SQLite's deliverable C and JavaScript code is public domain under its
[copyright statement](https://sqlite.org/copyright.html). Generated Emscripten
support is separately licensed. The original JS header is preserved, with local
copies of the exact Emscripten 5.0.1 MIT/NCSA licence, musl incorporated notices,
compiler-rt/LLVM terms and allocator dedication. These are linked from
`dist/licenses.html`, listed in `THIRD_PARTY_NOTICES.md` and the component register.
The conservative support inventory does not assert symbol-level identification
of every linked function. The original-contribution MIT licence does not replace
any of these upstream terms. Pyodide and hiwire MPL notices/source access remain.

sql.js 1.13.0 was investigated before selection. Its source pins Emscripten
4.0.5 and SQLite 3.49.1, and also links a separately downloaded
`extension-functions.c`. The extension matched the Makefile's SHA-1, but its
header did not establish an explicit redistribution notice in this pass.
This is an unresolved attribution question, not a claim that sql.js is unlawful.
The official SQLite distribution provided a smaller provenance chain and exact
compiler/source metadata. No sql.js bytes are shipped.

## Query model and bounds

Nine original exercises across three chapters cover SELECT, WHERE, ORDER BY,
COUNT/GROUP BY, NULL, INNER JOIN and LEFT JOIN. Each chapter has at least three
exercises so the existing three-task retention heuristic is achievable. The
four-query starting check, hints, explanations, daily practice, notes and one
self-recorded project mission use the shared flow. The library fixture contains
only invented books and members.

Every attempt gets a new isolated worker and in-memory database. Persistence VFS
initializers are disabled. Trusted fixtures are loaded before the database becomes
query-only. SQLite's authorizer then permits only reads, SELECT/recursive-query
operations and an explicit small function allowlist. Mutation, PRAGMA, attachment,
virtual-table creation and unapproved functions are denied by SQLite itself.
This is not keyword filtering. The engine uses SQLite's parser to count prepared
statements and requires one result-producing query.

The SQLite progress handler interrupts after roughly two million VM operations
or 1.5 seconds once checked; the shared parent still has its eight-second execution
limit and Stop control. A 64 MiB SQLite allocation ceiling, SQL/column limits,
200-row, 20-column, 1,000-character cell and 12,000-character display limits provide
additional bounds. These are not a hard quota on total browser/JavaScript memory.
Large results fail explicitly rather than being truncated and marked correct.

Checks compare actual column names and typed rows. Unordered questions compare
multisets, preserving repeated rows and distinguishing numbers, text and NULL.
Only questions requesting an order compare sequence. The same first-party engine
runs in the worker and in Node tests against the shipped WASM. Tests include all
nine reference queries, incorrect NULL handling, denied operations, multi-statement
input, recursive-query interruption and result bounds.
