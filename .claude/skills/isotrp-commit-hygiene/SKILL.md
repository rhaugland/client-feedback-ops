---
name: isotrp-commit-hygiene
description: Use when about to create a commit and you need a final working-tree hygiene pass — confirming .env and secrets are untracked, no API keys / credentials / tokens are in tracked files, generated artifacts are git-ignored, dev-only keys are clearly labeled, and the project's verification passes from a clean reset; also when /isotrp-commit-hygiene is invoked.
---

# Commit Hygiene Audit

The last gate before code goes into history. Where `/isotrp-ship-feature` audits *code quality* (security, idempotency, architecture, tests), this skill audits the *commit itself*: what's about to be staged, whether any secret or generated artifact is leaking in, and whether the tree verifies from a clean state. It is small, fast, and runs immediately before every commit.

It teaches a *method* and discovers the project's verification command, ignore rules, and secret-scanning approach at runtime — it never hardcodes one repo's build script or paths (see CONVENTIONS.md §1). A checklist that says `npm run verify:phase5` is overfit to one project; this skill discovers the analogous command for the current repo.

## Trigger

Use when: about to create a commit (especially the final commit of a feature), the user says "run a hygiene audit" / "make sure nothing leaks before committing", or `/isotrp-commit-hygiene` is invoked. `/isotrp-ship-feature` calls this skill as its final pre-commit step.

**Announce at start:** "Running commit hygiene audit."

## Git Branch Policy

**This skill follows `/isotrp-git-branching`.** Confirm the active branch model and that you are not committing directly to a protected branch unless that is the repo's actual model. Per CONVENTIONS.md §3, no state-changing git command (`add`, `commit`) runs without explicit operator approval; this skill **prepares and verifies** the commit and **stops at the staged set + proposed message** for approval — it does not silently commit.

## Step 0 — Discover Project Config

Per CONVENTIONS.md §1, read `.claude/isotrp.md` if present. Pull:
- `verify_command` — the clean-state verification to run (Step 5). If absent, fall back to `test_command`, then a CI script in the repo (`package.json` `scripts.verify`/`scripts.test`, a `Makefile` `verify`/`test` target, `tox`, `noxfile`, `.github/workflows/*`), then `lint_command`. **Generalize, don't hardcode** — `npm run verify:phase5` in someone's checklist becomes "the discovered verify command for this repo."
- `ignore_globs` (optional) — extra artifact globs this project expects to be ignored, beyond what `.gitignore` already lists.
- `secret_patterns` (optional) — extra project-specific token shapes to scan for.

If none of these can be discovered, infer the verify command from the repo manifest and ask the operator **one** question only if genuinely ambiguous, then suggest recording it in `.claude/isotrp.md`.

## Step 1 — Working-Tree Review

- `git status --short` — enumerate every staged, unstaged, and untracked path. Nothing should be a surprise.
- `git diff --stat` (and `git diff --cached --stat` if anything is staged) — confirm the change set matches the intended feature/fix and nothing stray rode along.
- For each path, classify: **intended source/docs** (keep), **generated artifact** (should be ignored — Step 3), or **secret/local** (must never be tracked — Step 2).

## Step 2 — Secrets & Env

- **`.env` and variants** (`.env`, `.env.*`, `*.env`) must be **untracked and git-ignored**. If `git ls-files` shows any tracked, that is **CRITICAL** — stop and remove from the index (`git rm --cached`), add to `.gitignore`, and (if it ever held a real secret) flag it for rotation.
- **Scan tracked files** for credentials in the diff and the wider tree: API keys, tokens, private keys, connection strings, passwords. Practical scan: search tracked content for high-signal markers — `-----BEGIN ... PRIVATE KEY-----`, `AKIA`/`ASIA` (AWS), `sk-`/`sk-ant-`/`xox`-prefixed tokens, `Authorization: Bearer`, `password=`/`secret=`/`api_key=` with a literal value, plus any `secret_patterns` from config. A real secret in a tracked file is **CRITICAL**.
- A secret found in **history** (not just the working tree) is still CRITICAL — note that removal needs rotation, not just a new commit.

## Step 3 — Generated Artifacts Are Ignored

- Confirm build output, dependency dirs, caches, and logs that should be ignored **are** ignored and **are not already tracked**: e.g. `node_modules/`, `dist/`, `build/`, `.next/`, `__pycache__/`, `*.pyc`, coverage, `.DS_Store`, plus any `ignore_globs` from config.
- An artifact that is *already tracked* won't be saved by `.gitignore` — flag it (`git rm --cached`) as **MEDIUM** (or HIGH if it is large/binary and will bloat history).
- Distinguish intentionally-committed generated files (e.g. a checked-in lockfile, generated API types the project commits on purpose) from accidental ones — only the accidental ones are findings.

## Step 4 — Dev Keys Labeled Dev-Only

- Any test/dev/fixture credential that legitimately lives in the repo must be **clearly labeled dev-only** and be non-production: an obviously-fake value, a sandbox/test key, named like `dev`/`test`/`example`, and/or commented as such.
- A real-looking or prod-capable key sitting in a "fixture" is a secret leak → escalate to Step 2 (**CRITICAL**). An unlabeled-but-fake key is **LOW** — add the `dev-only` label.

## Step 5 — Verify From a Clean Reset

- **"Clean reset" means a clean *build/dependency/cache* state, never discarding working-tree source.** Clear stale build output and caches and (re)install dependencies from the lockfile so the verify runs from scratch. **Do not** run `git reset --hard`, `git checkout -- .`, or `git clean` against the intended edits — that would destroy the very `app/...`/docs changes you are about to commit, and `reset`/`clean` are approval-gated anyway (CONVENTIONS.md §3).
- If the intent is true from-scratch isolation, preserve the intended changes first (commit them on the feature branch, or `git stash` and restore after) — then verify, then proceed to Step 6. If the tree is dirty with non-source artifacts, say so before running.
- Run the **discovered `verify_command`** (Step 0) and require it to pass. This is the project's equivalent of the operator's `npm run verify:phase5` — discovered, not hardcoded.
- A failing verify is a **hard blocker** — do not proceed to commit.

## Step 6 — Commit Intended Changes (on approval)

- Stage **only** intended source/docs changes — never the artifacts/secrets flagged above.
- Propose a clear commit message in the repo's existing style (imperative subject; body explaining the *why* when non-trivial).
- **Show the operator the exact staged set and the proposed message, and wait for approval** before committing (CONVENTIONS.md §3). On approval, commit. Do **not** push or merge — that is `/isotrp-git-branching`'s job and needs its own approval.

## Output Summary

```
## Commit Hygiene — [branch]

| Check                         | Status    | Notes |
|-------------------------------|-----------|-------|
| working-tree review           | pass/FAIL | [stray paths] |
| .env untracked & ignored      | pass/FAIL | [details] |
| no secrets in tracked files   | pass/FAIL | [highest severity + count] |
| generated artifacts ignored   | pass/FAIL | [tracked artifacts to rm --cached] |
| dev keys labeled dev-only     | pass/FAIL | [details] |
| verify from clean reset       | pass/FAIL | [command run + result] |

### Blockers (must fix before commit)
- [exact path + specific fix]

### Proposed commit
- staged: [file list]
- message: "[subject]"

### Ready to commit: YES / NO  (awaiting approval)
```

Verdict per CONVENTIONS.md §2: any CRITICAL or HIGH → `NO`.

## Rules

- A secret (real key/token/private key/connection string) in a tracked file or in history is **always CRITICAL** — and removal from a tracked-or-historical state means **rotate the secret**, not just delete the line.
- `.env` and local config are **never** committed.
- `.gitignore` does not save an *already-tracked* artifact — those need `git rm --cached`.
- The clean-reset verification command is **discovered**, never hardcoded to one project's script.
- Never auto-commit: present the staged set + message and wait for approval. Never push or merge from here.

## Configure for your project

Discovery contract, the `.claude/isotrp.md` template (`verify_command`, `ignore_globs`, `secret_patterns`, plus the shared `test_command`/`lint_command`), the severity scale, and the branch/safety model all live in **CONVENTIONS.md** (§1, §2, §3, §5). Set `verify_command` so Step 5 runs the right check with zero questions.
