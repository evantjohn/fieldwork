# AI-assisted development

Fieldwork was developed with substantial AI assistance across implementation,
original curriculum authoring, debugging, UX and technical research, testing and
documentation. It is a product-development portfolio project; the learner-facing
application itself has no connected language-model service.
Codex was used for the build, Claude for planning and reviewing the later work,
and Claude Code for the polish. ChatGPT generated the images for Pip and the logo
(see below).

Human product direction established the learning goals, free anonymous-use
requirements, language priorities, visual identity and release scope. First-time
navigation feedback led to a clearer Home page and grouped learning/tool navigation.
AI helped translate those requirements into code, research and reviewable changes.

The development assistant ran the recorded automated checks. Reference solutions,
behavioural tests, runtime hashes and dated browser evidence make specific claims
inspectable. They do not establish learning gains, independent security certification
or completed physical-device and screen-reader acceptance.

## Pip and the logo

Pip and the Fieldwork logo are my original concepts. Pip is a small robot guide with
a leaf; the logo is the Fieldwork mark. For each, I described the idea and design
concept, then developed it through iterative image generation in ChatGPT,
directing and selecting each version myself. Neither was drawn by hand. OpenAI's
terms assign rights in outputs to the user, to the extent the law allows.

Coding agents later implemented both as SVG vector graphics in the app: Pip as
shapes in `dist/guide.js`, the logo as `dist/brand-mark.svg` and `dist/mark.svg`.
The surviving development records don't show which agent first produced those SVGs
or how they were made from the generated images; both already existed when the
earliest record begins, on 12 November 2026. On 24 November, Codex changed their
colours from purple to the current sage, keeping their shapes, which haven't changed
since.

Neither is covered by the MIT or CC BY 4.0 licences; all rights reserved.

## Pip's guidance

Pip uses authored guidance. Submitted code is evaluated by real Python or SQL
execution and behavioural checks, rather than model-generated grading.
See the [case study](PORTFOLIO_CASE_STUDY.md),
[verification summary](../audit/VERIFICATION_RESULTS.md) and
[known limitations](KNOWN_LIMITATIONS.md).
