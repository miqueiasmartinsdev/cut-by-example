<p align="center">
  <a href="https://github.com/miqueiasmartinsdev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/miqueiasmartinsdev-light.svg">
      <img src="docs/brand/miqueiasmartinsdev.svg" width="304" alt="MIQUEIASMARTINSDEV">
    </picture>
  </a>
</p>

<p align="center">
  <img src="docs/brand/icon.png" width="128" height="128" alt="Cut by Example logo: a cream play symbol framed by two crop corners on a rounded red tile">
</p>

<h1 align="center">Cut by Example</h1>

<p align="center">
  <strong>Show the style. Edit the next one.</strong><br>
  A Claude Code plugin that studies how reference videos are edited and applies those patterns to your footage.
</p>

<p align="center">
  <a href="#get-started"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude_Code-plugin-211d1d?style=flat-square"></a>
  <a href="https://www.remotion.dev/"><img alt="Rendered with Remotion" src="https://img.shields.io/badge/rendering-Remotion-e4142d?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-211d1d?style=flat-square"></a>
</p>

<p align="center">
  <a href="#get-started"><strong>Install</strong></a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#style-library">Style library</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="#português">Português</a>
</p>

<p align="center">
  <img src="docs/brand/cover.png" width="100%" alt="Cut by Example above a row of short-form video reference frames, with the largest frame in the center">
  <br>
  <sub>Editing reference frames from Kallaway.</sub>
</p>

## How it works

| Study the references | Plan the edit | Preview and render |
| --- | --- | --- |
| Start with a local folder of 5–20 videos. The plugin detects cuts, extracts frames, builds contact sheets and measures rhythm, color and audio. Claude uses the evidence to write a reusable style pack. | Give Claude new footage, a script or a narration. It drafts an edit plan beat by beat, with visuals, animations and sound cues. Review and adjust the plan before rendering. | Claude builds a Remotion project, generates still previews and adds captions and sound design. Once you approve the previews, it can render the final MP4. |

A style pack records the visual rules and a table of scene types, including what each scene looks like, how it moves and when to use it. You can edit the pack and use it again with another video.

## Get started

In **Claude Code 2.1.275 or later**, run:

```text
/plugin install cut-by-example --marketplace miqueiasmartinsdev/cut-by-example
```

Confirm the installation, then open your working folder and send Claude your first message:

> Learn the editing style from the videos in ./references and save it as my-style.

Claude checks the tools it needs, studies the local MP4s and saves a reusable pack. No style pack is required to get started.

<details>
<summary>Terminal setup and troubleshooting</summary>

On Windows, the [setup script](scripts/setup-windows.ps1) is an alternative if you want to set everything up in PowerShell. It requires Claude Code 2.1.292 or later and uses WinGet if a system tool is missing.

```powershell
& ([scriptblock]::Create((Invoke-RestMethod 'https://raw.githubusercontent.com/miqueiasmartinsdev/cut-by-example/main/scripts/setup-windows.ps1')))
```

For manual setup, install [FFmpeg](https://ffmpeg.org/), Python 3.9+ and Node.js 18+. Run `python -m pip install pillow numpy faster-whisper` in your terminal. On systems where the interpreter is named `python3`, use that name.

</details>

### Edit with the style you learned

Review your pack in `./cbe-styles/my-style/`. Then, from the same working folder, ask Claude:

> Edit ./my-video.mp4 using my-style.

You can also use `/cut-by-example:learn ./references my-style` and `/cut-by-example:plan ./my-video.mp4 my-style`. Use `/cut-by-example:publish` to validate and prepare a pack for submission. See the [contribution guide](CONTRIBUTING.md) for the asset and licensing rules.

## Style library

These packs are optional if you want to start with a ready-made style.

| Pack | Designed for | Install in Claude Code |
| --- | --- | --- |
| [Kallaway](plugins/styles/kallaway/skills/edit/style.md) | Educational shorts inspired by Kallaway's approach, with headline text, animations and presenter footage | `/plugin install kallaway@cut-by-example` |
| [UranoBlox Stories](plugins/styles/uranoblox-stories/skills/uranoblox-stories/style.md) | Narrated 3D story shorts with stylized characters, built with Remotion and three.js | `/plugin install uranoblox-stories@cut-by-example` |

### Core commands

| Command | What it does |
| --- | --- |
| `/cut-by-example:learn` | Studies reference videos and writes a reusable style pack. |
| `/cut-by-example:plan` | Drafts a beat-by-beat plan in Markdown, JSON and editable HTML. |
| `/cut-by-example:edit` | Builds the Remotion project, previews and final render. |
| `/cut-by-example:styles` | Lists available style packs and installation commands. |
| `/cut-by-example:publish` | Validates a style pack and prepares it for contribution. |

The [Claude.ai exporter](plugins/cut-by-example/scripts/cbe_export_claudeai.py) packages a style as a ZIP for study and planning in chat. Rendering runs locally through the Claude Code workflow.

## Reference library for agents

Keep every studied reference in full — video, frames of every shot, transcript and each sound effect — in a private
library (local folder or Supabase) and give any AI agent access to it through an MCP server you can deploy on Vercel.
Agents see real examples of each scene type while planning, and the sound design can be regenerated with ElevenLabs
from the effects found in the references. Setup: [`plugins/cut-by-example/library`](plugins/cut-by-example/library/README.md).

## Inside the repository

| Location | Contents |
| --- | --- |
| [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | Marketplace catalog for the core plugin and style packs |
| [`plugins/cut-by-example/`](plugins/cut-by-example/) | Claude Code skills, Python analysis scripts and style-pack specifications |
| [`templates/real-footage/`](plugins/cut-by-example/templates/real-footage/) · [`templates/story-3d/`](plugins/cut-by-example/templates/story-3d/) | Remotion templates for recorded footage and animated stories |
| [`plugins/styles/`](plugins/styles/) | Installable style packs |
| [`docs/brand/`](docs/brand/) | Creator wordmark, project icon and cover |
| [`scripts/setup-windows.ps1`](scripts/setup-windows.ps1) | Windows setup for the core plugin and local dependencies |

## Português

**Mostre o estilo. Edite o próximo.** O Cut by Example transforma uma pasta de vídeos de referência em um pacote de estilo reutilizável. Para editar um vídeo novo, o Claude usa esse pacote para montar um plano frase a frase, apresentar prévias e renderizar o MP4 com o Remotion depois da sua revisão.

1. Use o [comando de instalação](#get-started) dentro do Claude Code.
2. Diga **“Aprenda o estilo dos vídeos da pasta ./referencias e salve como meu-estilo”**.
3. Depois de revisar o pacote, diga **“Edite ./meu-video.mp4 usando meu-estilo”**.

Também há uma [biblioteca de referências](plugins/cut-by-example/library/README.md) (pasta local ou Supabase) com vídeos, quadros, transcrições e efeitos sonoros, que os agentes acessam por um servidor MCP hospedado na Vercel; o sound design pode ser recriado com o ElevenLabs. O fluxo local usa FFmpeg, Python e Node.js. O [guia de contribuição](CONTRIBUTING.md) explica como publicar seu estilo com materiais próprios ou que você pode redistribuir.

## License

[MIT](LICENSE)
