# Run in the PowerShell session from which you will launch Claude Code.
$ErrorActionPreference = 'Stop'

function Test-Application {
    param([string]$Name, [string[]]$Arguments)
    $command = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue
    if (-not $command) { return $false }

    $ErrorActionPreference = 'Continue'
    $PSNativeCommandUseErrorActionPreference = $false
    & $command.Source @Arguments 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
}

function Install-Dependency {
    param([string]$PackageId)
    if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
        throw "WinGet is needed to install $PackageId. Install or update App Installer, then rerun setup."
    }

    Write-Host "Installing $PackageId with WinGet..."
    winget.exe install --id $PackageId --exact --source winget
    if ($LASTEXITCODE -ne 0) {
        throw "WinGet could not install $PackageId (exit code $LASTEXITCODE)."
    }

    $registeredPaths = @(
        [Environment]::GetEnvironmentVariable('Path', 'Machine')
        [Environment]::GetEnvironmentVariable('Path', 'User')
    ) -join ';'
    $env:Path = (($env:Path + ';' + $registeredPaths) -split ';' |
        Where-Object { $_ } | Select-Object -Unique) -join ';'
}

if ($env:OS -ne 'Windows_NT') {
    throw 'This setup script requires Windows. Follow the manual setup in the README for other systems.'
}

$claude = Get-Command claude.exe, claude.cmd, claude -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $claude) {
    throw 'Install Claude Code first: https://code.claude.com/docs/en/setup'
}
$claudeVersion = (& $claude --version | Out-String)
$versionMatch = [regex]::Match($claudeVersion, '\d+\.\d+\.\d+')
if ($LASTEXITCODE -ne 0 -or -not $versionMatch.Success -or
    [version]$versionMatch.Value -lt [version]'2.1.292') {
    throw 'Update Claude Code to version 2.1.292 or later, then rerun setup.'
}

$pythonCheck = @('-c', 'import sys; raise SystemExit(sys.version_info < (3, 9))')
$nodeCheck = @('-e', 'process.exit(parseInt(process.versions.node, 10) < 18 ? 1 : 0)')
$ffmpegCheck = @('-version')

if (-not (Test-Application python.exe $pythonCheck)) { Install-Dependency Python.Python.3.12 }
if (-not (Test-Application node.exe $nodeCheck) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    Install-Dependency OpenJS.NodeJS.LTS
}
if (-not (Test-Application ffmpeg.exe $ffmpegCheck) -or -not (Test-Application ffprobe.exe $ffmpegCheck)) {
    Install-Dependency Gyan.FFmpeg
}

if (-not (Test-Application python.exe $pythonCheck) -or
    -not (Test-Application node.exe $nodeCheck) -or
    -not (Get-Command npm.cmd -ErrorAction SilentlyContinue) -or
    -not (Test-Application ffmpeg.exe $ffmpegCheck) -or
    -not (Test-Application ffprobe.exe $ffmpegCheck)) {
    throw 'A dependency is still missing from PATH. Open a fresh PowerShell session and rerun setup.'
}

python.exe -m pip install pillow numpy faster-whisper
if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }

& $claude plugin install kallaway --marketplace miqueiasmartinsdev/cut-by-example --scope user
if ($LASTEXITCODE -ne 0) { throw 'The Claude Code plugin installation failed.' }

& $claude plugin marketplace update cut-by-example
if ($LASTEXITCODE -ne 0) { throw 'Could not refresh the Cut by Example marketplace.' }

foreach ($plugin in @('cut-by-example@cut-by-example', 'kallaway@cut-by-example')) {
    & $claude plugin update $plugin --scope user
    if ($LASTEXITCODE -ne 0) { throw "Could not update $plugin." }
}

Write-Host 'Setup complete. Run claude, then /kallaway:edit ./meu-video.mp4'
