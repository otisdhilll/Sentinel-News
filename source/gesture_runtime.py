"""Optional MediaPipe installation. Only fixed upstream artifacts, no camera data."""
import base64, hashlib, io, json, os, pathlib, tarfile, tempfile, threading, zipfile
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler

VERSION = '0.10.21'
MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
REGISTRY = 'https://registry.npmjs.org/@mediapipe/tasks-vision/' + VERSION
TARBALL = 'https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-' + VERSION + '.tgz'
ASSETS = {'vision_bundle.mjs':'text/javascript; charset=utf-8',
          'wasm/vision_wasm_internal.js':'text/javascript; charset=utf-8',
          'wasm/vision_wasm_internal.wasm':'application/wasm',
          'wasm/vision_wasm_nosimd_internal.js':'text/javascript; charset=utf-8',
          'wasm/vision_wasm_nosimd_internal.wasm':'application/wasm',
          'hand_landmarker.task':'application/octet-stream'}
ROOT = pathlib.Path(__file__).resolve().parent / ('gesture-runtime-'+VERSION)
LOCK = threading.Lock()
STATE = {'phase':'idle','message':''}
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def get(url,limit):
    opener=build_opener(ProxyHandler({}),NoRedirect())
    with opener.open(Request(url,headers={'User-Agent':'SentinelNews/3.0 gesture setup','Accept-Encoding':'identity'}),timeout=35) as r:
        data=r.read(limit+1)
    if not data or len(data)>limit:raise ValueError('Unexpected upstream asset size')
    return data

def ready():
    try:
        meta=json.loads((ROOT/'manifest.json').read_text('utf8'))
        return meta['version']==VERSION and all((ROOT/n).is_file() and (ROOT/n).stat().st_size==meta['sizes'][n] for n in ASSETS)
    except (OSError,ValueError,KeyError,TypeError):return False

def status():
    with LOCK:
        if STATE['phase']=='installing':return dict(STATE)
        return {'phase':'ready','message':'MediaPipe assets installed locally.'} if ready() else dict(STATE)

def validate_model(model):
    # MediaPipe aligns the embedded TFLite files; leading NUL padding is valid.
    if len(model)<100000:raise ValueError('Hand model download is too small')
    try:
        with zipfile.ZipFile(io.BytesIO(model)) as archive:
            names={'hand_detector.tflite','hand_landmarks_detector.tflite'}
            if not names.issubset(archive.namelist()):raise ValueError('Hand model archive is missing expected TFLite files')
            for name in names:
                info=archive.getinfo(name)
                if not 8<info.file_size<20_000_000 or info.compress_type!=zipfile.ZIP_STORED:
                    raise ValueError('Unexpected embedded model size or compression')
                with archive.open(info) as f:
                    if f.read(8)[4:8]!=b'TFL3':raise ValueError('Invalid embedded TFLite model')
            if archive.testzip() is not None:raise ValueError('Hand model archive checksum failed')
    except zipfile.BadZipFile as exc:
        raise ValueError('Hand model is not a valid ZIP bundle') from exc

def install():
    stage='npm package metadata'
    try:
        meta=json.loads(get(REGISTRY,2_000_000)); dist=meta['dist']
        if meta['version']!=VERSION or dist['tarball']!=TARBALL or not dist['integrity'].startswith('sha512-'):
            raise ValueError('Unexpected package metadata')
        stage='npm runtime download'
        with LOCK:STATE['message']='Downloading MediaPipe runtime…'
        blob=get(TARBALL,75_000_000)
        if 'sha512-'+base64.b64encode(hashlib.sha512(blob).digest()).decode()!=dist['integrity']:
            raise ValueError('Package integrity check failed')
        stage='runtime archive extraction'
        ROOT.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=ROOT) as temp:
            tmp=pathlib.Path(temp)
            with tarfile.open(fileobj=io.BytesIO(blob),mode='r:gz') as tar:
                # Never extract paths from the archive. Copy exact regular files only.
                for n in ASSETS:
                    if n=='hand_landmarker.task':continue
                    member=tar.getmember('package/'+n)
                    if not member.isfile() or not 0<member.size<40_000_000:raise ValueError('Invalid package asset')
                    dest=tmp/n;dest.parent.mkdir(parents=True,exist_ok=True)
                    dest.write_bytes(tar.extractfile(member).read())
                for name in ('LICENSE','LICENSE.txt','NOTICE','NOTICE.txt'):
                    try:
                        m=tar.getmember('package/'+name)
                        if m.isfile() and m.size<100000:(tmp/name).write_bytes(tar.extractfile(m).read())
                    except KeyError:pass
            with LOCK:STATE['message']='Downloading the Google hand-landmark model…'
            stage='Google hand model download'
            model=get(MODEL_URL,20_000_000)
            stage='hand model validation'
            validate_model(model)
            stage='saving local assets'
            (tmp/'hand_landmarker.task').write_bytes(model)
            manifest={'version':VERSION,'sizes':{},'sha256':{},'package_integrity':dist['integrity'],'model_url':MODEL_URL}
            for n in ASSETS:
                data=(tmp/n).read_bytes();manifest['sizes'][n]=len(data);manifest['sha256'][n]=hashlib.sha256(data).hexdigest()
                dest=ROOT/n;dest.parent.mkdir(parents=True,exist_ok=True);os.replace(tmp/n,dest)
            for name in ('LICENSE','LICENSE.txt','NOTICE','NOTICE.txt'):
                if (tmp/name).exists():os.replace(tmp/name,ROOT/name)
            (tmp/'manifest.json').write_text(json.dumps(manifest,indent=2),'utf8');os.replace(tmp/'manifest.json',ROOT/'manifest.json')
        with LOCK:STATE.update(phase='ready',message='MediaPipe assets installed locally.')
    except Exception as exc:
        # Show actionable diagnostics without exposing machine paths or credentials.
        if isinstance(exc, ValueError):detail=str(exc) if type(exc) is ValueError else 'Invalid response format'
        elif hasattr(exc,'code'):detail='HTTP '+str(exc.code)
        elif isinstance(exc,KeyError):detail='Expected package entry missing: '+str(exc.args[0])[:100]
        elif isinstance(exc,PermissionError):detail='Local folder access denied'
        else:detail=type(exc).__name__
        with LOCK:STATE.update(phase='error',message='Setup failed at '+stage+': '+detail+'. Retry setup.')

def start():
    with LOCK:
        if STATE['phase']=='installing':return dict(STATE)
        if ready():return {'phase':'ready','message':'MediaPipe assets installed locally.'}
        STATE.update(phase='installing',message='Downloading and verifying MediaPipe '+VERSION+'…')
        threading.Thread(target=install,daemon=True).start()
        return dict(STATE)
