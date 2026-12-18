# Fieldwork

A free website for practising Python in the browser, built with AI agents.

## Try it

[fieldwork-learn.pages.dev](https://fieldwork-learn.pages.dev), or watch the
[48-second demo video](https://youtu.be/CEoBhuQ5Zmk).

![A wrong attempt on the live site: the failed check on the right, and on the left the worked example, a similar problem solved in steps](docs/images/worked-example.png)

## What it does

- **Short steps with real checks.** You read a short explanation, write or fix a
  small piece of code, and real checks run it in your browser. There are 84 Python
  exercises in 12 chapters.
- **Feedback that names the problem.** Each check tests one stated requirement and
  says which one failed.
- **Help without the answer.** Practise exercises have authored hints and their own
  worked example: a similar problem solved in steps, never the exercise's answer.
- **Review after a gap.** Chapters you've worked on come back for review after a
  gap. There's no account: progress is saved in the browser.

## How it works

Fieldwork is a static site of plain HTML, CSS and JavaScript, with no backend and
no tracking, hosted on Cloudflare Pages. Python runs in your browser
through Pyodide, in a sandboxed worker that can't reach your saved progress. Pip's
hints are written in advance, and no AI model is connected to the site.
[How it's built](docs/ARCHITECTURE.md) has the detail.

## How I built it with AI

Codex built the first version. For the later work, I set the standards: the voice
and how a lesson is written are captured as Claude Code skills, and the design rules
are in [DESIGN.md](DESIGN.md). Claude reviewed the work in a separate chat. The
agents wrote most of the code and drafted much of the content.
The [AI development note](docs/AI_ASSISTANCE.md) records where AI contributed and
what the automated checks do and don't establish.

## How the AI's output is checked

Each AI-drafted worked example must pass `tests/worked_examples.py`, which runs it
in CPython and in the site's own browser worker, and checks that:

- every program runs and prints exactly what its text says it prints;
- no line of the exercise's own answer appears, in the code or the text;
- only ideas taught up to that chapter are used.

Before approving each phase, I asked for evidence: before-and-after screenshots, a
test for each bug fix and no weakened test assertions. [Testing](docs/TESTING.md)
lists every check and how to run it.

## Run it locally

```bash
python3 scripts/serve.py    # then open http://127.0.0.1:8000
npm test
```

[Testing](docs/TESTING.md) has the other checks.

## Status and limits

- Live since 4 December 2026 as a public preview. This first release teaches Python
  only. SQL's lessons, runner and tests stay in the code, hidden from learners, and
  will return in the newer chapter format.
- Checked automatically in Chrome and, since 18 December 2026, in Firefox. Checked
  by hand in Safari on a Mac and an iPhone on 2 to 4 December 2026, but not on iPad,
  Android or with a spoken screen reader.
- Learning outcomes haven't been tested with learners, and the sandbox hasn't had
  an independent security review.

[Known limitations](docs/KNOWN_LIMITATIONS.md) lists everything outstanding;
[What's verified](docs/TESTING.md#whats-verified-and-what-isnt) has dated results.

## What I learned

I started Fieldwork because I wanted to get better at programming without
immediately reaching for an LLM whenever I got stuck. Building it with AI
introduced a slightly awkward question: how much was I actually learning if an
agent was writing the code? I've had to keep coming back to that, especially when
the build moved faster than my understanding, and be honest with myself about the
difference between getting something working and understanding how it works.

I also learned that passing tests doesn't tell you whether a product makes sense
to someone using it.

If I started again, I'd work out the first-time learner journey earlier and build
smaller sections that I could understand and review properly before expanding.

[About Fieldwork](docs/ABOUT.md) has the full version, and why I built it.

## Licence

Code and docs are MIT, lessons are CC BY 4.0, and Pip and the logo are all rights
reserved.
See [NOTICE](NOTICE) and [Licences](docs/LICENSING.md).

Feedback: through the site or [fieldworklearn@gmail.com](mailto:fieldworklearn@gmail.com).
To report a security issue, see [SECURITY.md](SECURITY.md).
