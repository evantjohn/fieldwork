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

## Pip and the logo

Pip and the Fieldwork logo are my original concepts. Pip is a small robot guide with
a leaf; the logo is the Fieldwork mark. For each, I described the idea and design
concept, then developed it through iterative image generation in ChatGPT,
directing and selecting each version myself. Neither was drawn by hand. OpenAI's
terms assign rights in outputs to the user, to the extent the law allows.

Coding agents later implemented both as SVG vector graphics in the app: Pip as
shapes in `dist/guide.js`, the logo as `dist/brand-mark.svg` and `dist/mark.svg`.
The SVG versions first appear in the Git history of the earlier ChatGPT-hosted
version of the site on 6 November 2026. The exact method used to turn the generated
images into SVGs wasn't recorded. On 24 November, Codex changed their colours from
purple to the current sage, keeping their shapes.

On 4 December 2026, at my request, Claude Code redrew the logo as a clean vector,
because the wobbles from the original tracing showed at large sizes. It keeps the
same shape, proportions and colours: the f is now one constant-width line with
round ends and smooth, even bends, with the crossbar as a second stroke that joins
it flush, and the stone is unchanged. Pip hasn't changed.

Neither is covered by the MIT or CC BY 4.0 licences; all rights reserved.

## Pip's guidance

Pip uses authored guidance. Submitted code is evaluated by real Python or SQL
execution and behavioural checks, rather than model-generated grading.
See the [case study](PORTFOLIO_CASE_STUDY.md),
[verification summary](../audit/VERIFICATION_RESULTS.md) and
[known limitations](KNOWN_LIMITATIONS.md).
