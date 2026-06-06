---
name: isotrp-mockups-before-code
description: Use when asked to build, design, redesign, or change anything with a visual/UI surface — web app, page, screen, dashboard, component, layout, or email — before writing production code or a system spec, or when /isotrp-mockups-before-code is invoked.
---

# Mockups Before Code

Operational policy for any visual/UI work in a repo using the isotropic skill library. This is not advice — when the work has a visual surface, the **first deliverable is a clickable HTML mockup the operator approves**, *before* any production code or system spec. People react far better to something they can see and tap than to prose, and throwaway HTML now prevents expensive rework later.

The skill teaches a *method* and discovers the project's brand, design tokens, and platform at runtime. It does not assume one product's look.

**Announce at start:** state the platform (mobile / desktop / both) and where you read the brand from — or that none was found and you'll propose directions — before building anything.

---

## Discover the brand & platform

Read the visual language before designing (CONVENTIONS.md §1 order):

1. **`.claude/isotrp.md`** — `brand_guide`, `design_tokens`, `mockups_dir`, `platform`. Source of truth if present.
2. **A brand / style-guide doc** — `BRAND.md`, `STYLE.md`, `STYLEGUIDE.md`, `docs/brand/`, `design-system/`.
3. **Design tokens in code** — Tailwind/theme config, CSS custom properties, a tokens/theme file, an existing component library.
4. **Brand assets & the running product** — logo/colors/fonts in `assets/`/`public/`, favicon, existing pages, or the live site.
5. **If none exists**, there is no brand to inherit — you will propose directions from scratch (craft per `superpowers:frontend-design`). Ask the operator **one** question only if the platform or brand is genuinely ambiguous, then suggest recording it in `.claude/isotrp.md`.

**Rule:** when a brand guide or tokens exist, the mockups must use them — its colors, type, logo, spacing, components. Do not invent an off-brand look when the repo already defines one.

---

## The rule

When a task has a visual surface, show HTML mockups and get explicit sign-off before writing real code or a spec.

**Do NOT, during this phase:**
- Write production/framework code (React/Vue/Svelte, backend, build config, DB/migrations).
- Write a system/architecture spec.
- Treat "build X" as permission to skip mockups. "Build" means "**show me first.**"

**Use** for: pages, apps, dashboards, components, screens, layouts, marketing pages, emails, redesigns — anything judged by look and feel.
**Skip** for: backend/CLI/data/library work with no visual surface, or when the operator explicitly says "just code it / skip mockups."

---

## Method

1. **Understand** the surface, audience, and the decisions in play. Determine the platform (discover, or ask one question). Match fidelity to the decision.
2. **Present 2–3 visual directions first.** Before building anything out, put up 2–3 *distinct* directions for the operator to choose between — a labeled side-by-side (one HTML page with the variants, or small thumbnails), not five finished screens. If a brand guide exists, the directions are variations *within* it (layout, density, tone) — never off-brand reinventions; if none exists, range wider. **Get a pick before investing in one direction.**
3. **Build the chosen direction** as self-contained HTML — inline styles or one shared CSS, relative asset paths, opens via `file://`. Draw on the discovered brand tokens (colors, type, logo, components). Use **real or realistic data**, never lorem ipsum.
4. **Verify it renders** — capture a headless screenshot, actually LOOK at it, and click the interactions; catch JS/CSS errors *before* showing. Never claim a mockup is ready without seeing it rendered.
5. **Show the operator** — `open` the file in their browser AND paste screenshots inline so feedback is grounded in the same pixels.
6. **Iterate to explicit approval** — revise, re-verify, re-show. Expect big early pivots (scope, density, platform); start simpler than feels complete and let them ask for more.
7. **Only then** proceed — `superpowers:brainstorming` / `superpowers:writing-plans` for the spec, then implementation.

---

## Verify-render snippet (Playwright, Python)

```python
from playwright.sync_api import sync_playwright; import pathlib
f = pathlib.Path("design/mockups/app.html").resolve()
with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={"width":412,"height":868}, device_scale_factor=2)
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f.as_uri(), wait_until="networkidle"); pg.wait_for_timeout(600)
    pg.screenshot(path="/tmp/shot.png"); print("JS ERRORS:", errs or "none")
```

Fallback (no Playwright): `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --screenshot=/tmp/shot.png --window-size=1440,1000 file://…`

---

## Common mistakes

| Mistake | Fix |
|---|---|
| Over-building before approval | Mockups are throwaway. Keep them cheap; one screen often beats five. |
| Skipping the 2–3 directions step | Build a comparison first and let the operator pick — don't commit to one unasked. |
| Ignoring the repo's brand | Discover and use existing tokens/guide; only invent a look when none exists. |
| Generic AI aesthetic | Make deliberate type/color/layout choices with a point of view. |
| Claiming "done" without a screenshot | Interactive bugs hide until you render and click. Always verify. |
| Never opening it in the browser | The operator must actually tap it — `open` the file. |
| Jumping to a spec/code after one round | Iterate the visuals until they explicitly approve. |

---

## Related skills

- `superpowers:frontend-design` — the *craft* of distinctive, non-generic UI. This skill governs *when and how* to show visuals; that one governs *how they look*.
- `superpowers:brainstorming`, `superpowers:writing-plans` — the spec / plan steps that come *after* visual approval.
- `isotrp-ship-feature` — once it's built for real, the quality gates before shipping.

Reference by name only — do not `@`-load.

---

## Configure for your project

Add to `.claude/isotrp.md` (CONVENTIONS.md §5):

```markdown
## Design / mockups
brand_guide: docs/brand/STYLE.md       # or design-system/, BRAND.md
design_tokens: tailwind.config.js      # or src/styles/tokens.css, a theme file
mockups_dir: design/mockups/
platform: mobile                       # mobile | desktop | both
```

With these present, the skill skips the discovery questions and builds on-brand from the first mockup. Missing fields fall back to discovery above.
