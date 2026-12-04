# How Fieldwork is built

Fieldwork is buildless: plain HTML, CSS and JavaScript modules served as static
files, with no framework and no bundler.

- **Interface.** `dist/app.js` renders every page from template strings and a hash
  router. Colours, type and spacing are tokens in `dist/tokens.css`; every component
  is styled in `dist/style.css`. [DESIGN.md](../DESIGN.md) describes the design system.
- **Code execution.** Each run gets a fresh sandboxed frame with an opaque origin
  and a fresh worker, so learner code can't reach saved progress. Runs have a Stop
  button, an 8-second execution limit and capped output.
  Python uses Pyodide 0.28.3 (CPython 3.13); the hidden SQL track uses the official
  SQLite 3.54.1 WebAssembly build. Both are pinned and checked against recorded
  hashes.
- **Content.** Python lessons are generated from `build_content.py` into
  `dist/content.js`, with a reference solution for every exercise. SQL lessons are
  written in `dist/sql-content.js` against invented tables.
- **Progress.** `dist/engine.js` schedules reviews and builds sessions;
  `dist/progress.js` stores each language separately and handles versioned backups.

| Files | What they do |
| --- | --- |
| `dist/app.js`, `dist/activity.js`, `dist/guide.js` | Pages, exercise flow, feedback and Pip |
| `dist/engine.js`, `dist/progress.js`, `dist/tracks.js` | Scheduling, saved progress, backups and language settings |
| `dist/runner.js`, `dist/python-worker.js` | Sandboxed execution, Python checks and tracing |
| `dist/sql-engine.js`, `dist/sql-worker.js` | SQL execution and row checks |
| `build_content.py`, `dist/sql-content.js` | Lessons, reference solutions and invented data |
| `dist/runtime/`, `dist/licenses/` | Pinned runtimes and their notices |

More detail: [execution boundary](EXECUTION_ISOLATION.md),
[progress and backups](PROGRESS_AND_TRACKS.md),
[SQL runtime](SQL_RUNTIME_AUDIT.md) and
[startup times](STARTUP_PERFORMANCE.md).
