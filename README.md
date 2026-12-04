# Fieldwork

Try it: [fieldwork-learn.pages.dev](https://fieldwork-learn.pages.dev), or watch the
[48-second demo video](https://youtu.be/CEoBhuQ5Zmk). This is a public preview;
see [What's verified, and what isn't](#whats-verified-and-what-isnt).

Fieldwork is a free website for practising Python. You read a short
explanation, write or fix a small piece of code, and real checks run it in your
browser. Chapters you've worked on come back for review after a gap. There's no
account: progress is saved in the browser.

Python has 81 exercises in 12 chapters. This first release teaches Python only.
SQL's lessons, runner and tests stay in the code, hidden from learners, and will
return in the newer chapter format.

![Fieldwork Home: a short introduction, a Get started button and a read-only code sample from the first exercise](docs/images/home.png)

## Why I built Fieldwork

I built Fieldwork because I wanted to turn familiarity with programming into
confidence writing code independently. I work across AI, automation and analytics,
and I’m completing a part-time MSc in Computer Science after originally studying
law. Through my studies and earlier learning, I had encountered programming
concepts, but recognising an idea did not always mean I could recall or apply it
later.

AI tools helped me prototype applications. I also wanted to understand code well
enough to explain, write, debug and adapt it myself. Fieldwork became a clear,
approachable place to practise regularly: small exercises to make a start, later
reviews to revisit concepts, and hints and executable feedback to work through
uncertainty. Python tracing, notes and project missions offer ways to inspect
behaviour, explain ideas and bring several building blocks together. AI assisted
development; Pip’s guidance is authored and no AI model is connected to the
application.

Python was the starting point; SQL followed and will return in a later release.
Building the platform also became practical product development: defining the
problem, shaping the learning experience, improving usability, and working through
testing and release considerations. I subsequently
wanted to make it freely accessible so others with similar learning needs could
potentially benefit.

## What it does

- **Exercises.** Four kinds: write code, debug it, predict the output and arrange
  the lines. Each chapter opens with an explanation and a worked example. Practise
  exercises have authored hints and their own worked example: a similar problem
  solved in steps, never the exercise's answer. Check exercises are done without help.
- **Real checks.** Python runs in Pyodide in the browser. Each check tests one
  stated requirement and says which one failed.
- **A starting check.** An 8-question check recommends a chapter to start with.
  You can skip it and start from the basics.
- **Daily practice.** My learning builds a short session from your next exercises
  and any chapters due for review. Reviews come back after 1, 3, 7, 14 and 30 days.
- **Notes, a Playground and projects.** Write your own notes and try code freely.
  A small data-analysis project runs over six guided missions. You record your
  own project progress.
- **Saved work.** Progress, drafts and notes stay in the browser. Backups export
  and import your progress.
- **Feedback.** "Send feedback" in the menu, the footer link and a line at the end
  of each chapter's Check step all open an email to fieldworklearn@gmail.com.

Pip, the guide, says authored lines. No AI model is connected to the application,
and Pip doesn't read or judge your code beyond what the checks report.

The logo is a winding f for Fieldwork, drawn as a path. Its green dot is a stepping
stone: the next small step along it.

![A Python exercise: the task on the left, the code editor and Run & check on the right](docs/images/python-exercise.png)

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
[Testing](docs/TESTING.md) explains how to point them at it.

## How it's built

Fieldwork is buildless: plain HTML, CSS and JavaScript modules served as static
files, with no framework and no bundler.

- **Interface.** `dist/app.js` renders every page from template strings and a hash
  router. Colours, type and spacing are tokens in `dist/tokens.css`; every component
  is styled in `dist/style.css`. [DESIGN.md](DESIGN.md) describes the design system.
- **Code execution.** Each run gets a fresh sandboxed frame with an opaque origin
  and a fresh worker, so learner code can't reach saved progress. Runs have a Stop
  button, an 8-second execution limit and capped output.
  Python uses Pyodide 0.28.3 (CPython 3.13); the hidden SQL track uses the official
  SQLite 3.54.1 WebAssembly build. Both are pinned and checked against recorded
  hashes.
- **Content.** Python lessons are generated from `build_content.py` into
  `dist/content.js`, with a reference solution for every exercise. SQL lessons are
  written in `dist/sql-content.js` against invented tables.
- **Progress.** `dist/engine.js` schedules reviews and builds sessions;
  `dist/progress.js` stores each language separately and handles versioned backups.

| Files | What they do |
| --- | --- |
| `dist/app.js`, `dist/activity.js`, `dist/guide.js` | Pages, exercise flow, feedback and Pip |
| `dist/engine.js`, `dist/progress.js`, `dist/tracks.js` | Scheduling, saved progress, backups and language settings |
| `dist/runner.js`, `dist/python-worker.js` | Sandboxed execution, Python checks and tracing |
| `dist/sql-engine.js`, `dist/sql-worker.js` | SQL execution and row checks |
| `build_content.py`, `dist/sql-content.js` | Lessons, reference solutions and invented data |
| `dist/runtime/`, `dist/licenses/` | Pinned runtimes and their notices |

More detail: [execution boundary](docs/EXECUTION_ISOLATION.md),
[progress and backups](docs/PROGRESS_AND_TRACKS.md),
[SQL runtime](docs/SQL_RUNTIME_AUDIT.md) and
[startup times](docs/STARTUP_PERFORMANCE.md).

## What's verified, and what isn't

**Checked automatically:**

- Every Python reference solution passes its exercise's checks (81 exercises,
  170 checks), and every module parses.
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
  live site on 4 December 2026. It hasn't been checked in Firefox.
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

[Known limitations](docs/KNOWN_LIMITATIONS.md) lists everything outstanding, and
the [verification summary](audit/VERIFICATION_RESULTS.md) records each result.

## What I learned

I started Fieldwork because I wanted to get better at programming without
immediately reaching for an LLM whenever I got stuck. Building it with AI
introduced a slightly awkward question: how much was I actually learning if an
agent was writing the code? I've had to keep coming back to that, especially when
the build moved faster than my understanding, and be honest with myself about the
difference between getting something working and understanding how it works.

One thing I hadn't appreciated was what running someone else's Python in a browser
involves. Working through execution isolation, restricted network access,
cancellation and timeouts showed me how much sits behind a Run button. I can
explain why stopping an infinite loop needs to terminate the worker running the
code, but I couldn't yet rebuild the isolation between that worker, the sandboxed
page and the app's saved progress myself.

I also learned that passing tests doesn't tell you whether a product makes sense
to someone using it. Looking at the actual pages, and having Claude review
screenshots of them, surfaced problems that weren't obvious from the agents'
reports.

If I started again, I'd work out the first-time learner journey earlier and build
smaller sections that I could understand and review properly before expanding.

## How I used AI

I used Codex extensively to build Fieldwork, then brought in Claude and Claude
Code for further review and polish. AI contributed a substantial amount of the
code, initial learning content, tests and documentation. I set the learning goals
and requirements, reviewed the results and decided which changes to take forward.

My feedback changed the product along the way. Early design work fixed
accessibility issues but barely changed how the site looked. Later versions were
cleaner, but Home still asked people to attempt code before properly explaining
the platform. I pushed back on both. I also reconsidered choices I'd introduced
myself, including the original purple identity, before choosing muted sage.

Claude helped me plan and review the later work, and Claude Code carried it out.
Before approving each phase, I asked for evidence: before-and-after screenshots, a
test for each bug fix, byte-identical captures to show the CSS refactor changed
nothing visible, and no weakened test assertions. The evidence mattered: while
drafting this README, Claude Code caught and corrected two inaccurate feature
claims it had written itself.

I haven't personally verified every implementation detail or automated result. The
recorded tests and browser evidence help me inspect particular claims, but they
don't show that people learn effectively from Fieldwork.

I'm still learning how to review AI-generated work well. A second tool gives me
another perspective, but I still need to understand what I'm accepting and
recognise when I need more evidence.

The [AI development note](docs/AI_ASSISTANCE.md) records where AI contributed and
what the automated checks do and don't establish.

## Licences

| What | Licence | Where it is |
| --- | --- | --- |
| Code and documentation | [MIT](LICENSE) | The app, scripts, tests and docs, including the code in `build_content.py` |
| Lesson text, exercises and explanations | [CC BY 4.0](LICENSE-CONTENT) | `build_content.py`'s lesson text, `dist/content.js`, `dist/sql-content.js` and the project missions in `dist/app.js` |
| Pip and the Fieldwork logo | Not licensed; all rights reserved | Pip's drawing in `dist/guide.js`, `dist/brand-mark.svg`, `dist/mark.svg`, and wherever they appear in screenshots |

[NOTICE](NOTICE) states the same split in a few lines.

Third-party files keep their own terms: Pyodide and its packages, CPython, SQLite,
the Manrope font and the icons. [Third-party notices](THIRD_PARTY_NOTICES.md) lists
each one; keep it with any copy you distribute. The
[component inventory](audit/component-register.json) and
[licensing review](audit/LICENSING_REVIEW.md) have the details.

"Python" and the Python logos are trademarks or registered trademarks of the Python
Software Foundation. Fieldwork isn't affiliated with or endorsed by the PSF.

## Feedback and security

Send feedback to fieldworklearn@gmail.com. Report security problems privately
through GitHub; [SECURITY.md](SECURITY.md) explains how and what's in scope.
