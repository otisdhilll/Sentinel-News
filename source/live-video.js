/* Sentinel Live Video: independent dock, provider adapters, map hook. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s), el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null||v===false&&!k.startsWith('aria-'))continue;if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true&&!k.startsWith('aria-')?'':String(v))}for(const c of kids.flat(Infinity))if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(c));return n};
const DIR=[['aje','Al Jazeera English','Middle East','UCNye-wNBqNL5ZzHSJj3l8Bg','gCNeDWCI0vo'],['sky','Sky News','Global','UCoMdktPbSTixAyNGwb-UYkQ','53SxFKpbKDE'],['dw','DW News','Europe','UCknLrEdhRCp1aegoMqRaCZg','LuKwFajn37U'],['f24','France 24 English','Europe','UCQfwfsi5VrQ8yKZ-UWmAEFg','HvZt-nh9sGg'],['cna','CNA','Asia-Pacific','UC83jt4dlz1Gjl58fzQrrKZg','-PWMxjBgr0k']].map(([id,name,region,channelId,videoId])=>({id,name,region,channelId,videoId,kind:'youtube',status:'unverified',source:'YouTube',url:`https://www.youtube.com/channel/${channelId}/live`}));
const MOCK=[['Lisbon panorama','Europe',38.72,-9.14],['Vancouver waterfront','Americas',49.28,-123.12],['Sydney skyline','Asia-Pacific',-33.87,151.21],['Muscat coastline','Middle East',23.59,58.41],['Cape Town landscape','Africa',-33.92,18.42],['Oslo cityscape','Europe',59.91,10.75]].map(([name,region,lat,lon],i)=>({id:'demo-'+i,name,region,lat,lon,kind:'demo',status:'demo',source:'Test fixture'}));
const regions=['Global','Europe','Middle East','Asia-Pacific','Americas','Africa'];
const S={open:false,wide:false,tab:'news',region:'Global',mode:'grid',size:4,page:0,selected:null,pins:false,mock:false,news:DIR,cams:[],newsMsg:'Official broadcasts · live status unverified',camMsg:'Load public webcams or enable test mode.',busy:false,playing:false};
let dock,root,mini,handle,content,status,cleanup=[],requestSeq=0,ytPromise=null,camRefresh=null;
const isHTTP=()=>/^https?:$/.test(location.protocol);const videoId=x=>typeof x==='string'&&/^[\w-]{11}$/.test(x);
const safe=(x,hosts)=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&(!hosts||hosts.includes(u.hostname))?u.href:null}catch{return null}};
const btn=(t,fn,a={})=>el('button',{type:'button',onclick:fn,...a},t);
const icon=()=>{const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d','M3 6h12v12H3z M15 10l6-4v12l-6-4z');n.append(p);return n};
function release(){for(const f of cleanup.splice(0))try{f()}catch{}S.playing=false}
function data(){return S.tab==='news'?S.news:S.mock?MOCK:S.cams}
function visible(){return data().filter(x=>S.region==='Global'||x.region===S.region||S.tab==='cams'&&!S.mock&&x.region==='Global'&&S.region==='Global')}
function redrawMap(){window.dispatchEvent(new Event('sentinel-cameras'))}
function label(x){return ({'live-confirmed':'API confirmed live','unverified':'Live status unverified','live-offered':'Live player offered','snapshot':'Periodic still / timelapse','offline':'No live broadcast found','unavailable':'Provider unavailable','demo':'TEST ONLY'})[x.status]||x.status}
function link(url,t){const u=safe(url);return u?el('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t):null}
async function fetchJSON(path){
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'||!['8766','18766','18767','18768','18772'].includes(location.port))
    throw Error('Desktop launcher required for provider checks.');
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),50000);
  try{
    const r=await fetch(path,{signal:ac.signal,credentials:'same-origin',cache:'no-store'});
    if(!r.ok)throw Error('HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(to)}
}
let cameraSeq=0,cameraPending=false,cameraRegion='Global',lastCameraCheck=0;
const cameraActive=()=>!S.mock&&!document.hidden&&((S.open&&S.tab==='cams')||(S.pins&&!document.querySelector('#geo')?.hidden));
function credentialsChanged(){
  cameraSeq++;cameraPending=false;lastCameraCheck=0;S.cams=[];
  S.camMsg='Windy configuration changed.';
  if(S.tab==='cams'&&!S.mock){S.busy=false;S.mode='grid';S.selected=null;render()}
  redrawMap();
  if(cameraActive())refreshCameras();
}
function showCameras(){
  S.mock=false;S.pins=true;S.tab='cams';S.region=cameraRegion='Global';S.page=0;S.selected=null;
  S.mode='grid';S.busy=false;requestSeq++;S.cams=[];lastCameraCheck=0;
  const already=S.open;open(true);if(already)refreshCameras();
}
async function refreshCameras(){
  if(S.mock)return;
  const seq=++cameraSeq,region=cameraRegion;
  cameraPending=true;
  if(S.tab==='cams'){S.busy=true;updateStatus()}
  try{
    const data=await fetchJSON('/api/video/webcams?region='+encodeURIComponent(region));
    if(seq!==cameraSeq)return;
    if(!Array.isArray(data.items))throw Error('Invalid webcam response');
    S.cams=data.items.filter(x=>x?.kind==='windy'&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)&&
      Math.abs(x.lat)<=90&&Math.abs(x.lon)<=180&&x.region===region);
    S.camMsg=data.message||'Windy directory updated.';
  }catch{
    if(seq!==cameraSeq)return;
    S.cams=[];S.camMsg='Camera directory unavailable. Check your connection or open Settings.';
  }finally{
    if(seq===cameraSeq){
      lastCameraCheck=Date.now();cameraPending=false;
      if(S.tab==='cams'&&!S.mock){
        S.busy=false;
        if(S.mode==='focus'&&S.selected&&!S.cams.some(i=>i.id===S.selected)){
          S.camMsg='Selected camera unavailable. '+S.camMsg;S.selected=null;S.mode='grid';
        }
        // Do not restart a provider player just to renew the preview stills.
        if(S.mode==='focus'&&content?.querySelector('iframe'))updateStatus();
        else render();
      }
      redrawMap();
    }
  }
}
function renewCameras(){
  if(cameraActive()&&!cameraPending&&Date.now()-lastCameraCheck>=(window.sentinelCameraCadence?.()??240000))refreshCameras();
}
async function refresh(){
  if(S.tab==='cams'){
    if(!S.mock)return refreshCameras();
    render();redrawMap();return;
  }
  const seq=++requestSeq;
  S.busy=true;updateStatus();
  try{
    const data=await fetchJSON('/api/video/broadcasts');
    if(seq!==requestSeq)return;
    if(!Array.isArray(data.items))throw Error('Invalid provider response');
    S.news=data.items;S.newsMsg=data.message||'Broadcast directory refreshed.';
  }catch(e){
    if(seq!==requestSeq)return;
    S.news=DIR;S.newsMsg='Local API unavailable; official channel directory only. '+e.message;
  }finally{
    if(seq===requestSeq){
      S.busy=false;
      if(S.mode==='focus'&&content?.querySelector('iframe'))updateStatus();else render();
      redrawMap();
    }
  }
}
function updateStatus(){
  if(!status)return;
  status.replaceChildren();
  if(S.tab==='cams'&&!S.mock)status.append(el('div',{class:'windy-byline'},'Webcams provided by ',
    link('https://www.windy.com/','windy.com'),' - ',link('https://www.windy.com/webcams/add','add new webcam')));
  status.append(el('div',{},(S.busy?'REQUESTING SOURCE DATA · ':'')+(S.tab==='news'?S.newsMsg:
    S.mock?'TEST MODE · simulated camera cards and pins; no live footage.':S.camMsg)));
}
function switchTab(tab){
  if(tab===S.tab)return;
  S.tab=tab;S.region=tab==='cams'&&!S.mock?cameraRegion:'Global';S.page=0;
  S.selected=null;S.mode='grid';requestSeq++;S.busy=false;render();
  if(tab==='cams'&&!S.mock)refresh();else if(tab==='news'&&S.news===DIR)refresh();
  redrawMap();
}
function changeRegion(r){
  S.region=r;S.page=0;S.selected=null;S.mode='grid';requestSeq++;S.busy=false;
  const real=S.tab==='cams'&&!S.mock;
  if(real){cameraRegion=r;S.cams=[]}
  render();redrawMap();if(real)refresh();
}
function openFeed(item){if(S.open&&S.selected===item.id&&S.mode==='focus')return;const newTab=item.kind==='youtube'?'news':'cams';if(S.tab!==newTab||!visible().some(x=>x.id===item.id))S.region=item.region;S.tab=newTab;if(item.kind==='demo')S.mock=true;S.selected=item.id;S.mode='focus';open(true)}
function yt(){if(window.YT?.Player)return Promise.resolve(window.YT);if(ytPromise)return ytPromise;ytPromise=new Promise((resolve,reject)=>{const old=window.onYouTubeIframeAPIReady;const t=setTimeout(()=>{ytPromise=null;reject(Error('Player API timed out'))},12000);window.onYouTubeIframeAPIReady=()=>{clearTimeout(t);try{old?.()}catch{}resolve(window.YT)};const s=el('script',{src:'https://www.youtube.com/iframe_api'});s.onerror=()=>{clearTimeout(t);ytPromise=null;reject(Error('Player API unavailable'))};document.head.append(s)});return ytPromise}
function iframe(src,name){return el('iframe',{src,title:name,allow:'autoplay; encrypted-media; picture-in-picture; fullscreen',allowfullscreen:true,referrerpolicy:'strict-origin-when-cross-origin',loading:'eager'})}
function placeholder(t,sub){return el('div',{class:'sv-placeholder'},el('b',{},t),sub||'')}
function playerState(n,msg,type=''){n.textContent=msg;n.dataset.state=type}
function youtube(screen,state,item){if(!videoId(item.videoId)){screen.append(placeholder('SIGNAL UNAVAILABLE','Open the official channel to check for a broadcast.'));return}if(!isHTTP()){screen.append(placeholder('HTTP REQUIRED','Launch Sentinel through its local server to play embedded video.'));return}screen.classList.add('sv-youtube');let gone=false,p=null,observer=null,watchdog=null;let frame=iframe('https://www.youtube-nocookie.com/embed/'+item.videoId+'?'+new URLSearchParams({enablejsapi:'1',autoplay:'0',mute:'1',playsinline:'1',controls:'1',origin:location.origin}),item.name);screen.append(frame);playerState(state,'Connecting to broadcaster…');cleanup.push(()=>{gone=true;clearTimeout(watchdog);observer?.disconnect();try{p?.destroy()}catch{}frame.remove()});watchdog=setTimeout(()=>{if(!gone)playerState(state,'No playback status yet. Use player controls or open the official channel.','error')},18000);yt().then(YT=>{if(gone||!frame.isConnected)return;p=new YT.Player(frame,{events:{onReady:e=>{if(gone)return;clearTimeout(watchdog);e.target.mute();playerState(state,'Player ready · muted; use native audio controls.');observer=new IntersectionObserver(entries=>{if(entries.some(v=>v.isIntersecting&&v.intersectionRatio>=.5)&&!gone&&S.open&&!document.hidden){observer.disconnect();e.target.playVideo()}},{threshold:[.5]});observer.observe(screen)},onStateChange:e=>{if(gone)return;if(e.data===YT.PlayerState.PLAYING){clearTimeout(watchdog);playerState(state,item.status==='live-confirmed'?'Playing · API reported live':'Playing · live status unverified','playing')}else if(e.data===YT.PlayerState.ENDED){playerState(state,'Stream ended. Refresh the directory or open the official channel.','error')}else if(e.data===YT.PlayerState.BUFFERING)playerState(state,'Buffering…');else if(e.data===YT.PlayerState.PAUSED)playerState(state,'Paused')},onAutoplayBlocked:()=>playerState(state,'Autoplay blocked. Press play in the player.'),onError:e=>{clearTimeout(watchdog);playerState(state,'Playback unavailable (YouTube '+e.data+'). Open official channel or refresh.','error')}}})}).catch(()=>{if(!gone){clearTimeout(watchdog);playerState(state,'Player status unavailable. Try native controls or open official channel.','error')}})}
function preview(screen,state,item){if(item.kind==='demo'){screen.classList.add('sv-demo');screen.append(placeholder('SIMULATED FEED','UI test · no real camera'));return}if(item.kind==='windy')screen.classList.add('sv-windy');let image=item.kind==='youtube'&&videoId(item.videoId)?`https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`:safe(item.image);if(image){const im=el('img',{src:image,alt:item.name+' preview',loading:'lazy',referrerpolicy:'strict-origin-when-cross-origin',onerror:()=>{if(!im.isConnected)return;im.remove();if(item.kind==='windy')renewCameras();screen.append(placeholder('PREVIEW UNAVAILABLE','Select the source to try playback.'));playerState(state,'Preview unavailable · refresh or open provider page','error')}});screen.append(im)}else screen.append(placeholder('NO PREVIEW','Select source for available playback.'))}
function stillTime(item){
  const ms=Date.parse(item.updated);
  if(!Number.isFinite(ms))return ' · capture time unknown';
  return ' · '+(Date.now()-ms>3600000?'older still ':'still ')+new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC';
}
function card(item,focus){const state=el('div',{class:'sv-player-state','aria-live':'polite'},item.kind==='windy'&&!item.live?(item.day?'Timelapse available':'Periodic still'):label(item)),screen=el('div',{class:'sv-screen'}),actions=el('div',{class:'sv-actions'});const header=el('header',{class:'sv-card-header'},el('div',{},el('strong',{},item.name),el('small',{},item.place||item.region)),el('small',{},item.source));const c=el('article',{class:'sv-card'},header,screen,state,actions);if(focus&&item.kind==='youtube'){youtube(screen,state,item);actions.append(btn('Retry player',()=>render()))}else if(focus&&item.kind==='windy'){preview(screen,state,item);const url=safe(item.live||item.day,['webcams.windy.com','www.windy.com','windy.com','api.windy.com']);if(url)actions.append(btn(item.live?'Open live player':'Play timelapse',e=>{screen.replaceChildren(iframe(url,item.name));e.currentTarget.disabled=true;playerState(state,item.live?'Provider player · use its audio controls':'Timelapse · not live video');const timer=setTimeout(()=>{if(state.isConnected)state.append(' · If unavailable, open provider page.')},12000);cleanup.push(()=>clearTimeout(timer))}));state.append(stillTime(item))}else preview(screen,state,item);if(!focus){if(item.kind==='windy')state.append(stillTime(item));screen.classList.add('sv-preview-click');screen.setAttribute('role','button');screen.setAttribute('tabindex','0');screen.setAttribute('aria-label','Focus '+item.name);screen.addEventListener('click',()=>openFeed(item));screen.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openFeed(item)}});actions.append(btn('Focus / play',()=>openFeed(item)));}else actions.append(btn('Back to grid',()=>{S.mode='grid';render()}));const external=link(item.url,item.kind==='youtube'?'Official live channel ↗':'Provider page ↗');if(external)actions.append(external);return c}
function render(){if(!dock||!S.open)return;release();dock.replaceChildren();const title=el('div',{class:'sv-title'},icon(),el('strong',{},'Video desk'),el('span',{class:'sv-flex'}),btn(S.wide?'Normal':'Widen',()=>{S.wide=!S.wide;root.classList.toggle('video-wide',S.wide);dock.querySelector('[aria-label="Toggle wide video dock"]').textContent=S.wide?'Normal':'Widen'},{'aria-label':'Toggle wide video dock'}),btn('–',()=>{open(false);mini.hidden=false},{'aria-label':'Minimize video dock'}),btn('×',()=>open(false),{'aria-label':'Close video dock'}));const head=el('header',{class:'sv-head'},el('div',{class:'sv-kicker'},'SENTINEL    /    PUBLIC MEDIA'),title,el('div',{class:'sv-tabs',role:'group','aria-label':'Video feed type'},btn('Broadcast News',()=>switchTab('news'),{'aria-pressed':S.tab==='news'}),btn('Live Webcams',()=>switchTab('cams'),{'aria-pressed':S.tab==='cams'})));const select=el('select',{'aria-label':'Region',onchange:e=>changeRegion(e.target.value)},regions.map(r=>el('option',{value:r},r==='Global'?'All regions / Global':r)));select.value=S.region;const controls=el('div',{class:'sv-controls'},select,btn('Single focus',()=>{if(S.mode!=='focus'){S.mode='focus';render()}},{'aria-pressed':S.mode==='focus'}),btn('Grid',()=>{S.mode='grid';render()},{'aria-pressed':S.mode==='grid'}),S.mode==='grid'?btn(S.size===4?'2×2':'3×2',()=>{S.size=S.size===4?6:4;S.page=0;render()},{'aria-label':'Change grid size'}):null,btn('Refresh',refresh),btn(S.pins?'Cameras: on':'Cameras: off',()=>{togglePins()},{'aria-pressed':S.pins,'data-campins':''}),S.tab==='cams'?btn(S.mock?'Test mode: on':'Test mode: off',()=>{S.mock=!S.mock;cameraSeq++;cameraPending=false;cameraRegion=S.region;S.cams=[];lastCameraCheck=0;S.selected=null;S.page=0;S.mode='grid';requestSeq++;S.busy=false;render();redrawMap();if(!S.mock)refresh()},{'aria-pressed':S.mock}):null);status=el('div',{class:'sv-status',role:'status'});content=el('div',{class:'sv-content'});dock.append(head,controls,status,content);updateStatus();const items=visible();if(!items.length){content.append(el('div',{class:'sv-empty'},el('strong',{},S.busy?'Connecting to source…':'No matching feeds'),el('p',{},S.tab==='cams'?S.camMsg:'Choose another region or refresh the directory.')))}else if(S.mode==='focus'){const item=items.find(x=>x.id===S.selected)||items[0];S.selected=item.id;content.append(el('div',{class:'sv-focus'},card(item,true)),el('div',{class:'sv-directory'},items.map(i=>btn([i.name,el('small',{},label(i))],()=>openFeed(i),{'aria-pressed':i.id===item.id}))))}else{const pages=Math.ceil(items.length/S.size);S.page=Math.max(0,Math.min(S.page,pages-1));content.append(el('div',{class:'sv-grid'+(S.size===6?' sv-six':'')},items.slice(S.page*S.size,(S.page+1)*S.size).map(i=>card(i,false))));if(pages>1)content.append(el('div',{class:'sv-paging'},btn('Previous',()=>{S.page--;render()},{disabled:S.page===0}),el('span',{},`${S.page+1} / ${pages}`),btn('Next',()=>{S.page++;render()},{disabled:S.page===pages-1})));content.append(el('p',{class:'sv-note'},'Preview wall · select a source to play. Only one YouTube player autoplays at a time. Webcam previews may be periodic images.'))}if(S.tab==='cams'&&!S.mock)content.append(btn('Windy settings',()=>window.dispatchEvent(new Event('sentinel-windy-settings'))));
dock.append(el('footer',{class:'sv-footer'},'Webcams provided by ',link('https://www.windy.com/','windy.com'),' - ',link('https://www.windy.com/webcams/add','add new webcam'),el('p',{},'Video remains with the original provider. No recording or rehosting.')))}
function open(value=!S.open){if(!dock)return;mini.hidden=true;handle.hidden=!value;const was=S.open;S.open=!!value;dock.hidden=!S.open;root.classList.toggle('video-open',S.open);root.classList.toggle('video-wide',S.open&&S.wide);document.querySelectorAll('[data-sv-toggle]').forEach(b=>b.setAttribute('aria-expanded',String(S.open)));if(S.open){render();if(!was&&S.tab==='news'&&S.news===DIR)refresh();if(S.tab==='cams'&&!S.mock)renewCameras()}else{release();dock.replaceChildren()}redrawMap()}
function mount(app){if(dock)return;root=app;dock=el('aside',{class:'sv-dock',id:'sentinel-video-dock','aria-label':'Live video and webcams',hidden:true});mini=btn('Restore video',()=>open(true),{id:'restore-video',hidden:true});
 handle=el('div',{id:'dock-grip',role:'separator',tabindex:0,'aria-orientation':'vertical','aria-label':'Resize video dock',hidden:true});
 const size=width=>{const val=Math.min(innerWidth*.52,Math.max(360,width));root.style.setProperty('--dock-size',val+'px');handle.setAttribute('aria-valuenow',Math.round(val));root.classList.remove('video-wide');S.wide=false;dock.querySelector('[aria-label="Toggle wide video dock"]').textContent='Widen'};
 handle.addEventListener('sentinel-resize',e=>{if(S.open&&Number.isFinite(e.detail))size(innerWidth-e.detail)});
 handle.addEventListener('dblclick',()=>{if(S.open)size(innerWidth*.34)});
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId)};
 handle.onpointermove=e=>{if(handle.hasPointerCapture(e.pointerId))size(innerWidth-e.clientX)};
 handle.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();size(dock.offsetWidth+(e.key==='ArrowLeft'?25:-25))}};
 root.append(handle,dock,mini);camRefresh=setInterval(renewCameras,15000);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&S.open){release();dock.replaceChildren(el('div',{class:'sv-status'},'Video suspended while window is hidden.'))}
   else if(!document.hidden){if(S.open)render();renewCameras()}
 });
 window.addEventListener('pagehide',()=>{release();clearInterval(camRefresh)})
}
function syncPins(){const b=dock.querySelector('[data-campins]');if(b){b.textContent='Cameras: '+(S.pins?'on':'off');b.setAttribute('aria-pressed',String(S.pins))}}
function cameraRows(){return S.mock?MOCK.filter(x=>S.tab!=='cams'||S.region==='Global'||x.region===S.region):S.cams}
function mapPins(layer,project,width,height,draw){if(!S.pins)return;const placed=[];for(const item of cameraRows()){const p=project(item.lat,item.lon);if(!p||p[0]<12||p[0]>width-12||p[1]<67||p[1]>height-46||(p[0]>width-67&&p[1]<235)||(p[0]<330&&p[1]>height-125))continue;if(placed.some(([x,y])=>Math.abs(x-p[0])<26&&Math.abs(y-p[1])<24))continue;placed.push(p);const b=btn(icon(),()=>openFeed(item),{class:'sv-map-pin',style:`left:${p[0]}px;top:${p[1]}px`,title:(item.kind==='demo'?'TEST CAMERA · ':'Public webcam · ')+item.name,'aria-label':'Open camera: '+item.name,'aria-pressed':S.open&&S.mode==='focus'&&S.selected===item.id?'true':'false','data-demo':item.kind==='demo'?'true':'false'});layer.append(b)}}
function toggleButton(){return btn('Live video & webcams',()=>open(),{'data-sv-toggle':'','aria-controls':'sentinel-video-dock','aria-expanded':String(S.open)})}
function togglePins(){
  S.pins=!S.pins;syncPins();
  if(S.pins&&!S.mock&&!S.cams.length){
    if(S.mode==='focus'&&S.open&&S.tab==='news')refreshCameras();
    else{
      S.tab='cams';S.region=cameraRegion;S.mode='grid';S.selected=null;S.page=0;requestSeq++;S.busy=false;
      lastCameraCheck=0;open(true);
    }
  }else if(S.pins)renewCameras();
  redrawMap();
}
window.SentinelVideo={showCameras,credentialsChanged,mount,open,mapPins,toggleButton,icon,togglePins,pins:()=>S.pins,testPins:()=>S.pins&&S.mock};
})();
