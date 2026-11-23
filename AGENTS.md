# Fieldwork contributor guidance

Fieldwork is a static coding-learning product with authored guidance, executable
exercises, local progress and Pip as its shared guide. The current release candidate
has 75 Python exercises and nine SQL foundation queries. Java remains planned.

## Scope and behaviour

- Keep the buildless HTML, CSS and JavaScript architecture and free anonymous-use
  requirements. Do not introduce accounts, paid APIs, server execution or AI tutoring.
- Limit release work to demonstrated defects, QA and documentation. No new lessons,
  runtime upgrades or tracks before the existing release gates are completed.
- Preserve the cream, purple and sage design, Pip's existing artwork and the focused
  one-question flow. Preserve diagnostics, practice, hints, checks, tracing and notes.
- Keep progress, drafts, reviews and milestones separate by language. Preserve
  exercise IDs and explicit legacy Python migration. Regenerate Python lessons with
  `build_content.py`; do not patch generated curriculum alone.
- Keep fresh opaque-origin execution, source/run validation, Stop, output bounds and
  time limits. A worker alone is not a complete security boundary.

## Verification and publication

Run the commands in `docs/TESTING.md`. Refreeze product bytes after a demonstrated
release fix and repeat affected checks. Record dates, versions and unavailable checks
accurately. WebKit is not actual Safari; emulation and semantic checks do not replace
physical devices or spoken screen-reader journeys. Do not create a final signed
bundle while required gates are incomplete.

Use `scripts/public_source.py` to check publication scope. Keep owner working notes,
raw QA output, account/deployment settings, credentials and real learner data out of
tracked files. New public documentation must be deliberately added to the publication
policy. Do not import private Git history or erase public history without approval.

Every new runtime, dependency, asset or reused lesson needs an exact source/version,
compatible licence and required notices. Preserve MPL source access and separate
Python, package, font and icon terms. MIT applies to original contributions only.
Read `audit/LICENSING_REVIEW.md` before changing distributed components.
