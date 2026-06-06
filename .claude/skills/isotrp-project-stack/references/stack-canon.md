# Isotropic stack canon

The default tech stack picks for a new Isotropic project, by track. This file is **data** —
`isotrp-project-stack`'s `SKILL.md` reads it. Bump it freely (new framework version, a swapped
default); the method does not change when the canon does.

_Last updated: 2026-06-03._

## Routing: archetype → track

| Archetype | Default track | Notes |
|---|---|---|
| Web app / SaaS | TypeScript | Frontend + API + DB; the `two-cents` shape. |
| API / backend service | TypeScript *(fork)* | Default TypeScript; use Python when the workload is data/ML-heavy or must ship as a single Python process. |
| Data / AI / research | Python | Scraping, LLM pipelines, audits, analysis. |
| Agent / MCP / automation | TypeScript *(fork)* | Track follows the integration target; Python when the surrounding tooling is Python. |

A *fork* archetype is decided by the project's stated drivers, not assumed. When unclear, ask one
question (see SKILL.md).

## The canon, by track

Each cell is **default** — _sanctioned alternative_ — one-line why.

| Category | TypeScript track | Python track |
|---|---|---|
| Language | **TypeScript 5** | **Python 3.12+** |
| Package mgr / mono | **pnpm + turbo** — _npm/yarn_ — fast, workspace-native, matches `two-cents`. | **uv** — _venv+pip / Poetry_ — one fast tool for deps+venv+lock; mirrors the pnpm choice. |
| Web framework | **Next.js (App Router)** — _Hono/Express for headless_ — full-stack default, Railway-friendly. | **FastAPI** — _Flask_ — typed, async, OpenAPI out of the box. |
| Database | **Postgres** — _(strong default; deviating needs a written reason)_ — one DB across the org. | **Postgres** — _(same)_ — one DB across the org. |
| ORM / DB access | **Prisma** — _Drizzle_ — typed schema + migrations, used in `two-cents`. | **SQLAlchemy + psycopg, Alembic migrations** — _SQLModel_ — mature, typed, migration-ready. |
| Testing | **Vitest** — _Jest_ — fast, ESM-native. | **pytest** — _unittest_ — the Python standard. |
| Lint / format | **ESLint + Prettier** — _Biome_ — Next.js default; Biome is the sanctioned single-tool swap. | **Ruff** — _flake8+black_ — lint+format in one fast tool. |
| Styling | **Tailwind** — _CSS modules_ — utility-first, matches `two-cents`. | — |
| Auth | **jose (JWT) + bcrypt** — _Auth.js_ — lightweight, no vendor lock. | **FastAPI security deps** — _Authlib_ — built-in dependency injection. |
| Email | **Resend** — _Postmark_ — simple API, good DX. | **Resend** — _Postmark_ — same. |
| Object storage | **S3 SDK / Railway buckets** — _R2_ — S3-compatible, Railway-native. | **boto3 / Railway buckets** — _R2_ — same. |
| AI SDKs | **Anthropic + OpenAI** — _(no alternative)_ — both kept; Anthropic primary. | **anthropic + openai** — _(no alternative)_ — same. |
| Hosting / deploy | **Railway** — _Fly.io_ — the org default; MCP tooling already wired. | **Railway** — _Fly.io_ — same. |

## Derived command defaults (for the `## Stack` §5 fields)

| Field | TypeScript | Python |
|---|---|---|
| `test_command` | `pnpm test` | `pytest -q` |
| `lint_command` | `pnpm lint` | `ruff check .` |
| `run_command` | `pnpm dev` | `uvicorn app.main:app --reload` |
| `verify_command` | `pnpm test` (until a `verify` script exists) | `pytest -q` |

## `## Layout` defaults (seed the §5 layer paths)

**TypeScript / Next.js (App Router):**
```
interface_dir: app/
orchestration_dir: lib/orchestrators/
domain_dir: lib/services/
infra_dir: lib/integrations/
types_dir: lib/types.ts
templates_dir: components/
```

**Python / FastAPI:**
```
interface_dir: app/routes/
orchestration_dir: app/orchestrators/
domain_dir: app/services/domain/
infra_dir: app/integrations/
types_dir: app/services/domain/types.py
templates_dir: app/templates/      # if a view layer exists
```

In document-existing mode these are inferred from the actual tree instead of seeded from here.
