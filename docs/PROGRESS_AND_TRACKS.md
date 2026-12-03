# Tracks, local progress and backups

`dist/tracks.js` owns each track's curriculum, diagnostic IDs, runner ID,
curriculum version, namespace, mission IDs, file extension and trace capability.
Python has 81 exercises and SQL has nine foundation queries. SQL is hidden from
learners for the first release (`listed:false`): the app never selects it, reads its
progress or shows it, and any SQL progress already saved stays as it is. `tracks.js` also
keeps a reserved Java entry with no lessons and no runner; it isn't shown anywhere.
`createRunner(trackId)` rejects it and unknown tracks.

The UI selects a track outside the exercise screen, then reuses the existing
question, explanation, review, notes and project flow. Python tracing remains
available; SQL does not advertise a Python-style tracer. The shared runner
request is `{id, code, setup, checks, packages?, trace?}`. Results contain
`{type, id, output, error, checks, trace}`. `setup` and checks are authored fixture
and behavioural requirements, not a learner-controlled shared database.

## Ownership and schema

| Track | Local-storage namespace | Curriculum version |
| --- | --- | --- |
| Python | `fieldwork-python-v2` | 1 |
| SQL | `fieldwork-sql-v2` | 1 |
| Java | `fieldwork-java-v2` (reserved; not shown, no runner) | 0 |

Each namespace contains a version 2 envelope:

```json
{"format":"fieldwork-progress","version":2,"track":"python","curriculumVersion":1,"state":{}}
```

The illustrative empty `state` above is not an importable backup. Real envelopes
contain the validated existing version 1 learning-state model: diagnostics,
drafts, support flags, practice records, sessions/review queues, notes, settings,
pinned chapter and project milestones. Keeping this inner model preserves
Python's exercise IDs and scheduling behaviour. The outer version identifies the
backup format separately from the curriculum and learning-state versions.

`progress.js` validates at load, export and import. Trusted in-memory state is
serialized directly on save to avoid revalidating every historical record on
every editor keystroke. Import rejects unsupported formats, versions, curricula,
wrong-track ownership, foreign exercises/milestones and malformed nested data.
Wrong-track files must be imported after switching tracks. The same exercise ID
in two curricula cannot bypass ownership because the envelope and namespace are
also checked. Inputs are limited to 50,000 source characters, and the UI rejects
backup files above 5 MB before parsing.

## Legacy Python migration

The old `python-fieldwork-v1` key and bare version 1 backups belong to Python.
When Python has no version 2 key, valid old local state is copied into its new
envelope and a migration notice is shown. The original bytes are retained at
the old key; no IDs or supported learning fields are discarded. Other tracks
never read that key. Subsequent loads prefer the version 2 key.

A version 1 backup file is accepted only through an explicit Python migration
path. The import confirmation identifies the legacy version and Python ownership.
Imports replace only the selected track after confirmation. Export first to keep
both versions; this is replacement, not a merge.

Unreadable current state does not trigger a silent fallback to an older copy.
The app keeps the existing stored bytes and blocks overwriting them. Settings & backups
can download those bytes for recovery, and a valid explicitly confirmed import
restores saving. Storage denial/quota errors remain visible. None of this adds
accounts, uploads or cloud synchronization. Multiple tabs still have normal
local-storage last-writer behaviour; this is not a collaborative data store.

Tests in `tests/progress.test.mjs` cover full supported-field round trips,
retained legacy bytes, deliberate cross-track ID collisions, invalid imports and
unreadable stored state. Browser QA covers actual migration and backup recovery.
