# Fieldwork contributor guidance

Fieldwork is a static website for practising Python and SQL, with authored guidance,
executable exercises, progress saved in the browser and Pip as its guide. Learners see
Python only: 81 exercises in 12 chapters. SQL (9 queries in 3 chapters) is hidden for
the first release with `listed:false` in `dist/tracks.js`; keep its code, lessons,
runtime, tests and saved progress working so it can return.

## Scope and behaviour

- Keep the buildless HTML, CSS and JavaScript architecture and free anonymous use.
  Don't introduce accounts, paid APIs, server execution or AI tutoring.
- Prefer fixes and polish over new lessons, tracks or runtime upgrades, and ask
  before adding any. Don't push or deploy unless asked.
- Follow `DESIGN.md` for colour, type and layout. Keep Pip's silhouette, expressive
  face, green leaf and coding character, and the focused one-question flow.
- Keep starting checks, daily practice, hints, checks, tracing and notes working.
- Keep progress, drafts, reviews and milestones separate by language. Preserve
  exercise IDs, the storage schema and the legacy Python migration. Regenerate
  Python lessons with `build_content.py`; never edit `dist/content.js` by hand.
- Keep fresh opaque-origin execution, source and run validation, Stop, output limits
  and time limits. A worker alone is not a complete security boundary.

## Verification and publication

Run the commands in `docs/TESTING.md`. After changing product files, refreeze with
`python3 scripts/release_candidate.py --freeze` and repeat the affected checks.
Record dates, versions and unavailable checks accurately. Playwright's WebKit is
not Safari, and emulation and semantic checks don't replace physical devices or
spoken screen-reader journeys.

`docs/RELEASE_CHECKLIST.md` describes three separate release workflows: a public
website, a protected preview and an optional signed archive. Each has its own
checks; the website doesn't need preview access restrictions or signing, and the
archive doesn't need website or preview acceptance. Don't bypass an incomplete
check in the workflow you're using. Feedback from prospective learners is
recommended but doesn't block launch. The support matrix in the checklist covers
Chrome, Firefox, Safari on a Mac, physical devices, VoiceOver with Safari and
TalkBack with Chrome. Don't widen it without a concrete reason.

Use `scripts/public_source.py` to check what gets published. Keep working notes,
raw QA output, account and deployment settings, credentials and real learner data
out of tracked files. Add new public documentation to the publication list in that
script on purpose. Don't import private Git history or rewrite public history
without asking.

Every new runtime, dependency, asset or reused lesson needs an exact source and
version, a compatible licence and the required notices. Keep MPL source access and
the separate terms for Python, packages, fonts and icons. MIT covers original code
and documentation; lesson text, exercises and explanations are under CC BY 4.0
(`LICENSE-CONTENT`); Pip and the logo are all rights reserved. Read
`audit/LICENSING_REVIEW.md` before changing distributed components.
