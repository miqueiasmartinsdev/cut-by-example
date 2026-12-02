# story-3d template (Cut by Example)

Animated 3D story shorts (Roblox-like blocky characters) over a narration, built with Remotion + three.js.
It ships as a complete worked example: **"A Corda"** (21 shots, ice wall, cabin narrator drinking tea,
hospital, police station, cell, found-footage reveal).

## Files
- `src/engine/cast.ts` — `Avatar` rig (hips/torso/neck/arms/legs), poses, walk/idle cycles. `style: 'billy'` = UranoBlox.
- `src/engine/twins.ts` — UranoBlox look (white head, crystal crown, black hoodie with blue flames) and toon faces.
- `src/engine/sets.ts` — every location built from boxes/canvas textures, each at its own x offset.
- `src/engine/world.ts` — renderer, lights per environment (`setEnv`), cast, hand props, ropes, snow, helpers.
- `src/shots.ts` — one `run()` per shot; timings come from `src/timeline.json` (seconds × 30 fps).
  Use `at(g, s0, s1)` to land actions on exact words.
- `src/Film.tsx` — 3D canvas + overlays (REC HUD, titles, flash, fade) + captions + audio tracks.
- `tools/stills.mjs` — render chosen frames for review: `node tools/stills.mjs FilmePreview ../out/st 30 90 150`.

## Media you provide (public/)
- `narracao.mp3` — the narration (required).
- `sfx.wav` — generate with `python <engine>/scripts/cbe_sfx.py cues.json public/sfx.wav --duration <s>`.
- `musica_loop.mp3` — optional background music (remove the `<Audio>` line in Film.tsx if unused).
- `rostos/*.png` — optional face library (names in `src/engine/faces.ts`); a drawn face is used when absent.

## New story
1. Transcribe the narration (`cbe_transcribe.py`) → `python tools/build_cues.py words.json` for captions.
2. Write `src/timeline.json` (`tomadas[].mp3_s.inicio/fim_exclusivo`) from the approved plan.
3. Replace sets/cast/shots, keep the engine. Review stills against `reference/quality-rules.md` before rendering.
