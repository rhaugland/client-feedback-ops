---
name: isotrp-project-stack
description: Use when starting a new project/repo, when the user asks "what stack should I use" / "set up a new app", when an isotrp project has no `.claude/isotrp.md` Stack section, or when `/isotrp-project-stack` is invoked — picks the Isotropic-canon tech stack for the project's archetype and records the decision in `.claude/isotrp.md`. Decides and documents only; does not scaffold, install, or run commands.
---

# Project Stack — pick & record

The library's front door. On a new project it interviews the intent, routes the project's
archetype to the Isotropic canonical stack, lets the choice be overridden with a reason, and writes
the decision into `.claude/isotrp.md` — the config the rest of the `isotrp-*` suite reads. It
**decides and documents**; it does not scaffold, install, or run build commands.

Read `CONVENTIONS.md` §1 (discovery) and §5 (the `.claude/isotrp.md` template)
once — this skill produces that file. The canonical picks live in
[`references/stack-canon.md`](./references/stack-canon.md); read it before recommending.

## Trigger

Use when: a new repo is being started; the user asks what stack to use / to set up a new app; an
isotrp project has no `.claude/isotrp.md` Stack section; or `/isotrp-project-stack` is invoked.

**Announce at start:** state the detected mode and archetype before writing — e.g. "Using
isotrp-project-stack: new repo → recommending the TypeScript/web track" or "…existing repo →
documenting the stack already in place."

## Step 1 — Detect mode

- **Recommend mode** — repo is empty or near-empty (no `package.json` / `pyproject.toml` / other
  manifest). You will recommend from the canon.
- **Document-existing mode** — manifests already present. You will read the *actual* stack and
  record it. Do **not** impose the canon over a working choice; never rewrite a real dependency to
  the canon default.

Both modes write the same `.claude/isotrp.md` skeleton (Step 5). Only the source of the values and
the framing of the decision block differ.

## Step 2 — Determine the archetype (recommend mode)

Infer the archetype from the project name / the user's description first. Confirm with **at most one
question** if it is genuinely ambiguous. Archetypes (see `references/stack-canon.md` routing table):

- **Web app / SaaS** · **API / backend service** · **Data / AI / research** · **Agent / MCP / automation**

If the archetype is a *fork* (API/service or Agent/MCP — either track is viable), ask **one** question
about the deciding drivers (workload shape, integration target, single-binary constraint) and pick
the track from the stated answer.

## Step 3 — Route to track & assemble the recommendation

From `references/stack-canon.md`, map archetype → track and pull the per-category picks. Present them
as a table with a one-line rationale per pick. Call out any fork you resolved and why.

**Database is always Postgres** in recommend mode — it is the canon's strongest default. Deviating is
allowed but requires a written justification (recorded in Step 5).

## Step 4 — Override path

The canon is a **strong default, not law**:

- The **operator** may override any category. Accept it without argument; keep the rest of the canon.
- **You (the agent)** may propose a *better* pick than the default when the project's stated
  constraints make the default a poor fit — but only **with a written justification**, never silently.

Every deviation from canon — operator- or agent-initiated — is recorded in the decision block (Step 5)
with its reason.

## Step 5 — Write `.claude/isotrp.md`

Single write target. Write the **full CONVENTIONS §5 skeleton**. Schema discipline: do **not** invent
config keys. `## Stack` carries only the §5 fields (`language`, `test_command`, `lint_command`,
`run_command`, `verify_command`). Everything else goes in prose.

1. **`## Stack decision`** (prepended narrative block): date, **mode** (recommend / document-existing),
   archetype, chosen track, and the **full per-category pick list** — including the rich picks that
   have no §5 field (ORM, web framework, auth, email, object storage, AI SDKs, styling, package
   manager). Then:
   - *Recommend mode:* list any **deviation from canon** + its justification.
   - *Document-existing mode:* a **canon-divergence note** — where the repo's real stack differs from
     the canon, stated as an observation (not an "override"; no one chose against canon here).
2. **`## Stack`, `## Layout`, `## Git`, `## Testing`** — the §5 fields.
   - *Recommend mode:* fill from the chosen track (commands and layout defaults from
     `references/stack-canon.md`).
   - *Document-existing mode:* fill from what the repo actually has — commands from `package.json`
     scripts / `pyproject.toml` / repo config; `language` and layout inferred from the tree. No canon
     value overwrites a discovered one. If a field has no real value in the repo (e.g. a monorepo
     root with no `lint` script), leave it as `# TODO` rather than substituting the canon default —
     document-existing mode records reality, it does not recommend.
3. **Commented handoff placeholders** for sections other skills own, each naming its owner:

   ```markdown
   ## Design / mockups   — set by isotrp-mockups-before-code on first visual job
   # brand_guide: docs/brand/STYLE.md
   # design_tokens: tailwind.config.js
   # platform: both
   ```

Show the operator the file you are about to write and get a yes before writing it. After writing,
stop — point at the next step (scaffolding / first feature) but do not do it here.

## Boundaries

- **Decide + document only.** No scaffolding, no `create-*` commands, no installs, no migrations, no
  running the app.
- **No infra provisioning.** Railway is named as the default host; this skill does not touch it.
- **No brand authorship.** `## Design / mockups` is left as a commented handoff to
  `isotrp-mockups-before-code`.
- **No parallel config.** It fills `.claude/isotrp.md` (CONVENTIONS §5); it does not invent a new
  config format or new keys.
