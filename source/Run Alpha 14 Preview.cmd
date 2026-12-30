@echo off
setlocal
cd /d "%~dp0"
where py.exe >nul 2>&1
if not errorlevel 1 (
  py -3 launcher.pyw --preview --alpha14 --gestures --right
) else (
  python launcher.pyw --preview --alpha14 --gestures --right
)
if errorlevel 1 pause
