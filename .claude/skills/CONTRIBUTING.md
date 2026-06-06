# Contributing to the skill library

This repo is the source of truth for the `isotrp-*` skills. Consumers install them by **copying** the
folders into their own `.claude/skills/` and pinning that copy (see the README). So a change here
isn't live for anyone until they pull it, and the only way they know what changed is `CHANGELOG.md`.
Keeping that file honest is the one rule that matters.

## The one rule: update CHANGELOG.md

Change a skill (`isotrp-*/`) or the shared `CONVENTIONS.md`? Add an entry under today's date heading
at the top of `CHANGELOG.md` (create the `## YYYY-MM-DD` heading if today's isn't there yet), in the
right group:

- **Added** for a new skill or capability.
- **Changed** for behavior that could alter results in a repo that already installed the skill.
- **Fixed** for a bug fix.

Write it for the person downstream deciding whether to pull. "Tightened the SSRF check to flag
`localhost` variants" beats "updated cybersecurity skill."

## The hook that enforces it

`.claude/settings.json` wires a `Stop` hook (`.claude/hooks/changelog-guard.sh`). When a Claude Code
session changed skill content but not `CHANGELOG.md`, it blocks the turn from ending and asks for the
entry. You don't have to remember the rule. The hook remembers it for you.

Two things to know:

- **It nudges once per stop, never traps you.** If a change genuinely doesn't affect consumers, add a
  one-line note saying so instead of a real entry. The hook just wants `CHANGELOG.md` touched.
- **Edits made outside Claude Code skip it.** The hook only runs inside a Claude Code session. If you
  hand-edit a skill in another editor, update the changelog yourself. (There's no GitHub Action
  backstop yet. Blocking required checks on a private repo needs a paid org plan.)

The hook lives only in this repo's `.claude/`. It is not one of the `isotrp-*` folders, so it never
gets copied into a consumer repo and never nags downstream.

## No versions, just dates

There are no version numbers or release tags. Consumers pin to a commit SHA (the install records it in
`.claude/skills/.isotrp-version`), and the update path diffs that commit against `main` to show what's
new. So the date heading is the unit of release. Add your entry under today's date and you're done.
Nothing to bump, nothing to tag.

## Style

Human-facing prose (READMEs, skill descriptions, this file) follows `isotrp-anti-ai-slop`. Run its
self-check grep before you ship copy: no em dashes, no banned words, no banned phrases.
