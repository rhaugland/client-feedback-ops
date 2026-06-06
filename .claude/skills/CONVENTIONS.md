# Isotropic Skills — Shared Conventions

This file is the shared backbone for every `isotrp-*` skill. The skills are written to be
**project-agnostic**: they teach a *method* and discover project specifics at runtime instead of
hardcoding one repo's paths, stack, or rules. This file defines the discovery contract, the shared
severity scale, and how to adapt the library to a new project.

Read this once when onboarding to a repo that uses these skills. Each skill links back here rather
than repeating it.

---

## 1. Project configuration discovery

The skills never assume a specific framework, language, or directory layout. When a skill needs to
know "what are this project's rules / paths / commands," it discovers them in this order:

1. **`.claude/isotrp.md`** (optional, preferred) — a short per-project config file. If present, it
   is the source of truth. See the template in §5.
2. **`CONSTITUTION.md`** (or `docs/CONSTITUTION.md`) — the project's product/architecture north
   star and hard invariants. Used by `isotrp-constitution-tightening` and `isotrp-scorecard`.
3. **`CLAUDE.md` / `AGENTS.md` / `README.md`** — architecture rules, dependency rules, test
   commands, branch model.
4. **The repo itself** — infer the stack from manifest files (`package.json`, `pyproject.toml`,
   `go.mod`, `Cargo.toml`, `Gemfile`, etc.), the test runner from config, and the directory layout
   from a quick `ls`/glob.

If a skill needs a fact it cannot discover, it asks the operator **one** question rather than
guessing — then suggests recording the answer in `.claude/isotrp.md` so the next run is automatic.

**Rule:** a skill must not hardcode a path like `app/services/domain/`. It discovers the analogous
layer for the current repo, or reads it from `.claude/isotrp.md`.

---

## 2. Shared severity scale

Every review/tightening skill reports findings on one scale so results are comparable across skills
and projects:

| Severity | Meaning | Ship impact |
|----------|---------|-------------|
| **CRITICAL** | Exploitable now, data loss/breach, irreversible duplicate side effect, hard invariant violated | Hard blocker |
| **HIGH** | Serious risk under specific conditions; structural violation; missing guard on a real side effect | Hard blocker |
| **MEDIUM** | Defense-in-depth gap, drift, tech debt that will bite later | Should fix, non-blocking |
| **LOW** | Best-practice deviation, minor polish | Note |

**Verdict:** a skill returns `FAIL` if any CRITICAL or HIGH finding exists, otherwise `PASS`.

When a CRITICAL/HIGH finding exists and the fix is non-trivial, recommend
`/superpowers:brainstorming` to design the fix rather than patching blindly.

---

## 3. Branch & release model

The git skills default to an **environment-promotion** model but read the actual model from
`.claude/isotrp.md` or `CLAUDE.md`. Default:

```
feature/*  →  dev  →  staging  →  main
```

If a repo uses GitHub-flow (short-lived branches off `main` + CI) or trunk-based development, set
`branch_model` in `.claude/isotrp.md`; the skills adapt their promotion rules and PR base branch
accordingly. The **safety contract is constant regardless of model**:

- No state-changing git command (`commit`, `merge`, `rebase`, `push`, `reset`, branch create/delete)
  without explicit operator approval. Read-only commands run freely.
- Never force-push or rewrite history on shared branches.
- Never auto-merge — open the PR and stop; the operator merges.
- Never commit directly to a protected branch (`main`/`staging`/`dev` or the repo's equivalents).

---

## 4. Skill families

The library groups into several families (see `README.md` for the full map):

- **Bootstrap / onboarding** — `isotrp-project-stack`, `isotrp-brand-setup`, `isotrp-aimon-integration`
- **Workflow** — `isotrp-git-branching`, `isotrp-branch-cleanup`, `isotrp-commit-hygiene`
- **Ship gates ("tightening" suite)** — `isotrp-ship-feature` (orchestrator) calls
  `isotrp-constitution-tightening`, `isotrp-cybersecurity-tightening`,
  `isotrp-idempotency-tightening`, `isotrp-mcp-tightening`, `isotrp-responder-hygiene`,
  `isotrp-registry-bijection`
- **Testing** — `isotrp-regression`, `isotrp-conversation-test`, `isotrp-e2e-scenario-test`
- **Diagnostics & meta** — `isotrp-scorecard`, `isotrp-skill-retro`
- **Design** — `isotrp-mockups-before-code`
- **Content & copy** — `isotrp-anti-ai-slop`

A skill that depends on another references it by name (e.g. "follows `/isotrp-git-branching`"),
never by `@`-path (which would force-load and burn context).

---

## 5. `.claude/isotrp.md` template

Drop this in a repo to make the skills run with zero questions. Every field is optional — skills
fall back to discovery (§1) for anything missing.

```markdown
# Isotropic skills config

## Stack
language: python            # python | typescript | go | ruby | ...
test_command: python -m pytest -q
lint_command: ruff check .
run_command: uvicorn app.main:app --reload
verify_command: make verify         # clean-state verification run by isotrp-commit-hygiene (falls back to test_command). Replaces project-overfit checklists like `npm run verify:phase5`.

## Layout (map the project's layers — used by tightening + scorecard skills)
interface_dir: app/routes/         # HTTP/CLI/webhook entrypoints
orchestration_dir: app/orchestrators/
domain_dir: app/services/domain/    # business logic / agent-callable service layer
infra_dir: app/integrations/        # external API clients, DB
types_dir: app/services/domain/types.py
templates_dir: app/templates/       # user-facing output / view layer (if any)

## Git
branch_model: promotion             # promotion | github-flow | trunk
default_base: dev                   # PR base branch for feature work
protected: [main, staging, dev]

## Quality gates (which tightening checks apply to this repo)
gates: [constitution, security, idempotency]   # always-on regardless: docs-update, architecture, spec-alignment, tests. optional add-ons: mcp, responder, registry
constitution_file: CONSTITUTION.md

## Testing
regression_map: tests/isotrp-regression_map.json   # source-file → test-file map
full_suite_threshold: 25            # auto-escalate to full suite past this many test files
e2e_endpoint: http://localhost:8000/dev/chat       # dev endpoint for scenario tests (if any)

## Commit hygiene (used by isotrp-commit-hygiene)
ignore_globs: []                    # extra artifact globs expected to be git-ignored, beyond .gitignore
secret_patterns: []                 # extra project-specific token shapes to scan tracked files for

## Scorecard
scorecard_dir: docs/isotrp-scorecards/
extra_dimensions: []                # project-specific scoring dimensions beyond the defaults

## Design / mockups (used by isotrp-mockups-before-code)
brand_guide: docs/brand/STYLE.md    # the repo's brand/style guide, if one exists
design_tokens: tailwind.config.js   # or src/styles/tokens.css, a theme file, CSS custom properties
mockups_dir: design/mockups/        # where throwaway HTML mockups live
platform: both                      # mobile | desktop | both
```

---

## 6. Adapting the library to a new project (onboarding checklist)

1. Copy the `isotrp-*` skill directories into the repo's `.claude/skills/` (or your agent's skills
   dir). They work as-is via discovery.
2. Optionally add `.claude/isotrp.md` (§5) so skills skip the discovery questions. On a brand-new
   project, run `/isotrp-project-stack` instead — it picks the canonical stack and writes this file
   for you.
3. If the project has hard product/architecture invariants, write a `CONSTITUTION.md` — that is what
   `isotrp-constitution-tightening` checks against. Without it, that skill degrades to a generic
   architecture/dependency review.
4. If you want targeted regression runs, generate `tests/isotrp-regression_map.json` mapping each
   source file to the tests that cover it.
5. If the product has a visual surface, capture a **brand/style guide** (§7): run
   `/isotrp-brand-setup` with a source (site URL, existing style doc, or logo) — it derives
   `docs/brand/STYLE.md` and points `.claude/isotrp.md` at it so `isotrp-mockups-before-code` builds
   on-brand and `isotrp-anti-ai-slop` enforces the captured voice from the first pass. Optional, and
   skipped for backend/CLI repos with no UI.
6. Run `/isotrp-scorecard` once to get a baseline.

The library is the *floor*, not the ceiling: per-project specifics belong in `CLAUDE.md`,
`CONSTITUTION.md`, and `.claude/isotrp.md` — not baked into the shared skills.

---

## 7. Brand / style guide (optional)

`isotrp-mockups-before-code` builds visual mockups *on-brand* by discovering the repo's design
language. If your product has a UI, give it something to discover — otherwise it proposes a look from
scratch each time. You don't have to; without one the skill still works (it offers directions and you
pick).

**Where it looks** (first hit wins): `.claude/isotrp.md` `brand_guide` / `design_tokens` → a guide doc
(`BRAND.md`, `STYLE.md`, `docs/brand/`, `design-system/`) → tokens in code (Tailwind/theme config, CSS
custom properties, component library) → brand assets and the running product (logo, colors, fonts,
existing pages).

**Make one with `isotrp-brand-setup`** — give it a real source (a live site URL, an existing
style/brand doc, or a logo file) and it extracts the brand, writes `docs/brand/STYLE.md`, and sets
the `brand_guide` pointer below for you. It derives from a source and never invents a brand; if you'd
rather hand-write one, a short `STYLE.md` (or `docs/brand/STYLE.md`) is enough. Useful contents:

```markdown
# <Product> Brand & Style Guide

## Logo & assets        — files + clear-space/usage rules (path to logo, favicon)
## Color                — named tokens with hex (bg, surface, ink, muted, accent, states); light/dark
## Typography           — display + body + mono families, weights, scale; link to where loaded
## Spacing & radius     — base unit, radii, elevation/shadow
## Components           — buttons, inputs, cards, nav: states + do/don't
## Voice & tone         — how copy sounds (e.g. calm, executive, playful)
## Platform             — mobile-first | desktop | both; key breakpoints
```

Then point `brand_guide` / `design_tokens` at it in `.claude/isotrp.md` (§5) so the skill uses it with
zero questions. Keep real tokens in code (CSS variables / theme config) as the source of truth and let
the guide describe them — don't duplicate values that will drift.
