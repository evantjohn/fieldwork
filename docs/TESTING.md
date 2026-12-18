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

## Run it locally

You need a current Node.js LTS and Python 3.9 or later (tested on 3.9.6). There
are no npm dependencies to install.

```bash
python3 scripts/serve.py
```

Then open `http://127.0.0.1:8000`. Use this server rather than opening
`dist/index.html` directly: it sends the same response headers as the host, which
the code sandbox needs.

To run the checks:

```bash
npm run check                    # every first-party module parses
npm test                         # unit tests: progress, scheduling, backups, runner protocol, SQL
python3 tests/verify_curriculum.py   # every Python reference solution passes its checks (needs pandas)
npm run audit                    # runtime hashes, notices and distribution contents
python3 scripts/public_source.py # only reviewed files are published
python3 -m unittest discover -s tests -p 'test_release*.py'
```

The browser tests use Playwright 1.56.1, installed outside the repository.
[Testing](TESTING.md) explains how to point them at it.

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
FIELDWORK_QA_URL=<live site or branch preview> node tests/browser-firefox-python.mjs
```

Set `FIELDWORK_PLAYWRIGHT_MODULE` for an external module installation. An installed
Chrome is the default single target; `FIELDWORK_BROWSER` can select Chromium,
Firefox or WebKit, with `FIELDWORK_BROWSER_PATH` for its executable. The matrix
accepts `FIELDWORK_BROWSER_EXECUTABLES`, a JSON engine-to-path map. Tests use fresh
profiles and invented data. Playwright WebKit is not actual Safari.

`browser-firefox-python.mjs` loads the Python runtime in Firefox and runs a Read
screen example, an exercise and the Playground through the sandbox, failing on any
policy violation. Firefox applies the page's policy inside the sandbox frame more
strictly than Chrome, and the policy names only the site's own hosts, so run it, and
the CSP and journey suites with `FIELDWORK_BROWSER=firefox`, against the live site or
a branch preview. A local server can't load the runtime in Firefox.

`browser-release-qa.mjs` exercises keyboard journeys, interrupted downloads,
interpreter failure and refresh. Run `scripts/qa_slow_server.py` on port 8001 for
its real byte-throttled HTTP cases. Firefox can't load the runtime from a local
server, so in Firefox run `scripts/qa_slow_proxy.py` instead, and set
`FIELDWORK_SLOW_QA_URL` to the live site or a branch preview and
`FIELDWORK_SLOW_PROXY=http://127.0.0.1:8899`. The throttled check then loads the
real site, under its own policy, through the proxy at the same speed. `browser-performance-matrix.mjs` measures first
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
candidate's files with the headers `_headers` sets for them, the content security
policy included, so a deploy still rolling out isn't reported as a failure. A
release can change only a header, so matching files alone aren't enough.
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

## What's verified, and what isn't

**Checked automatically:**

- Every Python reference solution passes its exercise's checks (87 exercises,
  190 checks), and every module parses.
- Unit tests cover scheduling, progress labels, backups and migration, the runner
  protocol, and SQL execution against the shipped SQLite build.
- Browser tests in Chrome cover the first-visit and returning journeys, keyboard
  use, focus, forced colours, larger text, phone and desktop widths, every code
  editor's accessible name, and the sandbox's isolation from saved progress.
- Runtime files match their recorded hashes, and every third-party component has
  its licence notice.
- Every page sends a content security policy that blocks JavaScript `eval` and
  inline scripts, including inside the code sandbox. Chrome tests run locally
  confirm Python, pandas and SQL work under it and that the sandbox frame and worker
  enforce it. On 3 December 2026 the host check, the CSP check and the journey
  tests also passed in Chrome against the pilot preview. It was published to the
  live site on 4 December 2026.
- On 17 December 2026, Python was found not to start in Firefox: the sandbox frame
  inherits the page's policy, and Firefox doesn't count the site as `'self'` inside
  the sandbox, so `connect-src 'self'` blocked the runtime downloads. The policy now
  also names the runtime folder on the site's own hosts. On 18 December 2026, in
  Firefox 142 against the branch preview, the new Firefox Python test, the CSP
  check, isolation and UX passed in full. The journey tests passed apart from one
  that counts an extra history entry after a broken link; Back still works. Release
  QA passed apart from its throttled-download check, which then ran only against a
  local server, and a local server can't load the runtime in Firefox. Later that day,
  against the live site with the throttled check through `scripts/qa_slow_proxy.py`,
  release QA passed 9 of 9; in an earlier full run the throttled check timed out
  waiting for Stop.
- On 18 December 2026, the journey test for unknown routes was found to count
  history entries left over from going Back: Firefox drops a forward entry when the
  next hash is set. Each route now starts in a fresh tab, and the journeys pass in
  full in Firefox as well as Chrome.
- The public preview passed the host check on 2 December 2026: all 89 files are
  served exactly as built, with the expected content types, security headers,
  caching and cross-origin rules. The Chrome journey tests also pass against the
  live site.

- On 4 December 2026, the release with a worked example for every Practise
  exercise passed the host check, the CSP check, the journey tests and the
  worked-example tests in Chrome against its preview. Every worked example also ran
  in the app's own Python (3.13.2), through the code sandbox. The same checks passed
  against the live site once it was deployed.

**Checked by hand:**

- On 2 December 2026, the live site behaved the same as in Chrome in Safari 26.2 on
  macOS and on an iPhone 16 Pro Max (iOS 18.6.2). These were checks of normal use,
  not the full device checklist.
- On 4 December 2026, the release with worked examples was checked by hand on its
  preview in Safari 26.2 on macOS and on an iPhone 16 Pro Max (iOS 18.6.2): Python
  ran, quiz feedback appeared and practice worked as expected, with no new issues.
  These were checks of normal use, not the full device checklist.
- On 3 December 2026, the pilot preview, including the content security policy,
  was checked by hand. In Safari 26.2 on macOS, Python ran and quiz feedback
  appeared; two issues were found and fixed (a "Not quite." heading and an empty
  "More help & tools" panel on quiz questions). In Safari on an iPhone 16 Pro Max
  (iOS 18.6.2), code ran, questions and feedback appeared, and practice worked as
  expected. These were checks of normal use, not the full device checklist.

**Not verified:**

- iPad and Android devices, and spoken screen readers.
- A full Python journey on the live site, including backups and restore.
- Learning outcomes. The review intervals, session sizes and progress labels are
  fixed rules that haven't been tested with learners.
- The sandbox hasn't had an independent security review. Checks are for
  feedback, not tamper-proof grading.

[Known limitations](KNOWN_LIMITATIONS.md) lists everything outstanding, and
the [verification summary](../audit/VERIFICATION_RESULTS.md) records each result.
