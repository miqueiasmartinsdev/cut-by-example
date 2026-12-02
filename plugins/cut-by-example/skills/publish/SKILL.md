---
name: publish
description: Share a Cut by Example style pack with the community library - validate it, check it carries no third-party footage, and prepare a pull request to the cut-by-example marketplace. Use when the user says "publicar estilo", "share my style", "publish this pack".
argument-hint: <pack folder>
---

# Publish a style pack

Engine root = two folders above this skill's base directory. Reply in the user's language.

1. Run `python <root>/scripts/cbe_validate_pack.py <pack>`; fix every error, review warnings with the user.
2. Re-read `<root>/reference/style-pack-format.md` → "Rules for public packs". Confirm with the user that:
   no videos/screenshots of other creators, no logos, the description says "inspired by" when named after a person,
   fonts/assets are licensed for redistribution.
3. Optional Claude.ai export: `python <root>/scripts/cbe_export_claudeai.py <pack> <name>.zip`
   (in Claude.ai the pack helps study and plan; rendering requires Claude Code).
4. To add it to the library, the pack goes under `plugins/styles/<name>/` in a fork of the cut-by-example repository,
   plus one entry in `.claude-plugin/marketplace.json`:
   `{"name": "<name>", "source": "./plugins/styles/<name>", "description": "..."}`.
   Ask before any git push or pull request — those publish content. Show the exact commands first
   (`gh repo fork`, branch, commit, `gh pr create`) and run them only after a clear yes.
