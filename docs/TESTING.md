# Testing Fieldwork

The application has no npm runtime dependencies. Use a current Node.js LTS and
Python 3.9 or later (tested on 3.9.6); the Python reference verifier also needs
local pandas.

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
node tests/browser-ui-audit.mjs
node tests/browser-sage-journeys.mjs
node tests/browser-csp.mjs
node tests/browser-worked-examples.mjs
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

`browser-ui-audit.mjs` checks the Home/workspace audit fixes: drawer and arranged-code
keyboard focus, forced-colour selection, optional supported concept help, short
mobile entry choices, track-specific editor names, stable/expandable editing, full
errors, fixture tables and authored success feedback. It also checks all 70 checked
code/debug editors plus both Playgrounds for accessible names, resolved ARIA
references, shortcut contrast and keyboard exit, at desktop/mobile widths; both
Playgrounds execute real code and retain drafts after reload. It uses fresh profiles and
writes screenshots/results outside the repository by default; override with
`FIELDWORK_UI_AUDIT_OUTPUT`. These are automated semantic and viewport checks.

SQL is hidden from learners for the first release. Tests that drive SQL through the
interface first set the separate `fieldwork-preview-tracks` localStorage flag to
`sql`, which lists it again; the flag holds no progress. New sage checks cover the
learner's view: no SQL anywhere, Pip's language card, and saved SQL progress left
untouched.

`browser-csp.mjs` checks the content security policy: every file is served with
the policy in `dist/_headers`; normal use and Python, pandas and SQL runs cause no
violations; and the page, the sandbox frame and its worker report the expected
policies when they block a request or inline script. Code injected through the
browser's debugging protocol is exempt from the `eval` rule, so the test relies on
loads and requests, and on learner code's own `eval` attempt.

`browser-worked-examples.mjs` checks every worked example in the app's own Python.
Each program in each example runs through the real worker, and
`tests/worked_examples.py`, the same checks `verify_curriculum.py` runs locally,
runs inside the worker to confirm traces, values and comments. It then opens each
example at 390 and 1440 px: no code line wraps or scrolls, and none shows its
exercise's solution. It also checks that predictions and ordering questions offer
theirs after a wrong answer, and that the starting check never does. Set
`FIELDWORK_WORKED_OUTPUT` for its screenshots.

`browser-sage-journeys.mjs` exercises the separated Home/Get started/My learning
entry journey, authored beginner support, real Python/SQL starting routes, daily
session resumption, standalone drafts, cross-track Continue, keyboard navigation,
Back behaviour and non-mutating Home reads. Set `FIELDWORK_SAGE_OUTPUT` for its
local screenshots/results. All records are synthetic; viewport checks do not
replace hardware or spoken screen-reader observation.

Generated browser and hosting reports are local working output and ignored by
Git. Publish a reviewed, dated summary rather than credentials, authentication
state, machine paths or raw operator records. `scripts/public_source.py` checks
tracked files in a Git checkout, and approved publication paths in an export.
New public documents require an explicit publication-policy change.

## Release evidence and independent workflows

`python3 scripts/release_candidate.py` checks frozen product bytes. After a reviewed
product fix, `--freeze` records the new candidate; it does not mark checks passed.
Workflow scripts/docs are outside the product fingerprint; changing them does not
turn historical browser/device/host results into current evidence.

```bash
python3 scripts/release_gate.py --workflow public_website
python3 scripts/release_gate.py --workflow protected_preview
python3 scripts/release_gate.py --workflow signed_archive
```

The default is public_website. The public gate retains security, execution,
accessibility, recovery, progress, migration/restore and anonymous-host acceptance.
It has no preview-login or signing prerequisite. The protected-preview workflow
checks protection and preview acceptance. The optional archive workflow checks
shared product evidence and the approved signing identity; only its builder can
create/sign files.
Prospective-learner feedback is recommended and non-blocking. The approved support
matrix is recorded in the website gates; no additional combinations are inferred. Full policy and current
evidence are in [release requirements](RELEASE_CHECKLIST.md).

```bash
python3 scripts/verify_host.py --workflow public_website --url <public-origin>
python3 scripts/verify_host.py --workflow protected_preview --url <preview-origin>
```

The host check first waits, for up to 10 minutes, until the host serves this
candidate's files, so a deploy still rolling out isn't reported as a failure.
`--wait SECONDS` changes the limit, and `--wait 0` checks at once.

Use bare HTTPS origins and keep auth state/raw output outside public source. Public
mode rejects auth state and tests anonymous assets. Protected mode may use the
existing operator-only `--storage-state` option; `verify_preview.py` retains that
protected default for compatibility. `verify_preview_access.py` checks only the
private preview's Access/vendor exception; never apply its denial or optional
empty-production expectations to the public website.

Host reports identify the workflow and distinguish FAIL from unavailable/NOT TESTED.
The host checker compares actual bytes, MIME, CORS, cache and security headers,
including CSP matching the shipped header configuration. It records absent CSP
headers explicitly: Fieldwork's execution CSP also lives inside the sandbox and
requires the separate actual-browser boundary/acceptance checks. A mocked host
unit test is not hosted acceptance. No tool here deploys or grants access.

The schema-2 ledger binds passing evidence to a workflow/candidate/hash. Preview
host proof or credentialed requests cannot pass the public-host gate. Missing,
FAIL, PARTIAL, UNAVAILABLE and NOT TESTED required checks all block. The archive
builder also validates scope, notices and file hashes before packaging/signing.
Automated checks cannot establish spoken screen-reader usability, physical-device
behaviour or learning gains; leave them open until actually tested.

The release-recovery suite accepts FIELDWORK_BROWSER / FIELDWORK_BROWSER_PATH and
FIELDWORK_RELEASE_REPORT, matching the other local browser runners. It now asserts
that Escape then Tab explicitly focuses the enabled Run or Stop button, rather
than relying on a browser preference that may skip buttons (as observed in actual
Mac Safari). Ordinary Tab still indents and Shift+Tab retains reverse navigation.
