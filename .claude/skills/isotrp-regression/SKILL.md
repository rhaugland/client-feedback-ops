---
name: isotrp-regression
description: Use when the operator asks to run regression tests, run a targeted/changed-files test pass, run the full suite, or verify a change before shipping (including as the test gate inside /isotrp-ship-feature). Triggers on "run regression", "test what I changed", "/isotrp-regression", or "/isotrp-regression full".
---

# Regression Test Runner

Run **targeted** tests (only what your diff touches) or the **full** suite, with automatic
escalation to full when a targeted run can't be trusted. The method is project-agnostic: the test
command, the source→test map, and the escalation threshold are all discovered at runtime.

**Announce at start:** "Running regression tests."

Used as the test gate inside `/isotrp-ship-feature`.

## Discover the project (do this first)

Per CONVENTIONS.md §1, resolve these before running anything:

- **Test command** — from `.claude/isotrp.md` `test_command`. Else infer the runner from the repo
  manifest/config: e.g. `pyproject.toml`/`pytest.ini` → `python -m pytest -q` *(example — adapt to
  your stack)*; `package.json` test script → `npm test` / `vitest run` / `jest`; `go.mod` →
  `go test ./...`; `Cargo.toml` → `cargo test`. If you genuinely cannot tell, ask the operator one
  question and suggest recording it in `.claude/isotrp.md`.
- **Source→test map** — from `.claude/isotrp.md` `regression_map` (a JSON file mapping each source
  file to the test files that cover it). If the key is absent, look for a conventional map file in
  the repo; if none exists, targeted mode falls back to naming-convention derivation before the full
  suite (see Targeted step 3 and Rules) and you should warn.
- **Full-suite threshold** — from `.claude/isotrp.md` `full_suite_threshold`. Default **25**
  deduped test files.

Do not hardcode any path. The map path, runner, and threshold come from config or discovery.

## Modes

### Targeted (default)

1. Find changed files. Prefer the diff against the integration base branch:
   `git diff --name-only <base>...HEAD` (resolve `<base>` from `.claude/isotrp.md` `default_base`,
   else the repo's main/trunk). If there is no branch diff (e.g. you're on the base branch), fall
   back to `git diff --name-only HEAD~1`.
2. For each changed source file, look it up in the discovered source→test map.
3. **If no map is discoverable, derive likely test files by naming convention** before falling back
   to the full suite. For each changed source file, look for sibling/conventional test files that
   exist in the repo:
   - `foo.py` → `test_foo.py`, `tests/test_foo.py`, `foo_test.py`
   - `foo.ts` / `foo.tsx` → `foo.test.ts`, `foo.spec.ts`, `__tests__/foo.test.ts`
   - `Foo.java` → `FooTest.java` (mirrored under `src/test/...`)
   - `foo.go` → `foo_test.go`; `foo.rb` → `foo_spec.rb` / `spec/foo_spec.rb`
   Collect only the candidates that actually exist on disk. If any candidates are found, run those
   (subject to the escalation rules); if none are found for any changed source file, fall back to
   the full suite (see Rules).
4. **Deduplicate** the resulting test-file list — never run the same test twice.
5. **Check the auto-escalation rules below.** If any fires, run the full suite instead.
6. Otherwise run the discovered test command against the deduped test files.
7. Report results, including which source files selected which tests (and whether each came from the
   map or from naming-convention derivation).

### Full

When the operator says `/isotrp-regression full`, or when any escalation rule fires:

1. Run the discovered test command against the whole suite (e.g. point it at the test root /
   no file filter — `python -m pytest -q` *(example)*).
2. Report pass/fail counts and every failure.

## Auto-escalation to the full suite

Run the full suite automatically (no `full` argument needed) when ANY condition holds. These exist
because targeted selection silently under-covers exactly when the blast radius is largest.

1. **High fan-out.** The deduped test-file count exceeds `full_suite_threshold` (default 25). Past
   that point targeted selection saves little — run everything.
2. **Shared-infrastructure files changed.** Files that affect test setup, data access, or
   app-wide behavior — a change here can break anything. Match the project's equivalents of:
   - test bootstrap / shared fixtures (e.g. `conftest.py`, a top-level `tests/setup.*`, global test
     harness)
   - database/ORM setup or the data-model index/barrel
   - dependency manifest **or lockfile** (`requirements.txt`, `pyproject.toml`, `package.json` +
     `package-lock.json`/`yarn.lock`/`pnpm-lock.yaml`, `go.mod`/`go.sum`, `Gemfile.lock`, etc.)
   - **migrations** (any migrations directory)
3. **Unmapped broad-impact files.** A changed source file that is **not in the map** AND falls into
   a broad-impact category for this repo:
   - the **interface/route layer** (HTTP routers, CLI command surface, webhook handlers) — tests
     exercise these indirectly, so a map miss here is a real coverage gap
   - **package indexes / barrels / re-export files** (`__init__.py`, `index.ts`, `mod.rs`, etc.) —
     a broken re-export breaks importers downstream
   - the **app entrypoint** (main/bootstrap/server-setup file)
   (Resolve "interface layer" / "entrypoint" from `.claude/isotrp.md` layout keys or discovery — do
   not assume a fixed path.)
4. **Test-infra/fixtures changed.** Any change to test bootstrap, fixtures, or shared test helpers
   themselves — these can silently break unrelated tests, so run the whole suite.

## Reporting

Always state the verdict and, when escalating, **why**. Examples:

```
Auto-escalating to full suite: 31 test files selected (threshold: 25).
```
```
Auto-escalating to full suite: lockfile + migrations changed (shared infrastructure).
```
```
Auto-escalating to full suite: src/routes/checkout.ts changed but is unmapped (interface layer).
```

For a targeted run that did not escalate, list the selected test files and the source files that
triggered each. Report pass/fail counts and surface every failing test.

## Rules

- Deduplicate the test list; never run a file twice.
- Always report which test files ran and which source changes selected them.
- If a changed source file has **no** mapping and does **not** trigger escalation, warn explicitly
  about the potential coverage gap (and suggest adding it to the map).
- If no files changed, report "no changes detected" and exit.
- If no map is discoverable at all, say so, then **first try deriving test files by naming
  convention** for the changed sources (Targeted step 3). Run those if any exist. Only fall back to
  the full suite when no naming-convention candidates are found for any changed file (or an
  escalation rule fires). Either way, recommend creating a `regression_map` (CONVENTIONS.md §5) so
  future runs can be targeted without guessing.
- A failing run is a ship blocker. For non-trivial failures, hand off to
  `/superpowers:systematic-debugging` rather than patching blindly.

## Configure for your project

Set `test_command`, `regression_map`, `full_suite_threshold`, and `default_base` in
`.claude/isotrp.md`. See CONVENTIONS.md (§1 discovery, §5 template) for the contract and defaults.
