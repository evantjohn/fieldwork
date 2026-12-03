# Security

## Reporting a problem

Please report security problems privately through GitHub's private vulnerability
reporting:

1. Open the [private report form](https://github.com/evantjohn/fieldwork/security/advisories/new)
   for this repository.
2. Describe what you found, how to reproduce it, its impact, and which browser and
   device you used.

GitHub keeps the report private as a draft security advisory. You can see it, as
can the repository's owner and administrators and anyone they add as a
collaborator on the advisory. It becomes public only if the advisory is
published. Please don't open a public issue for a security problem, and don't
test against other people's browsers or saved progress.

If you can't use GitHub, email fieldworklearn@gmail.com with "Security" in the
subject. Email is less private than the GitHub form, so leave out working attack
code until I reply with a better route.

I'm one person maintaining Fieldwork in my own time. I'll reply as soon as I can.

## What's in scope

- **The site:** https://fieldwork-learn.pages.dev and the files in `dist/` that
  it serves.
- **The code sandbox:** learner code runs in a sandboxed frame with an opaque
  origin and a separate worker. Anything that lets code run there reach the main
  page, saved progress, other sites or the network beyond the runtime files is in
  scope. [Execution isolation](docs/EXECUTION_ISOLATION.md) describes the
  boundary.
- **Saved progress:** progress, drafts and notes are saved in the browser's local
  storage, one store per language. Problems that let a page, a backup file or
  learner code read, change or delete that data without the learner choosing to
  are in scope, including through backup import.

## Not in scope

- Code you run in the sandbox affecting only your own run, such as an infinite
  loop that the Stop button or the time limit ends.
- Passing an exercise's checks without solving it. Checks give feedback; they
  aren't tamper-proof grading.
- Cloudflare's own hosting platform. Report those problems to
  [Cloudflare](https://www.cloudflare.com/disclosure/).
- Missing or weaker security headers with no working attack. Report those as
  ordinary feedback. [Known limitations](docs/KNOWN_LIMITATIONS.md) records what
  the content security policy covers and what has been verified.

For feedback that isn't about security, email fieldworklearn@gmail.com.
