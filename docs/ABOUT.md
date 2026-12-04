# About Fieldwork

The README is kept short. This page holds its longer sections, as they were written.

Fieldwork is a free website for practising Python. You read a short
explanation, write or fix a small piece of code, and real checks run it in your
browser. Chapters you've worked on come back for review after a gap. There's no
account: progress is saved in the browser.

Python has 81 exercises in 12 chapters. This first release teaches Python only.
SQL's lessons, runner and tests stay in the code, hidden from learners, and will
return in the newer chapter format.

![Fieldwork Home: a short introduction, a Get started button and a read-only code sample from the first exercise](images/home.png)

## Why I built Fieldwork

I built Fieldwork because I wanted to turn familiarity with programming into
confidence writing code independently. I work across AI, automation and analytics,
and I’m completing a part-time MSc in Computer Science after originally studying
law. Through my studies and earlier learning, I had encountered programming
concepts, but recognising an idea did not always mean I could recall or apply it
later.

AI tools helped me prototype applications. I also wanted to understand code well
enough to explain, write, debug and adapt it myself. Fieldwork became a clear,
approachable place to practise regularly: small exercises to make a start, later
reviews to revisit concepts, and hints and executable feedback to work through
uncertainty. Python tracing, notes and project missions offer ways to inspect
behaviour, explain ideas and bring several building blocks together. AI assisted
development; Pip’s guidance is authored and no AI model is connected to the
application.

Python was the starting point; SQL followed and will return in a later release.
Building the platform also became practical product development: defining the
problem, shaping the learning experience, improving usability, and working through
testing and release considerations. I subsequently
wanted to make it freely accessible so others with similar learning needs could
potentially benefit.

## What it does

- **Exercises.** Four kinds: write code, debug it, predict the output and arrange
  the lines. Each chapter opens with an explanation and a worked example. Practise
  exercises have authored hints and their own worked example: a similar problem
  solved in steps, never the exercise's answer. Check exercises are done without help.
- **Real checks.** Python runs in Pyodide in the browser. Each check tests one
  stated requirement and says which one failed.
- **A starting check.** An 8-question check recommends a chapter to start with.
  You can skip it and start from the basics.
- **Daily practice.** My learning builds a short session from your next exercises
  and any chapters due for review. Reviews come back after 1, 3, 7, 14 and 30 days.
- **Notes, a Playground and projects.** Write your own notes and try code freely.
  A small data-analysis project runs over six guided missions. You record your
  own project progress.
- **Saved work.** Progress, drafts and notes stay in the browser. Backups export
  and import your progress.
- **Feedback.** "Send feedback" in the menu, the footer link and a line at the end
  of each chapter's Check step all open an email to fieldworklearn@gmail.com.

Pip, the guide, says authored lines. No AI model is connected to the application,
and Pip doesn't read or judge your code beyond what the checks report.

The logo is a winding f for Fieldwork, drawn as a path. Its green dot is a stepping
stone: the next small step along it.

![A Python exercise: the task on the left, the code editor and Run & check on the right](images/python-exercise.png)

## What I learned

I started Fieldwork because I wanted to get better at programming without
immediately reaching for an LLM whenever I got stuck. Building it with AI
introduced a slightly awkward question: how much was I actually learning if an
agent was writing the code? I've had to keep coming back to that, especially when
the build moved faster than my understanding, and be honest with myself about the
difference between getting something working and understanding how it works.

One thing I hadn't appreciated was what running someone else's Python in a browser
involves. Working through execution isolation, restricted network access,
cancellation and timeouts showed me how much sits behind a Run button. I can
explain why stopping an infinite loop needs to terminate the worker running the
code, but I couldn't yet rebuild the isolation between that worker, the sandboxed
page and the app's saved progress myself.

I also learned that passing tests doesn't tell you whether a product makes sense
to someone using it. Looking at the actual pages, and having Claude review
screenshots of them, surfaced problems that weren't obvious from the agents'
reports.

If I started again, I'd work out the first-time learner journey earlier and build
smaller sections that I could understand and review properly before expanding.

## Feedback and security

Send feedback to fieldworklearn@gmail.com. Report security problems privately
through GitHub; [SECURITY.md](../SECURITY.md) explains how and what's in scope.
