# Distribution and verification records

This directory contains public evidence needed to understand, maintain and
redistribute Fieldwork. Start with [verification](VERIFICATION_RESULTS.md),
[licensing](LICENSING_REVIEW.md) and the [component inventory](component-register.json).

- Runtime and SQLite records identify exact upstream versions and byte comparisons.
- Embedded-notice and upstream-retrieval records preserve attribution provenance.
- `upstream/` and `tooling/` retain source excerpts and notices used in the inventory.
- `startup-performance.json` contains the descriptive local benchmark samples.
- Candidate and file-register records identify inspected bytes. The schema-2
  release ledger separates shared product checks from public_website,
  protected_preview and optional signed_archive acceptance; one workflow's PASS
  never implies approval of the others. See [workflow requirements](../docs/RELEASE_CHECKLIST.md).

Internal working notes and generated QA/hosting reports are not publication inputs.
Public summaries identify the tested versions, conditions and remaining limitations.
