---
name: isotrp-ship-feature
description: Use when about to commit or open a PR for a completed feature, when the user says "ship it" / "ready to merge", or runs /isotrp-ship-feature — runs the project's configured quality gates before code goes out.
---

# Feature Ship Checklist

Orchestrator pre-commit / pre-PR checklist. It runs a configurable set of quality gates, delegates each deep audit to the matching tightening skill, then summarizes blockers vs. recommendations. It does **not** merge — it stops at an explicit go/no-go and waits for you.

## Trigger

Use when: the user says `/isotrp-ship-feature`, or before creating a commit or PR for a completed feature.

**Announce at start:** "Running ship checklist."

## Git Branch Policy

**This skill follows `/isotrp-git-branching`.** Before shipping, confirm you are on a feature branch (never commit directly to a protected branch), and that the merge target is the configured default base (typically `dev`), not `main`. See CONVENTIONS.md §3 for the branch/release model and the constant safety contract (no state-changing git command without explicit approval; never auto-merge).

## Step 0 — Discover Project Config

Per CONVENTIONS.md §1, read `.claude/isotrp.md` if present. From it pull:
- `gates` — controls the config-listed and optional gates. Three tiers:
  - **Always-on** (run regardless of config): `docs-update`, `architecture`, `spec-alignment`, `tests`.
  - **Config-listed** (the `gates` array; default on): `constitution`, `security`, `idempotency`. Default `gates: [constitution, security, idempotency]`.
  - **Optional** (run only when the project lists them in `gates`): `mcp`, `responder`, `registry`.
- `layout` fields (`interface_dir`, `orchestration_dir`, `domain_dir`, `infra_dir`, `types_dir`, `templates_dir`) — used to classify changes by layer.
- `constitution_file`, `default_base`, `protected`, `test_command`, `regression_map`.

If `.claude/isotrp.md` is absent, fall back to `CLAUDE.md`/`AGENTS.md`/`README.md` and the repo itself. Ask **one** question only if a load-bearing fact can't be discovered, then suggest recording it in `.claude/isotrp.md`.

## Step 1 — Gather Context & Classify Changes

- Determine the merge target branch (default: discovered `default_base`).
- Run `git diff <base>...HEAD` (or `git diff --cached`) to see all changes.
- Identify which files changed and what the feature does.
- Classify each changed file by the discovered layer: interface / orchestration / domain / infrastructure / types / templates / migrations. Layer determines which gates bite hardest (e.g. architecture violations are blockers for domain/orchestration changes, recommendations for interface-only changes).

## Step 2 — Run the Gates

Run only the gates in the project's `gates` list. Each gate below is a short surface checklist; when it touches its area, **delegate the deep audit to the matching tightening skill** rather than re-deriving it here. Report pass/FAIL per gate on the shared severity scale (CONVENTIONS.md §2).

### Gate: docs-update
- [ ] New architectural pattern, service boundary, or layer interaction → the project's architecture doc (`CLAUDE.md` / `AGENTS.md`) is updated in the same commit chain.
- [ ] Product-scope or capability change → the product/spec doc is updated.
- [ ] Any capability registry / catalog the project maintains reflects the new capability with an honest status.
- Rule: every architectural change ships with its doc update — the reader shouldn't have to open the diff to learn what's new.

### Gate: constitution
Surface check against the discovered `constitution_file` invariants.
- [ ] Each hard invariant the change could touch is upheld (data boundaries / scoping, approval-before-side-effect, specialization/scope, tone, privacy).
- **Delegate the full audit to `/isotrp-constitution-tightening`.**
- Constitutional violations are **always hard blockers**. If there is no constitution file, this gate degrades to a generic architecture/dependency review.

### Gate: architecture
- [ ] Business logic lives in the domain layer, not in interfaces, orchestrators, or executors.
- [ ] If an orchestrator gained substantial logic, it's extracted into a domain service (per the project's architecture doc).
- [ ] Dependency direction is correct — no forbidden imports per the project's dependency rules (e.g. domain must not import orchestrators/interfaces; infrastructure must not import domain).
- [ ] Multi-turn / pending state uses the project's single sanctioned mechanism — no parallel one-offs.
- Architecture violations: blocker for domain/orchestration changes; recommendation for interface-only changes.

### Gate: security
Surface check on changed files (SQL/command injection, XSS, prompt injection, secrets, auth/authorization, input validation at boundaries, cross-tenant/cross-user isolation).
- **Delegate the full OWASP + project-specific audit to `/isotrp-cybersecurity-tightening`.**
- Security findings at **CRITICAL or HIGH are always hard blockers.**

### Gate: idempotency
Surface check on side-effecting changes (new writes / external calls have a duplicate guard or idempotency key; retrying a succeeded operation is a no-op; executors check status before acting).
- **Delegate the full audit to `/isotrp-idempotency-tightening`.**
- An external side effect that can fire twice is **CRITICAL — a hard blocker.**

### Gate: spec-alignment (always run when a spec/plan exists)
- [ ] Look for a plan or spec doc for this feature (project plans/specs dir, e.g. `docs/.../plans/` or `docs/.../specs/`, discovered from the repo).
- [ ] If a spec exists: verify every specified requirement is implemented — cross-reference spec items against the diff. Gaps are blockers unless explicitly descoped.
- [ ] If a plan exists: verify every step is completed (no skipped or partial steps).
- [ ] If none exists: skip — not all features need formal specs.

### Gate: mcp (optional — only if listed)
Surface check: service-layer methods return structured, JSON-safe data (dataclasses/typed dicts, never ORM instances or formatted strings); enums/codes live in the types module; no domain coupling to the messaging/interface layer.
- **Delegate the deep audit to `/isotrp-mcp-tightening`.**

### Gate: responder (optional — only if listed)
Surface check on handler/reply-path changes: structured returns carry no ORM instances, raw traces, or vendor names; reply codes are all covered by the rendering layer (no raw-code leak); template-fallback shapes match handler keys; user-facing copy matches the project voice.
- **Delegate the deep audit to `/isotrp-responder-hygiene`.**

### Gate: registry (optional — only if listed)
Run when the change touches a registry / catalog / dispatch table the project maintains (reason templates, ack maps, skill catalog, verb/entity kinds).
- **Delegate the deep audit to `/isotrp-registry-bijection`.** Registry drift that creates a raw-leak or vendor-name path is **CRITICAL.**

### Gate: tests (always run)
- **Delegate test selection and execution to `/isotrp-regression`** — it maps changed files to tests via the discovered `regression_map`, dedupes, and auto-escalates to the full suite when shared infrastructure / types / routers / fixtures change or the matched-file count exceeds the project threshold.
- [ ] All selected tests pass; zero regressions.
- [ ] New capability has unit tests; new integration-level feature has end-to-end coverage.
- [ ] Idempotency is tested explicitly where side effects were added (two identical asks → one effect).

## Step 3 — Output Summary

```
## Ship Checklist — [feature name]

### Results
| Gate              | Status      | Notes |
|-------------------|-------------|-------|
| docs-update       | pass/FAIL   | [details] |
| constitution      | pass/FAIL   | [details] |
| architecture      | pass/FAIL   | [details] |
| security          | pass/FAIL   | [highest severity + count] |
| idempotency       | pass/FAIL   | [details] |
| spec-alignment    | pass/FAIL/skip | [details] |
| mcp (if run)      | pass/FAIL   | [details] |
| responder (if run)| pass/FAIL   | [details] |
| registry (if run) | pass/FAIL   | [details] |
| tests             | pass/FAIL   | [count + escalation decision] |

### Blockers (must fix)
- [exact file:line + specific fix]

### Recommendations (should fix, non-blocking)
- [list]

### Ready to ship: YES / NO
```

Verdict per CONVENTIONS.md §2: any CRITICAL or HIGH → `NO`.

## Step 4 — If Blockers Found

List exact files + lines, propose specific fixes, then re-run only the failed gates. When a CRITICAL/HIGH fix is non-trivial, recommend `/superpowers:brainstorming` to design it rather than patching blindly.

## Step 5 — If Ready

**DO NOT merge automatically.** Present the results and wait for the user to explicitly say "merge" / "commit." Each merge to a protected branch requires fresh approval (CONVENTIONS.md §3). Commit messages follow the existing repo style.

As the final pre-commit step, run **`/isotrp-commit-hygiene`** — the working-tree/secrets/artifacts hygiene pass and clean-reset verify — before the commit is created.

## Step 6 — Post-Ship Retro (Advisory)

After the commit is created, invoke `/isotrp-skill-retro` to check whether recent work suggests skill additions or modifications. Non-blocking — it produces a report without preventing the ship.

## Rules

- Constitutional violations, security CRITICAL/HIGH, and idempotency CRITICAL are **always hard blockers**.
- Only run the gates in the project's `gates` list; delegate each deep audit to its tightening skill.
- New side-effecting code requires a duplicate guard / idempotency key — no exceptions.
- Prefer targeted tests; let `/isotrp-regression` decide escalation.
- Never auto-merge — open/stop and wait for approval.

## Configure for your project

Discovery contract, the `.claude/isotrp.md` template (including `gates`, `layout`, `default_base`, `constitution_file`, `regression_map`), the severity scale, and the branch model all live in **CONVENTIONS.md** (§1, §2, §3, §5). Set `gates` to control which checks run here.
