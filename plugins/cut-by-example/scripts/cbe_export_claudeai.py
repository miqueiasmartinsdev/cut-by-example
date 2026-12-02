"""Export a style pack's skill folder as a .zip you can upload in Claude.ai (Settings > Capabilities > Skills).
In Claude.ai the pack works for studying and planning; rendering needs Claude Code.

Usage: python cbe_export_claudeai.py <pack_dir> [out.zip]
"""
import json
import sys
import zipfile
from pathlib import Path

pack = Path(sys.argv[1])
skill = next(path for path in (pack / 'skills').iterdir() if path.is_dir())
manifest = pack / '.claude-plugin' / 'plugin.json'
pack_name = json.loads(manifest.read_text(encoding='utf-8'))['name']
out = sys.argv[2] if len(sys.argv) > 2 else f'{pack_name}.zip'

with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
    for file in skill.rglob('*'):
        if not file.is_file():
            continue
        relative_path = file.relative_to(skill)
        archive_path = Path(pack_name) / relative_path
        if relative_path == Path('SKILL.md') and skill.name != pack_name:
            body = file.read_text(encoding='utf-8')
            body = body.replace(f'name: {skill.name}\n', f'name: {pack_name}\n', 1)
            archive.writestr(archive_path.as_posix(), body)
        else:
            archive.write(file, archive_path)
print('->', out)
