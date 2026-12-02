---
name: edit
description: Edit a talking-head video in a style inspired by Kallaway's educational short-form edits (cinematic text up top, animated explainer in the centre, masked speaker at the bottom, red accent, a new visual every 0.5-1 s). Use when the user runs /kallaway:edit or asks for "estilo Kallaway" / "Kallaway style" on their footage.
argument-hint: <raw video>
---

# Kallaway-inspired style (Cut by Example style pack)

Community style pack. Inspired by public videos of the creator Kallaway; not made or endorsed by him.

1. Read `style.md`, `scenes.md` and `style.json` in this folder. They are the rules for every decision below.
2. Use the Cut by Example engine (installed as a dependency):
   - `/cut-by-example:plan` with this style: transcribe the raw video, build the line-by-line plan, pick a scene type
     per line using the "When & why" column, mark the hook, A-roll transitions and the CTA. Get the user's approval.
   - `/cut-by-example:edit` in `real` mode with the `real-footage` template. Set `src/style.ts` from `style.json`.
     Build missing scene types as new components following `scenes.md` exactly.
3. Speaker: the footage is often horizontal; crop/mask the speaker into the bottom zone (rounded box or cut-out).
   Full-screen A-roll only for transitional statements (about 28% of the runtime).
4. Review stills of every scene against `style.md` before the full render, then do the sound design from a cue sheet.
