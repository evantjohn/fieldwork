---
name: Fieldwork Studio
description: A calm place to practise programming, with sage Pip and clear next steps.
colors:
  primary: "#3d6450"
  primary-hover: "#30513f"
  selected: "#e6eee7"
  canvas: "#f6f5f2"
  paper: "#ffffff"
  subtle: "#eff1ec"
  text: "#29332e"
  muted: "#606b64"
  border: "#d5d9d3"
  editor: "#252a2e"
  editor-text: "#f4f5f2"
  focus: "#a34e19"
  success-text: "#274b35"
  success-surface: "#e9f2e6"
  warning-text: "#6c4b19"
  warning-surface: "#fbf1df"
  error-text: "#813b30"
  error-surface: "#f9ece7"
typography:
  headline:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.75
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
rounded:
  control: "6px"
  surface: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  navigation-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.primary-hover}"
  editor:
    backgroundColor: "{colors.editor}"
    textColor: "{colors.editor-text}"
    rounded: "{rounded.surface}"
---

# Design System: Fieldwork Studio

## Overview

The application uses muted-sage Studio, chosen on 24 November 2026 in place of
the earlier purple identity and the other colour studies. The interface is
welcoming, restrained and built around practising code.
Pip supplies personality; neutral reading surfaces give the learner room to think.
Colour choices are design judgments, not claims about improved learning.

The buildless application remains the implementation authority. Shared roles live
in `dist/tokens.css`; every component and route is styled in `dist/style.css`.
Legacy variable names such as `--purple` are compatibility aliases for forest
roles, not a second palette. Preserve content, routes, accessibility and execution
security when extending this system.

## Colors

Forest marks available actions and selected navigation. Success uses a separate
pale surface, an explicit check icon/status and an authored explanation. Never
rely on green alone to communicate correctness. Errors use warm red with a next
step and expandable full details; warnings and loading use labelled states.

Pip keeps his existing geometry, circular hands, resting left arm, expression and
code panel. His body is sage (`#99ae9d`) with a dark contour (`#365441`); his fresh
leaf (`#9dce6a`, outlined `#385b37`) is distinct from the body. Keep the welcome
mascot compact and speech bubbles clearly separate.

The logo is a winding f for Fieldwork, drawn as a path. Its green dot is a stepping
stone: the next small step along it.

## Typography

Manrope is a locally served, audited OFL font. Code uses the system monospace
stack. Ordinary text is 16px at the default root size; the Larger text preference
sets the root to 19px. Use a modest heading scale and sentence case. Preserve
multiline code, whitespace and horizontal scrolling inside code/table containers.
Do not shrink code to force a long line to fit.

## Layout

The desktop frame uses light horizontal navigation and a maximum 1200px content
container. Navigation wraps below 1150px. Below 760px it becomes a labelled menu
with an inert background, contained scrolling, Escape dismissal and restored focus.
The drawer starts below the 64px mobile header.

Home is a platform-wide introduction with a compact heading, a concise
explanation of the practice loop and one Get started action. Its one distinctive
element is a read-only code sample; no editor. The sample is the code from the
first Python exercise, read from the curriculum, on the code surface with Pip
below it. It has no Run button and no window chrome. On phones it follows Get started, so the action
stays on the first screen. A secondary Continue learning action uses actual saved
work. No assessment instructions or backup details appear on Home. Home, Get started and My learning share three
primary navigation destinations; learning tools sit in a dismissible disclosure.
My learning retains the active language context and a language switch.

Get started first offers Python or SQL, then basics or the real starting check.
After a language is selected, mobile language summaries compact to keep both
starting routes discoverable. My learning contains recommendations, due reviews
and saved progress; empty states explain what will appear after practice.

Focused code/debug exercises pair instructions/support with editor/feedback on
wide screens and stack them on phones. Editor, feedback and trace share an
independent workbench column so long SQL fixtures do not displace results. Prediction and arranged-code tasks use a
centred answer surface. Keep hints, full errors, tracing and reflections reachable
without adding permanent competing panels. The exercise editor is 280px tall
and explicitly expandable to 460px; typing and feedback must not
resize it. Playgrounds retain their comfortable larger editing surface.

## Elevation & Depth

Use warm canvas, white working surfaces, subtle borders and restrained tonal
layering. Existing small popover/dialog shadows are secondary to boundaries and
focus. Avoid decorative elevation on primary learning content.

## Shapes

Controls use 6px corners; working surfaces use 12px corners. Primary controls have
a 48px minimum height. Keep touch and keyboard targets visible and separated.
Use the existing icon family rather than decorative Unicode substitutes.

## Components

Primary buttons are forest with white text, darken on hover and have a contrasting
3px amber focus outline with 4px offset. Secondary buttons use pale selected
surfaces. Selected answers retain text and border cues, including forced colours.
Editors require a language-specific accessible name and the visible keyboard
instructions as their description. Escape then Tab exits indentation mode.

Feedback retains real checks and specific authored explanations. Errors retain
full expandable tracebacks and practical retry guidance. Loading retains Stop;
completion requires the existing explicit save/continue action. Notes deletion
and draft reset offer Undo. Backups remain versioned and owned by one track.
Settings, notes, missions, empty states, fixtures and dialogs use the same roles.

## Do's and Don'ts

- Do use actual progress, drafts and saved-session ownership; keep tracks separate.
- Do preserve Pip's recognisable drawing and the green leaf.
- Do keep the next action clear and help available before an attempt.
- Do check contrast, visible focus, reflow and feedback in rendered states.
- Don't reintroduce prototype selectors, simulated progress or preview-only links.
- Don't turn the leaf into a decorative nature theme or imply connected AI tutoring.
- Don't alter the sandbox, runtime checks or storage schema to achieve a visual effect.
