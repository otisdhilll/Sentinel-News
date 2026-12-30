// World and Desk share a stable map, query controls and a scrollable report inspector.
const deskUI={range:'all',region:'all',news:true,media:true,grid:true,collapsed:false,selected:null,cluster:null,view:null};
const shortName=k=>channelName(k).replace(' Sentinel','');
const stamp=d=>new Date(d).toISOString().slice(5,16).replace('T',' ')+'Z';
const cap=s=>h('span',{class:'caption'},s);
function setFilter(key,value){
  deskUI[key]=value;deskLimit=24;WW.sel=null;deskUI.cluster=null;deskUI.selected=null;
  $('#wire').scrollTop=0;render();
}
function choosePlace(name){
  deskUI.cluster=null;deskUI.selected=null;deskUI.collapsed=false;
  WW.sel=WW.sel===name?null:name;
  $('#wire').scrollTop=0;render();queueWorldMedia();
}
function selectGroup(names){
  deskUI.cluster=names;deskUI.collapsed=false;deskUI.selected=null;WW.sel=null;
  $('#wire').scrollTop=0;render();
}
function openStory(i){
  const location=locateReport(i);
  deskUI.selected=deskUI.selected===i.u?null:i.u;
  if(deskUI.selected){
    const store=i.channel==='world'?(cw().ww??={seen:[]}):i.channel==='aiwatch'?aiSave():i.channel==='crypto'?cw():null;
    const seen=store?(store.seen??=[]):domainSeen(i.channel);
    if(!seen.includes(i.id)){
      seen.push(i.id);if(seen.length>600)seen.shift();
      const o=channels.find(([k])=>k===i.channel)?.[2];if(o)o.n=o.items.filter(r=>!seen.includes(r.id)).length;
      save();
    }
  }
  if(location&&deskUI.selected)WW.sel=location.label;else WW.sel=null;
  deskUI.cluster=null;$('#wire').scrollTop=0;render();queueWorldMedia();
}
function activeRows(){
  const q=deskQuery.toLowerCase().trim(),world=V==='world';
  const all=world?WW.items.map(i=>({...i,channel:'world',priority:2})):newsItems();
  const unique=new Set();
  const matches=all.filter(i=>{
    const key=i.channel+'|'+i.t.replace(/\s+[-–]\s+[^-–]{1,28}$/,'').toLowerCase().trim()+'|'+i.s;
    if(!world&&unique.has(key))return false;
    unique.add(key);return true;
  }).filter(i=>(world?(!WW.us||usT(i.t)||i.tier==='O'):(deskFilter==='all'||i.channel===deskFilter))
    &&(deskUI.range==='all'||Date.now()-i.d<=+deskUI.range*3600000)
    &&(!q||(i.t+' '+i.s+' '+(i.desc||'')).toLowerCase().includes(q)));
  const regions=clusterIntel(matches);
  const base=matches.filter(i=>deskUI.region==='all'||(locateReport(i)?.label||'none')===deskUI.region);
  const wire=base.filter(i=>WW.sel?locateReport(i)?.label===WW.sel:deskUI.cluster?deskUI.cluster.includes(locateReport(i)?.label):true);
  return {regions,wire,base};
}
function sourceLink(i){return h('a',{href:safeURL(i.u),target:'_blank',rel:'noopener noreferrer'},'Read source ↗')}
function reportRow(i,n,detail){
  const place=locateReport(i),world=i.channel==='world',media=reportMedia(i),image=media.find(m=>m.kind==='image');
  const source=i.s.replace(/ · Bluesky$/,'');
  const photo=image?h('img',{alt:'Publisher preview',src:image.url,loading:'lazy',referrerpolicy:'no-referrer',onerror:e=>{brokenMedia.add(image.url);e.target.remove()}}):null;
  const category=world?place?.label||'Global':shortName(i.channel);
  const tag=world?i.tier==='S'?'Social claim':i.tier==='O'?'Official':'Reported':i.channel==='aiwatch'?SENT_LEVELS[i.priority]:i.channel==='crypto'?CRYPTO_LEVELS[i.priority]:domainLevels(i.channel)[i.priority];
  const metadata=h('div',{class:'report-meta'},h('b',{},category),i.cached?cap('Cached'):null,h('time',{title:new Date(i.d).toUTCString()},(i.indexed?'Idx ':'')+stamp(i.d)));
  return h('article',{class:'report-row'+(detail?' expanded':'')+(world?'':' priority-'+i.priority)},
    !detail&&h('span',{class:'ordinal'},String(n+1).padStart(2,'0')),
    h('div',{class:'report-body'},metadata,
      h('button',{class:'story',onclick:()=>openStory(i),title:detail?'Close details':'Inspect report'},!detail&&deskUI.media&&photo,h('span',{},i.t)),
      detail&&deskUI.media&&photo,detail&&i.desc&&!i.desc.startsWith(i.t)?h('p',{},i.desc.slice(0,520)):null,
      h('div',{class:'byline'},h('span',{},source+' · '+tag),bookmark(i,i.channel)),
      detail&&h('div',{class:'story-detail'},place&&h('p',{},'Approximate '+place.precision+'. Media location unverified.'),i.reason&&h('p',{},i.reason),
        h('div',{class:'bar'},sourceLink(i),media.length>0&&action('Media','Show source media',()=>mediaModal(i)),place&&action('Locate','Locate report',()=>geoController.locate(place.lat,place.lon,place.precision==='headline city'?10:4)),action('Close','Clear selection',()=>choosePlace(WW.sel))))));
}
function configureWorkspace(){
  const header=$('#geo-toolbar');
  const button=(name,title,click,id)=>action(name,title,click,{id});
  const range=sel([['all','All dates'],['3','Past 3h'],['12','Past 12h'],['24','Past 24h'],['48','Past 48h']],deskUI.range,v=>setFilter('range',v),'time-filter');
  const region=sel([],'',v=>setFilter('region',v),'region-filter');
  range.setAttribute('aria-label','Report time range');region.setAttribute('aria-label','Report region');
  const video=SentinelVideo.toggleButton();video.replaceChildren(SentinelVideo.icon(),'Video');
  const logo=h('strong',{class:'wordmark'},'SENTINEL');
  header.append(logo,h('h1',{id:'geo-title'}),h('span',{class:'sp'}),h('span',{id:'crawl-status'}),
    button('↻','Refresh sources',()=>V==='world'?wwSync(true):crawlAll(),'sync-now'),video,
    button('Situation room','Toggle Situation Room',()=>{if($('#app').classList.contains('video-open')){deskUI.collapsed=!!$('#wire').clientWidth;deskUI.forceWire=!deskUI.collapsed}else deskUI.collapsed=!deskUI.collapsed;render()},'situation'));
  const bar=$('.map-bar');bar.insertBefore(region,$('#city-search'));bar.insertBefore(range,$('#city-search'));
  const tools=h('div',{id:'layer-tools'},
    button('News','Toggle reports',()=>{deskUI.news=!deskUI.news;render()},'layer-news'),
    button('Cameras','Toggle public camera pins',()=>SentinelVideo.togglePins(),'layer-cams'),
    button('Media','Toggle publisher previews',()=>{deskUI.media=!deskUI.media;render()},'layer-media'),
    button('Grid','Toggle geographic grid',()=>{deskUI.grid=!deskUI.grid;render()},'layer-grid'));
  const legend=h('div',{id:'map-legend'},h('strong',{id:'loc-count'}),h('span',{class:'fresh'},'● <3h'),h('span',{class:'warm'},'● 3–12h'),h('span',{},'● Older'),h('small',{},'Approx. headline locations · publication / index age'));
  const credit=h('div',{id:'windy-credit',hidden:true},'Webcams provided by ',
    h('a',{href:'https://www.windy.com/',target:'_blank',rel:'noopener noreferrer'},'windy.com'),' - ',
    h('a',{href:'https://www.windy.com/webcams/add',target:'_blank',rel:'noopener noreferrer'},'add new webcam'));
  $('#stage').append(tools,legend,credit);
  $('#geo').append(h('div',{id:'desk-strip'}));
  window.addEventListener('sentinel-cameras',updateLayers);
}
function updateLayers(){
  if(!$('#app').classList.contains('video-open'))deskUI.forceWire=false;
  $('#situation').textContent=$('#wire').clientWidth?'Situation room':'Show wire';
  for(const [id,on] of [['news',deskUI.news],['media',deskUI.media],['grid',deskUI.grid],['cams',SentinelVideo.pins()]]){
    $('#layer-'+id).setAttribute('aria-pressed',String(on));
  }
  $('#windy-credit').hidden=!SentinelVideo.pins()||SentinelVideo.testPins();
  $('#layer-cams').textContent=SentinelVideo.testPins()?'Test cams':'Cameras';
}
function workspace(){
  const world=V==='world',wire=$('#wire'),geo=$('#geo');
  if(deskUI.view!==V){
    WW.sel=null;deskUI.cluster=null;deskUI.selected=null;deskUI.region='all';deskUI.view=V;deskUI.forceWire=false;deskQuery='';deskLimit=24;wire.scrollTop=0;
  }
  const {regions,base,wire:items}=activeRows(),rows=deskUI.region==='all'?regions:clusterIntel(base);
  geo.classList.toggle('desk',!world);geo.classList.toggle('inspecting',!!(WW.sel||deskUI.cluster||deskUI.selected||deskUI.forceWire));geo.classList.toggle('situation',deskUI.collapsed);
  showMap(deskUI.news?rows:[]);
  if(!$('#geo-title'))configureWorkspace();
  updateLayers();
  $('#geo-title').textContent=world?'World Sentinel':'News Desk';
  $('#situation').textContent=$('#wire').clientWidth?'Situation room':'Show wire';
  $('#situation').setAttribute('aria-pressed',String(deskUI.collapsed));
  const busy=world?WW.busy:channels.some(([,,o])=>o.busy);
  $('#sync-now').disabled=busy;$('#sync-now').setAttribute('aria-label',world?'Crawl now':'Refresh all sources');
  $('#crawl-status').textContent=!isLocalCC()?'Browser only':busy?(world?loadingText(WW):'Collecting across Sentinels…'):WW.s==='cached'?'Saved reports · awaiting fresh check':WW.at?'World check '+WW.at.toISOString().slice(11,16)+'Z':'Awaiting sources';
  const opts=new Set(regions.map(r=>r.label||'none'));if(deskUI.region!=='all')opts.add(deskUI.region);
  $('#region-filter').replaceChildren(h('option',{value:'all'},'All regions'),...[...opts].sort().map(v=>h('option',{value:v},v==='none'?'Unlocated':v)));
  $('#region-filter').value=deskUI.region;
  $('#loc-count').textContent=deskUI.news?rows.filter(r=>r.label).length+' PLACES':'NEWS HIDDEN';
  const strip=$('#desk-strip');strip.hidden=world||deskUI.collapsed;
  if(!world)strip.replaceChildren(...channels.map(([k,n,o])=>action([railIcon(k),h('span',{},shortName(k),h('small',{},o.busy?'Checking':o.at?'Unseen':'Pending')),h('b',{},o.n||0)],n,()=>{V=k;render()})));
  const selected=items.find(i=>i.u===deskUI.selected)||(WW.sel?items[0]:null);
  const label=WW.sel||deskUI.cluster?.join(' · ');
  const search=h('input',{id:'desk-q',value:deskQuery,placeholder:'Search reports…','aria-label':'Search reports',oninput:e=>{deskQuery=e.target.value;setFilter('selected',null)}});
  const filters=world?h('label',{},h('input',{type:'checkbox',checked:WW.us,onchange:e=>{WW.us=e.target.checked;setFilter('region','all')}}),' US-associated only'):
    sel([['priority','Ranked'],['new','Latest']],deskSort,v=>{deskSort=v;render()},'desk-sort');
  if(!world)filters.setAttribute('aria-label','Sort news');
  const channel=sel([['all','All Sentinels'],...channels.map(([k,n])=>[k,n])],deskFilter,v=>{deskFilter=v;setFilter('region','all')},'desk-channel');
  channel.setAttribute('aria-label','Filter Sentinel');
  const controls=h('div',{class:'wire-head'},h('div',{class:'wire-title'},h('h2',{},world?'World wire':'Intelligence wire'),cap(items.length+' REPORTS')),
    h('div',{class:'wire-controls'},search,world?null:channel,filters),
    label&&h('div',{class:'filter-tag'},h('span',{},label),action('×','Clear region filter',()=>choosePlace(WW.sel))),
    newsLoadingPanel(world?[WW]:channels.map(x=>x[2])),world&&wwStatus());
  const more=items.filter(i=>i!==selected);
  const y=wire.scrollTop;
  wire.replaceChildren(controls,...[selected&&reportRow(selected,0,true),
    !items.length&&h('div',{class:'wire-empty'},busy?'Waiting for the first relevant source response. The map remains usable.':label?'No headline matches this map label.':'No matching reports.',label&&action('Clear place','Clear selected place',()=>choosePlace(WW.sel))),
    ...more.slice(0,deskLimit).map((i,n)=>reportRow(i,n,false)),
    more.length>deskLimit&&action('More reports','Load more reports',()=>{deskLimit+=24;render()}),
    h('div',{class:'wire-footer'},world&&action('Mark all seen','Mark all World reports seen',()=>{const w=cw().ww??={};w.seen=[...new Set([...(w.seen||[]),...WW.items.map(i=>i.id)])].slice(-600);WW.n=0;save();render()}),action('Source health','View source health',()=>{V='sources';render()}),
    h('p',{},world?'Headlines may contain unverified claims. Times are publication or index times.':'Priority guides reading order. World reports are unranked.'))].filter(Boolean));
  wire.scrollTop=y;
  if(world&&deskUI.media)queueWorldMedia();
}
