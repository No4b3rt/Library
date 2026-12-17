# Render the sample exercise (seated dumbbell overhead press = app slug shoulder-press-dumbbell):
# start + lockout stills, the motion frames and the app loop assets, all under out\sample\<v2|v3>\.
#   render-sample.bat [-Quick] [-V3] [-Device auto|cpu|gpu] [-StillsOnly | -LoopOnly]
#   -Quick  small/fast smoke test        -V3  use v3\render_press_v3.py (work in progress)
param(
    [switch]$Quick,
    [switch]$V3,
    [ValidateSet('auto', 'cpu', 'gpu')][string]$Device = 'auto',
    [switch]$StillsOnly,
    [switch]$LoopOnly
)
# 'Continue', not 'Stop': Windows PowerShell 5.1 turns every stderr line of a native program (git, curl, pip,
# Blender's Python warnings) into an error record when its own output is redirected (e.g. when Claude Code runs
# this script), and 'Stop' would then abort on harmless warnings. Native failures are checked with $LASTEXITCODE;
# cmdlets that must not fail use -ErrorAction Stop.
$ErrorActionPreference = 'Continue'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root -ErrorAction Stop

$B = $env:BLENDER
if (-not $B -and (Test-Path (Join-Path $Root '.blender-path'))) { $B = (Get-Content (Join-Path $Root '.blender-path') -Raw -Encoding UTF8).Trim() }
if (-not $B) { $c = Get-Command blender.exe -ErrorAction SilentlyContinue; if ($c) { $B = $c.Source } }
if (-not $B -or -not (Test-Path $B)) { Write-Host 'Blender not found: run setup.bat first (or set BLENDER).' -ForegroundColor Red; exit 1 }

$ver = if ($V3) { 'v3' } else { 'v2' }
# absolute paths built with Path.Combine: independent of the current directory, spaces are fine
$script = if ($V3) { [IO.Path]::Combine($Root, 'v3', 'render_press_v3.py') } else { [IO.Path]::Combine($Root, 'v2', 'render_press.py') }
$encode = [IO.Path]::Combine($Root, 'core', 'encode_loop.py')
$slug = 'shoulder-press-dumbbell'
$out = [IO.Path]::Combine($Root, 'out', 'sample', $ver)
$stillsDir = Join-Path $out 'stills'; $framesDir = Join-Path $out 'frames'; $finalDir = Join-Path $out 'final'
if ($Quick) {
    $still = @('--res', '540x675', '--ss', '1', '--spp', '24'); $loop = @('--res', '360x450', '--spp', '12', '--nf', '8')
} else {
    $still = @('--res', '1080x1350', '--ss', '2', '--spp', '128'); $loop = @('--res', '720x900', '--spp', '48', '--nf', '24')
}
$sw = [Diagnostics.Stopwatch]::StartNew()
if (-not $LoopOnly) {
    & $B -b --python-exit-code 1 --python $script -- --device $Device --mode stills @still --ks '0,1' --tag $slug --out $stillsDir
    if ($LASTEXITCODE) { Write-Host '[render-sample] stills failed' -ForegroundColor Red; exit 1 }
}
if (-not $StillsOnly) {
    & $B -b --python-exit-code 1 --python $script -- --device $Device --mode frames @loop --out $framesDir
    if ($LASTEXITCODE) { Write-Host '[render-sample] frames failed' -ForegroundColor Red; exit 1 }
    & $B -b --factory-startup --python-exit-code 1 --python $encode -- --frames $framesDir --out $finalDir --name $slug --fps 20
    if ($LASTEXITCODE) { Write-Host "[render-sample] encoding failed (ffmpeg missing? winget install Gyan.FFmpeg) - frames are in $framesDir" -ForegroundColor Yellow }
}
Write-Host ("[render-sample] done in {0:N0} s -> {1}" -f $sw.Elapsed.TotalSeconds, $out) -ForegroundColor Cyan
