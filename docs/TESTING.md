# Testing Fieldwork

The application has no npm runtime dependencies. Use a current Node.js LTS and
Python 3.10+; the Python reference verifier also needs local pandas.

```bash
npm run check
npm test
python3 tests/verify_curriculum.py
python3 scripts/check_release.py
python3 scripts/public_source.py
python3 -m unittest discover -s tests -p 'test_release*.py'
```

These checks cover module parsing, learning-state rules, backup ownership and
migration, protocol validation, the actual shipped SQLite WASM, Python reference
solutions, distribution hashes/notices and publication scope. Synthetic backup
fixtures are explicitly labelled in `tests/fixtures/`; never substitute real work.

## Browser checks

Start the header-aware server with `python3 scripts/serve.py`. Optional Playwright
1.56.1 is development-only and installed separately, outside the repository.

```bash
node tests/browser-isolation.mjs
node tests/browser-matrix.mjs
node tests/browser-ux.mjs
node tests/browser-ux-matrix.mjs
```

Set `FIELDWORK_PLAYWRIGHT_MODULE` for an external module installation. An installed
Chrome is the default single target; `FIELDWORK_BROWSER` can select Chromium,
Firefox or WebKit, with `FIELDWORK_BROWSER_PATH` for its executable. The matrix
accepts `FIELDWORK_BROWSER_EXECUTABLES`, a JSON engine-to-path map. Tests use fresh
profiles and invented data. Playwright WebKit is not actual Safari.

`browser-release-qa.mjs` exercises keyboard journeys, interrupted downloads,
interpreter failure and refresh. Run `scripts/qa_slow_server.py` on port 8001 for
its real byte-throttled HTTP cases. `browser-performance-matrix.mjs` measures first
use separately from repeated fresh interpreters.

Generated browser and hosting reports are local working output and ignored by
Git. Publish a reviewed, dated summary rather than credentials, authentication
state, machine paths or raw operator records. `scripts/public_source.py` checks
tracked files in a Git checkout, and approved publication paths in an export.
New public documents require an explicit publication-policy change.

## Release evidence

`python3 scripts/release_candidate.py` checks product bytes against the recorded
fingerprint. After a reviewed release fix, `--freeze` records the new candidate;
this does not mark tests or manual acceptance as passed. Evidence from older
fingerprints remains historical. `scripts/release_gate.py` intentionally fails
while required acceptance is incomplete. The bundle builder validates gates,
publication paths and file hashes before it can package or sign.

Automated checks cannot establish spoken screen-reader usability, physical-device
behaviour or learning gains. Keep those requirements open until actually tested.
