# Fieldwork product development case study

Fieldwork helps learners practise understanding, debugging and writing code through
short exercises, useful feedback and later recall. It is a working release candidate
developed with AI assistance, with 75 Python exercises and a nine-query SQL foundation.
Java is planned. Public launch awaits device, accessibility and final host acceptance.

## The problem and origin

Fieldwork began with my own learning needs: familiarity with programming concepts
did not always translate into lasting recall or confidence writing code independently.
AI-assisted prototyping reinforced my wish to understand and adapt code myself.
I wanted regular practice first, with the intention of making it freely accessible
to others later.

Completing a lesson does not establish that someone can explain unfamiliar code or
solve a similar problem later. Fieldwork's design combines small executable tasks,
authored hints, explanations, optional reflection and spaced reviews. Progress
distinguishes completing checks from later independent recall. The scheduling and
progress labels are product heuristics; improved learning outcomes have not been
established by a learner study.

## Product direction and AI assistance

Product direction established the learning goals, free anonymous-use requirements,
language priorities and visual constraints. First-time feedback identified a navigation problem:
the original landing page did not clearly explain how it related to the sidebar.
The revision made Home stable, grouped learning and tools, aligned headings
with links and explained how daily work connects to Chapters and Projects.

AI assisted research, implementation, curriculum authoring, test development and
documentation. Automated checks were run by the development assistant. Physical-device
and spoken screen-reader checks remain incomplete. This project does not claim that
all code was written manually or independently certified. See [AI assistance](AI_ASSISTANCE.md).

## What works today

| Area | Working implementation |
| --- | --- |
| Python | 75 exercises across 11 chapters, an eight-question starting check, real execution, behavioural checks and tracing |
| SQL | Nine queries across three chapters, a four-query starting check and real SQLite execution over disposable invented fixtures |
| Learning support | Authored hints, daily practice, review queues, notes and self-recorded project milestones |
| Saved work | Local progress and drafts, separate language namespaces, versioned owned backups and legacy Python migration |
| Interface | Muted-sage Studio design, warm neutral surfaces, shared scripted Pip guide and focused one-question flow |

![Python exercise with focused prompt and authored guidance](images/python-exercise.png)

![SQL query exercise against an invented library fixture](images/sql-exercise.png)

## Engineering decisions

**Keep the public experience static.** Buildless HTML, CSS and JavaScript avoid a
server application, learner accounts and paid inference. Python uses vendored
Pyodide; SQL uses a pinned SQLite browser distribution. Runtime files, fonts and
notices are self-hosted. Code is executed in the browser rather than uploaded to a
server for evaluation.

**Treat learner code as untrusted.** A same-origin worker was insufficient as a
boundary. The current runner uses a fresh opaque-origin sandbox and disposable
worker, validates message source and run identity, bounds results, and supports
Stop and timeouts. Allowed runtime requests still reach hosting infrastructure;
this is not a claim of universal browser memory or security guarantees.
See [execution isolation](EXECUTION_ISOLATION.md).

**Trade interpreter reuse for isolation.** Every attempt starts fresh. This avoids
carrying modified interpreter state between submissions but adds startup latency.
Earlier local Firefox measurements put pandas preparation at 16.90 seconds on
first use and a 16.47-second median for repeats. These are historical local desktop
results, not mobile or production benchmarks. Loading feedback and cancellation
remain available. See [startup performance](STARTUP_PERFORMANCE.md).

**Keep tracks genuinely separate.** Python and SQL have independent diagnostics,
drafts, review records and milestones. Backup imports identify ownership and reject
invalid or wrong-track data. SQL comparisons deliberately account for duplicate
rows, NULL, types and whether ordering is required. Java stays planned until its
compiler, runtime and class library can be validated together.

**Audit what is redistributed.** Pinned runtime hashes and component records sit
alongside retained MPL, Python, package, toolchain, font and icon notices. The root
MIT licence covers original contributions, not the whole distribution.

## UX iteration

The initial navigation put too much interpretation on a first-time visitor.
The revised Home explains the product and offers one main starting-check action.
Home, Chapters and Projects form the learning group; Playground and Notes form the
tools group. Help, the learning-method article and backups remain utilities.
Chapter explanations precede their next challenge, exercise exits name their
destination, and reflections explain their connection to Notes.

The design retains Pip and the established palette. Automated layout checks cover
four viewport sizes and larger text. These checks verify behaviour and layout;
they do not establish that prospective learners orient themselves faster.
The design has not yet been validated in a prospective-learner study.

## Verification and current limits

The recorded local baseline includes 40 JavaScript tests, 162 Python reference
checks, release-tool tests, syntax checks and the distribution audit. Dated browser evidence from 15 November records 22
execution/visitor groups passing in each of Chrome, Chromium, Firefox and
Playwright WebKit, locally and on the protected QA preview. WebKit is not actual Safari.

Actual Safari, physical iPhone/iPad/Android, spoken screen-reader journeys, remaining
host/privacy/cache acceptance and final clean acceptance are still required. There
is no public live demo or final signed release bundle. The SQL track is a foundation,
and project milestones are self-recorded rather than automatic grading of projects.
See [known limitations](KNOWN_LIMITATIONS.md) and
[verification evidence](../audit/VERIFICATION_RESULTS.md).

## Next steps

Finish the documented release gates, conduct prospective-learner orientation tasks
and address observed defects before public launch.
