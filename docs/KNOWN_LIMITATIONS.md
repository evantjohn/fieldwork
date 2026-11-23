# Known limitations

Fieldwork is a working release candidate, not a completed public launch. Python
has 75 exercises; SQL is a nine-query foundation; Java is planned.

- **Acceptance is incomplete.** Actual Safari, physical iPhone/iPad/Android, spoken
  screen-reader journeys, remaining host/privacy/cache acceptance and final clean
  end-to-end acceptance are still required. Playwright WebKit is not actual Safari.
- **SQL accessibility label.** The shared SQL exercise textarea currently has the
  accessible name “Python code editor.” SQL Playground has the correct name.
  Correct the exercise label and repeat affected QA before launch.
- **Python preparation takes time.** Historical local Firefox measurements recorded
  pandas first use at 16.90 seconds and repeat median at 16.47 seconds. Fresh
  interpreters preserve isolation but retain startup cost. Stop remains available
  during preparation. See [the measurement conditions](STARTUP_PERFORMANCE.md).
- **Progress is local.** Clearing site data, private browsing or switching browsers
  may remove or separate saved work. Export backups. There is no cloud sync or
  collaborative editing; multiple tabs have normal local-storage last-writer behaviour.
- **An uncached app needs a network connection.** It is not an installed offline app.
- **Learning outcomes are unvalidated.** Review intervals and progress labels are
  heuristics, using Europe/London dates. A starting check is not a diagnosis or
  qualification; project milestones are self-recorded. No learner study has
  established improved outcomes or faster navigation.
- **Browser isolation has limits.** Execution is for self-directed feedback, not
  tamper-proof grading. Browser memory and structured-clone allocation have no
  universal hard quota. Permitted runtime requests can reach hosting logs.

See [verification](../audit/VERIFICATION_RESULTS.md) and
[remaining release requirements](RELEASE_CHECKLIST.md).
