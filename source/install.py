"""Install/update the local Windows app without erasing its browser profile."""
import os, pathlib, shutil, subprocess, sys
if os.name!='nt':raise SystemExit('This installer is for Windows.')
if sys.version_info<(3,9):raise SystemExit('Python 3.9 or later is required.')
src=pathlib.Path(__file__).resolve().parent
root=pathlib.Path(os.environ['LOCALAPPDATA'])/'SentinelNewsIntelligence'
root.mkdir(parents=True,exist_ok=True)
for name in ('index.html','feeds.json','launcher.pyw','command-center.ico','README.txt','live_video.py','windy_config.py','gesture_runtime.py','gesture-worker.js','video-secrets.example.json','VIDEO-MODULE.md','GESTURE-SOURCE.md'):
    dest=root/name;temp=root/(name+'.new');shutil.copy2(src/name,temp);os.replace(temp,dest)
pythonw=pathlib.Path(sys.executable).with_name('pythonw.exe')
if not pythonw.is_file():pythonw=pathlib.Path(sys.executable)
env=dict(os.environ,CC_TARGET=str(pythonw),CC_SCRIPT=str(root/'launcher.pyw'),CC_HOME=str(root),CC_ICON=str(root/'command-center.ico'))
ps=r'''$ErrorActionPreference='Stop'; $desktop=[Environment]::GetFolderPath('Desktop'); $shell=New-Object -ComObject WScript.Shell; $shortcut=$shell.CreateShortcut((Join-Path $desktop 'Sentinel News Intelligence.lnk')); $shortcut.TargetPath=$env:CC_TARGET; $shortcut.Arguments='"'+$env:CC_SCRIPT+'"'; $shortcut.WorkingDirectory=$env:CC_HOME; $shortcut.IconLocation=$env:CC_ICON+',0'; $shortcut.Description='Sentinel News Intelligence - local desktop app'; $shortcut.Save()'''
subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',ps],env=env,check=True)
print('Installed/updated:',root)
print('Desktop shortcut: Sentinel News Intelligence')
print('Existing local BrowserProfile was preserved.')
# Record the actual interpreter used for installation for reliable future launches.
(root/'python-path.txt').write_text(str(sys.executable),encoding='utf-8')
# Restart only our own installed Python launcher, so backend updates take effect.
# Other Python processes and browser profiles are untouched.
restart=r'''$ErrorActionPreference='Stop'; Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('python.exe','pythonw.exe') -and $_.CommandLine -and $_.CommandLine.IndexOf($env:CC_SCRIPT,[StringComparison]::OrdinalIgnoreCase) -ge 0 } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction Stop }'''
try:subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',restart],env=env,check=True,timeout=20)
except Exception:print('Could not restart existing crawler automatically. Close the app and relaunch after the old crawler exits.')
print('Opening Sentinel News Intelligence...')
subprocess.Popen([str(pythonw),str(root/'launcher.pyw')],cwd=str(root))
