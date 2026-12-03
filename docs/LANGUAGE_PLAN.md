# Language support

Fieldwork uses one learning interface with separate progress and execution tools
for each language.

| Track | Current scope | Future work |
| --- | --- | --- |
| Python | 81 exercises across 12 chapters; Pyodide execution and tracing | Complete release acceptance before extending lessons |
| SQL | Nine foundation queries covering SELECT, WHERE, ordering, aggregation, NULL and joins; real SQLite execution. Hidden from learners for the first release (`listed:false`); code, lessons, runtime, tests and saved progress are kept | Next: a Chapter 0 and the Read, Try, Practise, Check chapter format that Python's first chapters use, then list it again |

No other language is planned. Pip asks learners which language to learn next, by
email, on Get started and My learning. `dist/tracks.js` keeps a reserved Java entry with no
lessons and no runner; it isn't shown anywhere.

Each implemented track has its own diagnostic, drafts, practice records, review
queue, notes, project milestones and owned backups. Shared interaction does not
share learner state. See [tracks and progress](PROGRESS_AND_TRACKS.md).

The architecture remains static and free for learners, without accounts, paid APIs
or shared server execution. A future runtime must execute unfamiliar code correctly
and have a pinned, compatible redistribution inventory. Free educational use alone
is not sufficient licensing evidence.
