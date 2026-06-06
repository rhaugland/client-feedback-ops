---
name: isotrp-scorecard
description: Use when the user runs /isotrp-scorecard or asks for a 0-10 quality scorecard / health assessment of the codebase. Manual-only — never auto-invoke.
---

# Codebase Scorecard

Score the codebase 0–10 across quality dimensions. Each dimension gets an evidence-backed rating and a concrete next step. Read-only — this skill never modifies code.

## Trigger

Use when: the user says `/isotrp-scorecard`. This is a **manual-only** skill — never auto-invoke, never run as part of a ship.

**Announce at start:** "Running codebase scorecard."

## Step 0 — Discover Project Config

Per CONVENTIONS.md §1, read `.claude/isotrp.md` if present. Pull `layout` (the project's layers), `constitution_file`, `scorecard_dir`, and `extra_dimensions`. Fall back to `CLAUDE.md`/`CONSTITUTION.md`/`README.md` and the repo itself for anything missing. Default `scorecard_dir` if undiscoverable: `docs/isotrp-scorecards/`.

## Dimensions

Score each 0–10. Every score must cite specific files, patterns, or code as evidence (`file:line`). No hand-waving. The seven core dimensions below are generic and apply to any codebase; add project-specific dimensions per the mechanism that follows.

### 1. Cybersecurity (0–10)
How hardened is the codebase against real-world attacks?
**Examine:** SQL/command injection protection; XSS / output escaping; prompt-injection defenses (system/user separation); auth & authorization coverage on entrypoints; webhook signature / OAuth state validation; cross-tenant/cross-user isolation (every query scoped); secret management (no hardcoded keys, no secret logging); input validation at boundaries; dependency hygiene.
**Guide:** 9–10 OWASP top 10 addressed, defense-in-depth, security tests exist · 7–8 major surfaces covered, minor depth gaps · 5–6 core protections present but gaps · 3–4 significant vulnerabilities · 0–2 wide open.

### 2. Idempotency & Reliability (0–10)
Can operations be safely retried without duplicate side effects, and does the system recover cleanly?
**Examine:** side-effecting methods have idempotency keys or duplicate guards; executors/jobs are retry-safe and check status before acting; upsert vs. blind insert; webhook/replay safety; error handling and recovery on each critical path; no state-corrupting partial failures.
**Guide:** 9–10 all side effects guarded, tested, safe to retry · 7–8 critical paths guarded, some secondary gaps · 5–6 inconsistent · 3–4 most unguarded · 0–2 none.

### 3. Architecture & Code Simplicity (0–10)
Is the codebase as simple as it can be while doing what it does, with clean layer discipline?
**Examine:** layer boundaries respected (interfaces thin, orchestration clear, domain isolated, dependency direction correct); abstraction count (no needless wrappers/indirection); function length and focus; DRY vs. premature abstraction; naming; dead code / stale imports; config complexity; could a new developer grok it in a day?
**Guide:** 9–10 minimal, clear, every file earns its place · 7–8 well-organized with some cruft · 5–6 understandable but unnecessary complexity · 3–4 over-engineered / tangled · 0–2 spaghetti.

### 4. Test Coverage & Quality (0–10)
Do tests meaningfully protect the important behavior?
**Examine:** coverage of critical paths and side effects; presence of integration/end-to-end tests, not just units; idempotency tested explicitly; tests assert behavior not implementation; fixtures/fakes are sane; flaky or skipped tests; do tests actually run green?
**Guide:** 9–10 critical paths + edge cases covered, fast and reliable · 7–8 good coverage, minor gaps · 5–6 happy-path only · 3–4 sparse · 0–2 little or none.

### 5. User Experience (0–10)
Is interacting with the product pleasant, intuitive, and frictionless? (Interpret "user" per the project — end user, operator, or API consumer.)
**Examine:** first-run / onboarding smoothness; error recovery and clarity; response/output conciseness; multi-step flows feel natural, not like a phone tree; feedback during slow operations; respect for the medium's constraints; admin/dashboard clarity; cognitive load (usable without a manual).
**Guide:** 9–10 delightful · 7–8 smooth with minor rough edges · 5–6 functional but occasionally frustrating · 3–4 frequent friction · 0–2 unusable without docs.

### 6. Agent-Readiness / Service-Boundary Cleanliness (0–10) — **conditional**
**Score this only when the project exposes a service/domain layer or has agent/API ambitions.** Check for a `domain_dir` in `.claude/isotrp.md`, or service/agent goals stated in the `constitution_file`/README. If none of those apply (e.g. a CLI tool, a script, a static site with no service boundary), mark this dimension **N/A**, omit it from the table, and **exclude it from the overall total — drop the denominator by one** (`10 × scored-dimension count`). When it does apply, score as below.
Could an AI agent (or external client) call the domain/service layer today and get useful, structured results? Score readiness, not whether a server is deployed — do **not** dock points for the absence of an MCP server.
**Examine:** service returns are structured and JSON-safe (dataclasses/typed dicts, not ORM instances or formatted strings); interface decoupling (domain free of channel/UI assumptions); enums/codes centralized in a types module; operations are self-contained and independently callable; stable, documented signatures; how much logic still bypasses the service layer.
**Guide:** 9–10 drop in a server and it works · 7–8 most services ready, a few need structured-return fixes · 5–6 right architecture but significant bypass paths · 3–4 domain layer exists but logic still in orchestrators · 0–2 no service-boundary separation.

### 7. Constitutional / Spec Compliance (0–10)
Does the codebase respect the hard invariants in the discovered `constitution_file` (the product/architecture north star)?
**Examine:** each invariant the constitution defines, and whether any code path can bypass it; enforcement is tested, not just intended. If there is **no** constitution file, this degrades to a generic spec-adherence / architecture-rule check and should be labeled as such.
**Guide:** 9–10 fully compliant, tested, no bypass · 7–8 compliant in practice, minor enforcement-test gaps · 5–6 mostly compliant, untested edges · 3–4 known violations / easy bypass · 0–2 ignored.

### Project-specific dimensions

Beyond the seven core dimensions, add domain dimensions for this project:
1. Read `extra_dimensions` from `.claude/isotrp.md`. Each entry names a dimension to score.
2. Read the project's `constitution_file` for product values that imply a quality bar worth its own dimension.
3. For each, write a short "What to examine" list and the same 0–10 guide shape, then score it with evidence.

*Illustrative aside (not defaults — do not score these unless the project asks):* a conversational-assistant project once scored "Conversational Quality" and "SMB Marketing Usefulness"; a video-pipeline project scored "Pipeline Reliability," "Brand Integrity," and "Video Output Quality" with a "Photo Matching" sub-dimension. These show the *kind* of domain dimension to add — derive your own from this project's config and constitution.

## Process

### Step 1 — Strategic Sampling
Don't read every file. Discover the layers from `layout` (or infer them) and sample each:
- **Domain / service layer:** read the core files end-to-end.
- **Orchestration:** skim the main coordinators.
- **Interfaces (routes/CLI/webhooks):** scan for auth and validation patterns.
- **Types:** review the enum/types module for coverage.
- **Infrastructure / integrations:** spot-check for security and idempotency patterns.
- **Templates / view layer (if any):** check for output escaping.
- **Tests:** check coverage patterns.
- **Constitution:** read `constitution_file`.

### Step 2 — Score Each Dimension
For each: (1) state the score, (2) list 2–4 specific evidence points with `file:line`, (3) note the single biggest improvement opportunity.

### Step 3 — Output the Scorecard
```
## Scorecard — [project] — [date]

| # | Dimension | Score | Trend | Key Evidence |
|---|-----------|-------|-------|--------------|
| 1 | Cybersecurity                     | X/10 | ↑↓→ | [one-line] |
| 2 | Idempotency & Reliability         | X/10 | ↑↓→ | [one-line] |
| 3 | Architecture & Code Simplicity    | X/10 | ↑↓→ | [one-line] |
| 4 | Test Coverage & Quality           | X/10 | ↑↓→ | [one-line] |
| 5 | User Experience                   | X/10 | ↑↓→ | [one-line] |
| 6 | Agent-Readiness / Service Bound.  | X/10 or N/A | ↑↓→ | [one-line — omit row if N/A] |
| 7 | Constitutional / Spec Compliance  | X/10 | ↑↓→ | [one-line] |
| … | [project-specific dimensions]     | X/10 | ↑↓→ | [one-line] |

**Overall: XX/[10 × scored-dimension count]** (exclude any N/A dimension from both numerator and denominator)

### Top 3 Improvements (Biggest Bang for Buck)
1. [Specific, actionable] → would move [Dimension] from X to Y
2. …
3. …

### Detailed Breakdown
#### 1. Cybersecurity — X/10
**Evidence:**
- [finding with file:line]
**Biggest gap:** [what to fix first]

[Repeat for each dimension]
```

### Step 4 — Trend Tracking
If a prior scorecard exists in the discovered `scorecard_dir`, compare and mark each dimension ↑ / ↓ / →. First run uses → for all (no baseline).

### Step 5 — Save the Scorecard
Save the output to `<scorecard_dir>/YYYY-MM-DD-scorecard.md` for future trend comparison. (This is the one file the skill writes — the scorecard artifact itself; it never modifies source code.)

## Rules

- Be honest. This is a diagnostic tool, not a pat on the back. Inflated scores are useless.
- Every score needs evidence — cite files and patterns, never "looks good."
- Scores are relative to what this project *should* be, not to a random tutorial repo. A 7 means "good for a production system of this kind."
- The trend column only works with prior scorecards; first run uses →.
- Top-3 improvements must be concrete enough to become tasks.
- Read-only: this skill scores code, it does not change it.

## Configure for your project

Layer discovery, `scorecard_dir`, `extra_dimensions`, `constitution_file`, and the severity vocabulary all come from **CONVENTIONS.md** (§1, §2, §5). Add domain dimensions via `extra_dimensions` plus the project's constitution.
