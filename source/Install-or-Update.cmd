@echo off
cd /d "%~dp0"
where py.exe >nul 2>&1
if not errorlevel 1 (
  py -3 install.py
) else (
  where python.exe >nul 2>&1
  if errorlevel 1 (
    echo Python 3.9 or newer is required. Install it from python.org and run this again.
    pause
    exit /b 1
  )
  python install.py
)
if errorlevel 1 echo Installation failed. Review the error above.
pause
