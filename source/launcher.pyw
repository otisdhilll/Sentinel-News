"""Sentinel News independent local launcher. Standard-library Python 3 only."""
import live_video
import gesture_runtime
import ctypes, http.server, ipaddress, json, os, pathlib, socket, subprocess, sys, threading, time
from urllib.parse import urlsplit, parse_qs, urljoin
from html.parser import HTMLParser
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
ROOT = pathlib.Path(__file__).resolve().parent
HOST, PORT = '127.0.0.1', (18766 if '--preview' in sys.argv else 8766)
live_video.PREVIEW = '--preview' in sys.argv or '--test-server' in sys.argv
WINDY_TESTS = threading.BoundedSemaphore(1)
if '--preview' in sys.argv and '--side-by-side' in sys.argv:
    PORT = 18768
if '--preview' in sys.argv and '--alpha14' in sys.argv:
    PORT=18772
if '--test-server' in sys.argv:
    if '--serve-only' not in sys.argv: raise SystemExit('Test mode requires --serve-only')
    PORT = 18767
    live_video.TEST_MODE = True
BASE = f'http://{HOST}:{PORT}'
HEALTH = b'sentinel-news-intelligence-v3.0-alpha-14.1'
MAX_BYTES = 3_000_000
ACTIVE = threading.BoundedSemaphore(6)
LAST = time.monotonic()

def allowed_urls():
    return set(json.loads((ROOT / 'feeds.json').read_text(encoding='utf-8')))

def public_url(url, hosts):
    if not url or len(url)>4096 or any(ord(c)<=32 or ord(c)==127 for c in url):
        raise ValueError('Invalid URL')
    u = urlsplit(url)
    if u.scheme != 'https' or not u.hostname or u.username is not None or u.port not in (None,443):
        raise ValueError('HTTPS public feed required')
    if u.hostname not in hosts:
        raise ValueError('Redirect host is not in source index')
    return u

def checked_url(url, hosts):
    u = public_url(url, hosts)
    for address in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(address[4][0]).is_global:
            raise ValueError('Non-public address refused')
    return u

class Redirects(HTTPRedirectHandler):
    max_redirections = 4
    def __init__(self, hosts): self.hosts = hosts
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        checked_url(newurl,self.hosts)
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch_feed(url, configured):
    hosts = {urlsplit(x).hostname for x in configured}
    hosts |= {h[4:] if h.startswith('www.') else 'www.'+h for h in hosts if h}
    checked_url(url,hosts)
    opener = build_opener(ProxyHandler({}),Redirects(hosts))
    request = Request(url,headers={'User-Agent':'SentinelNews/2.0 (public feed reader)','Accept':'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml, */*','Accept-Encoding':'identity'})
    with opener.open(request,timeout=12) as response:
        if response.headers.get('Content-Length') and int(response.headers['Content-Length'])>MAX_BYTES: raise ValueError('Response too large')
        data = response.read(MAX_BYTES+1)
        if len(data)>MAX_BYTES: raise ValueError('Response too large')
        return data

# Public publisher metadata only. No general-purpose URL proxy, cookies, or login.
ARTICLE_DOMAINS = frozenset("reuters.com apnews.com bbc.com bbc.co.uk bloomberg.com cnn.com nytimes.com wsj.com washingtonpost.com ft.com theguardian.com aljazeera.com npr.org axios.com politico.com foxnews.com nbcnews.com cbsnews.com abcnews.go.com news.sky.com france24.com dw.com rferl.org news.usni.org twz.com breakingdefense.com defenseone.com bellingcat.com news.un.org whitehouse.gov war.gov defense.gov state.gov southcom.mil".split())
ARTICLE_HOSTS = ARTICLE_DOMAINS | frozenset('www.'+h for h in ARTICLE_DOMAINS)

class PreviewParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.values={}
    def handle_starttag(self, tag, attrs):
        if tag.lower()!='meta':return
        a=dict(attrs); key=(a.get('property') or a.get('name') or '').lower(); val=a.get('content') or ''
        if key in ('og:image','og:image:secure_url','og:image:url','twitter:image','twitter:image:src','og:video','og:video:secure_url','og:video:url','twitter:player') and val and key not in self.values:
            self.values[key]=val[:4096]

def parse_preview(html, page_url):
    parser=PreviewParser();parser.feed(html); result=[];seen=set()
    for key in ('og:image:secure_url','og:image','og:image:url','twitter:image','twitter:image:src','og:video:secure_url','og:video','og:video:url','twitter:player'):
        if key not in parser.values:continue
        try:
            val=urljoin(page_url,parser.values[key]);u=urlsplit(val)
            if u.scheme!='https' or not u.hostname or u.username or u.password or u.port not in (None,443) or len(val)>4096:continue
            if val in seen or any(x in u.path.lower() for x in ('tracking-pixel','spacer.gif','favicon','logo.','avatar.')):continue
            # Confirm the image URL resolves publicly before handing it to the browser.
            checked_url(val,{u.hostname});seen.add(val)
            if key.startswith('og:video') or key=='twitter:player':
                if not any(m['kind']=='video-link' for m in result):result.append({'kind':'video-link','url':page_url})
            else:result.append({'kind':'image','url':val})
            if len(result)>=4:break
        except (ValueError,OSError):continue
    return result

def fetch_article_preview(url):
    checked_url(url,ARTICLE_HOSTS)
    opener=build_opener(ProxyHandler({}),Redirects(ARTICLE_HOSTS))
    req=Request(url,headers={'User-Agent':'SentinelNews/2.0 (public article preview)','Accept':'text/html,application/xhtml+xml','Accept-Encoding':'identity'})
    with opener.open(req,timeout=10) as res:
        if res.headers.get_content_type() not in ('text/html','application/xhtml+xml'):return []
        # Stop at a bounded prefix; metadata ordinarily lives in the head.
        data=res.read(600_000);charset=res.headers.get_content_charset() or 'utf-8'
        try:html=data.decode(charset,errors='replace')
        except LookupError:html=data.decode('utf-8',errors='replace')
        return parse_preview(html,res.geturl())

class Handler(http.server.BaseHTTPRequestHandler):
    timeout=15
    def handle(self):
        try:super().handle()
        except ConnectionError:pass  # Browser closed while a response was in flight.
    def log_message(self,*args): pass
    def send(self,status,data,kind='text/plain; charset=utf-8'):
        if isinstance(data,str): data=data.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','strict-origin-when-cross-origin' if kind.startswith('text/html') else 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Permissions-Policy','camera=(self), microphone=(), geolocation=()')
        self.send_header('Content-Security-Policy',"frame-ancestors 'none'; connect-src 'self' blob: https://tiles.openfreemap.org")
        try:
            self.end_headers()
            self.wfile.write(data)
        except ConnectionError:pass
    def do_POST(self):
        global LAST
        if self.path=='/api/gesture/setup':
            if (self.headers.get_all('Host')!=[f'{HOST}:{PORT}'] or self.headers.get_all('Origin')!=[BASE] or self.headers.get_all('Sec-Fetch-Site')!=['same-origin']):return self.send(403,'Same-origin requests only')
            if self.headers.get_all('Content-Length') not in (None,['0']) or self.headers.get('Transfer-Encoding'):return self.send(400,'No body expected')
            LAST=time.monotonic()
            return self.send(200,json.dumps(gesture_runtime.start()),'application/json; charset=utf-8')
        if self.path!='/api/settings/windy':return self.send(404,'Not found')
        if (self.headers.get_all('Host')!=[f'{HOST}:{PORT}'] or
            self.headers.get_all('Origin')!=[BASE] or
            self.headers.get_all('Sec-Fetch-Site')!=['same-origin']):
            return self.send(403,'Local requests only')
        if self.headers.get_all('Content-Type')!=['application/json'] or self.headers.get('Transfer-Encoding'):
            return self.send(415,'JSON required')
        sizes=self.headers.get_all('Content-Length') or []
        if len(sizes)!=1 or not sizes[0].isascii() or not sizes[0].isdigit() or len(sizes[0])>4 or not 0<int(sizes[0])<=1024:
            return self.send(400,'Invalid body size')
        if not WINDY_TESTS.acquire(blocking=False):return self.send(429,'Connection test in progress')
        try:
            LAST=time.monotonic()
            data=json.loads(self.rfile.read(int(sizes[0])).decode('utf-8'))
            if not isinstance(data,dict) or set(data)-{'action','key'}:raise ValueError()
            result=live_video.windy_settings(data.get('action'),data.get('key',''))
            self.send(200,json.dumps(result),'application/json; charset=utf-8')
        except ValueError:self.send(400,'Check the key format and try again.')
        except Exception:self.send(503,'Unable to update local settings.')
        finally:WINDY_TESTS.release()

    def do_GET(self):
        global LAST
        if self.headers.get_all('Host')!=[f'{HOST}:{PORT}']:return self.send(403,'Unexpected host')
        if len(self.path)>16384 or not self.path.startswith('/'):return self.send(400,'Invalid path')
        try:p=urlsplit(self.path)
        except ValueError:return self.send(400,'Invalid path')
        if p.netloc or p.fragment:return self.send(400,'Invalid path')
        if p.path=='/health':
            LAST=time.monotonic();return self.send(200,HEALTH)
        if p.path in ('/','/index.html'):
            LAST=time.monotonic();return self.send(200,(ROOT/'index.html').read_bytes(),'text/html; charset=utf-8')
        if p.path=='/favicon.ico':return self.send(200,(ROOT/'command-center.ico').read_bytes(),'image/x-icon')
        if p.path=='/gesture-worker.js':
            if p.query or self.headers.get_all('Sec-Fetch-Site')!=['same-origin']:return self.send(403,'Local worker only')
            return self.send(200,(ROOT/'gesture-worker.js').read_bytes(),'text/javascript; charset=utf-8')
        if p.path=='/api/gesture/status' or p.path.startswith('/gesture-assets/'):
            if self.headers.get_all('Sec-Fetch-Site')!=['same-origin'] or self.headers.get_all('Origin') not in (None,[BASE]):return self.send(403,'Same-origin requests only')
            if p.query:return self.send(400,'Unexpected parameters')
            LAST=time.monotonic()
            if p.path=='/api/gesture/status':return self.send(200,json.dumps(gesture_runtime.status()),'application/json; charset=utf-8')
            name=p.path.removeprefix('/gesture-assets/')
            if name not in gesture_runtime.ASSETS or not gesture_runtime.ready():return self.send(404,'Gesture asset unavailable')
            try:return self.send(200,(gesture_runtime.ROOT/name).read_bytes(),gesture_runtime.ASSETS[name])
            except OSError:return self.send(404,'Gesture asset unavailable')
        if p.path not in ('/api/feed','/api/article-media','/api/video/broadcasts','/api/video/webcams','/api/settings/windy'):return self.send(404,'Not found')
        if self.headers.get_all('Sec-Fetch-Site')!=['same-origin']:return self.send(403,'Same-origin requests only')
        if self.headers.get_all('Origin') not in (None,[BASE]):return self.send(403,'Unexpected origin')
        if p.path=='/api/settings/windy':
            if p.query:return self.send(400,'Unexpected parameters')
            return self.send(200,json.dumps(live_video.windy_status()),'application/json; charset=utf-8')
        try:
            params=parse_qs(p.query,keep_blank_values=True,strict_parsing=True,max_num_fields=1,errors='strict')
        except ValueError:return self.send(400,'Invalid parameters')
        expected={'/api/video/broadcasts':set(),'/api/video/webcams':{'region'}}.get(p.path,{'url'})
        if set(params)-expected:return self.send(400,'Unexpected parameter')
        LAST=time.monotonic()
        if p.path.startswith('/api/video/'):
            region=params.get('region',['Global'])[0]
            if region not in live_video.REGIONS:return self.send(400,'Invalid region')
            if not ACTIVE.acquire(timeout=6):return self.send(503,'Provider busy')
            try:
                result=live_video.broadcasts() if p.path.endswith('/broadcasts') else live_video.windy_webcams(region)
                return self.send(200,json.dumps(result),'application/json; charset=utf-8')
            except ValueError:return self.send(400,'Invalid video request')
            except Exception:return self.send(502,'Video provider unavailable')
            finally:ACTIVE.release()
        url=params.get('url',[''])[0]
        if not url or len(url)>4096:return self.send(400,'Invalid URL')
        if p.path=='/api/article-media':
            try:
                if urlsplit(url).hostname not in ARTICLE_HOSTS: return self.send(403,'Publisher not in article preview index')
                public_url(url,ARTICLE_HOSTS)
            except ValueError:return self.send(400,'Invalid URL')
            if not ACTIVE.acquire(timeout=6):return self.send(503,'Crawler busy')
            try:return self.send(200,json.dumps({'media':fetch_article_preview(url)}),'application/json; charset=utf-8')
            except Exception as exc:return self.send(502,'Article preview unavailable: '+type(exc).__name__)
            finally:ACTIVE.release()
        try:configured=allowed_urls()
        except Exception:return self.send(500,'Source index unavailable')
        if url not in configured:return self.send(403,'Feed is not in the source index')
        if not ACTIVE.acquire(timeout=8):return self.send(503,'Crawler busy')
        try:self.send(200,fetch_feed(url,configured),'text/plain; charset=utf-8')
        except Exception as exc:self.send(502,'Public source unavailable: '+type(exc).__name__)
        finally:ACTIVE.release()

class Server(http.server.ThreadingHTTPServer):
    daemon_threads=True
    allow_reuse_address=False

def already_running():
    try:
        with build_opener(ProxyHandler({}),live_video.NoRedirect()).open(BASE+'/health',timeout=1) as r:
            return r.read(100)==HEALTH
    except Exception:return False

def launch_edge():
    profile = 'PreviewProfile' if '--preview' in sys.argv else 'BrowserProfile'
    candidates=[pathlib.Path(os.environ.get(k,''))/'Microsoft'/'Edge'/'Application'/'msedge.exe' for k in ('ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA') if os.environ.get(k)]
    exe=next((p for p in candidates if p.is_file()),None)
    if exe is None:raise RuntimeError('Microsoft Edge could not be located. Install Microsoft Edge to use the desktop launcher.')
    startup='#gestures' if '--gestures' in sys.argv else '#windy' if '--windy-settings' in sys.argv else ''
    args=[str(exe),f'--app={BASE}/{startup}',f'--user-data-dir={ROOT / profile}','--no-first-run']
    if '--preview' in sys.argv and '--right' in sys.argv and os.name=='nt':
        from ctypes import wintypes
        rect=wintypes.RECT()
        if ctypes.windll.user32.SystemParametersInfoW(48,0,ctypes.byref(rect),0):
            middle=(rect.left+rect.right)//2
            args.extend([f'--window-position={middle},{rect.top}',f'--window-size={rect.right-middle},{rect.bottom-rect.top}'])
    subprocess.Popen(args,cwd=ROOT)

def main():
    if already_running():
        if '--serve-only' not in sys.argv: launch_edge()
        return
    server=Server((HOST,PORT),Handler)
    if '--serve-only' not in sys.argv:
        try:launch_edge()
        except Exception:server.server_close();raise
    server.timeout=1
    try:
        while time.monotonic()-LAST<240:server.handle_request()
    finally:server.server_close()

if __name__=='__main__':
    try:main()
    except Exception as e:
        if os.name=='nt' and '--serve-only' not in sys.argv:
            import traceback
            try:
                with (ROOT/'launch-error.log').open('a',encoding='utf-8') as log:
                    log.write(time.strftime('%Y-%m-%d %H:%M:%S')+'\n'+traceback.format_exc()+'\n')
            except Exception:pass
            ctypes.windll.user32.MessageBoxW(0,str(e)+'\n\nSee launch-error.log in the installed folder.','Sentinel News - Launch error',0x10)
        else:raise
