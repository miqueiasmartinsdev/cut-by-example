"""Export a style pack's skill folder as a .zip you can upload in Claude.ai (Settings > Capabilities > Skills).
In Claude.ai the pack works for studying and planning; rendering needs Claude Code.

Usage: python cbe_export_claudeai.py <pack_dir> [out.zip]
"""
import os, sys, zipfile
pack = sys.argv[1]
sk = os.path.join(pack, 'skills'); name = os.listdir(sk)[0]
out = sys.argv[2] if len(sys.argv) > 2 else f'{name}.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(os.path.join(sk, name)):
        for f in files:
            p = os.path.join(root, f); z.write(p, os.path.join(name, os.path.relpath(p, os.path.join(sk, name))))
print('->', out)
