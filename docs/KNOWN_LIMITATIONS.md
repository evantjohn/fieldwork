# Known limitations

Fieldwork is a public preview at
[fieldwork-learn.pages.dev](https://fieldwork-learn.pages.dev). Public-launch
acceptance is still open. This first release teaches Python only (84 exercises).
SQL's nine queries, runner, tests and any saved SQL progress are kept but hidden
from learners until SQL moves to the newer chapter format.

- **Exercises use invented data and simplified rules,** such as waiting-time bands
  and ticket age limits. Some borrow real figures, like the NHS 18-week
  referral-to-treatment standard, but none of the rules is clinical guidance or an
  official definition.
- **Release workflows are separate.** Public website launch does not require a
  signed ZIP or preview-login restrictions. Protected staging and the optional
  signed archive have their own checks. Prospective-learner orientation is
  recommended feedback, not a blocker. The support matrix, agreed 24 November
  2026, is recorded in the ledger with its desktop browsers and named
  VoiceOver/Safari and TalkBack/Chrome combinations.
- **Browser checks are partial.** Automated checks run in Chrome, and in Firefox
  from 18 December 2026. Safari on a Mac and an iPhone was checked by hand on 2 to
  4 December 2026. iPad, Android and screen readers haven't been checked. One
  Firefox test counts an extra history entry; Back still works. Removing
  `'unsafe-inline'` from the style policy is a follow-up.
- **Acceptance is incomplete.** The full device checklist (including Safari import
  and restore, iPad and Android), spoken screen-reader journeys and a full Python
  journey on the live site, including backups and restore, are still
  required. Playwright WebKit is not actual Safari.
- **Accessibility acceptance remains open.** The local Home/workspace repairs fix
  the reported SQL editor name, focus, contrast and selected-answer defects.
  Automated Chrome/Firefox keyboard and Chrome forced-colour/semantic checks do not replace
  spoken screen-reader or physical-device acceptance.
- **Playground accessibility repairs require final acceptance.** The Python
  Playground editor name and both Playground shortcut-text contrasts were repaired
  locally on 24 November 2026. Chrome checks cover all 70 code/debug exercise
  editors plus both Playgrounds, at desktop and mobile widths. These do not replace
  actual spoken screen-reader or physical-device acceptance.
- **Actual Safari acceptance is partial.** Native Safari 26.2 (21623.1.14.11.9) checks on the earlier keyboard-corrected candidate passed
  Python coding checks including pandas, all four SQL starting queries, editor
  Escape/Tab focus and SQL backup export. The first two Python prediction questions
  were tested only on an earlier fingerprint. Import/restore acceptance remains
  incomplete: native automation stopped responding in the file picker. This is an
  incomplete check, not an established application failure. Safari WebDriver session
  creation is blocked because Allow remote automation is disabled; no security
  setting was changed. Earlier Stop/timeout Safari results are historical, not a
  new current-candidate pass.
- **Python preparation takes time.** Historical local Firefox measurements recorded
  pandas first use at 16.90 seconds and repeat median at 16.47 seconds. Fresh
  interpreters preserve isolation but retain startup cost. Stop remains available
  during preparation. See [the measurement conditions](STARTUP_PERFORMANCE.md).
- **Progress is local.** Clearing site data, private browsing or switching browsers
  may remove or separate saved work. Export backups. There is no cloud sync or
  collaborative editing; multiple tabs have normal local-storage last-writer behaviour.
- **An uncached app needs a network connection.** It is not an installed offline app.
- **Learning outcomes are unvalidated.** Fieldwork hasn't been evaluated as an
  educational intervention, and no learner study has established improved outcomes
  or faster navigation. Progress uses fixed review intervals (1, 3, 7, 14 and 30
  days), fixed session sizes (2, 4 or 6 exercises for 5, 15 or 25 minutes) and fixed
  thresholds for the Practising, Recalling and Retained labels. None of these has
  been tested against learning outcomes. Dates use Europe/London. The starting check
  recommends a chapter; it isn't a diagnosis or qualification. Project milestones
  are self-recorded.
- **Checks test specific requirements.** Each check runs the learner's code against
  one stated requirement. Passing every check shows the code meets those
  requirements; it doesn't prove the code is correct for all inputs.
- **The curriculum is small.** Python's last three chapters introduce data analysis
  with pandas and some AI engineering habits; they don't cover model training or
  deployment. SQL, a nine-query foundation across three chapters, is hidden for
  the first release.
- **Browser isolation has limits.** Execution is for self-directed feedback, not
  tamper-proof grading. Browser memory and structured-clone allocation have no
  universal hard quota. Permitted runtime requests can reach hosting logs.

See [verification](../audit/VERIFICATION_RESULTS.md) and
[remaining release requirements](RELEASE_CHECKLIST.md).
