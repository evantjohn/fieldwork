# Release workflows and requirements

Fieldwork has three independent release workflows. Public source publication is a
separate privacy/licensing decision. None of these commands uploads, deploys or signs.

## Shared product checks

Every workflow requires current-fingerprint evidence for:

- execution isolation, message/run validation, Stop, timeouts and output bounds;
- real Python and SQL execution and behavioural checks;
- separate saved progress, migration, backup ownership and restoration;
- distribution/licensing/publication review and documented known limitations.

Existing local PASS evidence is not a device, spoken screen-reader or hosted PASS.
Workflow separation alone does not change product bytes. The current fingerprint
and the results for the later keyboard repairs are recorded in the verification summary.

## 1. Public anonymous website

Run `python3 scripts/release_gate.py --workflow public_website` (the default).
In addition to shared checks, the current launch requirements remain:

- [ ] Desktop Chrome full regression, Firefox core-flow/runtime/recovery checks,
  actual Mac Safari smoke, and physical iPhone, iPad and Android acceptance.
- [ ] Keyboard-only journeys and actual VoiceOver/Safari (one Apple device) plus
  TalkBack/Chrome (Android) spoken journeys.
- [ ] Physical-device slow/interrupted-network recovery.
- [ ] Final **anonymous public-host** security headers, sandbox behaviour, privacy,
  CSP/CORS, MIME, cache and deployed asset-integrity verification.
- [ ] Clean final Python/SQL journey including migration, backups and restoration
  on that host. No learner login, paid API or owner credentials may be required.

A signed ZIP, owner signing key, protected-preview login or an empty production
address is **not** a public website launch prerequisite. The public-host check must
succeed without stored authentication. QA-preview protection must not become a
learner sign-in requirement. Deployment still needs separate owner authorization.

Host check: `python3 scripts/verify_host.py --workflow public_website --url <public-origin>`.
The tool rejects `--storage-state` in this mode. Review the resulting report and
actual browser privacy/sandbox behaviour; do not mark the host gate passed merely
because local configuration or a protected preview passed.

## 2. Protected preview

Run `python3 scripts/release_gate.py --workflow protected_preview`.
This checks shared product evidence plus:

- [ ] Protection verified for the authorized preview and app paths; any approved
  vendor exception stays narrow and credential-free for sandbox downloads.
- [ ] Actual preview-host headers/privacy/cache/integrity verification.
- [ ] Authenticated preview acceptance of both tracks and data recovery.

Protect a new preview before app upload and verify protection again afterwards.
Only this staging workflow uses Access denial and the owner-approved vendor-only
exception. An optional empty-production probe applies only when the deployment
plan explicitly leaves that address empty; it is never a public-site acceptance test.

Host check: `python3 scripts/verify_host.py --workflow protected_preview --url <preview-origin>`
with operator auth state outside source if needed. `verify_preview.py` remains a
protected-mode compatibility entry point. `verify_preview_access.py` is only for
preview protection; never use its denial expectations as public-site requirements.
A preview can be QA-ready while final website device/human acceptance is incomplete.

## 3. Optional signed downloadable archive

Run `python3 scripts/release_gate.py --workflow signed_archive`.
This checks shared product evidence plus current owner signing-identity approval.
The archive builder separately validates file hashes, notices/publication scope,
the supplied key fingerprint, checksum creation and signature creation.

Only if an archive is wanted and its workflow passes:
`python3 scripts/build_release_bundle.py --signing-key <approved-key> --output <new-directory>`.
No throwaway signing key is generated. No live website, preview access policy or
physical-device gate is an archive prerequisite; the archive must accurately
state its testing limitations. A signed archive does not approve a website launch.

## Recommended feedback (non-blocking)

Prospective-learner orientation is recommended: observe finding the basics route,
trying a question, recovering from an error and finding the next practice. Record
actual problems and avoid effectiveness claims. It is not a launch gate. A concrete
security/accessibility/data-loss defect found during feedback still needs attention.

## Approved support matrix — owner approval, 24 November 2026

The owner approved this proportionate test depth. Website gates now explicitly
record desktop Chrome/Firefox and the two approved spoken-reader combinations,
alongside actual Mac Safari and the three existing physical-device checks. NVDA
and additional versions remain recommended follow-up. Record the exact tested
versions/OS/date; do not infer latest-version or older-version support from one
installed QA build.

| Approved environment/depth | Existing evidence | Outstanding for current candidate |
| --- | --- | --- |
| Desktop Chrome: full core/automated regression | Local entry revision: Chrome 159.0.8154.34 has 16 UI, nine UX, 22 execution/visitor and nine entry groups PASS; earlier keyboard/recovery evidence is historical | Human keyboard journey and final anonymous host acceptance |
| Desktop Firefox: core-flow smoke, Python/pandas and recovery | Pinned Firefox 142.0.1 build 1495: Nine current entry journeys PASS; earlier Studio UI and full runtime/recovery evidence is historical | Final anonymous host acceptance; tested build is not a latest-version claim |
| Actual macOS Safari: core-flow/runtime/restore smoke | Safari 26.2 (21623.1.14.11.9), historical pre-Studio Python/pandas and all four SQL starting queries, editor keyboard exit and backup export PASS | PARTIAL: restore/import did not complete before native automation stopped responding; WebDriver remote automation disabled |
| Physical iPhone Safari: touch/editor/files/recovery | No qualifying hardware report | NOT TESTED |
| Physical iPad Safari: touch/editor/files/recovery; narrow multitasking if available | No qualifying hardware report | NOT TESTED |
| Physical midrange Android Chrome: touch/editor/files/recovery | No qualifying hardware report | NOT TESTED |
| VoiceOver + Safari on one Apple device: spoken core journey | Semantic/ARIA checks only | NOT TESTED with actual speech |
| TalkBack + Chrome on Android: spoken core journey | No actual speech report | NOT TESTED |
| NVDA + Firefox; additional OS/older versions: recommended follow-up | No current spoken evidence | NOT TESTED; recommended, not a mandatory combination |

Playwright WebKit is useful engineering coverage, not actual Safari or hardware.
Bundled Chromium is additional engine coverage, not another physical-device gate;
its cached local installation failed to launch. Further changes to test depth or
required combinations need an explanation and owner review.

## One manual checklist, grouped by device

Use disposable QA data and record candidate fingerprint, date, exact device/OS/
browser, connection and PASS / FAIL / NOT TESTED. The current candidate is not
hosted: wait for an owner-authorized matching test URL; an old preview is not
current evidence. Localhost on a phone points to the phone, not the development Mac.
Use the labelled JSON fixtures in tests/fixtures/; export real work first and keep
personal backups outside source. Never clear unrelated website data.

**Common device flow:** identify both Home routes; complete Python and SQL starting
checks (including pandas); try a wrong answer and hint; inspect SQL fixture tables;
verify Run, Stop, timeout, refresh and retained drafts; switch tracks and confirm
separation; export each backup, restore in a clean test profile, and reject a
wrong-track import without changing either track. Use the legacy Python fixture
for the import/migration path and check its invented note/draft/milestone. On a
cold load disconnect, then reconnect and retry Python and SQL; record a warm-cache
interruption as inconclusive rather than PASS. Confirm loading guidance and Stop
remain usable on a genuinely slow connection when available.

| Device / observer | Remaining actions |
| --- | --- |
| Desktop keyboard (one supported desktop browser) | Finish the observed native Safari restore/import smoke, or record it separately on Mac Safari. Without a mouse, navigate Home/Help, use Escape and check focus return, arrange code lines, edit, Escape then Tab to Run/Stop, Shift+Tab back, check/continue and use backups. Safari may use Option+Tab outside the editor under its default navigation preference; no setting change is required. Observe whether focus is actually noticeable and controls understandable. |
| Physical iPhone + Safari | Run the common flow in portrait/landscape. Show/hide the on-screen keyboard and confirm Run/Stop stay reachable; scroll editor and page separately. Use the actual Files import/export picker. |
| Physical iPad + Safari | Run the common flow, keyboard and Files checks. Try a narrow multitasking window if the device/OS supports it; unsupported modes are recorded unavailable, not a new blocker. |
| Physical Android + Chrome | Run the common flow, rotation, on-screen keyboard, Downloads/Files, background/resume and real interrupted-network recovery. |
| One Apple device + VoiceOver/Safari | Using speech, find headings and each track editor, choose an answer, request help, run/fail/Stop/retry, move a code line, read table headers/NULL and finish the file picker. Record actual spoken wording, missing/repeated announcements and lost context. This can be on the tested Mac, iPhone or iPad; do not require three duplicate VoiceOver passes. |
| Android + TalkBack/Chrome | Repeat that spoken core journey, including touch navigation and the file picker. NVDA/Firefox remains recommended follow-up, not an additional required combination. |

**What genuinely needs human observation:** listening to actual screen-reader speech
for understandable names, timely feedback and context; judging real touch/keyboard
occlusion and control reachability; and deciding whether visible focus/navigation
is understandable in use. Hardware is needed for the physical-device cases; a
human operator is needed here because no such device tooling is connected. Asset
hashes, header values, computed contrast, focus-target assertions and automated
execution/restore checks do not inherently require a human. Their local passes are
recorded separately and cannot substitute for actual hardware or speech evidence.
No new participant study or learning-effectiveness requirement is introduced.

## Evidence and status rules

The schema-2 ledger is `audit/release-qa.json`: shared checks plus three workflow
sections. PASS means reviewed, matching-candidate evidence with an unchanged hash.
FAIL means a confirmed failing check. NOT TESTED means no completed qualifying
check; PARTIAL and UNAVAILABLE also block required checks. The former `pending`
entries were renamed NOT TESTED without advancing their acceptance.

Reports for a protected host cannot satisfy a public-host gate. Shared local
proof can serve all workflows; host/manual proof is bound to its own workflow.
Recommended feedback is never consulted by the gate. Known limitations do not
waive a failed required check. Re-run affected checks after product changes and
keep unperformed checks open. See [testing](TESTING.md) and
[verification](../audit/VERIFICATION_RESULTS.md).
