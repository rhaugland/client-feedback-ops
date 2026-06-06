---
name: isotrp-skill-retro
description: Use when /isotrp-ship-feature has just passed, when the user runs /isotrp-skill-retro, or when reviewing whether the isotrp-* skill suite still covers recent work, recurring bug patterns, or repeated corrections. Non-blocking, report-only.
---

# Skill Retro

Post-ship reflection that analyzes recent work and proposes additions or modifications to the `isotrp-*` skill suite. Report-only — it does not write or commit skill files without explicit approval. Non-blocking — it never prevents a ship from completing.

## Trigger

- After `/isotrp-ship-feature` passes (advisory, non-blocking).
- Manually via `/isotrp-skill-retro`.

## Step 0 — Discover Project Config

Per CONVENTIONS.md §1, read `.claude/isotrp.md` and note where this repo keeps its skills (`.claude/skills/` by default). **Discover** whether a project memory directory exists — check, in order, a repo `memory/` dir, `~/.claude/projects/<project>/memory/`, or a `memory_dir` recorded in `.claude/isotrp.md`. Memory is **optional**: if none of these exist, skip the memory pass entirely (git-history analysis still runs) and note the skip in the report. Do not assume any memory path exists.

## Process

### 1. Gather Evidence (Silent — No Questions)

Collect from three sources. Do not ask the user for input at this stage.

#### A. Git History
Determine the analysis window:
- Read the retro tracker for the last retro's commit hash. Look where Step 5 would have written it: a discovered memory dir (e.g. `memory/retro_last_run.md`), else `.claude/isotrp-retro-last-run.md`.
- If found: `git log --oneline <last_hash>..HEAD` (soft cap: 50 commits).
- If not found: `git log --oneline -20`.

For each commit in the window, read the message and (when detail is needed) the diff:
```bash
git log --oneline <range>
git show <hash> --stat
git show <hash> -- '*'   # only when diff detail is needed
```
Classify each commit by **type** (fix / feat / chore / test / docs) and **domain area** (security, idempotency, reliability, UX, onboarding, tone, service-boundary, architecture, testing, infra, other).

#### B. Project Memory / Feedback Files (optional — only if a memory dir was discovered)
If Step 0 found no memory directory, **skip this source** and record "Memory: none discovered (skipped)" in the report; the git-history and coverage-map passes still run. If a memory dir exists, read it. Focus on **feedback** entries (operator corrections, approach guidance) and **project** entries (lessons learned, decisions, incidents). Extract: what was corrected, what patterns were flagged, what rules were established.

#### C. Existing isotrp-* Skills — Coverage Map
**Read every `isotrp-*/SKILL.md` in the skills dir** and build a coverage map of what each checks. Do not rely on memory of the suite — read the files; they may have changed.

Illustrative shape (build the real one by reading the files):

| Skill | What it checks |
|-------|----------------|
| isotrp-cybersecurity-tightening | OWASP top 10, prompt injection, secrets, auth, cross-tenant |
| isotrp-constitution-tightening | Invariants from the constitution file |
| isotrp-idempotency-tightening | Duplicate guards, idempotency keys, retry safety |
| isotrp-mcp-tightening | Structured/JSON-safe returns, no interface coupling, stable enums |
| isotrp-responder-hygiene | No raw leaks/vendor names, reply-code coverage, template shapes |
| isotrp-registry-bijection | Registry/catalog ↔ handler bijection, no drift |
| isotrp-ship-feature | Orchestrating pre-commit/PR gate checklist |
| isotrp-regression | Targeted/full test runner via regression map |
| isotrp-scorecard | 0–10 quality scoring across dimensions |
| isotrp-conversation-test / isotrp-e2e-scenario-test | Multi-turn & end-to-end scenario tests |
| isotrp-git-branching / isotrp-branch-cleanup | Branch model, cleanup |
| isotrp-skill-retro | This skill (self) |

### 2. Run Analysis (4 Passes)

**Pass 1 — Recurring Patterns.** Group commits by the problem they solved. Flag any category of fix appearing 2+ times, the same module recurring in fix commits, or memory feedback that maps to multiple commits. *Output:* recurring patterns with commit evidence.

**Pass 2 — Gap Detection.** For each fix/feat commit ask: "Would an existing `isotrp-*` skill have caught this before it shipped?" Cross-reference its domain area against the coverage map. No skill covers it → coverage gap. A skill covers the area but misses the specific check → modification needed. **Bias toward flagging** — false positives are cheap, false negatives repeat. *Output:* gaps with the exposing commit and the responsible skill (existing or new).

**Pass 3 — Operator-Correction Coverage.** For each feedback memory entry: identify the rule/correction, check whether any existing skill already enforces it, and if not propose adding it to the most relevant skill or creating a new one. *Output:* unenforced feedback with proposed skill changes.

**Pass 4 — Staleness Check.** For each `isotrp-*/SKILL.md`: grep for file-path references and verify each path still exists; grep for function/class/concept names and verify they still exist; flag references to deleted or renamed things. *Output:* stale references with skill file and line.

### 3. Generate Report

Combine all 4 passes; discard findings with no actionable proposal. Rank:
1. **[NEW SKILL]** — recurring pattern with no coverage (highest impact)
2. **[MODIFY]** — gap in an existing skill
3. **[STALE]** — outdated reference (medium)
4. **[DEPRECATE]** — overlapping/redundant skills (note)

```
SKILL RETRO REPORT
Since: <last retro date or "last N commits">
Commits analyzed: N | Memory entries: N | Skills audited: N

PROPOSALS (ranked by impact)

1. [TYPE] isotrp-skill-name
   Evidence: <commit hashes + short descriptions>
   Memory: <relevant memory entry, if any>
   Rationale: <why warranted>
   Proposal: <specific add/modify/create>

NO ACTION NEEDED
- isotrp-skill-name: <brief reason it's current>
```

If nothing actionable:
```
SKILL RETRO REPORT
Since: <window>
Commits analyzed: N | Memory entries: N | Skills audited: N

No proposals. All isotrp-* skills are current and cover recent patterns.
```

### 4. Question (Only If Genuinely Ambiguous)

Ask **one question max**, and only if a pattern cannot be resolved from the evidence. The question must reference specific commits or memory entries and state the two possible interpretations. If there's no ambiguity, skip this step. Most retros produce zero questions.

### 5. Update Last-Run Tracker

After presenting the report, write the tracker to a location that actually exists. **Prefer a discovered memory dir** (e.g. `memory/retro_last_run.md`); if no memory dir exists, fall back to `.claude/isotrp-retro-last-run.md`. State in the report which location was used.
```markdown
---
name: retro-last-run
description: Tracks when isotrp-skill-retro last ran, so subsequent runs analyze only new commits
type: reference
---

Last retro: YYYY-MM-DD
Last commit analyzed: <full hash of HEAD at time of retro>
```
If writing into a memory dir on the first retro, add a pointer to this tracker from the project's memory index.

### 6. Next Steps (Only If a Proposal Is Approved)

- **New skill:** invoke `/superpowers:writing-skills` (or a skill-creator) to draft it. Do not write SKILL.md directly.
- **Modify existing:** describe the specific change, get approval, then edit the SKILL.md.
- **Deprecate/merge:** describe the plan, get approval, then execute.
- All skill-file changes follow the branch policy — see `/isotrp-git-branching` and CONVENTIONS.md §3.

## Rules

- Only propose changes to `isotrp-*` prefixed skills.
- Report-only by default — never write skill files without explicit approval.
- Non-blocking — never prevent a ship from completing.
- Zero questions unless genuinely ambiguous (one max).
- No copy-paste requests — all evidence comes from git, memory, and code.
- Soft cap: 50 commits per retro window.
- Respect the branch policy for any file changes.

## Configure for your project

Config discovery (skills dir, optional memory dir, tracker location) and the branch model for any resulting file changes come from **CONVENTIONS.md** (§1, §3, §5). Memory analysis is optional and discovered — when no memory dir exists the retro runs on git history alone and writes its tracker to `.claude/isotrp-retro-last-run.md`.
