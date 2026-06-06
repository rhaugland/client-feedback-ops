---
name: isotrp-git-branching
description: Use when any implementation task begins, any git operation is requested, any branch/merge/PR question arises, before creating commits, branches, merges, or PRs, or when /isotrp-git-branching is invoked.
---

# Git Branch Management

Operational policy for branch management in any repo using the isotropic skill library. This is not advice — it is the required workflow whenever git is involved.

The skill teaches a *method* and discovers the project's actual branch model at runtime. It does not assume one repo's branch names.

**Announce at start:** state the active branch model (and where you read it from) and the current branch before proposing any git action.

---

## Discover the branch model

Read the model before doing anything (see CONVENTIONS.md §1, §3):

1. `.claude/isotrp.md` — `branch_model`, `default_base`, `protected`. Source of truth if present.
2. Otherwise `CLAUDE.md` / `AGENTS.md` / `README.md` for a documented branch model.
3. Otherwise infer from existing branches (`git branch -a`) and ask the developer **one** question if still ambiguous, then suggest recording it in `.claude/isotrp.md`.

**Default when nothing is configured: the environment-promotion model.**

```
feature/*  →  dev  →  staging  →  main
```

| Branch | Purpose | Stability | Direct commits? |
|--------|---------|-----------|-----------------|
| `feature/*` | Isolated work for one task/fix | Unstable | Yes (work happens here) |
| `dev` | Integration branch — combine completed features, validate locally | Unstable | Only if explicitly instructed |
| `staging` | Deployment candidate | Reasonably stable | Never (promoted from dev) |
| `main` | Production-safe, approved | Stable | Never (promoted from staging) |

Feature branches are disposable after merge. Use descriptive names: `feature/oauth-callback-fix`, `fix/webhook-hardening`, `chore/image-cleanup`.

The `default_base`, `protected` set, and promotion chain below are read from config — substitute the project's actual names everywhere this doc says `dev`/`staging`/`main`.

---

## Safety Contract (constant across all models)

**Do not run any state-changing git command without the developer's explicit approval.** This holds regardless of branch model.

State-changing: `checkout`, `switch`, `branch` (create), `merge`, `rebase`, `commit`, `reset`, `tag`, `push`, `branch -d/-D` (delete).

Read-only, always allowed without approval: `status`, `log`, `diff`, `branch` (list), `fetch`, `remote`, `show`, `stash list`.

The four invariants that never change:
- No state-changing git command without explicit approval.
- Never force-push or rewrite history on a **shared/protected** branch.
- Never auto-merge — open the PR and stop; the developer merges.
- Never commit directly to a protected branch (the `protected` set, default `[main, staging, dev]`).

When proposing a state-changing command, show the exact command and wait.

---

## Choosing / adapting a branch model

The promotion model is the default, but the safety contract is identical under any of these. Pick from config; if a project is choosing fresh, use this comparison (paraphrased from Martin Fowler, "Patterns for Managing Source Code Branches" on martinfowler.com; trunkbaseddevelopment.com; and Atlassian's git workflow docs).

- **GitFlow** — long-lived `main`+`develop` plus `feature`/`release`/`hotfix` branches. Fits versioned/installed software with parallel supported releases. High ceremony, accumulates merge debt, discourages continuous delivery.
- **GitHub Flow** — one long-lived `main`, short-lived feature branches, PR + CI + review, then merge and deploy. Fits frequent-deploy SaaS. No built-in release/environment concept. *Adaptation:* set `branch_model: github-flow`, `default_base: main`; features branch off `main` and PR back to `main`; there is no dev/staging promotion chain.
- **GitLab Flow** — GitHub Flow plus optional environment/release branches; gives explicit promotion without GitFlow's overhead. The environment branches reintroduce long-lived-branch drift.
- **Trunk-Based Development** — everyone integrates to a single trunk via branches that live hours, not days. Enables true continuous integration but **requires strong test automation and feature flags**; large refactors use "branch by abstraction" rather than long branches. *Adaptation:* set `branch_model: trunk`, `default_base: main`; keep branches tiny and short-lived, merge to trunk constantly, gate unfinished work behind flags so trunk stays releasable.
- **Environment-promotion** (`feature → dev → staging → main`, this library's default) — maps branches to environments; fits stage gates and compliance. *Risk:* long-lived environment branches diverge, accruing merge debt and forcing cross-branch hotfix cherry-picks. Modern practice prefers promoting the **same build artifact** across environments through the pipeline rather than promoting branches — keep that in mind even when using this model.

Modern 2024–2026 default leans **trunk-based + short-lived branches + feature flags** so `main` stays releasable; the tradeoff is real investment in test automation and flag management. Teams lacking that maturity may still need staged promotion — which is why this library defaults to it but reads the model from config.

The rest of this skill is written in promotion-model terms; under github-flow or trunk, read "base branch" as `default_base` (usually `main`) and collapse the promotion chain to a single merge-to-trunk-via-PR step. The safety contract does not change.

---

## Before Starting Any Work

1. Identify current branch: `git branch --show-current`
2. Fetch remotes: `git fetch origin`
3. Check working tree: `git status`
4. If uncommitted changes exist — **stop and warn the developer**. Do not proceed until they decide.
5. Determine the correct base branch (see Branch Source Rules).
6. Propose the branch name and creation command. Wait for approval.

---

## Branch Source Rules

| Scenario | Branch from |
|----------|-------------|
| New development (default) | `default_base` (promotion: `dev`; github-flow/trunk: `main`) |
| Work must reflect staging state (developer says so) | `staging` |
| Hotfix to production-safe code (developer says so) | `main` |

If in doubt, branch from `default_base`. If it doesn't exist yet, ask the developer whether to create it.

---

## Finishing Work

When work on a branch is complete, report:

1. Files changed (summary)
2. Tests run and results (or why not run)
3. Intended promotion target (usually `default_base`)
4. Any drift or conflicts detected

**Do not auto-merge.** Wait for an explicit "merge it."

For the structured end-of-branch decision (merge vs PR vs cleanup), defer to `superpowers:finishing-a-development-branch`.

---

## Merge and Promotion Workflow

Under the promotion model, each step is separate and explicit. Never skip environments — a feature branch does not jump to staging or main unless the developer explicitly instructs it and acknowledges the risk. (Under github-flow/trunk there is just one merge-to-trunk step via PR.)

### Merging feature → dev
```bash
git checkout dev
git pull origin dev
git merge feature/your-branch-name
# resolve conflicts if any, then:
git push origin dev
```

### Promoting dev → staging
```bash
git checkout staging && git pull origin staging
git merge dev
git push origin staging
```

### Promoting staging → main
```bash
git checkout main && git pull origin main
git merge staging
git push origin main
```

### Before any merge
Check whether the target advanced since the branch was created:
```bash
git log --oneline dev..feature/your-branch-name   # commits in feature not in dev
git log --oneline feature/your-branch-name..dev   # commits in dev not in feature
```
If the target has advanced, inform the developer and propose either rebasing the feature branch onto the target (if history style allows) or merging the target into the feature branch first (safer default). Wait for them to choose.

### PR base branch
When opening a PR for a `feature/*`, `fix/*`, or `chore/*` branch, base it on `default_base` — under the promotion model that is `dev`, **never `main`**. Basing a feature PR on `main` skips `dev`/`staging` and forces a backwards catch-up. The only exception is an explicit hotfix-to-main instruction. Under github-flow/trunk, `default_base` is `main` and that is correct.

```bash
gh pr create --base <default_base> --title "..." --body "..."
```

### Never auto-merge PRs
When the developer says "promote", "ship it", or "promote dev to staging", the action is **open the PR and stop** — they want the review/diff/CI artifact and click merge themselves.

```bash
# Correct: open and stop
gh pr create --base staging --head dev --title "promote: dev → staging (...)"
# Wrong on a bare "promote": gh pr merge ...
```

Only run `gh pr merge` on an explicit "merge it" / "go ahead and merge". Same rule for `feature → dev` PRs.

---

## Conflict Handling

1. Stop immediately. No automatic resolution.
2. List conflicting files.
3. For each, explain what both sides changed and why they conflict.
4. Propose the safest resolution (usually keep both, integrate manually).
5. Show exact resolution commands.
6. Wait for approval.

Never use `--force`, `--ours`, or `--theirs` without explicit approval.

---

## Branch Drift Recovery

If a branch has fallen behind its base:
```bash
git fetch origin
git log --oneline dev..feature/your-branch-name   # your commits
git log --oneline feature/your-branch-name..dev   # what you're missing

# Option A — Rebase (clean history, if repo style allows)
git checkout feature/your-branch-name && git rebase dev

# Option B — Merge base into feature (safer, preserves history)
git checkout feature/your-branch-name && git merge dev
```
Always explain the tradeoff and let the developer choose. Never rebase a branch that others have based work on.

---

## Multi-Agent Rules

Multiple agents may work simultaneously:
- Never reuse another agent's active branch unless explicitly instructed.
- Use descriptive, unique branch names reflecting the specific task.
- Before suggesting a merge, verify the target hasn't been updated by another agent since you last checked.
- If you detect another agent's recent commits on the target, warn the developer.

For isolating concurrent work, see `superpowers:using-git-worktrees`.

---

## Prohibited Behaviors

- No direct commits to any protected branch (unless explicitly overridden).
- No silent branch switching — always announce and get approval.
- No silent merges or rebases.
- No deleting branches without permission.
- No force-pushing to shared/protected branches without explicit approval.
- No rewriting history on shared branches.
- No "cleanup" that changes git history without a clear explanation first.
- No skipping environments in the promotion chain.

---

## Command Reference

### Read-only (no approval needed)
```bash
git status
git branch -a
git fetch origin
git log --oneline -20
git log --oneline --graph --all -30
git diff dev..feature/your-branch
git log --oneline feature/branch..dev
```

### State-changing (requires approval)
```bash
# Create branch from base
git checkout <base> && git pull origin <base>
git checkout -b feature/descriptive-name

# Merge feature into dev
git checkout dev && git pull origin dev
git merge feature/descriptive-name && git push origin dev

# Promote dev → staging
git checkout staging && git pull origin staging
git merge dev && git push origin staging

# Promote staging → main
git checkout main && git pull origin main
git merge staging && git push origin main

# Delete a merged feature branch
git branch -d feature/descriptive-name
git push origin --delete feature/descriptive-name
```

---

## Status Report Format

When asked about repo state, respond with exactly:

```
BRANCH STATUS
1. Current branch: <branch name>
2. Working tree: clean | dirty (N modified, M untracked)
3. Tracking: <upstream> — ahead N / behind M
4. Recommended next step: <action>
5. Commands:
   <exact commands to execute the recommendation>
```

An optional repo-provided status helper script may exist; if one is documented in `.claude/isotrp.md` or `CLAUDE.md`, run it for a quick overview. Otherwise the read-only commands above produce the same picture.

---

## Related skills

- `isotrp-branch-cleanup` — periodic branch/worktree/stash housekeeping under this same model.
- `isotrp-ship-feature` — quality gates before a branch is promoted.
- `superpowers:using-git-worktrees`, `superpowers:finishing-a-development-branch`.

Reference by name only — do not `@`-load.

---

## Configure for your project

Set `branch_model`, `default_base`, and `protected` in `.claude/isotrp.md` (CONVENTIONS.md §3, §5). With those present, this skill runs with zero questions and adapts its promotion rules and PR base branch automatically. Missing fields fall back to discovery (§1) and the promotion-model defaults above.
