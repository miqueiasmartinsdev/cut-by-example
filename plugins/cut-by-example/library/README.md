# Cut by Example — reference library

A private library where every studied reference lives in full — video, keyframes of every shot, frames inside animated
shots, transcript with word timings and every sound effect (clip, spectrogram, features, recreation prompt) — served to
any AI agent through MCP.

## 1. Supabase (storage + database)
1. Create a project (or use one you have).
2. SQL Editor → paste `supabase/schema.sql` → Run. It creates the `cbe_*` tables (RLS on, private) and the private bucket
   `cbe-library`. (Or set `SUPABASE_ACCESS_TOKEN` and run `python <engine>/scripts/cbe_library.py setup`.)
3. Storage → bucket `cbe-library` → raise the file size limit if your reference videos are larger than 50 MB.
4. Copy `.env.example` to `.env` (in your working folder or `~/.cut-by-example/.env`) and fill `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `CBE_LIBRARY_BACKEND=supabase` and a long random `CBE_LIBRARY_TOKEN`.

## 2. Upload references
`/cut-by-example:learn` does it at the end of a study, or manually:
```
python <engine>/scripts/cbe_study.py ./refs ./cbe-work/my-style/study
python <engine>/scripts/cbe_sound.py ./refs/v1.mp4 ./cbe-work/my-style/sound/v1 --words ./cbe-work/my-style/study/v1/words.json
python <engine>/scripts/cbe_library.py push-video my-style ./refs/v1.mp4 --study ./cbe-work/my-style/study/v1 --sound ./cbe-work/my-style/sound/v1 --creator "Name" --source-url "https://..."
```

## 3. MCP server on Vercel
1. Import the GitHub repository in Vercel with **Root Directory** `plugins/cut-by-example/library/mcp-server`.
2. Environment variables: `CBE_LIBRARY_BACKEND=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CBE_LIBRARY_TOKEN`
   (and `CBE_BUCKET` if you renamed the bucket).
3. Deploy. The endpoint is `https://<app>.vercel.app/mcp` and requires `Authorization: Bearer <CBE_LIBRARY_TOKEN>`.

Connect Claude Code:
```
claude mcp add --transport http cbe-library https://<app>.vercel.app/mcp --header "Authorization: Bearer <CBE_LIBRARY_TOKEN>"
```
Local only, without any cloud: `claude mcp add cbe-library -e CBE_LIBRARY_BACKEND=local -- node <engine>/library/mcp-server/src/stdio.mjs`
(run `npm install` in `mcp-server` once). Smoke test: `node test-client.mjs [url]`.

## Tools agents get
| Tool | What it returns |
|---|---|
| `list_styles` / `get_style` | Styles, rules, scene table, reference videos with rhythm stats |
| `get_video` | Shot list with scene types and notes, palette, sound summary, media paths |
| `view_frames` | Frames as images, optionally in a time window |
| `find_scenes` | Example shots of a scene type across the style, as images |
| `get_transcript` | Segments or word timings |
| `get_sound_events` / `view_sound` | Sound effects (time, kind, features, prompt) and spectrogram + clip URL |
| `get_media_url` | Temporary download URL for a video, stem or clip |
| `label_shots` | Save scene types/notes so the library improves as agents study it |

## Sound design with ElevenLabs
Put `ELEVENLABS_API_KEY` in `.env`. Cue sheets with `"prompt"` entries are generated and mixed by
`python <engine>/scripts/cbe_sfx_ai.py cues.json sfx.wav --duration <s>` (results cached per prompt).
