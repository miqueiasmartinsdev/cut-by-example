# Local setup

Check only the tools needed for the current step:

- **Study references:** FFmpeg and ffprobe, Python 3.9+, Pillow and NumPy.
- **Transcribe speech:** FFmpeg, Python 3.9+ and faster-whisper. Transcription is optional when studying reference videos.
- **Render:** FFmpeg and ffprobe, Python 3.9+ with Pillow and NumPy, Node.js 18+ and npm.

Use the same Python interpreter for package installation and the pipeline scripts. If it is named `python3` on the current machine, use that name in place of `python`. Check imports and install only the missing libraries with `python -m pip install <packages>` (`pillow`, `numpy`, `faster-whisper`).

On Windows, if WinGet is available, install only missing system tools with `winget install --exact --id <id>`. Use `Gyan.FFmpeg`, `Python.Python.3.12` or `OpenJS.NodeJS.LTS` as needed. On other systems, use an available package manager or provide the install command if installation is unavailable in the current session. Follow the session’s tool permissions.

Recheck tools after installing. If the existing Windows session still cannot see a newly installed tool, ask the user to reopen Claude Code. If transcription alone is unavailable while learning, continue with the visual analysis and report that omission.
