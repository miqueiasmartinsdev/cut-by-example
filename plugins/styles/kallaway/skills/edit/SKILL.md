---
name: edit
description: Edit a talking-head video in a style inspired by Kallaway's educational short-form edits (cinematic text up top, animated explainer in the centre, masked speaker at the bottom, red accent, a new visual every 0.5-1 s). Use when the user runs /kallaway:edit or asks for "estilo Kallaway" / "Kallaway style" on their footage.
argument-hint: <raw video>
---

# Kallaway-inspired style (Cut by Example style pack)

Community style pack. Inspired by public videos of the creator Kallaway; not made or endorsed by him.

## First run

Before planning, check that FFmpeg (`ffmpeg` and `ffprobe`), Python 3.9+, Node.js 18+ and npm are available in the shell that will run the edit. Check Python packages with `python -c "import PIL, numpy, faster_whisper"`, using `python3` if that is the available interpreter. Skip setup when these checks pass.

If Windows tools are missing and WinGet is available, use `winget install --exact --id <id>` for only the missing tools: `Gyan.FFmpeg`, `Python.Python.3.12`, or `OpenJS.NodeJS.LTS`. Use the session's normal tool permissions. If any Python imports fail, install the libraries with the same interpreter: `python -m pip install pillow numpy faster-whisper`. On other platforms, use the available system package manager or give the user the command for the missing tool if it cannot be installed in the session. Recheck after installation. If Windows added a tool to PATH but this session still cannot see it, reopen Claude Code before starting the edit.

## Edit the video

1. Read `style.md`, `scenes.md` and `style.json` in this folder. They are the rules for every decision below.
2. Use the Cut by Example engine (installed as a dependency):
   - `/cut-by-example:plan` with this style: transcribe the raw video, build the line-by-line plan, pick a scene type
     per line using the "When & why" column, mark the hook, A-roll transitions and the CTA. Get the user's approval.
   - `/cut-by-example:edit` in `real` mode with the `real-footage` template. Set `src/style.ts` from `style.json`.
     Build missing scene types as new components following `scenes.md` exactly.
3. Speaker: the footage is often horizontal; crop/mask the speaker into the bottom zone (rounded box or cut-out).
   Full-screen A-roll only for transitional statements (about 28% of the runtime).
4. Review stills of every scene against `style.md` before the full render, then do the sound design from a cue sheet.
