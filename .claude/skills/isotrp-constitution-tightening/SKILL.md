---
name: isotrp-constitution-tightening
description: Use when a change touches side-effecting actions, external/irreversible operations, data access, scopes/permissions, scheduling, or user-facing output — or when the operator runs /isotrp-constitution-tightening.
argument-hint: "[file or directory to focus on]"
---

# Constitution Tightening

Review code against **the project's own** `CONSTITUTION.md` — its product/architecture north star and
hard invariants. The invariants are NOT baked into this skill: they live in the project's constitution
and are read at runtime. This skill is the *method* for enforcing whatever that document says.

Report-only. Suggest fixes via `/superpowers:brainstorming` for CRITICAL/HIGH findings; never patch blindly.

**Announce at start:** "Running constitution tightening review."

## Process

### 1. Locate the constitution

Discover the constitution file per CONVENTIONS.md §1: read `.claude/isotrp.md` `constitution_file`
if set, else default to `CONSTITUTION.md` (also check `docs/CONSTITUTION.md`).

- **If found:** read it fully. Extract every numbered invariant / hard rule, plus the documented
  **Purpose** and **Success Criteria** sections. These are the spec for this review.
- **If absent:** degrade gracefully. Run a generic architecture/dependency + invariant-discovery
  review (use the starter menu in §3 as discovery prompts and read dependency rules from
  `CLAUDE.md`/`AGENTS.md`). Note that no constitution exists and suggest the operator create one
  (CONVENTIONS.md §6). Do not invent invariants the project never declared.

### 2. Gather scope

If an argument was provided, focus on that file/directory. Otherwise diff the working branch against
its base (discover the base per CONVENTIONS.md §1/§3):

```bash
git diff --cached --name-only
git diff <base>...HEAD --name-only
```

If there are no changes, scan the project's documented risk areas — the layers named in
`.claude/isotrp.md` (interface/orchestration/domain/infra), plus any module the constitution
singles out (e.g. the modules that perform the gated actions it names).

### 3. Derive checks per invariant, then audit

For **each** invariant extracted in step 1, do the work — don't rely on a fixed checklist:

1. Restate the invariant in one line.
2. Derive 2–4 concrete checks that would prove the code honors it.
3. Derive search patterns (identifiers, function names, scope strings, model names the invariant
   implies) and grep the scope for them.
4. Read the hits and judge compliance; record violations with file:line.

Then **also** verify the change serves the documented **Purpose / Success Criteria** — a change can
satisfy every line-item invariant yet pull the product off-mission (scope creep, feature drift). Flag
that too.

**Starter menu — common KINDS of invariants** (use as discovery prompts; the *real* list is whatever
the project's constitution declares):

- **Human-approval gates** before irreversible or externally-visible actions (publishing, sending,
  charging, deleting) — confirm no path performs the action without the recorded approval, and that
  approval is scoped to the action, not blanket/session-wide.
- **Data boundaries & tenant isolation** — every query scoped to the owning user/tenant; no models
  or surfaces the constitution says the product must not have.
- **Least-privilege scopes/permissions** — only the scopes the constitution sanctions are requested;
  forbidden scopes never appear.
- **Reliability / idempotency** — side-effecting work has an idempotency strategy; cross-ref
  `isotrp-idempotency-tightening` for depth.
- **Correctness invariants** — timezone handling routed through one module, money/rounding rules,
  units, ordering guarantees.
- **Tone / brand integrity** — only if the project defines a voice or brand; check user-facing output
  against it.
- **Audit / observability** — required audit records written on the paths the constitution names.

Architecture and dependency-direction rules come from `CLAUDE.md`/`AGENTS.md`, not this skill.

### 4. Classify severity

Use the shared scale in CONVENTIONS.md §2 (CRITICAL / HIGH / MEDIUM / LOW). Map by impact:
a violated hard invariant or an irreversible/external action without its required gate is CRITICAL;
a structural violation or a missing required audit/guard is HIGH; drift (off-mission lean, brand/tone
slippage, defense-in-depth gap) is MEDIUM; polish is LOW.

### 5. Report

For each violation: file:line, which invariant (cite its number/name from the project's constitution),
severity, current code/text, and a specific fix.

### 6. Brainstorming for CRITICAL/HIGH

If any CRITICAL/HIGH findings exist: summarize them, say
**"Found [N] constitutional violations. Recommending `/superpowers:brainstorming` to design fixes."**
and hand the violations + proposed direction to that skill. MEDIUM/LOW only: list as notes, don't block.

### 7. Output

```
## Constitution Tightening Review

**Scope:** [N] files reviewed
**Constitution:** [path, or "none found — generic review"]

### Findings
| # | Severity | Invariant | File:Line | Description | Fix |
|---|----------|-----------|-----------|-------------|-----|

### Summary
- CRITICAL: [N]  HIGH: [N]  MEDIUM: [N]  LOW: [N]

### Verdict: PASS / FAIL
[FAIL if any CRITICAL or HIGH — per CONVENTIONS.md §2]

### Action
[Clean / Drift noted / Brainstorming recommended]
```

## Rules

- The project's constitution is the source of truth — this skill enforces *its* invariants, not a
  hardcoded list. When the constitution and a change conflict, the invariant wins; changing an
  invariant requires amending the constitution first.
- Always check the documented Purpose/Success Criteria, not just the line-item invariants.
- No constitution → generic architecture/invariant-discovery review + suggest creating one.
- Report-only. Recommend `/superpowers:brainstorming` for CRITICAL/HIGH; don't patch blindly.
- Complements `isotrp-idempotency-tightening`, `isotrp-mcp-tightening`,
  `isotrp-cybersecurity-tightening`; orchestrated by `isotrp-ship-feature`.

## Configure for your project

Discovery, severity scale, and the `.claude/isotrp.md` template live in CONVENTIONS.md. Set
`constitution_file` there if your constitution lives somewhere non-default. Without a `CONSTITUTION.md`
this skill degrades to a generic review — see CONVENTIONS.md §6 to add one.
