"""Bundle the desktop and portable app from the same pinned inputs."""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
engine = root.parent / 'node_modules/maplibre-gl'
version = '5.20.2'
vendor_hashes = {
    'maplibre-gl.js':'be56f499e53cec30296f8c6c2603f8f1fa4e3e02f0d68acb172092ec635d1f7a',
    'maplibre-gl.css':'761a1130f0960ea369d917ec843f7d1af5ca1dcf27701aef1d9d59821b3bab25',
    'LICENSE.txt':'ee5fc05a0677eaf69601d2c7db0d9ecd6cc27c3abc1d0733bc9ed34707cf8ef2'
}
# Optional verified reuse of the unchanged vendor distribution from Alpha 10.
# Normal builds continue to use npm ci and the original pinned file hashes.
reuse = None
if len(sys.argv)>1:
    if len(sys.argv)!=3 or sys.argv[1]!='--reuse-maplibre-from':raise SystemExit('Usage: build.py [--reuse-maplibre-from verified-alpha10.html]')
    prior=Path(sys.argv[2]).read_text('utf8')
    css=next((x for x in re.findall(r'<style>(.*?)</style>',prior,re.S) if hashlib.sha256(x.encode()).hexdigest()==vendor_hashes['maplibre-gl.css']),None)
    script=re.findall(r'<script>(.*?)</script>',prior,re.S)[0]
    if css is None or base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()!='WVm0XNOnva4HtoOXhf/WqCl3wa86ZAu7PzwiQJFkuBc=':
        raise SystemExit('Previous vendor bundle did not match the verified Alpha 10 distribution')
    reuse=(css,script)
else:
    if json.loads((engine/'package.json').read_text('utf8'))['version'] != version:
        raise SystemExit('Unexpected MapLibre version. Run npm ci --ignore-scripts.')
html = (root/'app.template.html').read_text('utf8')
if reuse:
    html=html.replace('<style>{{maplibre-gl.css}}</style>','<style>'+reuse[0]+'</style>').replace('<script>/* MapLibre GL JS 5.20.2\n{{LICENSE.txt}}\n*/\n{{maplibre-gl.js}}</script>','<script>'+reuse[1]+'</script>')
modules = ('live-video.css','live-video.js','geo.js','cartography.js','geo.css',
           'workspace.js','workspace.css','consoles.js','consoles.css','ui.js',
           'theme.css','storage.js','reports.js','atlas-data.js','desk.js',
           'domains.js','windy-settings.js','metrics.js','model-releases.js','model-releases.css','orbital.js','orbital.css','market.js','market.css','ai-frontier.js','ai-frontier.css','collection-control.js','gesture-metrics.js','gesture.js','gesture.css','maplibre-gl.css','maplibre-gl.js','LICENSE.txt')
for filename in modules:
    if reuse and filename in vendor_hashes:continue
    directory = engine/'dist' if filename in vendor_hashes else root
    if filename in vendor_hashes and hashlib.sha256((directory/filename).read_bytes()).hexdigest()!=vendor_hashes[filename]:
        raise SystemExit('Unexpected MapLibre file '+filename)
    content = (directory/filename).read_text('utf-8-sig')
    if filename.endswith('.js'):
        content = content.split('//# sourceMappingURL=')[0].replace('</script', '<\\/script')
    token = '{{'+filename+'}}'
    if html.count(token)!=1:
        raise SystemExit('Expected one inclusion of '+filename)
    html = html.replace(token,content)

def script_hash(body):
    digest = hashlib.sha256(body.encode('utf8')).digest()
    return "'sha256-"+base64.b64encode(digest).decode('ascii')+"'"

scripts = re.findall(r'<script>(.*?)</script>',html,re.S)
if len(scripts)!=3:
    raise SystemExit('Review the changed script inventory.')
origins = set()
for feed in json.loads((root/'feeds.json').read_text('utf8')):
    url = urlsplit(feed)
    if url.scheme!='https' or not re.fullmatch(r'[a-z0-9.-]+',url.netloc):
        raise SystemExit('Review unexpected source origin')
    origins.add('https://'+url.netloc)
policy = [
    "default-src 'none'", "base-uri 'none'", "form-action 'none'", "object-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval' "+' '.join(map(script_hash,scripts))+" https://www.youtube.com/iframe_api https://www.youtube.com/s/player/",
    "style-src 'unsafe-inline'", "worker-src 'self' blob:", "font-src data:",
    "img-src 'self' data: blob: https:", "media-src https: blob:",
    "connect-src 'self' blob: https://tiles.openfreemap.org "+' '.join(sorted(origins)),
    "frame-src https://www.youtube-nocookie.com https://webcams.windy.com https://www.windy.com https://windy.com https://api.windy.com https://eyes.nasa.gov"
]
html = html.replace('{{CSP}}','; '.join(policy))
if re.search(r'\{\{[\w.-]+\}\}',html):
    raise SystemExit('Unresolved build token')
(root/'index.html').write_bytes(html.encode('utf8'))
(root/'README.txt').write_bytes((root/'README.md').read_text('utf8').replace('\n','\r\n').encode('utf8'))
