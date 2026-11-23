# Language support

Fieldwork uses one learning interface with separate progress and execution tools
for each language. A planned track is not available merely because it has a badge.

| Track | Current scope | Future work |
| --- | --- | --- |
| Python | 75 exercises across 11 chapters; Pyodide execution and tracing | Complete release acceptance before extending lessons |
| SQL | Nine foundation queries covering SELECT, WHERE, ordering, aggregation, NULL and joins; real SQLite execution | Complete acceptance, then consider a broader authored curriculum |
| Java | Planned; no compiler, runtime or class library shipped | Validate compilation, browser execution, class-library licensing and performance together |

Each implemented track has its own diagnostic, drafts, practice records, review
queue, notes, project milestones and owned backups. Shared interaction does not
share learner state. See [tracks and progress](PROGRESS_AND_TRACKS.md).

The architecture remains static and free for learners, without accounts, paid APIs
or shared server execution. A future runtime must execute unfamiliar code correctly
and have a pinned, compatible redistribution inventory. Free educational use alone
is not sufficient licensing evidence.
