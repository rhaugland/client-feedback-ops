---
name: isotrp-responder-hygiene
description: Use when a code path that produces user-facing output is added or changed — an LLM-composed reply, a template/view rendering, an error or status message, an ack — or when the payload handed to such a path changes shape. Symptoms it catches: raw error/reason codes shown to users, internal identifiers or full ORM rows / DTOs dumped into an LLM's context, third-party vendor names in output, `.value`-on-a-plain-string type bugs, voice/terminology drift, template-fallback shape mismatches.
argument-hint: "[file or directory to focus on]"
---

# Output Hygiene Review

Review every code path that produces **user-facing output** for internal-data leakage and type bugs.
Output here means anything a human end user can see: an LLM-composed reply, a rendered template or
view, an error/status message, an acknowledgement, a notification.

This skill is **report-only** — it never mutates code. It reads the output paths and reports findings
on the shared severity scale (see CONVENTIONS.md §2).

**Announce at start:** "Running output hygiene review."

## The core insight

Two distinct surfaces leak, for opposite reasons:

- **Whatever you put in an LLM's structured context is an implicit invitation to dump it.** The model
  sees every key you hand it and may weave any of it into prose — internal IDs, vendor names, raw
  codes, audit fields. The prompt saying "don't mention X" is *not* a guarantee; if X isn't needed,
  it shouldn't be in the payload at all.
- **Whatever falls through a deterministic template/fallback gets rendered verbatim.** A failure
  branch like `"couldn't {action}: {reason}"` will print the raw internal `reason` token to the user.

So: keep the LLM payload **minimal**, keep the deterministic templates **verbatim and clean**, and
keep the **types correct**.

## Process

### 1. Discover the output layer

Per CONVENTIONS.md §1, find this project's user-facing output paths (don't assume a layout):

- Reply/response composition (LLM "compose" call, or whatever builds the outgoing message).
- Template / view / serializer layer (`templates_dir` if set in `.claude/isotrp.md`).
- Deterministic fallback renderers — the branch that runs when the LLM is unavailable or for
  non-LLM responses (error messages, status lines, acks).
- The type definitions the output paths read through (DTOs, models, enums).

Scope to the diff if there is one; otherwise scan the whole output layer:

```bash
# example — adapt to your repo
git diff --cached --name-only
git diff <base>...HEAD --name-only   # <base> from .claude/isotrp.md or CONVENTIONS.md §3
```

### 2. Map what reaches the user

For each output path, trace from the producing code to the final string the user sees. Note which
fields enter an LLM's context (every key is visible to it) versus which feed a deterministic
template. Anything in either is potentially user-visible.

### 3. Run the hygiene checks

For each output path and each fallback branch:

#### A. Raw codes in failure paths
- [ ] No failure branch interpolates a raw internal code into user text (e.g. `f"couldn't {op}: {reason}"`).
- [ ] Every error/reason code a path can emit routes to friendly copy, a known message-template entry, or a generic default — never rendered verbatim.
- [ ] No stack traces, exception messages, or DB error strings (`UNIQUE constraint failed`, etc.) reach the user.

**Fix direction:** route codes through the project's message table / default; add new codes there first.

#### B. Minimal payload — no full-object dumps into LLM context
- [ ] Each key handed to an LLM is load-bearing for the response. Internal-only IDs, audit blobs, `created_at`, `source`, etc. that the response never uses should be stripped.
- [ ] No full ORM row, serialized DTO (`obj.__dict__`), or large nested object dumped into the LLM payload.

```python
# example — adapt to your repo
# BAD: invites the model to dump the whole object
context = {"item": item_dto.__dict__}
# GOOD: only what the reply actually needs
context = {"title": item_dto.title, "due": item_dto.due_at}
```

#### C. No vendor names in output surfaces
- [ ] No third-party service/vendor brand name appears in any user-facing string (LLM payload, templates, acks, error copy).
- [ ] If responses carry a "which tool/source" token, it stays within an internal allowlist of generic categories — never the raw vendor name.

#### D. Enum-vs-string attribute bugs
- [ ] No `.value` access on a field that is actually a plain `str` (would raise `AttributeError` at runtime). Check each `x.status.value` / `x.mode.value` / `x.kind.value` against the actual type.
- [ ] Conversely, real enum types are accessed correctly. Verify against the type definition, not the variable name.

```python
# example — adapt to your repo
# BAD if DTO field `mode: str`  -> AttributeError at runtime
payload = {"mode": item.mode.value}
# GOOD
payload = {"mode": item.mode}
```

#### E. Terminology / voice drift
- [ ] No internal identifiers (`not_configured`, `unknown_action`, `upstream_error`, …) rendered as user copy.
- [ ] User-facing strings match the project's voice/terminology rules. **Defer the specific rules to the project's `CONSTITUTION.md` / style guide** — this skill flags drift; it does not invent the voice.

#### F. Template-fallback shape alignment
- [ ] Every deterministic fallback branch matches the shape the producer actually returns (keys, types) — no `KeyError`/empty render when the LLM path is skipped.
- [ ] When a payload key is renamed/added, the fallback renderer is updated to match (grep the old key).
- [ ] Paths that normally compose via LLM still have a sane deterministic fallback for when the LLM is unavailable.

### 4. Severity & verdict

Classify each finding on the shared scale (CONVENTIONS.md §2). Guidance:

- **CRITICAL** — raw code or internal identifier in a user-visible path; `.value` on a `str` (runtime crash); vendor name leaking to users.
- **HIGH** — payload/fallback shape mismatch (silent broken render); a real internal-data dump into LLM context.
- **MEDIUM** — non-load-bearing key in the LLM payload; ack/copy mentioning an internal detail; missing test on a new output surface.
- **LOW** — overly conservative fallback; minor voice inconsistency.

**Verdict:** `FAIL` if any CRITICAL or HIGH (CONVENTIONS.md §2). When the fix is non-trivial,
recommend `/superpowers:brainstorming` rather than patching blindly.

### 5. Output template

```
## Output Hygiene Review

**Scope:** [N] output paths + [N] fallback renderers reviewed

### Findings
| # | Severity | Category | File:Line | Leak surface | Fix |
|---|----------|----------|-----------|--------------|-----|

### Summary
- CRITICAL: [N]   HIGH: [N]   MEDIUM: [N]   LOW: [N]

### Verdict: PASS / FAIL
[FAIL if any CRITICAL or HIGH]

### Action
[Clean / Hardening noted / Brainstorming recommended]
```

## Rules

- Deterministic paths must pass the "nothing to dump" test — a payload key that isn't load-bearing for the exact response shouldn't be there.
- "The prompt says not to" is not a fix — an LLM uses whatever structured data it sees.
- A fallback renderer is not a last-resort dump — every branch produces a clean, voice-correct line, never a raw code.
- The project's message/reason table is the single source of truth for failure copy — new codes go there before they go in producers.
- Plain `str` fields don't take `.value` — check the type before adding it.
- When a new output surface ships, add a test pinning its shape (see `isotrp-conversation-test` for the deterministic-path assertion pattern).

## Complements

- `isotrp-registry-bijection` — static-table-vs-runtime drift (a sibling leak source).
- `isotrp-conversation-test` — deterministic-path assertions that pin output shape.
- `isotrp-ship-feature` — the pre-commit orchestrator that calls this skill.

## Configure for your project

Output paths, the style/voice guide, and the message table all vary per repo. Discover them per
CONVENTIONS.md §1 (`.claude/isotrp.md` → `CONSTITUTION.md` → `CLAUDE.md`/`AGENTS.md`/`README.md` →
the repo). Voice rules live in the project's `CONSTITUTION.md` / style guide, not here.
