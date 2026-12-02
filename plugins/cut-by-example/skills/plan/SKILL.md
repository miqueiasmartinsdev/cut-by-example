---
name: plan
description: Build the line-by-line edit plan for a new video in a chosen Cut by Example style - every script line with the scene type and what appears on screen. Use when the user wants to plan an edit, "planejar a edição", "monte o plano", or asks to edit footage using a learned or installed style.
argument-hint: <video or script> [style]
---

# Plan an edit (Cut by Example)

Engine root = two folders above this skill's base directory. Reply in the user's language.

A good plan is the difference between a pretty video and an engaging one. Never skip it.

1. **Load the style**: the style pack's `style.md`, `scenes.md`, `style.json` (from the style skill the user invoked,
   from a supplied pack path, or, for a named local style, from the single skill folder under
   `./cbe-styles/<style-name>/skills/`). If no style was named, ask which style or reference folder to use.
   When they give references, learn the style first using the `learn` skill. Keep the selected pack path with the plan.
2. **Get the script with timings**. If transcription is needed, follow `<root>/reference/local-setup.md` for it:
   - Real footage: `python <root>/scripts/cbe_transcribe.py "<video>" "<workdir>" --lang <pt|en>` → `words.json`.
   - Story with narration audio: transcribe the narration the same way. If the user already has word timings
     (e.g. `palavras-narracao.json`, a timeline or storyboard), use those.
3. **Make the planning document**: `python <root>/scripts/cbe_plan.py "<workdir>/words.json" "<workdir>/plan" --style <name>`
   → `plan.md`, `plan.json`, and `plan.html` (editable boxes + "Copy plan" button).
4. **Fill a first draft yourself**: for each line pick a scene type from `scenes.md` using its "When & why" column,
   and write what appears on screen (title text, main visual, animation, camera, sound cue). Respect the style's
   rhythm (new element every N seconds) and its speaker/visual share. Mark the hook (first 1–3 s), transitions
   back to the speaker, the reveal and the CTA.
5. **Hand it to the user**: offer the plan.html to refine (they paste the copied plan back) or let them edit plan.md.
   Wait for approval before building. Their specific ideas ("a funnel that splits into three...") override your draft.
6. Save the approved plan as `<workdir>/plan/plan.approved.md`. Next step: the `edit` skill.

## Using the reference library
If the `cbe-library` MCP tools are available (see `<root>/reference/library.md`), use them while planning:
`get_style` for the rules, `find_scenes` to SEE real examples of each scene type you are about to choose, `get_transcript`
to see what was being said when the creator used that scene, and `get_sound_events` to plan the sound cues with the same
kinds and density as the references. Put the example (video id + shot #) in the plan's Reference column.
