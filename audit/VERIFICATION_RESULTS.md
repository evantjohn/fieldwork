# Verification summary

Current content-corrected candidate: `6cce444e4992e04b5eed1a613292343dd3d167aa192b2832b2d7aa0404903979`.
Results below distinguish the current local checks from historical browser and
hosting results. The current source candidate has not been redeployed.

## Current local checks on 23 November 2026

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
learner usability or learning gains. The SQL editor's wrong accessible language
label remains an explicit release defect.

The [release requirements](../docs/RELEASE_CHECKLIST.md),
[known limitations](../docs/KNOWN_LIMITATIONS.md) and `release-qa.json` keep those
gates open. No final signed release bundle was produced.
