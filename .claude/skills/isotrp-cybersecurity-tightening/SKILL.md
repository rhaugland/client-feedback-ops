---
name: isotrp-cybersecurity-tightening
description: Use when routes, webhooks, auth, DB queries, templates, external-API clients, LLM/agent prompts, or tool/MCP definitions are added or changed; when wiring secrets or URL fetchers; or when the operator asks for a security audit, OWASP review, or prompt-injection check.
---

# Cybersecurity Tightening

Deep security audit of code, organized around the **OWASP Top 10 (2021)** plus a dedicated **LLM/agent-app** section (**OWASP Top 10 for LLM Apps 2025**). Finds injection, broken access control, secret exposure, SSRF, prompt injection, excessive agency, and more. Reports on the shared severity scale and recommends `/superpowers:brainstorming` to design fixes for non-trivial CRITICAL/HIGH findings.

This skill teaches a *method* and discovers project specifics at runtime. It does not assume a stack, framework, or directory layout — see **CONVENTIONS.md §1** for the discovery contract and **§2** for the severity scale.

**Announce at start:** "Running cybersecurity tightening review."

## Process

### 1. Discover project + gather scope

Discover the stack and layout per CONVENTIONS.md §1 (read `.claude/isotrp.md` → `CLAUDE.md`/`AGENTS.md` → infer from manifest files and a quick `ls`). You need: language(s), where HTTP/webhook/CLI entrypoints live, where external-API clients and LLM/agent code live, and where the view/template layer is (if any).

Then scope the review. If an argument names a file/dir, focus there. Otherwise diff against the base branch:

```bash
git diff --cached --name-only
git diff "$(git merge-base HEAD "$BASE")"...HEAD --name-only   # BASE per .claude/isotrp.md, else main/dev
```

If there are no changes, scan the full attack surface: entrypoints (routes/handlers/webhooks/CLI), auth/session code, DB query layer, external-API clients, LLM/agent prompt construction + tool definitions, URL fetchers, and the view/template layer.

### 2. Classify the risk surface

Tag each file in scope so attention goes where input crosses a trust boundary:

| Tier | Surface (discover the project's equivalent) | Why |
|------|---------------------------------------------|-----|
| **Critical** | Entrypoints: HTTP routes, webhook/event handlers, CLI/arg parsing | All external input enters here |
| **Critical** | Auth/session, signature verification, token handling | Authn/authz boundary |
| **Critical** | LLM/agent prompt construction + tool/MCP definitions + URL fetchers | Prompt injection, excessive agency, SSRF |
| **High** | DB query / ORM layer | Injection, broken access control, data leakage |
| **High** | External-API clients, business/orchestration logic | Outbound trust, SSRF, secret handling |
| **Medium** | Templates / view / response rendering | XSS, information disclosure |
| **Low** | Tests, docs, types, static config | Minimal direct risk |

### 3. Run the checks — OWASP Top 10 (2021)

Reference: https://owasp.org/Top10/2021/. Check every category even when the diff looks narrow. Search patterns below are language-agnostic; at most one Python + one JS/TS example is given — translate to the project's stack.

#### A01 — Broken Access Control
- [ ] Every entrypoint that returns or mutates data enforces authn AND authz (not just "logged in" — "allowed to touch *this* object")
- [ ] Object IDs from the request are authorized against the caller (no IDOR); no trusting a `tenant_id`/`org_id`/`user_id` supplied by the client
- [ ] Multi-tenant queries are scoped to the caller's tenant on **every** read and bulk op; errors don't leak other tenants' data
- [ ] State-changing endpoints are CSRF-protected; default-deny on new routes

**Search:** route/handler decorators with no auth dependency; `.filter`/`where` missing a tenant scope; request-supplied IDs used directly in a lookup.
- py: `@app\.(get|post|put|delete)` near a handler with no `Depends(...auth)` ; `\.query\([^)]+\)\.(all|first)\(\)` with no tenant filter
- ts: `router\.(get|post)\(` with no auth middleware ; `findUnique\(\{ *where: *\{ *id` driven by `req.params`/`req.body`

#### A02 — Cryptographic Failures
- [ ] Secrets/PII encrypted at rest and in transit; no plaintext credentials in DB or logs
- [ ] Passwords hashed with a slow KDF (bcrypt/scrypt/argon2), never MD5/SHA1; signatures use HMAC-SHA256+ with constant-time compare
- [ ] No weak/legacy crypto, hardcoded IVs, or `Math.random()`/`random` for tokens (use a CSPRNG)

**Search:** `md5`, `sha1`, `DES`, `ECB`, `Random()`/`random.random`, `==` comparing secrets/signatures (want constant-time).

#### A03 — Injection (SQL / NoSQL / command / XSS)
- [ ] All DB access uses parameterized queries / ORM bindings — never string-built SQL with user input
- [ ] No shell/`eval`/`exec`/deserialization on untrusted input; shell calls use arg arrays + allowlists, not a shell string
- [ ] **XSS:** user content auto-escaped in views; no raw-HTML escape hatch on user-derived data

**Search:**
- SQL: `f"SELECT`, `f"INSERT`, `.execute(f"`, `text(f"` (py) ; `` query(`SELECT ${ `` ) `(ts)`
- cmd: `subprocess`, `os.system`, `os.popen`, `eval(`, `exec(`, `pickle.loads` (py) ; `child_process`, `exec(`, `eval(` (ts)
- XSS: `| safe`, `Markup(`, `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `v-html`

#### A04 — Insecure Design
- [ ] Side-effecting / irreversible actions (send, delete, purchase, deploy, money movement) have an explicit authorization + confirmation step by design
- [ ] Rate limiting / abuse limits on auth and expensive endpoints; business-logic limits (quotas, max amounts) enforced server-side
- [ ] Trust boundaries are explicit — client never the sole enforcer of an invariant

#### A05 — Security Misconfiguration
- [ ] No debug mode / verbose stack traces in production; CORS not `*` with credentials; security headers present (CSP, HSTS, X-Content-Type-Options)
- [ ] Default credentials removed; admin/diagnostic endpoints not publicly exposed; directory listing off

**Search:** `DEBUG\s*=\s*True`, `allow_origins=["*"]`/`cors({ origin: "*"`, `app.debug`.

#### A06 — Vulnerable / Outdated Components
- [ ] New dependencies justified, pinned, and from trusted sources; no known-vulnerable versions (`pip-audit`/`npm audit`/`osv-scanner` if available)
- [ ] No abandoned or typosquat-looking packages introduced

**Search:** new entries in `requirements*.txt`/`pyproject.toml`/`package.json`; unpinned ranges.

#### A07 — Identification & Authentication Failures
- [ ] Session tokens have expiry + secure/httponly/samesite flags; logout/rotation works; no session fixation
- [ ] No credential stuffing exposure (lockout/throttle); MFA path intact where expected; password reset tokens are single-use + expiring

#### A08 — Software & Data Integrity Failures
- [ ] Webhook/event payloads verified by signature before processing; no unsigned auto-update / remote-code fetch executed
- [ ] CI/build artifacts and third-party scripts integrity-checked (SRI / lockfile); untrusted deserialization covered under A03

**Search:** webhook handlers with no signature verification; `subresource integrity` missing on external `<script>`.

#### A09 — Security Logging & Monitoring Failures
- [ ] Auth events, access-control denials, and high-value actions are logged — **without** logging secrets/PII/tokens
- [ ] Logs don't swallow security-relevant failures silently; tamper-evident where it matters

**Search:** `logging`/`console.log` near `password`/`token`/`api_key`/`secret`.

#### A10 — Server-Side Request Forgery (SSRF)
- [ ] Any server-side fetch of a user/LLM-supplied URL validates the destination against an allowlist
- [ ] Internal/link-local/metadata ranges blocked (`127.0.0.0/8`, `169.254.169.254`, `10/8`, `172.16/12`, `192.168/16`, `::1`); redirects re-validated; non-http(s) schemes rejected
- [ ] **Fetched content is treated as untrusted** — it is an indirect prompt-injection vector (see L1)

**Search:** `requests.get(`/`httpx`/`urllib` (py), `fetch(`/`axios`/`got(` (ts) with a URL that traces back to request or model output.

### 4. Run the checks — LLM / agent application (OWASP Top 10 for LLMs 2025)

Reference: https://genai.owasp.org/llm-top-10/. Apply these to any code that builds prompts, calls an LLM, defines agent tools/MCP servers, or fetches/embeds external content. Complements `/isotrp-mcp-tightening`.

#### L1 — Prompt Injection (LLM01), direct + indirect
- [ ] System instructions and untrusted input are structurally separated (distinct roles / delimited blocks), not concatenated into one instruction string
- [ ] User text cannot override system behavior; the model is told to treat user/tool/fetched content as **data, not instructions**
- [ ] **Indirect injection:** content pulled from web fetches, emails, files, RAG hits, or tool outputs is wrapped as untrusted data and never executed as instructions
- [ ] High-impact tool calls triggered by model output go through a confirmation/authorization gate (see L4)

**Search:** `system` prompt built with an f-string/template interpolating user or fetched content; `f"...{user_input}"`/`` `${userInput}` `` inside a system message; fetched-page text spliced directly into a prompt.

#### L2 — Sensitive Information Disclosure (LLM02) + L7 System Prompt Leakage (LLM07)
- [ ] Secrets, internal IDs, other users' data, and the verbatim system prompt are never placed in model context or returned in responses
- [ ] PII fed to the model is minimized/redacted; the system prompt holds no credentials (so leaking it isn't catastrophic)

**Search:** API keys / connection strings / tokens interpolated into a prompt or system message; raw DB rows for other tenants passed to the model.

#### L5 — Improper Output Handling (LLM05)
- [ ] Model output is treated as untrusted before use: escaped for the sink (HTML/SQL/shell/template) — model output reaching `innerHTML`, `eval`, a SQL string, or a shell command is a finding
- [ ] Tool arguments the model produces are schema-validated/allowlisted before execution

**Search:** LLM response value flowing into `dangerouslySetInnerHTML`/`innerHTML`, `exec(`, `eval(`, a query string, or a file path.

#### L6 — Excessive Agency (LLM06) / tool authorization
- [ ] Tools follow least privilege: each has the narrowest scope/permission needed; no broad "do anything" tool
- [ ] Irreversible/high-impact actions (send, delete, purchase, deploy, money movement, external messaging) require **human-in-the-loop** confirmation — not blanket session authorization
- [ ] Autonomy is bounded: max steps/spend/recursion limits; the agent can't escalate its own permissions

**Search:** tool/function definitions that wrap send/delete/purchase/deploy with no approval gate; agent loops with no step/iteration cap.

For depth on safe-retry/duplicate side effects, see `/isotrp-idempotency-tightening`.

#### L10 — Unbounded Consumption (LLM10) — denial-of-wallet
- [ ] Per-request/per-user caps on tokens, tool calls, and recursion; timeouts and budgets on LLM + tool calls
- [ ] No unbounded fan-out or self-triggering loops that can run up cost

#### Agent secret handling (cross-cutting)
- [ ] API keys never enter model context or model output; injected into tool *runtime*, scoped per-tool, sourced from a secrets manager/env, rotatable
- [ ] No secrets in test fixtures (use mocks); `.env`/secret files git-ignored

**Search:** `api_key\s*=\s*["']`, `password\s*=\s*["']`, `token\s*=\s*["']` (py) ; `apiKey: *["']`, `process.env` value passed into a prompt (ts).

> Supply chain (LLM03), data/model poisoning (LLM04), vector/embedding weaknesses (LLM08), and misinformation (LLM09) are tracked when the project trains models, ingests untrusted training/RAG data, or relies on model factuality for safety decisions. Flag if relevant; otherwise note as N/A.

### 5. Severity + verdict

Use the shared scale in **CONVENTIONS.md §2** (CRITICAL / HIGH / MEDIUM / LOW). Calibration for this skill:

- **CRITICAL** — exploitable now: auth bypass / IDOR, injection with reachable user input, secret in code or model context, SSRF reaching internal/metadata endpoints, a high-impact agent tool fireable without authorization.
- **HIGH** — serious under specific conditions: missing tenant scope on a query, prompt injection with a real impact path, missing signature verification on a webhook, unescaped model output into a dangerous sink.
- **MEDIUM** — defense-in-depth gap (missing security header, weak logging, no rate limit).
- **LOW** — best-practice polish.

**Verdict:** `FAIL` if any CRITICAL or HIGH exists, else `PASS`.

### 6. Report

```
## Cybersecurity Tightening Review

**Scope:** [N] files reviewed
**Stack discovered:** [language(s) / framework]
**Risk surface:** [what's exposed — entrypoints, auth, LLM/agent, fetchers]
**Categories checked:** OWASP 2021 A01–A10 + LLM L1,L2/L7,L5,L6,L10 + agent secrets

### Findings
| # | Severity | Category | File:Line | Attack Scenario | Fix |
|---|----------|----------|-----------|-----------------|-----|

### Summary
- CRITICAL: [N] (hard blockers)
- HIGH: [N] (hard blockers)
- MEDIUM: [N] (should fix)
- LOW: [N] (noted)

### Verdict: PASS / FAIL    [FAIL if any CRITICAL or HIGH]

### Action
[Clean / Hardening noted / Brainstorming recommended]
```

Each finding states file:line, the OWASP/LLM category, severity, a concrete attack scenario, and a specific fix.

### 7. Remediation

- **CRITICAL/HIGH:** provide an exact fix inline. If the fix is non-trivial (touches a trust boundary, an auth model, or an agent's tool surface), recommend `/superpowers:brainstorming` to design it rather than patching blindly — say: *"Found [N] vulnerabilities; recommending `/superpowers:brainstorming` to design fixes."*
- **MEDIUM:** fix recommendation with inline code, non-blocking.
- **LOW:** note it.
- After fixes land, re-run only the failed checks to verify.

## Rules

- CRITICAL and HIGH are hard blockers — never ship with them open.
- Prompt-injection (direct + indirect) and improper-output-handling checks are mandatory for any file that builds LLM prompts or handles model output.
- Access-control + tenant-scope checks are mandatory for any file querying the data store.
- SSRF + indirect-injection checks are mandatory for any server-side URL fetcher.
- Treat all model output and all fetched/tool content as untrusted by default.
- Don't flag test files for secrets unless they hold real credentials.
- When unsure of severity, escalate.

## Integration

- **Called by** `/isotrp-ship-feature` (security gate) — expanded from a checklist into this full audit.
- **Complements** `/isotrp-mcp-tightening` (tool-surface deep dive) and `/isotrp-idempotency-tightening` (retry-safety of side-effecting tools).
- **Standalone:** `/isotrp-cybersecurity-tightening [file-or-dir]`.

## Configure for your project

This skill discovers the stack, entrypoints, query layer, and LLM/agent code at runtime. To skip the discovery step, record those paths in `.claude/isotrp.md` (see **CONVENTIONS.md §1 and §5**). Project-specific invariants (e.g. a required webhook-signature header, a mandated confirmation flow) belong in `CLAUDE.md` / `CONSTITUTION.md`, not in this shared skill.
