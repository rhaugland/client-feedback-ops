---
name: isotrp-brand-setup
description: Use when a repo with a visual surface needs its brand/style guide captured — when the user gives a brand source (a live site URL, an existing style/brand doc, or a logo file), asks to "set up the brand" / "capture the style guide", an isotrp project has no `brand_guide` in `.claude/isotrp.md`, or when `/isotrp-brand-setup` is invoked. Derives the guide from a real source and records it; never invents a brand from scratch.
---

# Brand Setup — capture & record

Onboarding skill that **creates** the brand/style guide the rest of the suite only *discovers*.
Given a real source — a live site URL, an existing brand/style doc, or a logo file — it extracts the
visual language (color, type, logo, components, voice), writes it to `docs/brand/STYLE.md`, and
points `.claude/isotrp.md` at it so `isotrp-mockups-before-code` builds on-brand from the first pass
and `isotrp-anti-ai-slop` enforces the captured voice. It **derives and documents**; it does not
design, scaffold, install fonts, or run build commands.

Read `CONVENTIONS.md` §5 (the `.claude/isotrp.md` template) and §7 (the brand-guide schema and the
discovery order) once — this skill produces that guide and the pointers to it. The output template
and the per-source extraction checklist live in
[`references/style-template.md`](./references/style-template.md); read it before drafting.

## Trigger

Use when: the user provides a brand source (URL / style doc / logo) and wants it captured; the user
asks to set up the brand or style guide; a repo with a UI has no `brand_guide` in `.claude/isotrp.md`
and no `STYLE.md`; or `/isotrp-brand-setup [source]` is invoked.

**Announce at start:** name the source and mode before extracting — e.g. "Using isotrp-brand-setup:
deriving from https://acme.com" or "…structuring the brand doc you provided."

## Step 0 — Require a source

This skill does **not** fabricate a brand. It needs at least one real source:

- **A public URL** — a live site/landing page to fetch and extract from.
- **A style / brand doc** — an existing guide (PDF, Markdown, a linked Google Doc/Figma, or a pasted
  spec) to read and structure.
- **A logo file** — a logo asset (SVG/PNG) to record and sample colors from.

If none is given, ask for one and **stop**. Do not run an open-ended "what are your colors?"
interrogation and do not invent values — a guessed brand is worse than no guide, because the rest of
the suite would treat it as ground truth. (Asking the user to *confirm* an extracted value is fine;
asking them to *supply* a whole brand from memory is the anti-pattern.)

## Step 1 — Detect mode from the source

- **Derive mode** — source is a URL or a logo file. You will *extract* the brand from real signals
  (see Step 2), then propose it for confirmation. Expect gaps; be honest about them.
- **Structure mode** — source is an existing brand/style doc. The brand is already decided; your job
  is to *read it and map it onto the §7 schema*, not to re-derive or "improve" it. Carry the stated
  values across faithfully; only fill genuinely missing schema sections by asking.

Both modes write the same `docs/brand/STYLE.md` (Step 4) and the same `.claude/isotrp.md` pointers
(Step 5). Only the source of the values differs.

## Step 2 — Extract (derive mode)

Pull **real signals** — never placeholders. From a URL, fetch the page and read its rendered styles;
from a logo, read the asset. Target the §7 schema (full checklist in `references/style-template.md`):

- **Color** — the actual palette: background, surface, ink/text, muted, accent, and state colors, as
  hex. From a site, read CSS custom properties / computed colors / the stylesheet; from a logo,
  sample its dominant colors. Note light/dark if both exist.
- **Typography** — display, body, and mono families with weights; where they're loaded from
  (`@font-face`, Google Fonts link, system stack).
- **Logo & assets** — the logo/favicon file paths or URLs, and any clear-space / usage rules you can
  observe. If the repo has logo tooling (e.g. an `add_logo.py`), note it as the way to apply the logo
  rather than re-implementing.
- **Spacing & radius** — base spacing unit, border-radius, elevation/shadow conventions.
- **Components** — button styles (fill, radius, hover), inputs, cards, nav: enough to reproduce them.
- **Voice & tone** — sample real headings and body copy; characterize how the copy sounds (e.g. calm
  / executive / playful) in a sentence or two. This is what `isotrp-anti-ai-slop` reads.
- **Platform** — mobile-first / desktop / both, from the responsive behavior you observe.

**Confidence discipline:** mark any section you could not pin down from the source as a gap. Do
**not** fill a gap with a plausible-looking invented value. At the confirmation step you ask the
operator about the gaps explicitly.

## Step 3 — Propose & confirm

Show the operator the **drafted `STYLE.md`** before writing anything. Call out, separately:

- **High-confidence** fields extracted directly from the source.
- **Low-confidence / gap** fields you inferred or could not find — ask one consolidated round of
  questions to confirm or fill these, rather than guessing.

Iterate until the operator signs off. Only then write.

## Step 4 — Write `docs/brand/STYLE.md`

Write the guide using the §7 schema (template in `references/style-template.md`): Logo & assets,
Color, Typography, Spacing & radius, Components, Voice & tone, Platform. Keep it short and concrete —
named tokens with real hex/paths, not prose. Where real design tokens already live in code (CSS
variables, a Tailwind/theme config), make the guide **describe** them and point at that file as the
source of truth rather than duplicating values that will drift (CONVENTIONS §7).

Default path is `docs/brand/STYLE.md`. If the repo already keeps a brand doc elsewhere
(`BRAND.md`, `design-system/`), update that instead of creating a parallel one.

## Step 5 — Point `.claude/isotrp.md` at it

Fill the `## Design / mockups` section that `isotrp-project-stack` left as a commented handoff (or
add it if absent), using only the §5 keys — do **not** invent config keys:

```markdown
## Design / mockups (used by isotrp-mockups-before-code)
brand_guide: docs/brand/STYLE.md
design_tokens: tailwind.config.js   # or the real tokens file, if one exists
mockups_dir: design/mockups/
platform: both                      # mobile | desktop | both
```

Set `design_tokens` only if a real tokens file exists; otherwise leave it commented. Show the
operator the edit and get a yes before writing. After writing, stop — point at the next step
(`isotrp-mockups-before-code` for the first visual job) but do not start it here.

## Boundaries

- **Derive + document only.** No mockups, no production CSS, no scaffolding, no font installs, no
  commands run. Designing the UI is `isotrp-mockups-before-code`'s job; this skill only captures the
  brand it will build on.
- **Never invent a brand.** No source → ask and stop. A gap stays a gap until the operator fills it;
  it is never papered over with a guessed value.
- **Faithful in structure mode.** An existing brand doc is carried across as-is; this skill does not
  rebrand or "tidy" a brand the operator already decided.
- **No parallel config.** It writes `docs/brand/STYLE.md` and the §5 `## Design / mockups` keys — it
  does not invent a new brand-config format or new keys.
- **Tokens in code stay the source of truth.** The guide describes them; it does not copy values that
  would drift out of sync.
