# Brand setup — output template & extraction checklist

Two things live here: the **`STYLE.md` template** the skill writes (Step 4), and the **per-source
extraction checklist** that tells you what to pull from each kind of source (Step 2). The template
follows the CONVENTIONS §7 schema — keep them in sync if §7 changes.

---

## Output template — `docs/brand/STYLE.md`

Fill every section with **real, concrete values** (hex, font names, file paths). Replace the
`<…>` placeholders; never ship a placeholder. Delete a row only if it genuinely does not apply
(e.g. no dark mode) — say so rather than leaving it blank.

```markdown
# <Product> Brand & Style Guide

> Source: <URL / doc / logo file the guide was derived from> · captured <YYYY-MM-DD>
> Tokens source of truth: <path to tailwind.config.js / tokens.css, or "this file" if none in code>

## Logo & assets
- Primary logo: <path or URL>            (clear-space: <rule>, min size: <rule>)
- Favicon / mark: <path or URL>
- Usage: <do / don't — backgrounds, recoloring, etc.>
- Tooling: <e.g. scripts/add_logo.py, if the repo has it>

## Color
| Token   | Hex       | Use |
|---------|-----------|-----|
| bg      | <#######>  | page background |
| surface | <#######>  | cards, panels |
| ink     | <#######>  | primary text |
| muted   | <#######>  | secondary text |
| accent  | <#######>  | primary action / brand |
| success | <#######>  | positive state |
| warning | <#######>  | caution state |
| danger  | <#######>  | error / destructive |
<!-- add a Dark column or a second table only if the brand defines dark mode -->

## Typography
- Display: <family>, weights <…>          loaded via <@font-face / Google Fonts / system>
- Body:    <family>, weights <…>
- Mono:    <family>                        (code / data, if used)
- Scale:   <base size + ratio, or the actual sizes used>

## Spacing & radius
- Base unit: <e.g. 4px / 8px>
- Radius: <e.g. 6px inputs, 12px cards, full for pills>
- Elevation: <shadow tokens / "flat, borders only">

## Components
- Buttons: <fill, text color, radius, hover/active, sizes>
- Inputs:  <border, focus ring, radius>
- Cards:   <surface, border/shadow, radius, padding>
- Nav:     <layout, active state>

## Voice & tone
<1–3 sentences: how the copy sounds — e.g. "Calm, direct, executive. Short sentences. No hype words,
no exclamation points. Speaks to outcomes, not features.">
<!-- isotrp-anti-ai-slop reads this section to enforce voice on human-facing copy. -->

## Platform
<mobile-first | desktop | both> · key breakpoints: <…>
```

---

## Extraction checklist by source

### From a URL (derive mode)
Fetch the page and read its **rendered** styling, not just the visible text.

- **Color** — read CSS custom properties (`:root { --… }`), computed colors on key elements
  (background, text, buttons, links), and the stylesheet. Capture hex for bg / surface / ink / muted
  / accent / states. Note dark mode only if the site actually ships one.
- **Typography** — `font-family` stacks on headings vs body vs code; weights in use; how fonts load
  (`<link>` to Google Fonts, `@font-face`, or a system stack).
- **Logo & assets** — logo and favicon URLs; observable clear-space / min-size; whether the logo has
  a light/dark variant.
- **Spacing & radius** — recurring spacing unit, `border-radius` on buttons/cards/inputs, shadow use.
- **Components** — button fill/radius/hover, input borders/focus, card treatment, nav layout —
  enough to reproduce them.
- **Voice & tone** — read real headings and body copy; characterize the register in 1–3 sentences.
- **Platform** — responsive behavior (mobile-first?), notable breakpoints.
- **Gaps** — anything you cannot read from the page is a gap to confirm at Step 3, never an invented
  value.

### From a style / brand doc (structure mode)
The brand is decided. Map it onto the schema faithfully.

- Carry stated colors, fonts, logo rules, component specs, and voice **as written** — do not
  re-derive, re-pick, or "improve" them.
- Map the doc's structure onto the §7 sections; if the doc uses different names, translate, don't
  rename the brand's intent.
- Only the schema sections the doc genuinely omits become questions for the operator. Don't invent.
- Record the doc as the `Source:` line so provenance is clear.

### From a logo file (derive mode)
- Record the file path and format (SVG preferred for scalability).
- Sample the **dominant colors** → seed the `accent` and any brand colors in the Color table; mark
  them as logo-derived and confirm at Step 3.
- Note clear-space / min-size if discernible; flag light/dark variants.
- If the repo has logo-placement tooling (e.g. `add_logo.py`), reference it under Logo & assets
  rather than re-implementing placement.
- A logo alone rarely yields type, components, or voice — leave those as gaps and ask, or pair the
  logo with a URL/doc.
