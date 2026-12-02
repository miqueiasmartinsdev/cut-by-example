---
name: edit
description: Edit or build the video from an approved Cut by Example plan - Remotion project, scene animations, captions, previews, sound design (cue sheet + SFX + music) and final render. Use after planning, or when the user says "edite o vídeo", "edit this video in the style", "renderize", or invokes a style pack command with a video.
argument-hint: <video> [style]
---

# Edit and render (Cut by Example)

Engine root = two folders above this skill's base directory. Templates: `<root>/templates`. Reply in the user's language.
Read `<root>/reference/quality-rules.md`. If no approved plan exists, start with the `plan` skill, which also resolves the user’s local style pack. After approval, use the same pack and follow `<root>/reference/local-setup.md` for rendering.

## 0. Pick the mode from the style's style.json
- `"mode": "real"` → the user's own footage. Template: `<root>/templates/real-footage`.
- `"mode": "story-3d"` → an animated 3D story (Roblox-like characters) over a narration. Template: `<root>/templates/story-3d`.

## 1. Set up the project
Copy the template to `<workdir>/project` (skip `node_modules`), run `npm install` once (or reuse an existing
node_modules), put the media in `public/` (footage/narration, music). Configure `src/style.ts` from style.json.

## 2. Build scenes from the approved plan
- **real**: write `src/edit.json` — one entry per plan line or beat: `{from, to, type, props}` using the scene
  components in `src/scenes/` (add new components when the style needs a scene type that does not exist yet;
  follow the style's design and animation rules exactly). Speaker footage goes where the style puts it
  (`aroll` full screen or `speaker` box in the lower zone). Captions come from `words.json`.
- **story-3d**: follow the template's README: sets in `src/engine/sets.ts`, cast in `src/engine/world.ts`,
  one `run()` per shot in `src/shots.ts`, shot timings from the plan/timeline, actions on the exact words.

## 3. Preview loop (mandatory)
Render stills for every scene (start/middle/key moment), e.g. `node tools/stills.mjs Preview ../out/stills 30 90 150`,
build a contact sheet (`python <root>/scripts/cbe_sheet.py ../out/stills ../out/review`), LOOK at it, and fix
everything that breaks `quality-rules.md` (cropped faces, captions over faces, intersections, unreadable text,
wrong prop use). Repeat until clean. Show the sheet to the user for approval on big edits.

## 4. Sound design
1. Write `cues.json` — one cue per on-screen event: `{"t": seconds, "sound": "pop|swish|whoosh|thump|tick|cash|...", "gain": 0.3-0.8}`.
   Also write a readable cue sheet table (time | what happens | sound) for the user.
2. Generate the track:
   - Built-in synth (no API): `python <root>/scripts/cbe_sfx.py cues.json public/sfx.wav --duration <video seconds>`.
   - AI-generated effects that match the references (ElevenLabs by default, key in `.env` as `ELEVENLABS_API_KEY`):
     give cues a `"prompt"` (take it from the library's `get_sound_events`/`view_sound`, or from `cbe_sound.py` events) and
     `"dur"`, then `python <root>/scripts/cbe_sfx_ai.py cues.json public/sfx.wav --duration <video seconds>`.
     Cues with `"sound"` still use the synth. Generated sounds are cached, so remixing is free.
   - Before building each scene, look at real examples with the library tools (`find_scenes`, `view_frames`) when available.
3. Music: Remotion `<Audio>` with the style's music volume (default 0.1) and fades; if only a part of the track is
   usable, loop that part with ffmpeg `atrim` + `acrossfade`.

## 5. Final render and checks
`npx remotion render src/index.ts Main ../out/final.mp4 --codec=h264 --pixel-format=yuv420p --audio-codec=aac`
Verify with ffprobe (frame count, duration) and ffmpeg volumedetect. Report what was verified and what was not.
