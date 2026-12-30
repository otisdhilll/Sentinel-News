"""Sentinel video providers. Server-only credentials; bounded, fixed HTTPS APIs."""
import json, os, time, threading, pathlib, hashlib
from urllib.error import HTTPError
import windy_config
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
from urllib.parse import urlencode, urlsplit

CHANNELS = [
 ('aje','Al Jazeera English','Middle East','UCNye-wNBqNL5ZzHSJj3l8Bg','gCNeDWCI0vo'),
 ('sky','Sky News','Global','UCoMdktPbSTixAyNGwb-UYkQ','53SxFKpbKDE'),
 ('dw','DW News','Europe','UCknLrEdhRCp1aegoMqRaCZg','LuKwFajn37U'),
 ('f24','France 24 English','Europe','UCQfwfsi5VrQ8yKZ-UWmAEFg','HvZt-nh9sGg'),
 ('cna','CNA','Asia-Pacific','UC83jt4dlz1Gjl58fzQrrKZg','-PWMxjBgr0k'),
]
REGIONS={'Global':{},'Europe':{'continents':'EU'},'Middle East':{'countries':'AE,OM,JO,QA'},'Asia-Pacific':{'continents':'AS,OC'},'Americas':{'continents':'NA,SA'},'Africa':{'continents':'AF'}}
ROOT=pathlib.Path(__file__).resolve().parent
_LOCK=threading.Lock(); _CACHE={}
TEST_MODE=False
PREVIEW=True
_CONFIG_LOCK=threading.RLock()
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def file_or_env(name):
    if TEST_MODE:return ''
    value=os.environ.get(name)
    if not value:
        try:
            obj=json.loads((ROOT/'video-secrets.json').read_text(encoding='utf-8-sig'))
            value=obj.get(name) if isinstance(obj,dict) else None
        except (OSError,ValueError,TypeError): return ''
    if not isinstance(value,str):return ''
    value=value.strip()
    return value if len(value)<=512 and all(33<=ord(c)<127 for c in value) else ''

def key(name):
    if name=='WINDY_API_KEY':return windy_key()[0]
    return file_or_env(name)

def windy_key():
    if TEST_MODE:return '','disabled'
    with _CONFIG_LOCK:
        if os.environ.get('WINDY_API_KEY'):
            return file_or_env('WINDY_API_KEY'),'environment'
        try:
            saved=windy_config.read(PREVIEW)
        except (OSError,ValueError):
            return '','unreadable'
        if saved:return saved,'settings'
        value=file_or_env('WINDY_API_KEY')
        return value,'file' if value else 'none'

def windy_status():
    value,source=windy_key()
    return dict(source=source,configured=bool(value))

def windy_settings(action,candidate=''):
    if TEST_MODE:return dict(ok=False,message='Credentials disabled on the test server.',**windy_status())
    if action not in ('save','remove','test') or not isinstance(candidate,str):
        raise ValueError('Invalid request')
    if len(candidate)>512 or any(ord(c)<33 or ord(c)>126 for c in candidate):
        raise ValueError('Invalid credential format')
    if action=='remove' and candidate:raise ValueError('Unexpected value')
    with _CONFIG_LOCK:
        current,source=windy_key()
        if action=='remove':
            if source not in ('settings','unreadable'):raise ValueError('No saved key')
            windy_config.write(PREVIEW,'')
            return dict(ok=True,message='Saved key removed.',**windy_status())
        if action=='save' and source=='environment':
            return dict(ok=False,message='WINDY_API_KEY is managed by your environment.',**windy_status())
        value=candidate or (current if action=='test' else '')
        if not value:return dict(ok=False,message='Enter a Windy Webcams v3 key first.',**windy_status())
    # Always test against the provider, never a cached result.
    try:
        rows=windy_request(value,'Global',1)
    except Exception as exc:
        return dict(ok=False,message=windy_error(exc),**windy_status())
    if action=='save':
        with _CONFIG_LOCK:
            windy_config.write(PREVIEW,value)
        message='Connected. Key saved for this Windows account.'
    else:
        message='Connected to Windy Webcams v3.'+(' No matching cameras returned.' if not rows else '')
        if candidate:message+=' Test only. Use Save & connect to keep this key.'
    return dict(ok=True,message=message,**windy_status())

def get_json(host,path,params,headers=None):
    if host not in ('api.windy.com','www.googleapis.com'): raise ValueError('Unknown provider')
    request=Request('https://'+host+path+'?'+urlencode(params),headers={'Accept':'application/json','User-Agent':'SentinelNews/2.1',**(headers or {})})
    with build_opener(ProxyHandler({}),NoRedirect()).open(request,timeout=8) as response:
        data=response.read(2_000_001)
        if len(data)>2_000_000: raise ValueError('Response too large')
        return json.loads(data)

def base_channels():
    return [dict(id=i,name=n,region=r,channelId=c,videoId=v,kind='youtube',status='unverified',source='YouTube',url='https://www.youtube.com/channel/'+c+'/live') for i,n,r,c,v in CHANNELS]

def cached(cachekey,ttl,fn):
    # Lock also coalesces duplicate upstream requests. No credentials in responses.
    with _LOCK:
        now=time.monotonic(); old=_CACHE.get(cachekey)
        if old and now-old[0]<ttl: return old[1]
        try: result=fn()
        except Exception:
            # Do not return expired Windy signed URLs.
            raise
        _CACHE[cachekey]=(time.monotonic(),result); return result

def broadcasts():
    rows=base_channels(); k=key('YOUTUBE_API_KEY')
    if not k: return {'items':rows,'message':'Official channel directory; live status unverified without a YouTube API key.'}
    def work():
        def api(path,params): return get_json('www.googleapis.com','/youtube/v3/'+path,{**params,'key':k})
        def valid(v,c): return v.get('snippet',{}).get('channelId')==c and v.get('snippet',{}).get('liveBroadcastContent')=='live' and v.get('status',{}).get('embeddable') is True
        data=api('videos',{'part':'snippet,status','id':','.join(x['videoId'] for x in rows)})
        videos={v['id']:v for v in data.get('items',[])}
        for row in rows:
            if valid(videos.get(row['videoId'],{}),row['channelId']): row['status']='live-confirmed'; continue
            try:
                result=api('search',{'part':'snippet','type':'video','eventType':'live','videoEmbeddable':'true','channelId':row['channelId'],'maxResults':5})
                ids=[x.get('id',{}).get('videoId') for x in result.get('items',[]) if x.get('id',{}).get('videoId')]
                checked=api('videos',{'part':'snippet,status','id':','.join(ids)}) if ids else {'items':[]}
                live=[x for x in checked.get('items',[]) if valid(x,row['channelId'])]
                if live:
                    # Prefer continuous news programming over special events when possible.
                    live.sort(key=lambda x: not any(t in x.get('snippet',{}).get('title','').lower() for t in ('24/7','watch sky news live','headline news','news livestream')))
                    row.update(videoId=live[0]['id'],status='live-confirmed')
                else: row.update(videoId=None,status='offline')
            except Exception: row.update(videoId=None,status='unavailable')
        return {'items':rows,'message':'YouTube API discovery; cached for two hours to limit quota use. Playback restrictions may still apply.','checkedAt':time.time()}
    try: return cached('broadcasts',7200,work)
    except Exception: return {'items':rows,'message':'YouTube lookup unavailable. Official directory retained; live status unverified.'}

def https_url(value, hosts=None):
    if not isinstance(value,str) or len(value)>4096: return None
    try:
        u=urlsplit(value)
        if u.scheme=='https' and u.hostname and not u.username and not u.password and u.port in (None,443) and (hosts is None or u.hostname in hosts): return value
    except ValueError: pass
    return None

def windy_request(value,region,limit):
    params={'include':'categories,images,location,player,urls','lang':'en','limit':limit,
            'categories':'beach,mountain,city','categoryOperation':'or',**REGIONS[region]}
    data=get_json('api.windy.com','/webcams/api/v3/webcams',params,{'X-WINDY-API-KEY':value})
    if not isinstance(data,dict) or not isinstance(data.get('webcams'),list):
        raise ValueError('Unexpected response')
    return data['webcams']

def windy_error(exc):
    if isinstance(exc,HTTPError):
        if exc.code in (401,403):return 'Windy rejected access. Check the v3 key, activation and plan.'
        if exc.code==429:return 'Windy request limit reached. Try again later.'
        if exc.code==400:return 'Windy declined the camera filters. Check your plan.'
    if isinstance(exc,TimeoutError):return 'Windy timed out. Check the connection and retry.'
    return 'Windy is unavailable. Check the connection and retry.'

def camera(w,region):
    if not isinstance(w,dict) or w.get('status')!='active':return
    ident=str(w.get('webcamId',''))
    if not ident.isdigit() or len(ident)>20:return
    loc=w.get('location') or {}
    title=str(w.get('title') or 'Public webcam')[:160]
    cats={str(c.get('id','')).lower() for c in w.get('categories',[]) if isinstance(c,dict)}
    if not cats.intersection({'beach','mountain','city'}) or cats.intersection({'traffic','airport','port','harbor','military','road'}):return
    if any(term in title.lower() for term in ('military','airbase','army','naval','embassy','checkpoint','border crossing','private residence')):return
    lat,lon=float(loc['latitude']),float(loc['longitude'])
    if not (-90<=lat<=90 and -180<=lon<=180):return
    player=w.get('player') or {}
    images=(w.get('images') or {}).get('current') or {}
    urls=w.get('urls') or {}
    hosts={'webcams.windy.com','www.windy.com','windy.com','api.windy.com'}
    live=https_url(player.get('live'),hosts)
    day=https_url(player.get('day'),hosts)
    image=next((u for u in (https_url(images.get(x)) for x in ('preview','thumbnail','icon','full')) if u),None)
    url=https_url(urls.get('detail'),hosts)
    if not url or not (image or live or day):return
    place=', '.join(str(loc[k])[:100] for k in ('city','country') if loc.get(k))
    return dict(id='windy-'+ident,name=title,region=region,kind='windy',source='Windy',lat=lat,lon=lon,
                place=place,url=url,live=live,day=day,image=image,updated=str(w.get('lastUpdatedOn') or '')[:40],
                status='live-offered' if live else 'snapshot')

def windy_webcams(region):
    if region not in REGIONS:raise ValueError('Unsupported region')
    k=key('WINDY_API_KEY')
    if not k:return {'items':[],'message':'Windy key not configured. Open Settings to connect Webcams v3.'}
    def work():
        result=[]
        for w in windy_request(k,region,24)[:24]:
            try:item=camera(w,region)
            except (ValueError,KeyError,TypeError,AttributeError,OverflowError):continue
            if item:result.append(item)
        message=(f'{len(result)} Windy cameras · {region} · Periodic stills unless a player is offered.'
                 if result else 'No active scenic cameras in this sample. Try another region.')
        return {'items':result,'message':message,'checkedAt':time.time()}
    # Keep a single short-lived result per region. Never reuse another key's signed links.
    stamp=hashlib.sha256(k.encode()).digest()
    with _LOCK:
        slot='windy:'+region
        old=_CACHE.get(slot)
        if old and old[1]==stamp and time.monotonic()-old[0]<old[2]:return old[3]
        try:result=work()
        except Exception as exc:
            result={'items':[],'message':windy_error(exc)}
            ttl=240 if isinstance(exc,HTTPError) and exc.code==429 else 30
        else:ttl=210
        _CACHE[slot]=(time.monotonic(),stamp,ttl,result)
        return result
