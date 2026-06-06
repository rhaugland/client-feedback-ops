# isotrp-aimon-integration

Integrate **aimon** AI usage monitoring into any Python project that makes AI API calls.
aimon tracks cost, tokens, latency, errors, and business outcomes for every call.

**Use when:** the developer says "add aimon", "track AI costs", "integrate aimon monitoring",
or "set up usage tracking" — or when a project makes AI API calls (Anthropic, OpenAI, etc.)
and has no monitoring in place.

---

## What you need before starting

Ask the developer for these if not already provided:

| What | Where to get it |
|---|---|
| **aimon server URL** | From their aimon admin. Local default: `http://localhost:8742` |
| **App ID** | A slug for this project, e.g. `support-bot`. Admin creates it or you register it in Step 1. |
| **Admin key** | From their aimon admin — needed to register the app |
| **API key** | From their aimon admin — goes in the code for event ingestion |

---

## Step 1 — Register the app

If the app doesn't exist yet, register it. Replace placeholders.

```bash
curl -s -X POST <AIMON_SERVER>/api/apps \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <ADMIN_KEY>" \
  -d '{"id": "<APP_ID>", "name": "<APP_NAME>", "description": "<DESCRIPTION>"}'
```

Expected: `{"ok": true}`. A 422 means it already exists — skip to Step 2.

---

## Step 2 — Install the SDK

```bash
pip install <AIMON_SERVER>/sdk/aimon.tar.gz
```

The SDK is served directly from the aimon server — no PyPI account needed.

Verify: `python3 -c "import aimon; print(aimon.__version__)"`

---

## Step 3 — Add to the project

### 3a. Find the entry point

Locate where the process starts (`main.py`, `app.py`, `server.py`, etc.).
Add these lines **once at startup** — never inside a request handler:

```python
import aimon

aimon.init(
    server="<AIMON_SERVER>",
    app_id="<APP_ID>",
    api_key="<API_KEY>",
    env="production",
)
```

### 3b. Find all AI client construction sites

Search for: `anthropic.Anthropic(`, `AsyncAnthropic(`, `openai.OpenAI(`, `AsyncOpenAI(`

Wrap each with `aimon.wrap()`. The `feature` name should describe what that client does:

```python
# Before
client = anthropic.Anthropic()

# After — drop-in replacement
client = aimon.wrap(anthropic.Anthropic(), feature="chat")
```

Create **one wrapped client per feature area at module level** — never per-request:

```python
chat_client      = aimon.wrap(anthropic.Anthropic(), feature="chat")
summary_client   = aimon.wrap(anthropic.Anthropic(), feature="summarize")
classify_client  = aimon.wrap(anthropic.Anthropic(), feature="classify")
```

### 3c. Add task tracking (recommended)

Wrap units of business work in `aimon.task()` to unlock cost-per-unit ROI analytics:

```python
with aimon.task(feature="ticket-resolution") as task:
    category = classify_client.messages.create(...)
    response  = chat_client.messages.create(...)
    task.complete(
        outcome="accepted",       # accepted | revised | rejected
        value_units=1,            # 1 ticket resolved
        time_saved_minutes=8,
    )
```

---

## Step 4 — Verify

Send a test event without a real API key:

```python
import aimon, time, random

aimon.init(server="<AIMON_SERVER>", app_id="<APP_ID>", api_key="<API_KEY>")

class _Sim:
    class messages:
        @staticmethod
        def create(**kw):
            time.sleep(random.uniform(0.2, 0.5))
            class R:
                model = kw.get("model", "unknown")
                class usage:
                    input_tokens=512; output_tokens=128
                    cache_read_input_tokens=0; cache_creation_input_tokens=0
            return R()

client = aimon.wrap(_Sim(), feature="test")
client.messages.create(model="claude-haiku-4-5", max_tokens=128,
    messages=[{"role": "user", "content": "Hello aimon!"}])
print("✓ Event sent")
```

Confirm it arrived:
```bash
curl <AIMON_SERVER>/api/apps/<APP_ID>/summary?days=1
```

Expected: `total_calls` > 0.

---

## Rules (never break these)

- `aimon.init()` called **once at startup** — never per-request, never in a loop
- Wrapped clients created **once at module level** — never inside a per-request function
- Never store prompt content in tags — only metadata (`user_id`, `feature`, `env`, `version`)
- aimon never raises — all errors silently swallowed, cannot crash your app

---

## Quick reference

```python
import aimon

aimon.init(server="https://aimon.co", app_id="my-app", api_key="key", env="production")

# Wrap AI clients
client = aimon.wrap(anthropic.Anthropic(), feature="chat")

# Track business outcomes
with aimon.task(feature="email-draft") as task:
    result = client.messages.create(...)
    task.complete(outcome="accepted", value_units=1, time_saved_minutes=5)

# Track non-AI metered calls (search, email, SMS, etc.)
@aimon.track(feature="web-search", provider="tavily", cost_per_call=0.005)
def search(query): return tavily_client.search(query)

# Manual recording (raw HTTP callers)
aimon.record(provider="openai", model="text-embedding-3-small",
    feature="search-index", input_tokens=512, cost_usd=0.00001, latency_ms=240)
```

---

## Dashboard

Once events flow, the developer views their app at:
`<AIMON_SERVER>` → All Applications → `<APP_NAME>`

Shows: spend by model, daily cost trend, latency, error rate, cost per unit (ROI).

**Setup wizard** (for new developers): `<AIMON_SERVER>/setup`
