---
name: isotrp-mcp-tightening
description: Use when the domain/service layer is modified, when business logic is added to orchestrators or interface handlers, or when the operator runs /isotrp-mcp-tightening.
argument-hint: "[file or directory to focus on]"
---

# MCP Tightening

Review the domain/service layer for **agent-readiness** (a.k.a. MCP-readiness): are the project's
service operations cleanly callable by an external or agent caller, independent of any delivery
framework? A domain layer that obeys the dependency rule and returns structured, stable contracts is
already most of the way to exposable — wrapping it as a self-describing tool then becomes a thin adapter.

Report-only. Suggest fixes via `/superpowers:brainstorming` for CRITICAL/HIGH; never patch blindly.

**Announce at start:** "Running MCP tightening review."

## Why this matters (background)

The **dependency rule**: source dependencies point only inward — the domain core names nothing in
outer (delivery/transport/framework) layers. Clean Architecture (Robert C. Martin), Hexagonal /
Ports & Adapters (Alistair Cockburn), and Onion / "explicit architecture" (Herberto Graça) are the
same idea: a testable core insulated from the delivery mechanism.

A **cleanly-callable service method** returns structured, serializable data (DTOs — not framework or
view types), has no presentation coupling (no HTTP objects, response wrappers, or rendered strings),
exposes a stable typed contract that evolves compatibly, and is self-contained (one method = one
complete operation, no hidden ordering/state requirements).

The **MCP tool model** (modelcontextprotocol.io spec, 2025-06-18) extends this: tools are
self-describing (name, description, `inputSchema`/`outputSchema` as JSON Schema), return structured
JSON validated against the output schema, carry behavior annotations (read-only / destructive /
idempotent / open-world) so callers can reason about side effects, and require input validation,
access control, and human-in-the-loop denial of risky actions. The closer the domain layer sits to
the dependency rule with structured DTOs and stable contracts, the thinner that exposing adapter gets.

## Process

### 1. Discover the layers

Per CONVENTIONS.md §1/§5: read `.claude/isotrp.md` for `domain_dir`, `orchestration_dir`,
`interface_dir`, `infra_dir`, `types_dir`. If absent, infer the analogous layers from the repo
(`CLAUDE.md`/`AGENTS.md` dependency rules + directory layout). Never assume a fixed path.

### 2. Gather scope

Argument focuses the review. Otherwise diff against the base (CONVENTIONS.md §1/§3):

```bash
git diff --cached --name-only
git diff <base>...HEAD --name-only
```

No changes → scan the full domain layer.

### 3. Classify changes by layer

- **Interface** (routes/handlers/CLI) — agent-neutral unless business logic leaked in.
- **Orchestration** — check for logic that belongs in the domain (see §6).
- **Domain / service** — the primary review target.
- **Infrastructure** (clients, DB) — should only be called *by* domain, never the reverse.
- **Types** — check new enums/codes for stability.

### 4. Litmus test — for every domain method (added/modified/existing in scope)

1. **Structured returns?** Returns a DTO / dataclass / typed dict / primitive — never an ORM model,
   raw DB handle/session, or a framework view type.
2. **JSON-safe?** Fully serializable — no circular references, no live ORM instances, no lazy proxies.
3. **No presentation/transport coupling?** No HTTP/response objects, no rendered or channel-formatted
   strings, no assumption of conversational/session state in the return.
4. **Stable typed contract?** Status values, codes, and signals live in the shared types module — no
   ad-hoc string literals — and the contract is shaped to evolve compatibly.
5. **Self-contained?** One method = one complete operation, callable by any caller (HTTP, agent/MCP,
   job, CLI) with no hidden ordering or out-of-band setup.
6. **Idempotent side effects?** Side-effecting methods take an idempotency key or guard against
   duplicates — cross-ref `isotrp-idempotency-tightening` for the deep pass.

### 5. Dependency-rule checks

- Domain names nothing in orchestration/interface/transport layers and creates no cycles.
- Infrastructure does not import domain services.
- Adapters do not import domain business logic.

### 6. Orchestrator-bloat check

In orchestration code, business decisions (branching on domain state) and any non-trivial logic block
belong in a domain service, not the orchestrator. Flag logic that should be extracted down a layer.

### 7. Classify & report

Use the shared severity scale (CONVENTIONS.md §2): a leaked ORM/view type or transport coupling that
blocks clean exposure is CRITICAL/HIGH; ad-hoc strings that should be enums, missing idempotency on a
side effect, or orchestrator bloat are HIGH/MEDIUM; minor contract polish is LOW. For each finding:
file:line, rule violated, severity, fix.

### 8. Service-impact note

Always produce a one-line **service-impact** note summarizing the change's effect on agent-readiness,
e.g.:
- "New `Foo.compose()` returns a `Draft` DTO — directly exposable as a self-describing tool."
- "Extracts logic from the orchestrator into a domain service — removes transport coupling, enables
  agent callers."
- "No domain-layer impact — interface-only change (response formatting)."

### 9. Brainstorming for CRITICAL/HIGH

If CRITICAL/HIGH findings exist: summarize, say
**"Found [N] agent-readiness violations. Recommending `/superpowers:brainstorming` to design fixes."**
and hand off the refactoring direction. MEDIUM/LOW only: list as tech-debt notes; don't block.

### 10. Output

```
## MCP Tightening Review

**Files reviewed:** [N]
**Layer breakdown:** [interface: N, orchestration: N, domain: N, infra: N, types: N]

### Findings
| # | Severity | Rule | File:Line | Description | Fix |
|---|----------|------|-----------|-------------|-----|

### Service-impact note
[one line]

### Verdict: PASS / FAIL
[FAIL if any CRITICAL or HIGH — per CONVENTIONS.md §2]

### Action
[Clean / Tech debt noted / Brainstorming recommended]
```

## Rules

- Be strict on domain return types (leaked ORM/view types are the most common violation) and on new
  string literals that should be typed enums/codes.
- Be lenient on interface-only changes — they don't affect agent-readiness.
- Always emit the service-impact note, even when the change is neutral.
- Report-only. Recommend `/superpowers:brainstorming` for CRITICAL/HIGH; don't patch blindly.
- Complements `isotrp-idempotency-tightening`; orchestrated by `isotrp-ship-feature`.

## Configure for your project

Layer paths, discovery order, and the severity scale live in CONVENTIONS.md (§1, §2, §5). Set
`domain_dir`/`types_dir` etc. in `.claude/isotrp.md` so this skill runs without questions.
