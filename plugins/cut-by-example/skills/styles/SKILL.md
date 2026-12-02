---
name: styles
description: List the Cut by Example style packs available or installed and explain how to install and use one. Use when the user asks which styles exist, "quais estilos", "list styles", or how to install a style like kallaway.
---

# Styles library

1. Read the marketplace catalog (`.claude-plugin/marketplace.json` at the repository root, two levels above the
   engine plugin, if present) and list the style packs with their descriptions. Also list local packs in `./cbe-styles/`.
2. Explain usage, in the user's language:
   - Install: `/plugin marketplace add miqueiasmartinsdev/cut-by-example` then `/plugin install <style>@cut-by-example`
     (the engine is installed automatically as a dependency).
   - Use: use the installed skill as `/<plugin>:<skill>`, for example `/kallaway:edit ./video.mp4`. Point it to the video or narration.
   - Create your own: `/cut-by-example:learn <folder with reference videos> <name>`.
