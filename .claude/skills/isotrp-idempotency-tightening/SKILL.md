---
name: isotrp-idempotency-tightening
description: Use when code adds or changes a side effect — external API calls, resource creation, state mutations, background jobs or queue/message consumers, scheduled tasks, multi-turn/agent state, or any agent/MCP tool that mutates the world; or when the operator asks for an idempotency / retry-safety review.
---

# Idempotency Tightening

Review code for idempotency gaps — duplicate side effects, missing guards, unsafe retries, stateful actions that repeat inappropriately. Reports on the shared severity scale and recommends `/superpowers:brainstorming` to design guards for non-trivial CRITICAL/HIGH findings.

This skill teaches a *method* and discovers project specifics at runtime — no assumed stack or layout. See **CONVENTIONS.md §1** for discovery and **§2** for the severity scale.

**Announce at start:** "Running idempotency tightening review."

## Why this matters

At-least-once is the normal failure mode of the real world: clients retry, load balancers re-deliver, queues re-deliver (exactly-once *delivery* is impossible — you achieve exactly-once *effects* with an idempotent consumer), and **AI agents / MCP clients autonomously retry failed or timed-out tool calls**. So every side-effecting operation must be safe to execute twice with the same inputs and produce one effect. A "create reminder" said twice must not make two; a confirmed invite retried must not send two emails; a crashed job that re-runs must not fire its effect again.

The durable principle: **enforce idempotency at the data layer, not with a racy app-level check-then-act.** A `SELECT then INSERT` has a window where two concurrent retries both pass the check. A unique / partial-unique index (or `INSERT ... ON CONFLICT`) makes the database the arbiter; wrap the side effect and the key insert in **one transaction** so a crash can't leave the effect done but the key unrecorded. (See Stripe's idempotency-key pattern and brandur.org/idempotency-keys.)

## Process

### 1. Discover project + gather scope

Discover the stack and layout per CONVENTIONS.md §1 (`.claude/isotrp.md` → `CLAUDE.md` → infer). You need: where domain/business logic lives, where background jobs / queue consumers / schedulers live, where external-API clients live, and how multi-turn or agent state is stored.

If an argument names a file/dir, focus there. Otherwise:

```bash
git diff --cached --name-only
git diff "$(git merge-base HEAD "$BASE")"...HEAD --name-only   # BASE per .claude/isotrp.md, else main/dev
```

No changes → scan all side-effecting code: domain services that create/mutate rows, job executors + queue consumers, schedulers/cron, external-API clients, webhook/event dispatch, and any multi-turn/agent-state handler.

### 2. Classify side effects

For every function/method in scope, classify it. The first four categories require an idempotency strategy; pure reads don't.

| Category | Examples (adapt to your repo) | Requirement |
|----------|-------------------------------|-------------|
| **External API calls** | payment charge, send email/message, calendar invite, third-party write, paid model/inference call | MUST have a guard |
| **Resource creation** | insert a domain row (order, reminder, task, draft), upload an artifact, enqueue a job | MUST have a guard |
| **State mutations** | status transitions, counters, profile/memory writes | SHOULD be guarded (harmful if not naturally idempotent) |
| **Background jobs / queue consumers / scheduled tasks** | job executors, message handlers, cron/scheduled fires | MUST be re-safe (re-delivery / same window must not double-fire) |
| **Multi-turn / agent state** | pending-action / confirmation flows, conversation-turn dispatch | MUST be safe to replay with the same input |
| **Pure reads** | queries, computed views, cache reads | No guard needed |

### 3. Run the checks

#### A. Duplicate-execution guard on durable state
- [ ] The operation checks an "already done" state **before** acting
- [ ] The guard is **durable** (a DB field or DB constraint), not an in-memory flag (which dies with the process and isn't shared across workers)
- [ ] The guard covers the exact operation, not just a broad category

```
# GOOD: durable check before the effect
if record.output_ref:        # already produced
    return existing_result
# BAD: no check — re-runs the effect every retry
do_expensive_side_effect(record)
```

#### B. Idempotency keys + DB-level uniqueness (the core pattern)
- [ ] Each logical side-effecting operation has a **stable idempotency key**: same logical op → same key across retries
- [ ] The key is derived from **normalized** inputs (lowercased text, canonicalized timestamps, sorted map keys) and hashed — so trivial formatting differences don't defeat dedup
- [ ] The key is **scoped** to the right boundary (account/tenant + operation/endpoint + a retention window), not global-forever
- [ ] Uniqueness is enforced at the **DB level** (unique / partial-unique index, or `INSERT ... ON CONFLICT`) — not an app-level `SELECT`-then-`INSERT`
- [ ] The side effect and the key insert happen in **one transaction**
- [ ] On a duplicate, the **stored result** (status + response) is replayed for both prior success **and** prior failure, and the replay is flagged (e.g. `deduplicated: true`)

**Search:** `idempotency_key`, `Idempotency-Key`, `ON CONFLICT`, `unique index`/`partial unique`, `INSERT OR IGNORE`, `upsert`. Red flag: a new `create_*` / `schedule_*` / `send_*` / `charge_*` method with no key parameter and no unique constraint behind it.

*Example (adapt to your repo): a "create reminder" tool derives `key = sha256(tenant_id + normalized_title + normalized_schedule)`, stored in a column with a partial-unique index on `(tenant_id, key)`; a second identical call hits the constraint and returns the existing row with `deduplicated: true`.*

#### C. Background jobs, queue consumers & schedulers
- [ ] Job executors check job status before running; a completed job is not re-executed on retry, and a failed job re-runs without double-firing its effect
- [ ] **Idempotent consumer:** queue/event handlers dedup by **message/event ID** against a `processed_messages` table (since delivery is at-least-once); the dedup window is sized to the **business** need, not the broker default
- [ ] Status transition is committed **atomically with** the effect (do the effect, then mark done in the same transaction) — never "do the work, then update status" as two steps, which leaves a double-fire window on crash
- [ ] Scheduled/cron fires guard on "already fired this window" so a duplicate trigger is a no-op

**Search:** job-status checks in executors, `message_id`/`event_id` dedup, `processed`/`dedup` tables, scheduler/cron handlers. Red flag: an executor that performs the effect *then* updates status; a consumer with no message-ID dedup.

#### D. Cache poisoning / stale-state on failed upstream
- [ ] A failed/empty/error upstream response is **not** cached as if it were a success
- [ ] Caches invalidate on the underlying state change, not on TTL alone
- [ ] A retry after a transient upstream error (`429`/`5xx`/timeout) yields one successful effect — not one cached failure plus one success

**Search:** cache writes inside exception handlers, caching a response before checking `ok`/status, error sentinels stored in cache.

#### E. Multi-turn / agent state replay
- [ ] Replaying the same turn/message (same ID) does not re-execute already-applied actions
- [ ] Resolving a pending/confirmation state is safe if its trigger is re-delivered with the same ID
- [ ] Handlers reading from stored turn/pending payloads are safe to call twice with the same input
- [ ] Dedup of inbound re-delivery happens at the entry/route layer; confirm it actually exists rather than assuming it

**Search:** pending/confirmation-state handlers, per-turn action dispatch, `message_id`/`turn_id` dedup at the entrypoint.

### 4. Severity + verdict

Use the shared scale in **CONVENTIONS.md §2**. Calibration:

- **CRITICAL** — an external side effect with real-world impact can fire twice: duplicate charge, duplicate email/message/invite sent, duplicate paid API call, a job that double-fires its effect.
- **HIGH** — resource-creation duplicates (two rows for one logical op); a new side-effecting method with no idempotency key / no DB-level uniqueness; caching a failed upstream as success.
- **MEDIUM** — a state mutation that can repeat but is functionally harmless (re-writes the same value); a redundant read-only upstream call on re-delivery.
- **LOW** — a pure read repeated unnecessarily (performance, not correctness).

**Verdict:** `FAIL` if any CRITICAL or HIGH exists, else `PASS`.

### 5. Report

```
## Idempotency Tightening Review

**Scope:** [N] files reviewed
**Stack discovered:** [language(s) / framework]
**Side effects found:** external: N, resource: N, state: N, job/consumer: N, multi-turn: N

### Findings
| # | Severity | Category | File:Line | Scenario | Fix |
|---|----------|----------|-----------|----------|-----|

### Summary
- CRITICAL: [N] (external duplicates)
- HIGH: [N] (resource duplicates / missing key / cache poisoning)
- MEDIUM: [N] (harmless repeats)
- LOW: [N] (performance)

### Verdict: PASS / FAIL    [FAIL if any CRITICAL or HIGH]

### Action
[Clean / Hardening noted / Brainstorming recommended]
```

Each finding states file:line, category (A–E), severity, the exact sequence that triggers the duplicate, and a specific fix (idempotency key + DB constraint, durable guard, consumer dedup, transaction boundary).

### 6. Remediation

- **CRITICAL/HIGH:** if the fix is non-trivial (new key derivation, a DB constraint + migration, a consumer-dedup table, a transaction-boundary change), recommend `/superpowers:brainstorming` to design the guard — say: *"Found [N] idempotency gaps; recommending `/superpowers:brainstorming` to design guards."*
- **MEDIUM/LOW:** list as hardening notes; don't block the ship.
- Verify by re-running with idempotency tested explicitly (next section).

## Rules

- Every external API call MUST have an idempotency strategy — no exceptions. "It probably won't happen" is not a strategy.
- AI agents / MCP clients **will** retry — design every side-effecting tool to be safe to call twice, now.
- **DB-level uniqueness beats app-level check-then-act**, always; wrap effect + key insert in one transaction.
- Store and replay the result for both success and failure; flag replays.
- Queues are at-least-once: achieve exactly-once *effects* with an idempotent consumer keyed on message ID; size the dedup window to the business need.
- Don't cache a failed upstream as success — that's always HIGH.
- Test idempotency explicitly: call the operation twice with identical inputs and assert exactly one row / one side effect and a `deduplicated`-style flag on the replay.

## Integration

- **Called by** `/isotrp-ship-feature` (idempotency gate).
- **Complements** `/isotrp-cybersecurity-tightening` and `/isotrp-mcp-tightening` (retry-safety of the agent tool surface).
- **Standalone:** `/isotrp-idempotency-tightening [file-or-dir]`.

## Configure for your project

This skill discovers the domain layer, job/queue/scheduler code, external-API clients, and multi-turn state store at runtime. Record those paths in `.claude/isotrp.md` to skip discovery (see **CONVENTIONS.md §1 and §5**). Any project-specific idempotency invariant (a mandated key shape, a one-active-pending-action rule) belongs in `CLAUDE.md` / `CONSTITUTION.md`, not this shared skill.
