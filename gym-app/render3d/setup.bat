@echo off
rem Windows wrapper: runs setup.ps1 with PowerShell (execution policy bypassed for this script only).
rem Arguments are passed through, e.g.  setup.bat -Blender "D:\Blender\blender.exe"
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1" %*
set "RC=%ERRORLEVEL%"
rem keep the window open only when started by double-click (Explorer); set TANQ_NOPAUSE=1 to never pause
if defined TANQ_NOPAUSE goto end
echo %cmdcmdline% | "%SystemRoot%\System32\find.exe" /i "%~0" >nul
if not errorlevel 1 pause
:end
exit /b %RC%
