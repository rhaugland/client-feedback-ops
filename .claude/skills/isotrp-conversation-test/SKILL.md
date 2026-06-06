---
name: isotrp-conversation-test
description: Use when writing or reviewing tests for any multi-turn or stateful flow — chatbots, conversational agents, setup wizards, checkout, onboarding, or any handler that advances through states or performs side effects across turns. Triggers on "write conversation tests", "test this flow", "/isotrp-conversation-test", or when a single-exchange test is being written for a stateful feature.
---

# Multi-Turn / Stateful-Flow Test Writer

Scaffold tests that catch the bugs single-exchange tests miss. Generic to any stateful flow:
conversational agents, wizards, checkout, onboarding, or any handler with cross-turn state.

**Announce at start:** "Writing conversation/flow tests."

## Why this skill exists

Single-exchange tests ("send one input, check one response") miss two recurring bug classes:

1. **Broken transitions.** A step works in isolation but the flow dies after it (state is stored,
   but the *next* prompt is never issued — a dead end).
2. **Duplicate actions.** A side effect fires correctly the first time, then re-fires on every
   later turn (e.g. an external fetch, a charge, a publish, a notification repeating each message).

A test that asserts only the immediate reply sees neither. This skill forces full-flow coverage.

## Before scaffolding: run existing regression tests

Run the regression tests for the files you're about to touch first (follow `/isotrp-regression` —
discover the test command and source→test map). If anything is already failing, fix that regression
before writing new tests.

## Process

### 1. Map the FULL flow

Enumerate every state/step, not just the one you're changing. Examples *(adapt to your domain)*:

- onboarding: greeting → name → consent → details → confirm → complete
- checkout: cart → shipping → payment → review → place order
- wizard: step 1 → step 2 → … → finish

You cannot test transitions you haven't mapped.

### 2. Happy-path test (≥3-5 turns)

Drive the flow end to end. After each turn, assert **both** that state advanced **and** that the
response moves the flow forward. *(example — adapt to your stack/runner)*

```python
async def test_complete_flow():
    """Test the FULL flow, not one step."""
    r1 = await send(session, "hi")
    assert asks_for_name(r1)

    r2 = await send(session, "I'm Sam")
    assert state(session).name == "Sam"
    assert asks_next_question(r2)        # ← the transition we used to miss

    r3 = await send(session, "example.com")
    assert state(session).site == "example.com"
    assert asks_next_question(r3)
    # ... continue through the whole flow to completion
```

### 3. Idempotency test — "does NOT repeat"

For ANY stateful side effect (external fetch, payment, publish, send, generation), add a test that
proves it happens **once** and does not re-trigger on later turns.

```python
async def test_side_effect_does_not_repeat():
    r1 = await send(session, "example.com")
    assert effect_triggered(session)
    await complete_effect(session)          # simulate it finishing

    r2 = await send(session, "next thing")
    assert not effect_triggered(session)     # ← critical assertion
    assert "working on it" not in r2.lower() # no in-progress language

    await send(session, "another thing")
    assert effect_count(session) == 1        # ever only once
```

See `/isotrp-idempotency-tightening` — if the handler under test lacks a real idempotency guard,
fix that before relying on this test.

### 4. Transition tests — no dead ends

After each state change, the system must advance to the next state (or confirm completion), never
strand the user.

```python
async def test_transitions():
    for step_input, expected_next in FLOW_STEPS:
        r = await send(session, step_input)
        assert not is_dead_end(r)            # not a bare "got it" with nothing next
        assert state(session).step == expected_next
```

### 5. Edge cases

- **Repeated input** — same input twice → the action must not duplicate.
- **Out-of-order** — user skips/reorders a step → handle gracefully, don't crash or lose state.
- **Interruption** — user changes topic mid-flow → pending action handled sanely.
- **Garbage/empty input** — no crash, no state loss.

### 6. Deterministic-path assertions (responder hygiene)

When a branch is meant to produce a **specific, short, non-negotiable** output (a verbatim link, a
fixed error instruction, a confirmation line), asserting the reply text isn't enough — an LLM
responder downstream can freestyle. Pin the **minimal data shape** handed to the responder and
**clamp output length** so it can't pad. *(example — adapt to your stack)*

```python
async def test_response_is_deterministic():
    # branch should hand the responder no raw material to dump
    result = await handle(session, message="show me the link")

    assert result.follow_ups and "https://x/y" in result.follow_ups[0]  # URL routed verbatim
    assert "raw_context" not in result.data            # nothing to summarize
    assert "EXACTLY" in result.data["response_instruction"]  # imperative, not "something like"
    assert result.response_config["max_tokens"] <= 100        # clamped so a rogue LLM can't pad
```

Apply whenever the instruction says "exactly/verbatim/one sentence", a URL or structured payload
should not be paraphrased, or a deterministic failure-path instruction exists. Run
`/isotrp-responder-hygiene` on the handler — if it fails, these tests likely need tightening too.

### 7. Test checklist

- [ ] **Happy path:** full flow, 3-5+ turns
- [ ] **Transitions:** each step leads to the next (no dead ends)
- [ ] **Idempotency:** stateful actions happen exactly once
- [ ] **No duplicate triggers:** later turns don't re-fire completed actions
- [ ] **Response quality:** actually read the response text — does it make sense?
- [ ] **State verification:** check state at each step, not just at the end
- [ ] **Edge cases:** repeated input, out-of-order, interruption, garbage

## Output format

Produce a complete test file with: docstrings stating what each test validates; helper functions
for common assertions; comments marking the **critical** assertions (the ones that catch the
historically-missed bugs); grouped happy path → idempotency → transitions → edge cases.

## Rules

- Never write a test that checks only one exchange — minimum 3 turns.
- Always include at least one "does NOT repeat" test for stateful actions.
- Read the actual response text in assertions, not just stored state.
- Mark critical assertions with a comment explaining WHY they matter.
- Test the transition AFTER the feature, not just the feature itself.
- For external resources in tests (URLs/hosts), prefer **realistic fixtures or mocks** — most CI
  runs offline/sandboxed, so don't introduce a live-network dependency the suite doesn't already
  have. ONLY if the project's existing tests genuinely make live network calls should you use
  **real** well-known hosts (live sites for happy paths, known broken/404 endpoints for error
  paths) rather than invented fake hostnames — fake hosts can silently match wildcard mocks and
  hide bugs, whereas real ones fail honestly.

## Configure for your project

Discover the test command and map per CONVENTIONS.md §1 / `/isotrp-regression`. This skill writes
**unit-level** flow tests; its integration-level complement is `/isotrp-e2e-scenario-test`.
