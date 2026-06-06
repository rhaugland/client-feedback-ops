---
name: isotrp-branch-cleanup
description: Use when the developer says "clean up branches", "prune branches", "clean up worktrees", "clear stashes", "tidy the repo", or "what should I do with these untracked files"; when feature/fix/chore branches pile up after shipping; after a round of merges when the branch list is noisy; or when /isotrp-branch-cleanup is invoked.
---

# Branch, Worktree, Stash & Untracked-File Cleanup

Operational housekeeping for any repo using the isotropic skill library. Prune accumulated workspace state — local branches, remote branches, git worktrees, stashes, long-lived untracked files — without losing in-progress work.

This skill lives on **categorization, not automation**. Its value is telling the developer what is safe to remove vs. what deserves a second look — then removing only what they approve.

**Announce at start:** state that this is a survey-first cleanup, that nothing is deleted without approval, and which branches are protected (read from config, below).

---

## Discover protected branches

Read the `protected` set, `default_base`, and branch model the same way `isotrp-git-branching` does (CONVENTIONS.md §1, §3): `.claude/isotrp.md` first, then `CLAUDE.md`/`AGENTS.md`/`README.md`, then infer. Two distinct config values drive this skill:

- **`default_base`** (the *integration base*) — the branch feature work merges into; merge/cherry/log-diff detection measures "merged" against this. Default under the library's promotion model: `dev`.
- **`protected`** (the *never-touch set*) — branches this skill must never delete, local or remote. Default: `[main, staging, dev]`.

These are separate concerns: `default_base` decides whether a branch is *merged* (and therefore safe to delete); `protected` decides whether a branch may be *touched at all*. Everywhere the survey commands below show `dev` as the integration base, substitute the project's actual `default_base`. Under github-flow or trunk the integration base and the protected set usually collapse to just `main` (or trunk).

This skill **follows `/isotrp-git-branching`** — same branch model, same safety contract.

---

## Safety Contract

**This skill does not delete anything without explicit developer approval.**

- Read-only survey runs freely.
- Every deletion (branch, worktree, stash drop, remote branch delete) is **proposed**, then executed only after approval.
- Propose in batches ("run all safe-to-delete"), but honor per-item skips.
- Never touch any protected branch or the current branch.
- Never use `-D`, `--force`, or `stash drop` on anything not shown to the developer first.

The developer is the only source of deletion authority. If unsure something is safe, move it to **Needs review** and stop. The cost of leaving a branch around another day is trivial; the cost of dropping a stash with hours of work is not. Err toward "needs review" whenever the signal is mixed.

---

## The Process

### Step 1: Read-only survey

Run these without asking (all read-only). Examples use `dev` as the integration base — substitute the project's `default_base` (use `protected` only for the never-touch rule, not for merge detection):

```bash
git fetch --prune origin                                   # sync remote state, prune deleted refs
git worktree list                                          # active worktrees
git branch --list 'feature/*' 'fix/*' 'chore/*'            # local work branches
git branch -r | grep -E '(feature|fix|chore)/'             # remote work branches
git branch --merged dev                                    # fully merged into the integration base
git branch --no-merged dev                                 # not yet merged into the integration base
git stash list
git status
git branch --show-current
```

For each non-main worktree:
```bash
git -C <worktree-path> status --porcelain                  # dirty if non-empty
git -C <worktree-path> branch --show-current
```

For each branch under review: `git log -1 --format='%ci %s' <branch>`

For each stash:
```bash
git stash list --format='%gd %ci %s'
git stash show --stat stash@{N}
```

### Step 2: Categorize

#### Local branches
| Bucket | Criteria |
|---|---|
| **Safe to delete** | In `git branch --merged <integration-base>` (merged into the integration base, `default_base`), no worktree references it, not current, not protected |
| **Safe to delete (PR squash-merged)** | Remote branch gone after `git fetch --prune` **and** `git cherry <integration-base> <branch>` shows only `-`/nothing |
| **Needs review** | Has commits not in the integration base (`git log --oneline <integration-base>..<branch>` non-empty) with no obvious PR trail — possibly in-progress or abandoned |
| **Keep (active)** | Referenced by a dirty worktree, OR last commit within ~7 days, OR matches the developer's stated current focus |

#### Remote branches
| Bucket | Criteria |
|---|---|
| **Safe to delete on remote** | Fully merged into `origin/<integration-base>` (the integration base, `default_base`), no open PR, no local worktree |
| **Needs review** | Unmerged commits on remote, or an open PR (`gh pr list --head <branch>` returns a row) |
| **Keep** | Protected branches — never touch |

#### Worktrees
| Bucket | Criteria |
|---|---|
| **Safe to remove** | Clean `git status`, and the branch it holds is "Safe to delete" or already merged |
| **Orphan** | Points at a branch that no longer exists — clean removal is safe |
| **Needs review** | Dirty (uncommitted/untracked) — removing would lose work |
| **Main worktree** | Primary checkout — never remove |

#### Stashes
| Bucket | Criteria |
|---|---|
| **Safe to drop** | Older than ~30 days, or on a branch that no longer exists, **and** the developer confirms after seeing the file list |
| **Needs review** | Newer, or touches files that look like real in-progress work |

A stash can hide hours of work. Never drop one without showing its `stash show --stat` first.

#### Untracked files
Long-lived untracked files signal something miscategorized — it should be committed (durable shared asset), ignored (personal/generated), or deleted (garbage).

```bash
git status --porcelain | awk '/^\?\?/ {print $2}'     # list untracked paths
git check-ignore -v <path>                            # confirm not already ignored
```

| Bucket | Signals |
|---|---|
| **Commit candidate** | Referenced by a skill, runbook, CLAUDE.md, or script other tooling invokes; painful to lose |
| **Gitignore candidate** | Personal scratch, local tooling output, generated artifacts; recurs as a pattern (e.g. virtualenv dirs, build output, editor caches, dated per-feature scratch dirs) |
| **Delete candidate** | One-off experiments, debug logs, accidental captures; referenced nowhere |
| **Needs review** | Genuinely ambiguous — newly created, purpose unclear. Leave untouched |

The default on ambiguity is **Needs review**. Never delete an untracked file without explicit per-path approval — there is no reflog for things never tracked.

Questions that resolve most cases:
1. Is anything in the repo referencing this path? → commit candidate.
2. Will this pattern reappear (same dir, new file each week)? → gitignore candidate.
3. Is it tool output (virtualenv, cache, build dir)? → gitignore candidate (and likely should already be ignored — flag the gap).
4. Does the developer remember creating it and know its purpose? If not → delete candidate, confirm first.

### Step 3: Report

Use exactly this structure:

```
CLEANUP SURVEY

Local branches:
  Safe to delete (merged):           N
  Safe to delete (PR squash-merged): N
  Needs review (unmerged):           N
  Active / recent (keep):            N

Remote branches:
  Safe to delete on origin:          N
  Needs review (open PR / unmerged): N

Worktrees:
  Safe to remove:                    N
  Orphan (branch gone):              N
  Needs review (dirty):              N

Stashes:
  Safe to drop:                      N
  Needs review:                      N

Untracked files:
  Commit candidates:                 N
  Gitignore candidates:              N
  Delete candidates:                 N
  Needs review:                      N

---
Details:
[For each bucket: name, last-commit/mtime date, one-line context]

---
Proposed commands (safe buckets only):
[Exact commands, grouped by category]

Proposed .gitignore additions:
[Patterns to append, each with a one-line comment]

Commit candidates (developer decides branch + timing):
[List — do not auto-stage or auto-commit]

---
Respond with one of:
  - "run all"          execute every proposed deletion + gitignore edit
  - "run branches"     local branch deletions only
  - "run remote"       remote branch deletions only
  - "run worktrees"    worktree removals only
  - "run stashes"      stash drops only (each confirmed individually)
  - "run gitignore"    append proposed .gitignore patterns only
  - "skip <name>"      exclude an item, then run the rest
  - "abort"            do nothing
```

### Step 4: Execute approved items

- Run one command at a time, showing the command and its output.
- Stop at the first failure and report it.
- Stash drops: show `git stash show --stat stash@{N}` once more and wait for a final "yes".
- Worktree removal: re-check `git status` inside the worktree immediately before removing. If dirty, refuse and move to "Needs review" — even if previously approved.
- Never use `-D` or `--force` unless the developer explicitly types "force-delete <name>" or "force-remove <path>".
- `.gitignore` additions: append via Edit/Write (never `>>` that could clobber), group with a one-line comment, then run `git status` to confirm paths dropped from untracked. If a pattern would shadow an already-tracked file, stop and warn.
- Untracked-file deletions: per-path approval ("delete <path>") even within a batch. Use `rm -rf` only after the developer confirms they understand it is unrecoverable; prefer moving to a scratch dir outside the repo when unsure.
- Commit candidates are never auto-committed — list them; the developer owns branch, grouping, and message.

### Step 5: Final state

```
Cleanup complete.
  Branches deleted (local):   [list]
  Branches deleted (remote):  [list]
  Worktrees removed:          [list]
  Stashes dropped:            [list]
  Skipped (needs review):     [list, with why]

  Current branch:             <branch>
  Working tree:               clean | dirty (N modified, M untracked)
  Remaining worktrees:        [list]
```

---

## Command Reference

### Read-only (no approval needed)
Examples use `dev` as the integration base — substitute the project's `default_base` (the never-touch `protected` set is a separate concern, used only by the hard rules below):
```bash
git fetch --prune origin
git worktree list
git branch --list 'feature/*' 'fix/*' 'chore/*'
git branch -r
git branch --merged dev
git branch -r --merged origin/dev
git branch --no-merged dev
git stash list
git stash show --stat stash@{N}
git log --oneline dev..<branch>
git cherry dev <branch>                            # detects squash-merge
git log -1 --format='%ci %s' <branch>
gh pr list --head <branch> --state all
```

### State-changing (explicit approval required for each)
```bash
git branch -d <branch>                            # safe (fails if not merged)
git branch -D <branch>                            # force — only with "force-delete"
git push origin --delete <branch>                 # remote branch
git worktree remove <path>                        # safe (fails if dirty)
git worktree remove --force <path>                # force — only with "force-remove"
git worktree prune                                # prune records for manually-deleted dirs
git stash drop stash@{N}                          # drop one
git stash branch stash-preserve/<name> stash@{N}  # safer if uncertain
# .gitignore: append patterns via Edit/Write, each with a one-line comment
rm -rf <path>                                     # untracked file/dir — per-path approval
```

---

## Hard Rules — Never Do These

- Never delete a protected branch (local or remote).
- Never delete the current branch — switch first (with approval), then delete.
- Never use `git branch -D` without explicit "force-delete" approval.
- Never use `git worktree remove --force` without explicit "force-remove" approval.
- Never drop a stash without showing `stash show --stat` and getting a final "yes".
- Never prune remote branches beyond what `git fetch --prune` does automatically.
- Never rewrite history in the name of "cleanup".
- Never delete an untracked file without explicit per-path approval — unrecoverable, no reflog.
- Never propose a `.gitignore` pattern that shadows an already-tracked file without calling it out.
- Never auto-commit a commit candidate.

If an item is ambiguous, leave it in "Needs review" and explain why. Ambiguity is a signal, not an obstacle to work around.

---

## Common Patterns

- **"Just tell me what's safe"** — Steps 1–3, then stop. No proposed commands, just buckets and counts.
- **"Clean everything merged"** — full flow; propose only "Safe to delete" / "Safe to remove"; leave "Needs review" alone.
- **"Reset to clean for a new project"** — full flow; include "Needs review" in the report but don't propose deleting; for each show last-commit date, subject, and whether a stash/worktree holds work; ask item by item.
- **"Clean up just worktrees"** — survey worktrees only; propose removing clean ones; flag dirty ones; offer to stash-and-remove dirty ones with confirmation.

---

## Related skills

- **Follows:** `isotrp-git-branching` — branch model, promotion chain, safety contract, prohibited behaviors.
- **Complements:** `superpowers:finishing-a-development-branch` — per-branch end-of-work flow; this skill is the periodic batch counterpart.
- **Pairs with:** `superpowers:using-git-worktrees` — worktrees that skill creates are removed by this one.

Reference by name only — do not `@`-load.

---

## Configure for your project

Set `protected` (and `branch_model`/`default_base`) in `.claude/isotrp.md` so the survey knows which branches are off-limits and which base to measure "merged" against (CONVENTIONS.md §3, §5). Missing fields fall back to discovery (§1) and the default protected set `[main, staging, dev]`.
