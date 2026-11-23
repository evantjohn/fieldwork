# Distribution licensing review

Fieldwork's MIT licence covers original contributions only. Shipped third-party
materials retain their own terms. The source and upstream byte comparisons support
this inventory; they are not independent legal certification or proof of a
reproducible build.

## Shipped materials

| Material | Recorded terms and evidence |
| --- | --- |
| Pyodide 0.28.3 and incorporated hiwire | MPL-2.0; preserve notices and corresponding-source links |
| CPython and incorporated libraries | PSF and separately retained component notices |
| NumPy, pandas, dateutil, pytz and six | Exact wheels and lock hashes; separate package notices retained |
| SQLite 3.54.1 and generated support | SQLite public domain; Emscripten/toolchain support retains separate terms |
| Fonts and icons | OFL fonts; ISC and Feather-derived MIT icon notices |
| Original curricula, fixtures and SVGs | Original AI-assisted contributions under MIT to the extent rights are held |

Five core Pyodide files match the recorded official distribution. Five wheels
match its verified lockfile. SQLite's official archive matched its published
SHA3-256; the two shipped runtime hashes and compiler metadata are recorded.
All 25 shipped component groups have recorded licences and notice paths.

The full inventory and exact sources are in `component-register.json`,
`runtime-verification.json`, `sqlite-runtime-verification.json`,
`embedded-notice-register.json` and `upstream-retrieval.json`.
Read [third-party notices](../THIRD_PARTY_NOTICES.md) and the full
[distributed notices](../dist/licenses/) before redistributing.

## Obligations

Preserve Pyodide/hiwire MPL notices and source access. Retain Python's incorporated
notices, package metadata and toolchain attributions. Preserve font and icon
licences, including applicable reserved-name conditions. Do not label the entire
distribution MIT-only. Any changed upstream file, version, runtime, reused lesson
or asset needs a fresh relevant inventory and notice review.

The examples and backup fixtures are invented; no real learner progress or
institutional dataset is distributed. Research is linked, not copied as course
content. AI assistance does not guarantee uniqueness or trademark clearance.
Java has no shipped compiler, VM or class library; free educational access alone
would not establish redistribution permission for a future runtime.

## Public documentation cleanup

The content review corrected stale first-party wording about SQL availability,
backup navigation and the chosen MIT licence. No upstream runtime, licence text,
font, icon or source-access notice was removed or modified. Portfolio screenshots
show the existing original interface with synthetic work.
