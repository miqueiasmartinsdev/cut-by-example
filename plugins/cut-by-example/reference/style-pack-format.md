# Style pack format

A style pack is a small Claude Code plugin that depends on the `cut-by-example` engine.

```
<pack-name>/
  .claude-plugin/plugin.json      name, version, description, author, license, "dependencies": ["cut-by-example"]
  skills/<skill-name>/
    SKILL.md                      frontmatter (name, description) + how to apply the style; user runs /<pack-name>:<skill-name>
    style.md                      fundamentals: layout, text, colour, background, shapes, rhythm, motion, sound, psychology
    scenes.md                     the scene table: Type | Design | Animation | When & why  (+ rare scenes)
    style.json                    machine-readable tokens (see below)
    keyframes/                    optional recreated drawings/SVG per scene type (no screenshots of others' videos)
    assets/                       optional fonts (with licence), backgrounds, textures you made or may redistribute
```

## style.json
```json
{
  "mode": "real",                       // "real" = edit the user's footage | "story-3d" = build an animated 3D story
  "canvas": {"width": 1080, "height": 1920, "fps": 30},
  "palette": {"bg_dark": "#1c1c1e", "bg_light": "#f2f1ee", "text": "#ffffff", "accent": "#e0242a"},
  "fonts": {"title": "Inter", "caption": "Inter"},
  "radius_px": 20,
  "rhythm": {"median_shot_s": 0.8, "speaker_share": 0.28},
  "captions": {"mode": "word", "y": 0.80, "case": "none", "highlight": "accent"},
  "layout": {"title_zone": [0.06, 0.30], "visual_zone": [0.30, 0.70], "speaker_zone": [0.70, 1.0]},
  "music": {"volume": 0.1},
  "scene_types": ["one-object", "phone-showcase", "listicle", "script", "graph", "profile-card", "users-field", "pipeline", "cta"]
}
```

## Rules for public packs
- No source videos, no screenshots/frames of other creators' videos, no logos/brand marks.
- Name packs after the *style* (e.g. "kallaway" with "inspired by" in the description). Never present a pack as made by
  or endorsed by the creator.
- Validate before publishing: `python <engine>/scripts/cbe_validate_pack.py <pack>`.
