"""Exercise real file replacement and shortcut creation inside a temporary local tree."""
import os, pathlib, runpy, subprocess, tempfile, sys
from unittest.mock import patch
src=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'source').resolve()
real_run=subprocess.run
with tempfile.TemporaryDirectory() as folder:
    root=pathlib.Path(folder)/'SentinelNewsIntelligence'
    (root/'BrowserProfile').mkdir(parents=True)
    keep=[root/'BrowserProfile'/'marker',root/'video-secrets.json',root/'local-backup.json']
    for f in keep:f.write_text('test only')
    (root/'index.html').write_text('old')
    def shell(args,**kw):
        assert pathlib.Path(kw['env']['CC_HOME'])==root
        if 'Stop-Process' in args[-1]:return
        assert 'CreateShortcut' in args[-1] and "[Environment]::GetFolderPath('Desktop')" in args[-1]
        args[-1]=args[-1].replace("[Environment]::GetFolderPath('Desktop')","$env:CC_HOME")
        return real_run(args,**kw)
    def main_script():
        with patch.dict(os.environ,LOCALAPPDATA=folder),patch.object(subprocess,'run',shell),patch.object(subprocess,'Popen',new=isolated_launch):
            runpy.run_path(str(src/'install.py'))
    popen=subprocess.Popen
    def isolated_launch(args,**kw):
        if args[0]=='powershell.exe':return popen(args,**kw)
        assert args[1]==str(root/'launcher.pyw')
    main_script()
    assert (root/'Sentinel News Intelligence.lnk').is_file()
    for f in keep:assert f.read_text()=='test only'
    for n in ['index.html','feeds.json','launcher.pyw','live_video.py','windy_config.py','gesture_runtime.py','gesture-worker.js','GESTURE-SOURCE.md']:
        assert (root/n).read_bytes()==(src/n).read_bytes()
    print('PASS temporary installer + redirected Windows shortcut, profile, backup and credentials preserved. Restart and launch intercepted.')

