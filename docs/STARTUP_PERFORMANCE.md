# Startup performance

Measured on 12 November 2026 on the local desktop, over unthrottled loopback.
Engines and attempts ran sequentially after the regression suite finished.
Each scenario used a new browser context; each of its four attempts used a
fresh isolated Python interpreter. The first attempt is separated from the
median of three repeats in the same context. OS file/compiled-code caches were
not forcibly emptied, so these are fresh-context measurements rather than a
claim of completely cold hardware or production-network performance.

Times below are Run request to first result, in seconds. Loading-ready timestamps
and every raw sample are preserved in `audit/startup-performance.json` . The workloads print 42, or import pandas and sum a small
invented DataFrame to 5. Transport module import occurs before the timer.

| Browser | Python first | Python repeat median | pandas first | pandas repeat median |
| --- | ---: | ---: | ---: | ---: |
| chrome 157.0.8103.51 | 1.92 | 1.00 | 3.14 | 3.21 |
| chromium 141.0.7390.37 | 0.99 | 0.91 | 3.09 | 3.07 |
| firefox 142.0.1 | 5.18 | 4.65 | 16.90 | 16.47 |
| webkit 26.0 | 1.22 | 1.12 | 3.10 | 3.08 |

Playwright WebKit 26.0 is not actual Safari. These small samples are descriptive
evidence, not a statistically robust benchmark or a latency guarantee.

## What learners experience

Ordinary Python has a noticeable preparation pause before output. Pandas needs
more preparation, especially in Firefox, where repeat attempts still took about
16.5 seconds on this desktop. Repeated attempts do not become an already-running
interpreter: fresh isolation intentionally keeps imports, builtins and files
from leaking between attempts. Package/module preparation now remains in the
loading stage, outside the eight-second learner execution budget, with Stop
available throughout. This fixes correct pandas exercises timing out in Firefox;
it does not eliminate their preparation cost.

## Loading and caching decisions

The new SQLite runtime uses a versioned immutable static path, avoiding repeated
network transfer when the browser can reuse it. Pyodide’s directory is unversioned,
so it is not given an unsafe forever-cache policy. Its audited files remain
unchanged. The repeat pandas measurements remain close to first use on local
loopback: they do not establish that downloading is the only bottleneck or that
a cache-only change would remove the delay. No learner-contaminated interpreter
pool, private runtime patch or paid execution service was added.

Actual-host compression/cache behaviour, throttled networks, actual Safari and
real slower/mobile devices remain release work. Firefox preparation latency is
a concrete remaining performance concern. Any further preloading/compilation
cache or pristine-worker preparation needs its own measurements and the same
one-attempt isolation/cancellation checks.
