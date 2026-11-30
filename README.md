# Fieldwork

Fieldwork began as a way to turn programming concepts into regular, independent
practice, using small challenges, feedback and later recall.

**Working release candidate.** Python and a small SQL foundation run in the browser.
Java is planned. The source repository is currently private and the QA preview is
protected. Device, accessibility and final hosting acceptance remain open;
there is no public live application yet.

![FieldWork introduction with a clear Get started action and light navigation](docs/images/home.png)

[Product case study](docs/PORTFOLIO_CASE_STUDY.md) ·
[AI-assisted development](docs/AI_ASSISTANCE.md) ·
[Known limitations](docs/KNOWN_LIMITATIONS.md)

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

Python was the starting point, with SQL and eventually Java part of the broader
learning direction. Building the platform also became practical product
development: defining the problem, shaping the learning experience, improving
usability, and working through testing and release considerations. I subsequently
wanted to make it freely accessible so others with similar learning needs could
potentially benefit.

## What it does

- **Python:** 75 exercises across 11 chapters, an eight-question starting check,
  real execution, behavioural checks and tracing.
- **SQL:** nine foundation queries across three chapters, a four-query starting
  check and real SQLite execution against disposable invented fixtures.
- **Practice:** authored hints, daily review, notes and self-recorded project milestones.
- **Saved work:** separate local progress and drafts by language, versioned backups
  and explicit legacy Python migration.

Pip is a scripted guide. No AI model service is connected. Reviews and progress
labels are product heuristics, not validated mastery probabilities.

## Run locally

Use a current Node.js LTS and Python 3.10+. The app has no npm dependencies to
install. The Python reference verifier additionally needs local pandas.

```bash
python3 scripts/serve.py
```

Open `http://127.0.0.1:8000`. Use this header-aware server rather than opening
`index.html` directly: the isolated runtimes need the supplied CORS headers.

```bash
npm run check
npm test
python3 tests/verify_curriculum.py
python3 scripts/check_release.py
python3 scripts/public_source.py
python3 -m unittest discover -s tests -p 'test_release*.py'
```

See [testing](docs/TESTING.md) for optional browser checks and the distinction
between automated results and outstanding manual acceptance.

Website launch, protected-preview QA and an optional signed downloadable archive
have [separate release workflows](docs/RELEASE_CHECKLIST.md). Public learners need
no account or signed ZIP. Prospective-learner orientation is recommended feedback;
the browser/device/screen-reader matrix was approved on 24 November 2026.

## Architecture

Buildless HTML, CSS and JavaScript run on static hosting. Vendored Pyodide executes
Python; SQLite executes SQL. Every attempt uses a fresh opaque-origin sandbox and
disposable worker. Progress stays in browser storage; code is not uploaded to a
server for evaluation. Permitted runtime requests still reach the host and may
appear in its logs.

| Source | Responsibility |
| --- | --- |
| `dist/app.js`, `dist/activity.js`, `dist/guide.js` | Navigation, focused questions, feedback and Pip |
| `dist/engine.js`, `dist/progress.js`, `dist/tracks.js` | Scheduling, owned backups, migrations and track configuration |
| `dist/runner.js`, `dist/python-worker.js` | Isolated execution transport, Python checks and tracing |
| `dist/sql-engine.js`, `dist/sql-worker.js` | Bounded SQL execution and behavioural row checks |
| `build_content.py`, `dist/sql-content.js` | Original curricula, reference solutions and synthetic fixtures |
| `dist/runtime/`, `dist/licenses/` | Pinned runtimes and preserved notices |

Read the [execution boundary](docs/EXECUTION_ISOLATION.md),
[progress and backups](docs/PROGRESS_AND_TRACKS.md),
[SQL runtime inventory](docs/SQL_RUNTIME_AUDIT.md) and
[startup measurements](docs/STARTUP_PERFORMANCE.md) for engineering details.
The [verification summary](audit/VERIFICATION_RESULTS.md) states what was tested;
[release requirements](docs/RELEASE_CHECKLIST.md) identify what remains.

## Development and licences

Fieldwork was developed with substantial AI assistance. Product direction, AI
contributions and verification limits are described in the
[AI development note](docs/AI_ASSISTANCE.md).

The [MIT licence](LICENSE) applies to original contributions. Third-party files
retain their own terms, including Pyodide/hiwire MPL source access, Python/package
notices, SQLite/toolchain notices, OFL fonts and icon licences. Preserve
[third-party notices](THIRD_PARTY_NOTICES.md) when redistributing.
See the [component inventory](audit/component-register.json) and
[licensing review](audit/LICENSING_REVIEW.md).
