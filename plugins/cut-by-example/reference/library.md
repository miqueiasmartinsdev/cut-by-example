# Reference library (frames, videos, transcripts and sounds for agents)

The library keeps the full study of every reference video — the video file, keyframes of every shot, extra frames inside
animated shots, transcript with word timings, and each sound effect (clip, spectrogram, features, recreation prompt) —
and serves it to any AI agent through an MCP server.

## Two backends
- **local** (default): a folder on this machine (`~/.cut-by-example/library`). Nothing to deploy.
- **supabase**: Postgres tables + a private storage bucket, shared by your agents anywhere.

## Settings (.env in the working folder or ~/.cut-by-example/.env) — template in `<engine>/library/.env.example`
`CBE_LIBRARY_BACKEND`, `CBE_LOCAL_LIBRARY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN` (optional),
`CBE_LIBRARY_TOKEN` (bearer token for the HTTP MCP server), `ELEVENLABS_API_KEY` (optional).

## Upload
`python <root>/scripts/cbe_library.py setup | push-style | push-video | label | list` (see the script header).

## Connect agents (MCP tools: list_styles, get_style, get_video, view_frames, find_scenes, get_transcript,
## get_sound_events, view_sound, get_media_url, label_shots)
- Local: `claude mcp add cbe-library -e CBE_LIBRARY_BACKEND=local -- node <engine>/library/mcp-server (run `npm install` there once)/src/stdio.mjs`
- Cloud (deployed on Vercel): `claude mcp add --transport http cbe-library https://<app>.vercel.app/mcp --header "Authorization: Bearer <CBE_LIBRARY_TOKEN>"`
  Any MCP-capable agent (Claude.ai connectors, Cursor, etc.) can use the same URL and header.
