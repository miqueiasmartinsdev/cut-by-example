-- Cut by Example — reference library schema (Supabase / Postgres).
-- Run once: Supabase dashboard > SQL Editor, or `python cbe_library.py setup` with SUPABASE_ACCESS_TOKEN.

create table if not exists cbe_styles (
  id text primary key,                       -- kebab-case slug, e.g. "kallaway"
  name text not null,
  creator text,                              -- creator whose work the references come from
  description text,
  mode text not null default 'real',         -- real | story-3d
  style_md text, scenes_md text, style_json jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists cbe_videos (
  id text primary key,                       -- "<style>/<video-slug>"
  style_id text references cbe_styles(id) on delete cascade,
  title text, creator text, source_url text,
  duration_s real, width int, height int, fps real,
  video_path text, audio_path text,          -- storage paths in the bucket
  stats jsonb, measures jsonb,
  created_at timestamptz default now()
);

create table if not exists cbe_shots (
  video_id text references cbe_videos(id) on delete cascade,
  idx int, start_s real, end_s real, dur_s real,
  frame_path text,
  scene_type text,                           -- label from the style's scene table (filled by the agent)
  notes text,                                -- design / animation notes for this shot
  primary key (video_id, idx)
);
create index if not exists cbe_shots_type on cbe_shots(scene_type);

create table if not exists cbe_frames (
  video_id text references cbe_videos(id) on delete cascade,
  t_s real, shot_idx int, path text,
  primary key (video_id, t_s)
);

create table if not exists cbe_transcripts (
  video_id text primary key references cbe_videos(id) on delete cascade,
  language text, text text, words jsonb, segments jsonb
);

create table if not exists cbe_sound_events (
  video_id text references cbe_videos(id) on delete cascade,
  idx int, t_s real, dur_s real,
  kind text,                                 -- whoosh, pop, tick, impact, chime, riser, ...
  features jsonb, prompt text,               -- prompt to recreate it with a sound-generation API
  clip_path text, spectrogram_path text,
  primary key (video_id, idx)
);
create index if not exists cbe_sound_kind on cbe_sound_events(kind);

-- Private by default: only the service role (server side) reads/writes. Agents go through the MCP server.
alter table cbe_styles enable row level security;
alter table cbe_videos enable row level security;
alter table cbe_shots enable row level security;
alter table cbe_frames enable row level security;
alter table cbe_transcripts enable row level security;
alter table cbe_sound_events enable row level security;

insert into storage.buckets (id, name, public) values ('cbe-library', 'cbe-library', false)
on conflict (id) do nothing;
