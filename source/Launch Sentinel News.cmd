@echo off
setlocal
set "CC_HOME=%LOCALAPPDATA%\SentinelNewsIntelligence"
if not exist "%CC_HOME%\launcher.pyw" (
  echo Sentinel News is not installed. Run Install-or-Update.cmd first.
  pause
  exit /b 1
)
set "CC_PY="
if exist "%CC_HOME%\python-path.txt" set /p CC_PY=<"%CC_HOME%\python-path.txt"
if defined CC_PY if exist "%CC_PY%" goto launch
where py.exe >nul 2>&1
if not errorlevel 1 (
  start "Sentinel News" /min py.exe -3 "%CC_HOME%\launcher.pyw"
  exit /b 0
)
where python.exe >nul 2>&1
if not errorlevel 1 (
  start "Sentinel News" /min python.exe "%CC_HOME%\launcher.pyw"
  exit /b 0
)
echo Python could not be located. Run Install-or-Update.cmd again.
pause
exit /b 1
:launch
start "Sentinel News" /min "%CC_PY%" "%CC_HOME%\launcher.pyw"
