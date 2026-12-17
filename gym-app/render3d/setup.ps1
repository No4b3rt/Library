# render3d setup for Windows 10/11 (PowerShell 5.1+). Finds Blender, fetches the MakeHuman (CC0) data,
# installs Pillow for Blender's own Python, checks ffmpeg and the Cycles GPU. Safe to re-run.
#   setup.bat                      (double-click), or:
#   powershell -ExecutionPolicy Bypass -File setup.ps1 [-Blender "D:\Blender\blender.exe"]
# Env overrides: BLENDER, TANQ_MH_DATA (existing makehuman\data folder), MH_REF (MakeHuman commit)
param([string]$Blender = $env:BLENDER)

# 'Continue', not 'Stop': Windows PowerShell 5.1 turns every stderr line of a native program (git, curl, pip,
# Blender's Python warnings) into an error record when its own output is redirected (e.g. when Claude Code runs
# this script), and 'Stop' would then abort on harmless warnings. Native failures are checked with $LASTEXITCODE;
# cmdlets that must not fail use -ErrorAction Stop.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
# Windows PowerShell 5.1 defaults to TLS 1.0/1.1, which GitHub refuses (only matters for the zip fallback)
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root -ErrorAction Stop
$MhRepo = 'https://github.com/makehumancommunity/makehuman'
$MhRef = if ($env:MH_REF) { $env:MH_REF } else { 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482' }  # master 2024-06-26
$MhPaths = @('makehuman/data/3dobjs', 'makehuman/data/targets', 'makehuman/data/rigs')

function Say($m) { Write-Host "[setup] $m" -ForegroundColor Cyan }
function Warn($m) { Write-Host "[setup] WARNING: $m" -ForegroundColor Yellow }
function Die($m) { Write-Host "[setup] ERROR: $m" -ForegroundColor Red; exit 1 }

# ------------------------------------------------------------------ 1. Blender
function Find-Blender {
    param([string]$Hint)
    if ($Hint -and (Test-Path $Hint -PathType Leaf)) { return (Resolve-Path $Hint).Path }
    $saved = Join-Path $Root '.blender-path'
    if (Test-Path $saved) { $p = (Get-Content $saved -Raw -Encoding UTF8).Trim(); if ($p -and (Test-Path $p -PathType Leaf)) { return $p } }
    $cmd = Get-Command blender.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $cands = @()
    foreach ($pf in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, 'C:\Program Files')) {
        if ($pf) { $cands += Get-ChildItem -Path (Join-Path $pf 'Blender Foundation\Blender*\blender.exe') -ErrorAction SilentlyContinue }
    }
    # newest version first (folder names like "Blender 5.3")
    $best = $cands | Sort-Object { try { [version](($_.Directory.Name -replace '[^0-9.]', '') + '.0') } catch { [version]'0.0' } } -Descending | Select-Object -First 1
    if ($best) { return $best.FullName }
    # Steam (default library + extra libraries from libraryfolders.vdf)
    $steamRoots = @()
    foreach ($k in @('HKCU:\Software\Valve\Steam', 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam')) {
        $sp = (Get-ItemProperty $k -ErrorAction SilentlyContinue)
        if ($sp.SteamPath) { $steamRoots += $sp.SteamPath }
        if ($sp.InstallPath) { $steamRoots += $sp.InstallPath }
    }
    $steamRoots += 'C:\Program Files (x86)\Steam'
    $libs = @()
    foreach ($s in ($steamRoots | Select-Object -Unique)) {
        $libs += $s
        $vdf = Join-Path $s 'steamapps\libraryfolders.vdf'
        if (Test-Path $vdf) {
            foreach ($m in [regex]::Matches((Get-Content $vdf -Raw), '"path"\s+"([^"]+)"')) { $libs += ($m.Groups[1].Value -replace '\\\\', '\') }
        }
    }
    foreach ($l in ($libs | Select-Object -Unique)) {
        $p = Join-Path $l 'steamapps\common\Blender\blender.exe'
        if (Test-Path $p) { return $p }
    }
    # .blend file association
    $assoc = (Get-ItemProperty 'Registry::HKEY_CLASSES_ROOT\blendfile\shell\open\command' -ErrorAction SilentlyContinue).'(default)'
    if ($assoc -and $assoc -match '"([^"]+blender(-launcher)?\.exe)"') {
        $p = $Matches[1] -replace 'blender-launcher\.exe$', 'blender.exe'
        if (Test-Path $p) { return $p }
    }
    return $null
}

$B = Find-Blender $Blender
if (-not $B) { Die 'Blender not found. Install Blender 5.x from blender.org (or Steam), or run: setup.bat -Blender "C:\path\to\blender.exe" (or set BLENDER).' }
if ($B -match 'blender-launcher\.exe$') { $B = $B -replace 'blender-launcher\.exe$', 'blender.exe' }
# UTF8 (not ASCII): the path may contain Polish letters, e.g. C:\Users\<name>\Downloads\blender-5.3...
Set-Content -Path (Join-Path $Root '.blender-path') -Value $B -Encoding UTF8
$verOut = & $B -b --factory-startup --version | Out-String
if ($verOut -notmatch 'Blender (\d+)\.(\d+)') { Die "could not run `"$B`" --version" }
$maj = [int]$Matches[1]; $min = [int]$Matches[2]
Say "Blender $maj.$min at $B"
if ($maj -lt 4 -or ($maj -eq 4 -and $min -lt 2)) { Die "Blender >= 4.2 required (found $maj.$min)" }
if ($maj -lt 5) { Warn "Blender $maj.$min is older than 5.x; the scripts were developed on 5.3.1 - prefer the latest 5.x." }

# ------------------------------------------------------------------ 2. MakeHuman data (CC0, not committed)
function Test-MhData($d) {
    return (Test-Path (Join-Path $d '3dobjs\base.obj')) -and (Test-Path (Join-Path $d 'rigs\default.mhskel')) -and (Test-Path (Join-Path $d 'targets\macrodetails'))
}
$mhDir = Join-Path $Root 'mh'
$mhData = Join-Path $mhDir 'makehuman\data'
if ($env:TANQ_MH_DATA) {
    if (-not (Test-MhData $env:TANQ_MH_DATA)) { Die "TANQ_MH_DATA=$($env:TANQ_MH_DATA) does not look like makehuman\data" }
    Say "MakeHuman data (TANQ_MH_DATA): $($env:TANQ_MH_DATA)"
} elseif (Test-MhData $mhData) {
    Say 'MakeHuman data present: mh\makehuman\data'
} elseif (Get-Command git -ErrorAction SilentlyContinue) {
    Say "sparse-fetching MakeHuman data ($MhRef, ~130 MB) into mh\ ..."
    if (Test-Path $mhDir) { Remove-Item -Recurse -Force $mhDir -ErrorAction Stop }
    git init -q $mhDir; if ($LASTEXITCODE) { Die 'git init failed' }
    git -C $mhDir remote add origin $MhRepo
    git -C $mhDir config core.longpaths true
    git -C $mhDir config core.autocrlf false   # keep the MakeHuman text files byte-identical to Linux
    git -C $mhDir sparse-checkout set --cone @MhPaths; if ($LASTEXITCODE) { Die 'git sparse-checkout failed (need git >= 2.27)' }
    git -C $mhDir fetch -q --depth 1 --filter=blob:none origin $MhRef; if ($LASTEXITCODE) { Die 'git fetch failed (network?)' }
    git -C $mhDir -c advice.detachedHead=false checkout -q FETCH_HEAD; if ($LASTEXITCODE) { Die 'git checkout failed' }
    if (-not (Test-MhData $mhData)) { Die 'MakeHuman sparse checkout incomplete' }
    Say 'MakeHuman data OK'
} else {
    Say 'git not found: downloading the MakeHuman zip from GitHub (large, a few minutes) ...'
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ('tanq-mh-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tmp -ErrorAction Stop | Out-Null
    $zip = Join-Path $tmp 'mh.zip'
    $url = "https://codeload.github.com/makehumancommunity/makehuman/zip/$MhRef"
    if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
        curl.exe -fL --retry 3 -o $zip $url; if ($LASTEXITCODE) { Die "download failed (curl exit $LASTEXITCODE): $url" }
    } else { Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing }
    if (-not (Test-Path $zip)) { Die 'download failed' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $prefixes = $MhPaths | ForEach-Object { "makehuman-$MhRef/$_/" }
    $za = [IO.Compression.ZipFile]::OpenRead($zip)
    try {
        foreach ($e in $za.Entries) {
            $hit = $false
            foreach ($p in $prefixes) { if ($e.FullName.StartsWith($p)) { $hit = $true; break } }
            if (-not $hit -or $e.Name -eq '') { continue }
            $rel = $e.FullName.Substring(("makehuman-$MhRef/").Length)
            $dst = Join-Path $mhDir ($rel -replace '/', '\')
            New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) -ErrorAction Stop | Out-Null
            [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $dst, $true)
        }
    } catch { Die "zip extract failed: $_" } finally { $za.Dispose() }
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
    if (-not (Test-MhData $mhData)) { Die 'MakeHuman zip extract incomplete' }
    Say 'MakeHuman data OK'
}

# ------------------------------------------------------------------ 3. Pillow for Blender's Python (no admin, no system Python)
& $B -b --factory-startup --python-exit-code 1 --python (Join-Path $Root 'tools\install_pydeps.py')
if ($LASTEXITCODE) { Die 'Pillow install failed (see above). Offline? Re-run later.' }

# ------------------------------------------------------------------ 4. ffmpeg (only for MP4/WebM/WebP loops)
$ff = $env:FFMPEG
if (-not $ff) { $c = Get-Command ffmpeg.exe -ErrorAction SilentlyContinue; if ($c) { $ff = $c.Source } }
if (-not $ff -and $env:LOCALAPPDATA) { $l = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\ffmpeg.exe'; if (Test-Path $l) { $ff = $l } }
if ($ff) { Say "ffmpeg: $ff" } else { Warn 'ffmpeg not found (needed for the MP4/WebM loops). Install:  winget install Gyan.FFmpeg   then open a NEW terminal.' }

# ------------------------------------------------------------------ 5. report (GPU, Pillow, data)
& $B -b --factory-startup --python-exit-code 1 --python (Join-Path $Root 'tools\check_env.py') -- --device auto
if ($LASTEXITCODE) { Die 'environment check failed (see [check] lines above)' }
Say 'done. Next: render-sample.bat   (or: render-sample.bat -Quick  for a fast smoke test)'
