# Cut by Example

**Mostre o estilo. Edite o próximo.** · *Show the style. Edit the next one.*

A Claude Code plugin that learns how reference videos are edited and applies those patterns to your footage.

[Português](#português) · [English](#english)

---

## Português

### O que é
O Cut by Example ensina o Claude a editar no estilo de alguém que você admira:
1. Você dá de 10 a 20 vídeos de referência (numa pasta do seu computador).
2. O Claude extrai os cortes e os quadros, monta folhas de contato, transcreve, mede ritmo, cores e áudio,
   e escreve um **pacote de estilo**: fundamentos + tabela de tipos de cena (*tipo | design | animação | quando usar e por quê*).
3. Quando você sobe um vídeo novo, ele monta um **plano frase a frase**, você ajusta, ele mostra **prévias**,
   renderiza no Remotion e faz o **design de som**.

E existe uma **biblioteca de estilos**: qualquer pessoa pode publicar um pacote. Quem instala usa com um comando, como `/kallaway`.

### Instalar
No Claude Code:
```
/plugin marketplace add miqueiasmartinsdev/cut-by-example
/plugin install kallaway@cut-by-example
```
O motor (`cut-by-example`) é instalado junto, como dependência.

Requisitos para editar: [ffmpeg](https://ffmpeg.org), Python 3 com `pillow` e `numpy`, Node.js 18+.
Para transcrição: `pip install faster-whisper`.

### Usar um estilo
```
/kallaway  C:\videos\meu-video-bruto.mp4
```
(se o nome conflitar com outro comando, use `/kallaway:kallaway`). O Claude transcreve, cria o plano, espera sua aprovação,
mostra as prévias e entrega o MP4.

### Criar o seu estilo
```
/cut-by-example:learn  C:\referencias\meu-criador  meu-estilo
```
Revise o pacote em `./cbe-styles/meu-estilo/` (suas correções são a parte mais valiosa) e teste com
`claude --plugin-dir ./cbe-styles/meu-estilo`. Para compartilhar: `/cut-by-example:publish`.

### Comandos do motor
| Comando | O que faz |
|---|---|
| `/cut-by-example:learn` | Estuda os vídeos de referência e gera o pacote de estilo |
| `/cut-by-example:plan` | Cria o plano de edição frase a frase (Markdown + página editável com botão "Copy plan") |
| `/cut-by-example:edit` | Monta o projeto Remotion, prévias, som e render final |
| `/cut-by-example:publish` | Valida e prepara o envio do seu estilo para a biblioteca |
| `/cut-by-example:styles` | Lista os estilos e explica como instalar |

### Estilos incluídos
- **kallaway**: inspirado nos vídeos educativos do Kallaway: texto cinematográfico em cima, animação no centro, apresentador embaixo, acento vermelho.
- **uranoblox-stories**: histórias 3D estilo Roblox narradas pelo UranoBlox na poltrona, tomando chá.

### Claude.ai
Os pacotes podem ser exportados como skill para o Claude.ai (`scripts/cbe_export_claudeai.py`). No chat eles ajudam a
estudar e planejar; renderizar exige o Claude Code.

### Regras da biblioteca
Nada de vídeos, prints ou logos de outros criadores nos pacotes: só análise e materiais recriados.
Um pacote com nome de pessoa descreve um estilo "inspirado em" e não fala em nome dela. Veja [CONTRIBUTING.md](CONTRIBUTING.md).

---

## English

### What it is
Cut by Example teaches Claude to edit like a creator you admire:
1. Give it 10–20 reference videos (a local folder).
2. Claude detects cuts, extracts keyframes, builds contact sheets, transcribes, measures rhythm, colour and audio, and writes
   a **style pack**: fundamentals + a scene table (*type | design | animation | when & why*).
3. For a new video it drafts a **line-by-line plan**, you refine it, it shows **previews**, renders with Remotion and does the **sound design**.

There is a **style library**: anyone can publish a pack; anyone can install it and use it with one command, e.g. `/kallaway`.

### Install
```
/plugin marketplace add miqueiasmartinsdev/cut-by-example
/plugin install kallaway@cut-by-example
```
The engine (`cut-by-example`) is installed automatically as a dependency.
Requirements: ffmpeg, Python 3 (`pillow`, `numpy`; `faster-whisper` for transcripts), Node.js 18+.

### Use a style
`/kallaway path/to/raw-video.mp4` (or `/kallaway:kallaway` if the short name is taken).

### Create your own style
`/cut-by-example:learn path/to/references my-style` → review `./cbe-styles/my-style/` → test with
`claude --plugin-dir ./cbe-styles/my-style` → share with `/cut-by-example:publish`.

### Repository layout
```
.claude-plugin/marketplace.json        the library catalog
plugins/cut-by-example/                the engine
  skills/{learn,plan,edit,publish,styles}
  scripts/                             cbe_study, cbe_scenes, cbe_sheet, cbe_transcribe, cbe_measure,
                                       cbe_plan, cbe_sfx, cbe_validate_pack, cbe_export_claudeai
  reference/                           scene-table method, style-pack format, quality rules
  templates/real-footage               Remotion template for talking-head / real footage edits
  templates/story-3d                   Remotion + three.js template for 3D story shorts (worked example "A Corda")
plugins/styles/<name>/                 community style packs
```

License: MIT.
