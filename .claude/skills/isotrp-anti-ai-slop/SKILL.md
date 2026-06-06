---
name: isotrp-anti-ai-slop
description: Use when writing or editing any human-facing prose, content, or copy — articles, blog posts, marketing/landing pages, READMEs, UI and microcopy, emails, social posts, release notes, docs — to strip the words, phrases, and sentence patterns that read as AI-generated. Triggers on drafting or editing copy, or when /isotrp-anti-ai-slop is invoked.
---

# Anti-AI-Slop

Required style for human-facing prose in any repo using this library. This isn't advice. If you're writing words a person will read, these rules apply. Code comments and commit messages are exempt; everything a reader or customer sees is in scope.

The goal is simple. Write like a person who knows the subject and has an opinion, not like a model hedging its bets. Specific beats polished. Short beats smooth.

This guide follows its own rules, so read it as a sample of the voice.

---

## Banned words

Don't use these. Pick a plainer word, or cut the sentence.

`delve` · `tapestry` · `vibrant` · `nestled` · `pivotal` · `crucial` · `landscape` · `foster` · `testament` · `underscore` · `meticulous` · `intricate` · `bolstered` · `garner` · `interplay` · `showcase` · `cornerstone` · `beacon` · `realm` · `journey` · `harness` · `leverage` · `utilize` · `facilitate` · `streamline` · `elevate` · `boasts` · `renowned` · `groundbreaking` · `encompasses` · `multifaceted` · `nuanced` · `comprehensive` · `robust` · `paramount` · `endeavor` · `cutting-edge` · `revolutionary` · `transformative` · `compelling` · `formidable` · `stellar` · `embark` · `resonate` · `unleash` · `unlock` · `unveil` · `supercharge` · `turbocharge` · `notable` · `aligns`

## Banned phrases and openers

`game-changer` · `secret sauce` · `deep dive` · `aims to` · `at its core` · `in today's landscape` · `in an era of` · `it's worth noting` · `rich cultural heritage` · `enduring legacy` · `diverse array` · `in the heart of` · `comprehensive guide` · `navigate the complexities`

Banned transitions (use `and`, `but`, `so`, `also` instead): `furthermore` · `moreover` · `additionally` · `consequently` · `nevertheless`

Banned closers: `in conclusion` · `in summary` · `to summarize` · `in essence`

---

## Rules

**Rhythm**
- Vary sentence length hard. Mix 4-word punches with 25-word runs. Never let everything settle into the same medium length.
- Break paragraph patterns. Not every paragraph gets 2 to 3 sentences. Some get one. Some get six.
- Use sentence fragments for emphasis. Like this. On purpose.

**No rule of three.** Don't group adjectives, traits, or examples in threes. It's the loudest AI tell there is. Use one sharp word, or two, or four. Never the tidy triple.

**Openers and closers**
- Never open with `In today's...`, `When it comes to...`, or `Whether you're...`.
- No formal sign-offs or wrap-up paragraphs. Stop when you're done saying something.
- No section summaries. Don't recap what you just said.

**Voice**
- Contractions everywhere. `it's` not `it is`. `you're` not `you are`. `don't` not `do not`.
- Start some sentences with `And`, `But`, `So`, `Like`, `Look`, `Honestly`.
- Rhetorical questions are good. Talk to the reader like they're in the room. Want them to keep reading? Ask them something.
- No hedging. Never write `it's important to note` or `one might argue`. Say the thing.

**Forbidden constructions**
- Zero em dashes. None. Use a period, a comma, parentheses, or `and`/`but`.
- Never `not only... but also` in any form.
- Never the contrast template: `It's not about X, it's about Y` or `That's not X. That's Y.`
- No copula avoidance. Say `is` and `has`. Not `serves as`, not `boasts`, not `stands as`.

**Specificity**
- Name the actual thing. The restaurant, the intersection, the building, the price, the model number. Never `a variety of dining options` or `a range of solutions`.

---

## Self-check before publishing

Scan the draft for the obvious tells. From the file's directory:

```bash
grep -nEiw '(delve|tapestry|vibrant|nestled|pivotal|crucial|landscape|foster|testament|underscore|meticulous|intricate|bolstered|garner|interplay|showcase|cornerstone|beacon|realm|journey|harness|leverage|utilize|facilitate|streamline|elevate|boasts|renowned|groundbreaking|encompasses|multifaceted|nuanced|comprehensive|robust|paramount|endeavor|revolutionary|transformative|compelling|formidable|stellar|embark|resonate|unleash|unlock|unveil|supercharge|turbocharge|notable|aligns|furthermore|moreover|additionally|consequently|nevertheless)' FILE
grep -nFi -e 'game-changer' -e 'secret sauce' -e 'deep dive' -e 'aims to' -e 'at its core' -e "in today's" -e 'in an era of' -e "it's worth noting" -e 'rich cultural heritage' -e 'enduring legacy' -e 'diverse array' -e 'in the heart of' -e 'comprehensive guide' -e 'navigate the complexities' -e 'not only' -e 'in conclusion' -e 'in summary' -e 'to summarize' -e 'in essence' -e 'serves as' -e 'cutting-edge' FILE
grep -nF '—' FILE     # em dashes: should return nothing
```

Anything that matches is a flag to rewrite, not always proof of guilt. A real quote or a proper noun can keep a banned word. Your own draft can't.

Then read it aloud. If it sounds like a brochure, it failed. If it sounds like you explaining the thing to a smart friend, ship it.

---

## Related skills

- `superpowers:frontend-design` — when the copy lives inside a UI you're building.
- `isotrp-responder-hygiene` — keeps internal data and vendor names out of user-facing output (a different leak, same surface).

Reference by name only. Don't `@`-load.

---

## Configure for your project

Add to `.claude/isotrp.md` if a repo needs its own additions:

```markdown
## Content / copy (used by isotrp-anti-ai-slop)
banned_extra: [synergy, ecosystem, best-in-class]   # extra terms to kill for this brand
voice: "blunt, second-person, technical"            # the house voice in a few words
```

Missing fields just mean the defaults above apply.
