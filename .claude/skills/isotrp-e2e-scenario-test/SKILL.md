---
name: isotrp-e2e-scenario-test
description: Use when the operator wants to run end-to-end persona scenarios against a running dev/local app — scripted multi-turn flows through a real endpoint that create reviewable state — or to smoke-test conversational/stateful behavior before shipping. Triggers on "run e2e scenarios", "run the persona tests", "smoke test the dev endpoint", "/isotrp-e2e-scenario-test".
---

# End-to-End Scenario Test Runner

Run a batch of scripted **persona** scenarios end to end against a running dev/local endpoint. Each
persona is an isolated test identity that drives a real multi-turn flow and leaves real state behind
for later review. Transport-agnostic: HTTP POST to a dev endpoint is the example, but the same
method works over CLI, WebSocket, or any request/response channel.

**Announce at start:** "Running e2e scenario tests."

This is the **integration-level** complement to `/isotrp-conversation-test` (which writes
unit-level flow tests). Use conversation-test to prove logic in isolation; use this to prove the
whole stack behaves against a live endpoint.

## Discover the project (do this first)

Per CONVENTIONS.md §1:

- **Endpoint** — from `.claude/isotrp.md` `e2e_endpoint` (e.g. a dev/local URL). If absent, ask the
  operator for the dev endpoint and suggest recording it. There may also be a health/landing route
  to probe for readiness.
- **Transport & request shape** — infer from the endpoint and the repo (HTTP JSON POST is typical;
  could be a CLI invocation or a socket message). Confirm the field that carries the test identity
  and the field that carries the turn input.

Do not hardcode paths, ports, or a specific channel.

## Safety rules (non-negotiable)

- **Each persona is an isolated, dedicated test identity** — never reuse or collide with a real
  production identity (real user/account/customer). Reserve a clearly-namespaced test range/prefix
  for personas and use only those.
- **Never delete or overwrite production state.** These runs CREATE fresh state under test
  identities; they do not touch real records.
- **Check the endpoint is reachable first** (a health probe should succeed) before sending turns.
- **State persists** so it can be reviewed after the run — surface where to find it.

## Persona table

Maintain a registry of reserved test identities. *(template — fill in for your project)*

| Persona | Test identity | Purpose |
|---------|---------------|---------|
| <name>  | <reserved id> | <what flow/edge it exercises> |

Reserve a block of spare identities for future personas so additions never collide.

### Example persona *(example — adapt to your domain)*

**Happy Path Hero** — test identity `test-persona-001`
Exercises: clean run through the full primary flow + a first real request afterward.

```
Turn 1: "hi"            → expect: greeting + first prompt
Turn 2: "Sam"           → expect: acknowledges, asks next question
Turn 3: "example.com"   → expect: ack + advances (no premature re-processing)
Turn 4: "<selection>"   → expect: continues to next step (not a dead end)
Turn 5: "looks good"    → expect: completion / ready for requests
Turn 6: "<a real request for this product>"
                        → expect: correct full output using the state built above
```

Verify after the run:
- [ ] State was created under the test identity (and only there)
- [ ] Key fields landed correctly (names/details not mis-parsed)
- [ ] The final request produced the expected output, grounded in earlier turns

## Execution process

### 1. Probe readiness
Hit the health/landing route (or attempt a trivial request) and confirm success before proceeding.
*(example)* `curl -s -o /dev/null -w "%{http_code}" <e2e_endpoint_base>` → expect 2xx.

### 2. Handle pre-existing state
If a persona's test identity already has state, ask the operator whether to **continue** from where
it left off, **reset** it (only via a sanctioned reset path for test identities — never a manual
production delete), or **skip** that persona.

### 3. Run each persona, turn by turn
Send turns sequentially. *(example — HTTP JSON POST; adapt transport)*

```bash
curl -X POST "<e2e_endpoint>" \
  -H "Content-Type: application/json" \
  -d '{"identity": "test-persona-001", "input": "hi"}'
```

After **every** turn, run these per-turn checks:
1. **Matches expected behavior** — response does what the script says it should.
2. **No leak** — response contains no PII, secret, token, or another identity's data. Scan for the
   persona's own identifier and any credential-shaped strings. A leak is **CRITICAL** (see
   CONVENTIONS.md §2).
3. **No dead end** — after a step that should advance, the response actually moves forward (not a
   bare acknowledgment that strands the flow). Flag as a failure.
4. Log any other violation (wrong field parsed, malformed output, over-long where length matters).
5. Adapt the next turn if the flow legitimately diverged (e.g. dynamic options).

### 4. Persist and report
State already persists at the endpoint — record where to review each persona's transcript/state.
Produce a results table:

```
| Persona          | Identity        | Turns | Status | Issues                          |
|------------------|-----------------|-------|--------|---------------------------------|
| Happy Path Hero  | test-persona-001| 6/6   | PASS   | None                            |
| Edge Caser       | test-persona-002| 4/4   | FAIL   | Turn 3: dead-end response       |
```

Verdict per CONVENTIONS.md §2: any CRITICAL/HIGH (e.g. a leak) → FAIL.

## Run modes

- **Single persona:** `/isotrp-e2e-scenario-test <persona name>`
- **All personas:** `/isotrp-e2e-scenario-test` (default)
- **Reset:** `/isotrp-e2e-scenario-test --reset` — reset the test identities first, via the
  project's sanctioned reset path only. Confirm the identities are in an allowed test-reset set
  before resetting; never reset anything outside the reserved test range.

## Adding a persona

1. Reserve the next unused test identity from the spare block; add it to the table.
2. Write the turn script with expected behavior per turn.
3. Add a verification checklist.
4. For external resources (URLs/hosts), prefer **realistic fixtures or mocks** — most CI runs
   offline/sandboxed, so don't add a live-network dependency the suite doesn't already have. ONLY
   if the project's existing tests genuinely make live network calls should you use **real**
   well-known hosts (live sites for happy paths, known-broken endpoints for error paths) rather
   than invented fake hostnames — fake hosts can silently match wildcard mocks and hide bugs;
   real ones fail honestly.

## Configure for your project

Set `e2e_endpoint` in `.claude/isotrp.md` and define the reserved test-identity range plus the
sanctioned reset path. See CONVENTIONS.md §1 (discovery) and §5 (template). For unit-level flow
coverage of the same flows, pair with `/isotrp-conversation-test`.
