@echo off
setlocal
cd /d "%~dp0"
where py.exe >nul 2>&1
if not errorlevel 1 (
  py -3 launcher.pyw --preview
) else (
  python launcher.pyw --preview
)
if errorlevel 1 pause
