# Verification summary

## Firefox fix release — 18 December 2026

Candidate `3abd27a8214ecdf603deb61b053044f5d06fd2bc7ce87c7103300a917668fcf2`,
merged to main as fb74f92 from `firefox-python`. The content security policy's
`connect-src` now also names the runtime folder on the site's own hosts, so Python
loads in Firefox inside the sandbox. Only checks that actually ran are listed.
Chrome 159.0.8154.108 and Firefox 142.0.1 (Playwright build 1495, macOS arm64)
through Playwright 1.56.1. No device or spoken-reader result is claimed.

| Where | Check | Result |
| --- | --- | --- |
| Live site, https://fieldwork-learn.pages.dev, this candidate | Host check (`verify_host.py`, public website workflow) | PASS at 13:16 UTC, after Cloudflare's deploy finished at 13:15: 91 of 91 files served as built, the new policy on all 91, no credentials sent, no analytics script. A run at 13:14 failed because the old headers were still served; the deploy wait then compared file bytes, not headers, and since 18 December it compares headers too |
| Live site, this candidate | Firefox Python test, Firefox and Chrome | PASS at 13:16 UTC: 3 of 3 in each |
| Branch preview, this candidate, Chrome | Host check, Firefox Python test, CSP, sage journeys, isolation, worked examples | PASS on 17 December between 19:40 and 19:50 UTC: 91 of 91 files; 3, 5, 49, 24 and 6; 75 examples and 98 programs in Pyodide's Python 3.13.2 through the real worker. Host check and Python test repeated at 13:14 UTC on 18 December |
| Branch preview, this candidate, Firefox | CSP, isolation, Firefox Python test, UX | PASS between 12:58 and 13:09 UTC on 18 December: 5, 24, 3 and 9 of the same, run one at a time |
| Branch preview, this candidate, Firefox | Sage journeys | 48 of 49. One test counts an extra history entry after a broken chapter link when it navigates again after Back; Back itself works |
| Branch preview, this candidate, Firefox | Release QA | 8 of 9. The throttled-download check runs only against a local server, which can't load the runtime in Firefox under this policy |
| Live site, this candidate, Firefox | Release QA, the throttled check through `scripts/qa_slow_proxy.py` at 128 KiB/s per connection with 250 ms latency | 9 of 9 at 13:41 UTC on 18 December. In a full run finishing at 13:38, the throttled check timed out waiting for Stop after its second Run, and the other 8 passed; on its own it then passed 2 of 2 |
| Local, this candidate | Unit tests, `npm run audit` (`check_release.py`), `public_source.py`, release-tool tests, UI audit, UX, release QA | PASS: 68 unit tests, including legacy migration and backup parsing; 189 public files; 63 release-tool tests at 13:17 UTC on main fb74f92. UI audit 16, UX 9 and release QA 9 in Chrome on 17 December |
| Firefox runs on 17 December after 19:51 UTC | Journeys, isolation | Not counted: network errors, then the machine ran short of memory |

## Chapter 2 release, live site — 17 December 2026

Candidate `20239eccda597603ce2a1e2ea2145cffd5044d4e2849b9a76b3f1ecfe32c0287`,
merged to main as 60bd530 from `chapter-2` (build 1428a4a, the same files). Only
checks that actually ran are listed. Chrome 159.0.8154.107 and Firefox 142.0.1
(Playwright build 1495, macOS arm64) through Playwright 1.56.1. No device or
spoken-reader result is claimed for this candidate.

| Where | Check | Result |
| --- | --- | --- |
| Live site, https://fieldwork-learn.pages.dev, this candidate | Host check (`verify_host.py`, public website workflow) | PASS at 17:23 UTC, after waiting for Cloudflare's deploy to finish: 91 of 91 files served as built, CSP on all 91, no credentials sent, no analytics script on any page |
| Live site, this candidate, Chrome | CSP, sage journeys, worked examples, isolation, UI audit, UX, release QA | PASS between 17:33 and 17:45 UTC: 5, 49, 6, 24, 16, 9 and 9 of the same; 75 examples and 98 programs in Pyodide's Python 3.13.2 through the real worker |
| Local, build 1428a4a, this candidate | Unit tests, curriculum, `npm run audit`, `public_source.py`, release-tool tests | PASS: 68 unit tests, including legacy migration and backup parsing; 84 exercises and 181 reference-solution checks; 188 public files; 62 release-tool tests. `check_release.py` also passed on the same files on the records branch |
| Live site, this candidate, Firefox | UX | PASS at 18:01 UTC: 9 of 9 |
| Live site, this candidate, Firefox | Release QA (keyboard and recovery) | FAIL from 18:01 UTC: keyboard editor checks passed, but every check that runs Python timed out and the run stopped. Python can't start in Firefox: the sandbox frame's requests for the Python runtime are blocked by the content security policy's `connect-src 'self'`, and the page shows "Python could not start." Isolation wasn't completed in Firefox |

## Logo and site fixes release, live site — 4 December 2026

Candidate `f5930e5511b92190cc851cf40477a52d32313017b240aaafc3572a519af4ede2`,
build c32b4cc on main, merged from `site-fixes` on 4 December 2026. The README-only
commit 63372c6 that followed doesn't change the candidate. This section records the
live-site results and the local runs on main that followed them; only checks that
actually ran are listed. Chrome
159.0.8154.59 through Playwright 1.56.1. No Firefox, device or spoken-reader result
is claimed for this candidate.

| Where | Check | Result |
| --- | --- | --- |
| Live site, https://fieldwork-learn.pages.dev, this candidate | Host check (`verify_host.py`, public website workflow) | PASS at 20:58 UTC, after waiting for Cloudflare's deploy to finish, and again at 22:09 UTC: 91 of 91 files served as built, CSP on all 91, no credentials sent |
| Live site, this candidate | CSP, sage journeys, worked examples, isolation, UI audit, UX, release QA | PASS between 20:58 and 21:10 UTC: 5, 46, 6, 24, 16, 9 and 9 of the same; 75 examples and 98 programs in Pyodide's Python 3.13.2 through the real worker |
| Local, this candidate (main c32b4cc) | `npm test` | PASS by 21:10 UTC: 60 of 60, including legacy migration and backup parsing |
| Local, this candidate (main c32b4cc) | `npm run audit` (`check_release.py`), `public_source.py`, release-tool tests | PASS by 21:10 UTC: 180 public files; 44 of 44 release-tool tests |

## Worked examples release — 4 December 2026

Candidate `3ef600391b4abf885746f491d170fb327cae231378711abc66855211b4aaf086`,
build e89ab36 on branch `worked-examples`, published to main on 4 December 2026.
Only checks that actually ran are listed. Chrome 159.0.8154.59 through Playwright
1.56.1 throughout; Firefox could not be installed for this run, so no Firefox
result is claimed.

| Where | Check | Result |
| --- | --- | --- |
| Local, this candidate | `npm test` | PASS: 53 of 53, including legacy migration and backup parsing |
| Local, this candidate | `tests/verify_curriculum.py` (Python 3.9.6) | PASS: 81 exercises, 170 reference-solution checks, 17 Read and Try examples; 75 of 75 Practise exercises have a worked example that passed its checks |
| Local, this candidate | `npm run audit`, `check_release.py`, `public_source.py`, release-tool tests | PASS: 177 public files; 40 of 40 release-tool tests |
| Local, this candidate | Worked examples (`browser-worked-examples.mjs`) | PASS: 6 of 6; 75 examples and 98 programs in Pyodide's Python 3.13.2 through the real worker; each fits at 390 and 1440 px |
| Local, this candidate | Sage journeys, CSP, isolation, UI audit, UX, release QA | PASS: 46, 5, 24, 16, 9 and 9 of the same |
| Branch preview, this candidate | Host check (`verify_host.py`, public website workflow) | PASS: 91 of 91 files served as built, CSP on all 91, no credentials sent |
| Branch preview, this candidate | CSP, sage journeys, worked examples | PASS: 5, 46 and 6 of the same; 75 examples and 98 programs in Python 3.13.2 |
| Live site, https://fieldwork-learn.pages.dev, this candidate | Host check (`verify_host.py`, public website workflow) | PASS at 15:28 UTC: 91 of 91 files served as built, CSP on all 91, no credentials sent |
| Live site, this candidate | CSP, sage journeys, worked examples | PASS between 15:28 and 15:46 UTC: 5, 46 and 6 of the same; 75 examples and 98 programs in Python 3.13.2 |

The first live run, started as soon as the new files appeared, overlapped Cloudflare's
deploy: the host check saw 87 of 91 files matching, with two new files returning 404, and
one CSP check timed out. A few minutes later every check above passed. The host check
now waits for a deploy to finish before checking.

Checked by hand on this candidate: on 4 December 2026 the owner used the branch
preview in Safari 26.2 on macOS and in Safari on an iPhone 16 Pro Max (iOS 18.6.2).
Python ran, quiz feedback appeared and practice worked as expected, with no new
issues. These were checks of normal use, not the full device checklist.

Checked by hand on an earlier build, not this candidate: on 3 December 2026 the
owner used the pilot preview (build 0f9cbad, candidate `fae3aac8…`) in Safari 26.2
on macOS, where Python ran and quiz feedback appeared, and two issues were found and
later fixed; and in Safari on an iPhone 16 Pro Max (iOS 18.6.2), where code ran,
questions and feedback appeared and practice worked as expected. These were checks
of normal use, not the full device checklist.

## Home / Get started / My learning — 24 November 2026

Current local product fingerprint: `d581fc748112d1a7c5dce1d40ff766b1bcf6455e7a1676e9535bd39b8457f773`.
This entry-hierarchy revision is local only; no push/deployment or release-gate
completion is claimed. Earlier evidence below remains tied to its named bytes.

Home now introduces FieldWork across Python and SQL, with one primary Get started
link and a saved-work Continue shortcut. It contains no exercise, assessment
instructions or backup panel. Get started offers each real track and its basics or
existing assessment route, explaining what opens. My learning uses the existing
recommendation/review calculations and saved work; the three entry surfaces share
navigation. `#today` resolves to `#learning`; existing tool/chapter URLs remain.

| Check | Actual result |
| --- | --- |
| Chrome 159.0.8154.34 | PASS: nine entry journey groups, nine existing UX groups, 16 UI/accessibility groups and 22 execution/isolation/progress groups |
| Firefox 142.0.1, installed QA build 1495 | PASS: nine entry journey groups; exact installed build, not a latest-version claim |
| First-time and beginner paths | PASS: platform introduction, Python/SQL selection, authored explanation before attempt, real SQL checks, selected language cues and clear exit/Back links |
| Returning paths | PASS: actual pending daily task, prior completed items retained, standalone drafts and Playground work, saved work in another track and non-mutating Home reads |
| Keyboard / mobile | PASS: scripted keyboard journey, drawer/Help, focus, editor exit, forced colours, editor labels and resolved descriptions; mobile viewports and larger-text reflow, not physical-device acceptance |
| Unit/reference/tool checks | PASS: 44 Node tests; 75 Python exercises / 162 reference checks; 36 release-tool tests; 13 modules parse |
| Distribution and publication | PASS: 26 components, existing audited runtimes/fonts, refreshed screenshot and public file hashes; no new third-party component |
| Actual Safari / physical devices / spoken screen readers | NOT TESTED for these entry bytes; earlier checks are historical |
| Final hosting | NOT TESTED; no deployment |

Rendered critique prompted a more compact selected-language view on mobile,
assessment duration/reassurance at the decision point, consistent entry navigation
and removal of a redundant My learning self-link. The assessment button is visible
in the 390×844 selected-language capture. Learner comprehension and usability gains
remain hypotheses for observation, not proven outcomes. The original support matrix,
gate rules, saved-data schema, authored lessons and sandbox are unchanged.

## Earlier integrated Studio evidence

## Muted-sage Studio integration — 24 November 2026

Earlier Studio product fingerprint: `8d47b485b0c59213118a664a462e711473246fc53a4ec0c364e44977ef0672a5`.
No push or deployment was performed. This is a local design/learner-journey
integration, not release acceptance. The approved support matrix and gate rules
are unchanged; historical ledger entries have not been promoted to these bytes.

The real application now uses sage Pip, warm neutral surfaces, forest actions,
Manrope and light navigation. Home uses real chapter tasks and drafts; an
unfinished daily session resumes its actual pending task. Optional beginner help
uses authored explanations and records support. Completion, reflections, review
scheduling and the existing starting checks retain their learning model. Notes
Undo restores to the original track even after a language switch. Runtime,
protocol, curriculum and progress-schema modules were not changed.

| Local check | Actual result |
| --- | --- |
| JavaScript parsing | PASS: 13 first-party modules |
| Node unit/behaviour checks | PASS: 44, including real shipped SQLite, migration, track ownership, protocol bounds and three Home task-selection checks |
| Python reference solutions | PASS: 75 exercises, 162 checks; worker Python parses |
| Release-tool tests | PASS: 36 |
| Chrome 159.0.8154.34 | PASS: 16 UI groups, nine UX groups, nine keyboard/recovery groups, 22 isolation/visitor groups and seven integrated journey groups |
| Firefox 142.0.1, Playwright QA build 1495 | PASS: 16 UI groups and seven integrated journeys on the current Studio fingerprint. Not a latest-version claim |
| Editor labels and shortcut contrast | PASS: all 70 checked code/debug editors and both Playgrounds, at desktop and mobile widths, in Chrome/Firefox |
| Reflow / keyboard / forced colours | PASS: 320, 390, 400, 768 and 1440px viewport checks, larger-text checks, explicit selected-answer cues, drawer focus and editor exit; simulated viewports/forced colours, not physical devices |
| Extra rendered smoke | PASS: project milestone and text-size persistence, keyboard-adjustable tracing, expanded desktop SQL fixtures with feedback 14px below the editor |
| Licensing / distribution / publication scope | PASS: distribution and publication checks, 26 components, pinned OFL Manrope served locally; file hashes refreshed |
| Actual Safari on this Studio candidate | NOT TESTED; earlier native Safari evidence below is historical |
| Physical iPhone / iPad / Android; spoken screen readers | NOT TESTED; semantic, keyboard and touch-emulation checks do not replace these |
| Final hosting | NOT TESTED; not deployed |

Observed and repaired during integration: responsive navigation focus, support-note
contrast, mission metadata/suggestion-heading contrast, blocked Undo clicks and
cross-track note Undo ownership. The final column repair keeps feedback next to the editor when SQL fixtures are expanded. A Firefox exact-height assertion was corrected
to allow less than one CSS pixel of rendering round-off while still verifying a
stable editor. A responsive test now waits for inert state to settle before
establishing desktop focus. Firefox does not implement Playwright's `isMobile`
option; its journey run uses supported viewport/touch options instead.

Screenshots use fresh synthetic profiles. Rendered review covered new/returning
Home, prediction, arranged code, Python/SQL, fixtures, hints, errors, success,
Playgrounds, notes, missions, settings and Help. Whether the revised choices are
clearer for prospective learners remains a learner-testing question, not a proven
outcome. The historical Firefox pandas startup limitation still applies.

## Historical verification (earlier product fingerprints)

Everything below describes the named earlier candidate, not the Studio candidate.

Historical keyboard-corrected candidate:
`e7316c12092ffc4ebe2021e834808f47c7d658ee7c5a383312bb50c4d9a2e74e`.
It has not been pushed or deployed. Earlier hosting and browser results are historical,
not acceptance of these bytes.

## Approved matrix and current-candidate QA — 24 November 2026

Host OS: macOS 26.2 (25C56). The owner approved the documented support matrix. Desktop Chrome/Firefox and the
named VoiceOver/Safari and TalkBack/Chrome combinations are now explicit ledger
entries. This does not add NVDA, additional versions, learner studies, preview
restrictions or a signed ZIP to website launch requirements.

Two confirmed keyboard defects were repaired in the original UI code:

- Under Safari's default keyboard preference, Escape then Tab could skip Run.
  The editor now explicitly focuses the available Run/Stop button; normal Tab
  still indents and reverse navigation remains available.
- On a responsive breakpoint change, CSS could hide the focused navigation control
  before the media-query callback observed it. Navigation focus is now tracked and
  transferred to the visible counterpart. The focused regression failed before
  this repair and passed afterwards.

No curriculum, progress format, runtime dependency or execution boundary changed.
The candidate was refrozen after the second repair and the affected full local
Chrome and Firefox suites were repeated sequentially against served headers.

| Current-candidate check | Actual result |
| --- | --- |
| Chrome 159.0.8154.13 / Playwright 1.56.1 | PASS: 15 focused UI groups, nine UX groups, nine keyboard/recovery groups, 22 isolation/visitor groups |
| Firefox 142.0.1 / Playwright build 1495, macOS arm64 | PASS: nine UX groups, nine keyboard/recovery groups, 22 isolation/visitor groups; exact installed QA build, not a latest-version claim |
| Actual Mac Safari 26.2 (21623.1.14.11.9) | PARTIAL: native Python coding checks 3–8 including pandas, all four SQL starting queries, Escape/Tab Run focus, saved SQL summary and SQL backup export passed; import/restore did not complete |
| Keyboard-only journeys | PASS for scripted Chrome/Firefox first-time Python/SQL checks, editor indentation/escape/reverse navigation and Run/Stop targeting; native Safari SQL and editor focus observed. Full human acceptance remains PARTIAL |
| Physical iPhone, iPad, Android | NOT TESTED; no connected physical device tooling |
| VoiceOver/Safari and TalkBack/Chrome speech | NOT TESTED; AX/ARIA checks do not verify spoken output |
| Network recovery | Local Chrome/Firefox scripted recovery PASS; physical-device coverage remains PARTIAL |
| Final public host and clean hosted acceptance | NOT TESTED; no deployment authorized or performed |

The 15 focused Chrome groups cover all 70 code/debug exercise editors and both
Playgrounds at desktop/mobile sizes (144 rendered editor checks), accessible names,
description references and shortcut contrast. Chrome forced-colour checks are
emulation, not a physical Windows high-contrast pass. Existing desktop/mobile
screenshots and native Safari UI were inspected; no layout redesign was introduced.

The nine recovery groups cover actual keyboard events with scripted text entry,
ordinary Tab indentation and explicit Escape/Tab Run/Stop targeting, both starting
checks, interrupted Python downloads, simulated interpreter failure, refresh during
execution/loading, a real locally throttled SQL download and cancellation, and
first-party-only ordinary requests. The throttle is 128 KiB/s per response plus
250 ms/request, not a real mobile network. The 22 isolation/visitor groups include
Python/pandas, storage/parent/network restrictions, wrong/malformed/unsolicited and
stale messages, payload/output bounds, Stop/timeout/navigation/skip, fresh execution,
all nine SQL solutions, separate progress, legacy migration and backup recovery.
Expected Firefox CSP-denial console messages came from the deliberate hostile probes.

Safari was the actual application, not WebKit emulation. WebDriver session creation
failed because remote automation is disabled; that setting was not changed. Native
keyboard testing used Option+Tab where Safari's default policy skips ordinary buttons.
The first two Python predictions were completed on an earlier fingerprint and are
not claimed as current-candidate passes. Native Safari exported the synthetic SQL
backup and selected an import fixture, but automation timed out on the upload action
and then on rebinding Safari. Restore is therefore unverified, not FAIL or PASS.
An apparent temporarily invisible navigation drawer resolved once native rendering
settled; no reproducible application defect was established or further code shipped.

Firefox was downloaded from the official Playwright CDN. The Node extraction step
stalled; the same downloaded archive passed system unzip CRC checks and was extracted
with the system tool. Exact archive source/hash are recorded in the component register.
It is external QA tooling and is not redistributed. Cached bundled Chromium remained
unavailable; that installation failure is not a browser PASS.

Local syntax (13 modules), JavaScript tests (41), Python curriculum checks (162 across
75 exercises), release-tool tests (36), distribution and publication checks pass.
The release-tool tests include approved-matrix enforcement; they use synthetic
reports and do not establish hosted/manual acceptance. Raw synthetic reports are
kept in owner-only working records, outside the public publication set.

The ledger binds current local shared/desktop passes to this fingerprint and this
evidence. Safari, human keyboard acceptance and physical network checks remain
PARTIAL; unavailable hardware, actual speech and final-host checks remain NOT TESTED.
The single device-grouped manual checklist is in docs/RELEASE_CHECKLIST.md. All three
workflow gates remain BLOCKED by their own outstanding checks. No push, deployment,
access-policy change, signing key, archive or signature was created.

## Historical workflow separation on 24 November 2026

Product fingerprint remains `4398dc75dcc3dd4fa96b89b5b278bb6c6ea2c887c0fc6cf3d61928f85559f0c6`.
No application, runtime, progress or sandbox file changed. Existing same-fingerprint
local security/execution/progress/distribution evidence is recorded as shared PASS
checks in schema 2; these are not new browser runs or hosted/manual passes.

The public_website gate retains current hardware, keyboard, spoken-screen-reader,
network-recovery, anonymous public-host and final clean acceptance requirements.
It no longer requires a protected preview or signing identity. protected_preview
checks Access protection and preview host/acceptance separately. Optional
signed_archive uses shared product evidence and approved signing identity; its
builder still validates scope, hashes, notices, supplied key and signature output.
Prospective-learner orientation is recommended, non-blocking feedback. The support
matrix was a proposal at this stage; the owner subsequently approved it as recorded above.

All 35 release-tool tests pass locally. Workflow/host-mode tests use invented
evidence and mocked HTTP responses.
They verify independent workflows; failures of required/shared checks; missing,
stale and changed evidence; rejection of protected/credentialed reports for public
acceptance; anonymous public-host requests; unavailable requests remaining NOT
TESTED; and blocked archives creating no files. These are script checks, not real
hosting, physical-device, browser or spoken screen-reader acceptance. All three
real workflow gates remain BLOCKED by their outstanding checks. No unperformed
acceptance was marked PASS; former pending entries are now NOT TESTED. No push,
deployment, access-policy change, key generation, archive or signing occurred.

## Playground repair on 24 November 2026

Python Playground's accessible name is restored to Python code editor. Instructions
inside dark Playground cards now use the existing text-on-code token; exercise
instructions on light surfaces retain their existing colour. No runtime, progress,
lesson or sandbox file changed.

Chrome 159.0.8154.13, using Playwright 1.56.1 and fresh synthetic profiles, passes
15 focused groups. These include every code/debug exercise editor (61 Python,
nine SQL) and both Playgrounds, each at 1280px and 390px: 144 rendered editor
checks in total. All names and ARIA description references resolve. Shortcut text
measures 6.6514:1 on both dark Playgrounds and 5.3691:1 on the light exercise
surfaces. Keyboard Escape/Tab exit, forced-colour visibility and genuine Python/SQL
Playground execution with draft preservation after reload pass.

The same candidate also passes the nine existing UX groups, 22 execution/visitor
groups, 41 unit tests, 13-module syntax check, 17 release tests and distribution/
publication checks. Screenshots were visually reviewed at desktop and mobile sizes.
No new Safari, physical-device, spoken screen-reader, network-recovery suite or
hosting acceptance is claimed. Earlier results for other fingerprints below remain
historical, even where runner/progress code is unchanged. All gate statuses and
release_gate.py rules remain unchanged; the known-limitations document and its
already-passed evidence reference are refreshed for this local candidate. No push,
deployment, archive or signing occurred.

## Earlier local interface fixes on 24 November 2026

Candidate `44580dc43defed1486e20cb39836826dcbbc227830dcc366992039154afbb1c8`:

The eight Home/workspace audit findings were implemented in the existing buildless
application: mobile drawer and line-reordering focus, semantic secondary colours,
explicit selected-answer text, track-specific editor labels, optional first-attempt
concept/example help, short-mobile entry hierarchy, stable expandable editing and
nearby feedback access, readable SQL fixture tables, and explanatory success states.
All 61 Python code/debug exercises now have specific authored explanations generated
from build_content.py. Existing Python task IDs, prompts, solutions, checks and hints
are unchanged. SQL uses its existing explanations plus specific WHERE/COUNT wording;
displayed fixture data and executable setup now share one source.

| Check | Actual result |
| --- | --- |
| JavaScript syntax | 13 first-party modules parse |
| JavaScript tests | 41 pass, including actual shipped SQLite WASM and displayed/executed fixture agreement |
| Python curriculum | 162 reference checks across 75 exercises pass; code/debug explanation coverage checked |
| Release and publication tests | 17 pass |
| Distribution and publication | Pinned runtime/wheel/SQLite hashes and 25 component groups pass; 166 reviewed public files |
| Chrome 159.0.8154.13 execution/visitor regression | 22 groups pass on the current local candidate |
| Chrome existing UX regression | Nine groups pass on the current local candidate |
| Chrome focused Home/workspace regression | 12 groups pass on the current local candidate |

Focused checks exercise keyboard-only drawer/Help/Escape/focus restoration,
responsive focus transfer, arranged-code moves and boundary buttons, forced-colour
selection after focus moves, supported-concept ownership, both Home choices at
320×740 and 400×725, intermediate/desktop reflow, larger text and simulated doubled
text size, measured secondary-text contrast, both editor names, stable multiline
editing and explicit expansion, raw NameError access, real Python/SQL failed and
successful checks, fixture tables and explanatory success feedback.

Forced colours were emulated in Chrome: selected backgrounds became white and the
explicit Selected text remained visible. This is not a physical Windows high-contrast
or spoken screen-reader pass. Text-size simulation is not actual browser zoom QA.
The cached Chromium installation could not launch because its framework was missing;
it is unavailable, not passed. Concurrent Chrome starts failed to load temporary
framework copies; successful final regressions were run sequentially. Firefox,
WebKit and actual Safari were not verified for this candidate.

No third-party asset, dependency, runtime version, isolation policy or progress schema
changed. No final signed bundle was created. Local screenshots and raw operator
reports remain outside the publication scope. See [testing](../docs/TESTING.md).

## Earlier release-gate review on 24 November 2026

Historical candidate `44580dc43defed1486e20cb39836826dcbbc227830dcc366992039154afbb1c8`; its product fingerprint was unchanged during that review. The eight local release-recovery groups
pass: keyboard indentation/escape, both keyboard-only starting checks, interrupted
Python downloads and retry, injected interpreter failure and retry, refresh while
running, refresh during loading, real byte-throttled SQL load/output/cancellation
(128 KiB/s per response plus 250 ms request latency), and first-party-only ordinary
use. These are local automated checks, not physical-device or host acceptance.

Five additional clean-profile acceptance groups pass: legacy Python migration
preserving original bytes/draft/note/milestone; real Python exercise, explanation,
reflection and owned backup; SQL import/query/reflection/backup preserving Python;
restoration of both backups into a separate clean profile; and wrong-track/invalid-
version rejection without replacing either track. This extends local automated
acceptance; the final hosted/manual clean acceptance gate remains pending.

**At that historical review, two confirmed application failures remained:** the Python Playground editor's
aria-labelledby points to a missing exercise-editor-label (unnamed textbox in the
Chrome accessibility tree); and the shortcut instructions in the dark Playground
editors have 2.7065:1 contrast (#626d60 on #262832). The checked exercise editors and
SQL Playground name are correct. The Python Playground naming defect was introduced
by the earlier shared editor-label replacement; it was outside the focused checked-
exercise regression. Neither defect was repaired during that requirements review; both are repaired in the newer candidate above.
They were release-stopping accessibility failures at that historical review.

Actual Safari 26.2 (21623.1.14.11.9), using native controls in a disposable private
window, loaded Home and ran ordinary Python (Safari QA 42), Stop, the eight-second
execution timeout and the six-row SQL SELECT. This is a partial smoke check, not a
full Safari pass. Later native editor-input updates were unreliable, so pandas was
not verified in Safari or counted as a product failure. WebDriver session creation
reports Allow remote automation disabled. Physical devices, actual spoken screen
readers and final-host verification remain unperformed for this candidate.

The gate's nonzero exit is the intended consequence of incomplete evidence, not
proof of a runtime failure. Gate logic and required names/statuses remain unchanged.
Known limitations are updated without advancing any acceptance status. Raw evidence,
manual instructions and synthetic QA reference answers remain owner-only. No push,
deployment, application edit, archive or signing operation was performed.

## Earlier local checks on 23 November 2026

Candidate `6cce444e4992e04b5eed1a613292343dd3d167aa192b2832b2d7aa0404903979`:

| Check | Actual result |
| --- | --- |
| JavaScript syntax | 13 first-party modules parse |
| JavaScript tests | 40 pass, including actual shipped SQLite WASM |
| Python curriculum | 162 reference checks across 75 exercises pass |
| Release and publication tests | 17 pass, including exclusion of owner records, credentials and learner backups |
| Distribution audit | Five official runtime hashes, five wheel hashes, SQLite hashes and 25 component-group notices pass |
| Chrome 159.0.8154.13 | 22 execution/visitor groups pass in fresh local profiles |
| Chrome UX | Nine groups pass, including four viewport sizes, navigation, reflection, owned backups and keyboard Help |

The browser suite covers real Python/pandas and all SQL solutions, effective local
headers and CSP, storage/network restrictions, source/run identity, payload bounds,
malformed and stale messages, Stop, timeouts, navigation/skipping, diagnostics,
track separation, migration and backup recovery. Synthetic fixtures are used.

Current changes to shipped files correct descriptions of SQL, the chosen MIT
licence and the backup destination. Application logic, runtimes, styles, original
assets and lessons are unchanged. Publication checks and packaging also enforce a
reviewed file scope. Run the commands in [testing](../docs/TESTING.md) to repeat checks.

## Historical evidence

On 15 November 2026, candidate
`47e5cd92b7bc289d140c5c91a483711af7b9a121cdd871348fb6bb9abc4b11b1`
passed 22 execution/visitor groups in each of Chrome 157.0.8103.51, Chromium
141.0.7390.37, Firefox 142.0.1 and Playwright WebKit 26.0, locally and on a protected
QA preview. Those results precede the current documentation corrections and are
not a deployment or four-engine acceptance of the new fingerprint.

[Startup samples](startup-performance.json) were measured separately on
12 November over local unthrottled loopback. [Measurement conditions](../docs/STARTUP_PERFORMANCE.md)
explain first use versus repeated fresh interpreters and Firefox's slower pandas
preparation. They are not mobile or production latency guarantees.

## Still required

Actual Safari, physical iPhone/iPad/Android, spoken screen readers, remaining
host/privacy/cache verification and final clean acceptance are incomplete. WebKit
is not actual Safari. Automated layout and semantic checks do not establish
learner usability or learning gains. The SQL editor label is corrected locally;
spoken screen-reader acceptance remains open.

The [release requirements](../docs/RELEASE_CHECKLIST.md),
[known limitations](../docs/KNOWN_LIMITATIONS.md) and `release-qa.json` keep those
gates open. No final signed release bundle was produced.
