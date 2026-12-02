---
name: uranoblox-stories
description: Build a vertical 3D Roblox-style story short (twist stories like "A Corda", "A Ligação", "A Prisão") from a narration and a reference package, with UranoBlox as the narrator sitting in an armchair drinking tea. Use when the user runs /uranoblox-stories or asks to recreate a story video with UranoBlox.
argument-hint: <folder with narration, timeline/storyboard and reference frames>
---

# UranoBlox stories (Cut by Example style pack)

1. Read `style.md`, `scenes.md` and `style.json` here, and the engine's `reference/quality-rules.md`.
2. Inputs usually come as a package: narration mp3, word timings (`palavras-narracao.json`), `timeline.json` /
   `roteiro-tecnico.md` / `storyboard.html` with the shots, reference frames, and the UranoBlox sheet. Read them all.
   Look at the reference frames as a contact sheet (`cbe_sheet.py`) before designing.
3. Plan with `/cut-by-example:plan` (the package's timeline is the plan's backbone; add the on-screen design per shot,
   what is "better and different" from the original, and the SFX moments). Keep the original order of cuts and the reveal.
4. Build with `/cut-by-example:edit` in `story-3d` mode (template `story-3d`, worked example "A Corda").
5. Review contact sheets of stills until every rule passes, then render, sound design, music, verify.
6. After delivery the user usually asks for a YouTube title and description: 3 title options, description with hook and
   emojis, 5 hashtags, tags list, and tips (thumbnail timestamp, pinned comment, post 18h–21h).
