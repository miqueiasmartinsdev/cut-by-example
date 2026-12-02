---
name: learn
description: Learn a video editing style from a folder of reference videos and turn it into a reusable Cut by Example style pack. Use when the user says things like "learn this style", "study these videos", "aprenda esse estilo", "estude esses vídeos", "create a style pack from these references", or runs /cut-by-example:learn.
argument-hint: <references folder> [style name]
---

# Learn a style (Cut by Example)

Engine root = two folders above this skill's base directory. Scripts: `<root>/scripts`, method and rules: `<root>/reference`.
Reply in the user's language (Portuguese or English).

## Inputs
- A local folder with 5–20 reference videos of the style (ask for it if missing; recommend 10+).
- A style name in kebab-case (ask if missing). Explain that videos stay on their machine.

## Steps
1. **Check tools**: follow `<root>/reference/local-setup.md` for analysis. Transcription is optional for learning.
2. **Extract** (one command does cuts, keyframes, in-shot samples, contact sheets, palette, loudness, transcript):
   `python <root>/scripts/cbe_study.py "<folder>" "<workdir>/study" [--lang pt|en]`
   Use `<workdir>` = `./cbe-work/<style-name>` in the user's current folder.
   **Sound design**: for each reference also run `python <root>/scripts/cbe_sound.py "<video>" "<workdir>/sound/<video>" --words "<workdir>/study/<video>/words.json"`
   (add `--demucs` when `python -c "import demucs"` works — it removes the voice first and finds effects under speech).
   Read `events.json` (kinds, rhythm of effects) and look at a few `spectro/*.png`.
3. **Look at every contact sheet** (`study/<video>/sheet_*.jpg`) with the Read tool, video by video.
   Read `study/summary.json` (shot length, cuts/min, palette, loudness, words/min) and the transcripts.
   Open single frames from `frames/` when a detail matters (font, radius, layout zones).
4. **Analyse with the scene table method** in `<root>/reference/scene-table-method.md`:
   fundamentals with numbers, then scene types (Type | Design | Animation | When & why), keyframes, psychology.
   Group the same type across different videos; a type needs 2+ appearances.
5. **Write the pack** following `<root>/reference/style-pack-format.md` into `./cbe-styles/<style-name>/`:
   `.claude-plugin/plugin.json`, `skills/<style-name>/SKILL.md`, `style.md`, `scenes.md`, `style.json`.
   The pack's SKILL.md must say: load style.md, scenes.md and style.json, then follow the engine's
   `plan` and `edit` skills with this style. Copy the structure of an existing pack (for example the `kallaway` pack)
   when available.
   Do NOT copy frames or screenshots into the pack. If you draw keyframes, make simple recreated SVGs.
6. **Validate**: `python <root>/scripts/cbe_validate_pack.py ./cbe-styles/<style-name>` and fix errors.
7. **Review with the user**: show a short summary (fundamentals, the scene table, the 3 most distinctive rules)
   and ask what to correct. Their corrections are the most valuable part — write them into style.md.
8. **Reference library (optional, recommended)**: if the user has a library configured (`.env` with
   `CBE_LIBRARY_BACKEND`, see `<root>/reference/library.md`), upload everything so any agent can see the real examples:
   `python <root>/scripts/cbe_library.py push-style ./cbe-styles/<style-name> --creator "<creator>"` and, per video,
   `python <root>/scripts/cbe_library.py push-video <style-name> "<video>" --study <workdir>/study/<video> --sound <workdir>/sound/<video> --creator "<creator>" --source-url "<url if known>"`.
   Then label the shots you classified with the library MCP tool `label_shots` (or `cbe_library.py label labels.json`)
   so `find_scenes` returns examples per scene type.
9. Tell them they can ask “Edit ./my-video.mp4 using <style-name>” from this same working folder. Optional: share the pack with `/cut-by-example:publish`.
