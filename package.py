"""Produce three repeatable, explicitly enumerated distributions."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

base = Path(__file__).resolve().parent
src = base/'source'
out = base/'dist'/'alpha-14.1'
out.mkdir(parents=True,exist_ok=True)
stem = 'Sentinel-News-3.0-alpha-14.1'
subprocess.run([sys.executable,str(src/'build.py'),*sys.argv[1:]],check=True)
if json.loads((src/'video-secrets.example.json').read_text('utf8'))!={'WINDY_API_KEY':'','YOUTUBE_API_KEY':''}:
    raise SystemExit('Expected an empty provider template')
runtime = [
    'Run 3.0 Preview.cmd','Run Alpha 14 Preview.cmd','Install-or-Update.cmd','Launch Sentinel News.cmd',
    'launcher.pyw','install.py','live_video.py','windy_config.py','gesture_runtime.py','gesture-worker.js','feeds.json','command-center.ico',
    'video-secrets.example.json','README.md','VIDEO-MODULE.md','GESTURE-SOURCE.md','CHANGELOG.md','SECURITY.md'
]
modules = [
    '.gitignore','build.py','test_live_video.py','test_release.py','test_windy.py','app.template.html',
    'ui.js','storage.js','reports.js','atlas-data.js','theme.css','desk.js','domains.js',
    'metrics.js','windy-settings.js','geo.js','cartography.js','geo.css','workspace.js','workspace.css',
    'consoles.js','consoles.css','live-video.js','live-video.css','model-releases.js','model-releases.css','orbital.js','orbital.css','market.js','market.css','ai-frontier.js','ai-frontier.css','collection-control.js','gesture.js','gesture-metrics.js','gesture.css'
]
tests = [
    'harness.cjs','consoles.cjs','consoles-live.cjs','embed.cjs','failure.cjs',
    'installer.py','interaction.cjs','lifecycle.cjs','package.cjs','portable.cjs',
    'model-releases.cjs','progressive-feeds.cjs','orbital.cjs','market.cjs','frontier-control.cjs','discovery-map.cjs','gesture.cjs','gesture-bench.cjs','gesture-camera.cjs','gesture-replay.cjs','gesture-pointer.cjs','provider.cjs','storage.cjs','windy.cjs','live.cjs','capture.cjs','clip.cjs'
]
kit = ['.gitignore','README.md','DEV-STATUS.md','PERFORMANCE.md','package.json','package-lock.json','package.py']
kit += ['source/'+name for name in runtime+modules]
kit += ['tests/'+name for name in tests]

def public_bytes(path):
    if path.is_symlink() or base not in path.resolve().parents:
        raise SystemExit('Unexpected input path '+path.name)
    if path.suffix=='.ico':return path.read_bytes()
    text=path.read_text('utf-8-sig')
    if any(marker in text.lower() for marker in ('c:'+'\\users\\','/'+'users/','-----begin '+'private key-----')):
        raise SystemExit('Review local material in '+path.name)
    if path.suffix in ('.cmd','.txt'):text=text.replace('\n','\r\n')
    return text.encode('utf8')

def archive(output,root,names):
    contents={name:public_bytes(root/name) for name in sorted(names)}
    with zipfile.ZipFile(output,'w') as z:
        for name,data in contents.items():
            entry=zipfile.ZipInfo(name,(2026,1,1,0,0,0))
            entry.create_system=3
            entry.external_attr=0o100644<<16
            z.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(output) as z:
        if z.testzip() or z.namelist()!=sorted(names) or any(z.read(n)!=v for n,v in contents.items()):
            raise SystemExit('Archive verification failed')

windows=out/(stem+'-Windows.zip')
portable=out/(stem+'.html')
sources=out/(stem+'-Source.zip')
archive(windows,src,runtime+['index.html','README.txt'])
archive(sources,base,kit)
portable.write_bytes((src/'index.html').read_bytes())
with (out/'SHA256SUMS.txt').open('w',encoding='ascii',newline='\n') as manifest:
    for artifact in (windows,portable,sources):
        print(hashlib.sha256(artifact.read_bytes()).hexdigest(),artifact.name,sep='  ',file=manifest)
        print(artifact.name,artifact.stat().st_size,'bytes')
