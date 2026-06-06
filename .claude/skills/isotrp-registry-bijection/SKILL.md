---
name: isotrp-registry-bijection
description: Use when a static lookup table claims to describe runtime behavior and one side may have drifted from the other — a code→message map, a set of "high-stakes"/confirmation-required actions, an allowlist of permitted values, a handler/capability/route registry, an enum-set. Symptoms it catches: the runtime emits a value the table lacks (raw leak / unhandled case), or the table lists a value the runtime never produces (dead entry). Recommends an invariant test so the drift can't return silently.
argument-hint: "[registry name to audit, or all]"
---

# Registry Drift Audit

Any **static lookup table / map / enum-set that claims to describe runtime behavior** must stay in
**bijection** with the runtime it describes. Each entry is a claim about what the code does; when the
code drifts and the table doesn't (or vice versa), bugs leak: an unhandled value renders a raw code,
a "high-stakes" action skips its confirmation, an allowlist mismatches what the code actually emits.

This skill audits each static registry against its runtime counterpart **in both directions** and
reports drift. It is **report-only** — no code changes.

**Announce at start:** "Running registry drift audit."

## What counts as a registry

A static, hardcoded collection that encodes a claim about runtime behavior. Example *kinds*
(discover the project's actual ones — names vary):

- A **code → message map** (failure/status code → user-facing copy).
- A **set of "high-stakes" actions** that require confirmation / disambiguation before executing.
- An **allowlist** of permitted values (tokens an output layer may emit, accepted enum values).
- A **handler / capability / route registry** (operation → handler, command → function).
- A **default/fallback table** paired with one of the above.

## Process

### 1. Enumerate the project's static registries

Per CONVENTIONS.md §1, discover them rather than assuming names. Look for module-level constants
that are dicts/sets/frozensets/enums and are referenced from a dispatch, render, or guard path:

```bash
# example — adapt to your repo / language
grep -rn -E '^[A-Z_]+ *[:=] *(\{|frozenset|\[|dict\()' <source_dirs>
grep -rn -E '@(register|route|handler|command)' <source_dirs>   # handler registries
```

If an argument names one registry, focus on it; otherwise audit all discovered ones.

### 2. For each registry, find its runtime counterpart and check BOTH directions

The runtime counterpart is wherever the described values are actually produced or consumed: the
return sites of codes, the set of real handlers, the actual emitted tokens, the live enum members.

- **Runtime → table (leak / unhandled case):** every value the runtime can produce is present in
  (or correctly handled by) the table. A missing one is a leak or crash. Usually **CRITICAL/HIGH**.
- **Table → runtime (dead entry):** every entry in the table is actually produced/used by the
  runtime. An entry nothing ever hits is dead code. Usually **MEDIUM/LOW**.

Per-kind guidance:

- **code → message map:** every code returned anywhere is a key (or routes to a generic default); every key is returned by something.
- **high-stakes / confirmation set:** every genuinely side-effecting or trust-critical action is in the set; nothing benign is. A new mutating action missing here means it executes without its guard — **HIGH**.
- **allowlist:** every value the code emits is allowed; no allowed value is unreachable. A vendor name or unlisted token emitted past an allowlist is often **CRITICAL**.
- **handler/route registry:** every registered entry has a live handler and vice versa; no orphan entries, no shadowed routes.

### 3. Classify severity

Use the shared scale (CONVENTIONS.md §2). Rule of thumb: a **runtime → table** gap that produces a
user-visible leak, a crash, or a skipped safety guard is CRITICAL/HIGH; a **table → runtime** dead
entry is MEDIUM/LOW.

### 4. Report — and recommend an invariant test

This is the durable lesson: when drift is found, the fix is usually **two** changes — (1) reconcile
the table, and (2) **add an invariant test so the drift can't return silently.** The test enumerates
the runtime side and the table side and asserts the bijection, so any future divergence fails CI.

```python
# example — adapt to your repo / test framework
def test_every_runtime_code_has_a_message_entry():
    runtime_codes = collect_codes_emitted_by_handlers()      # discover from source
    handled = set(MESSAGE_MAP) | KNOWN_DEFAULTED_PREFIXES
    assert runtime_codes <= handled, runtime_codes - handled

def test_no_dead_message_entries():
    assert set(MESSAGE_MAP) <= collect_codes_emitted_by_handlers()
```

### 5. Output template

```
## Registry Drift Audit

**Registries audited:** [list]
**Scan window:** [files diffed OR full scan]

### Findings
| # | Severity | Registry | Direction | Evidence (file:line) | Fix |
|---|----------|----------|-----------|----------------------|-----|
(Direction = "runtime has X table lacks" or "table has X runtime never produces")

### Summary
- CRITICAL: [N]   HIGH: [N]   MEDIUM: [N]   LOW: [N]

### Verdict: PASS / FAIL
[FAIL if any CRITICAL or HIGH]

### Suggested invariant tests (if drift found)
[For each CRITICAL/HIGH drift, a test that enumerates both sides and asserts the bijection.]
```

## Rules

- Every static table that shapes runtime behavior is a claim that must be verifiable by a test.
- Always check both directions: runtime-has-X-table-lacks (leak/bug) and table-has-X-runtime-never-produces (dead entry).
- When drift is found, reconcile the table **and** add the invariant test — reconciling alone lets the drift silently return.
- A permanent "pending"/exception entry that bypasses the invariant defeats it — keep such escape hatches empty or tightly time-bound.
- Report-only: never modify registries or runtime. When the fix is non-trivial, recommend `/superpowers:brainstorming`.

## Complements

- `isotrp-responder-hygiene` — structured-data leakage into user-facing output (a sibling leak source).
- `isotrp-idempotency-tightening` — duplicate side effects.
- `isotrp-constitution-tightening` — hard-invariant violations.
- `isotrp-ship-feature` — the pre-commit orchestrator that calls this skill.

This skill's niche: the **static-table-vs-runtime** slice the others don't cover.

## Configure for your project

The set of registries, their runtime counterparts, and the test framework all vary per repo.
Discover them per CONVENTIONS.md §1 (`.claude/isotrp.md` → `CONSTITUTION.md` →
`CLAUDE.md`/`AGENTS.md`/`README.md` → the repo).
