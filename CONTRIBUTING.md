# Contributing a style pack · Contribuindo com um estilo

1. Create the pack with `/cut-by-example:learn` and review it carefully (your corrections make it good).
2. Validate: `python plugins/cut-by-example/scripts/cbe_validate_pack.py plugins/styles/<name>`.
3. Add it under `plugins/styles/<name>/` and one entry in `.claude-plugin/marketplace.json`.
4. Open a pull request. Validation runs locally with the script above (a ready GitHub Actions workflow is in docs/validate-workflow.yml).

## Rules
- **No third-party footage, screenshots, logos or brand marks.** Only your analysis and assets you made or may redistribute
  (fonts with an open licence, backgrounds you generated). Recreated SVG keyframes are welcome.
- A pack named after a person describes a style **inspired by** their public work. Say so in the description.
  Never claim to be them or to be endorsed by them. Packs that impersonate will be removed.
- Keep files small (< 2 MB each). Write `style.md` with numbers, not just adjectives.

## Regras (PT)
Sem vídeos, prints, logos ou marcas de terceiros. Só a sua análise e materiais recriados ou com licença livre.
Pacote com nome de pessoa = estilo "inspirado em", nunca em nome dela. Arquivos < 2 MB.
