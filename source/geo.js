// Public headline geography. Never infer a city from an actor, nationality or publisher.
let gazetteer;
const placeCache=new Map();
function locateReport(i){
  const title=i.t||'';
  if(placeCache.has(title))return placeCache.get(title);
  if(!gazetteer){
    const names=rows=>rows.map(row=>[row,new RegExp('(?:^|[^\\p{L}])'+row[0].replace(/[.*+?^$()|[\]\\]/g,'\\$&')+'(?=$|[^\\p{L}])','iu')]);
    const ambiguous=new Set(['Charlotte','Phoenix','Columbia','Richmond','Augusta','Norfolk','Portland','Birmingham','Alexandria','Kingston','San José','Tripoli','Greenville','Charleston','Perth','Athens','Santiago','Austin','Memphis','Columbus','Atlanta','San Juan','Jacksonville','Savannah','Springfield','St Petersburg','Panama City','Palm Beach','Nashville','Victoria','Sofia']);
    gazetteer=[names(ATLAS_CITIES.filter(([n])=>!ambiguous.has(n))),names(ATLAS_COUNTRIES.filter(([n])=>!['Georgia','Chad','Jordan','Turkey','Guinea','Congo','Niger'].includes(n)))];
  }
  const find=rows=>rows.filter(([,re])=>re.test(title)).map(([entry])=>entry);
  const cities=find(gazetteer[0]);
  let point=null;
  if(cities.length===1 && !/\b(New York (Times|Post|State)|Paris (Hilton|Agreement)|Washington Post|Sydney Morning Herald|London (Times|Stock Exchange)|Chicago Tribune|Hong Kong (Stock|Exchange))\b/i.test(title)){
    const [label,lat,lon]=cities[0];point={label,lat,lon,precision:'headline city'};
  }else if(!cities.length){
    const regions=find(gazetteer[1]);
    if(regions.length===1){
      const [label,,x,y]=regions[0];
      point={label,lat:85-y/472.2222*170,lon:x/1000*360-180,precision:'headline region'};
    }
  }
  if(placeCache.size>=2000)placeCache.clear();
  placeCache.set(title,point);return point;
}
function selectPlace(name){choosePlace(name)}
const action=(text,title,onclick,attrs={})=>h('button',{type:'button',title,'aria-label':title,onclick,...attrs},text);
const coordText=({lat,lng})=>Math.abs(lat).toFixed(3)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lng).toFixed(3)+'°'+(lng<0?'W':'E');
function createGeo(){
  const host=$('#map-host'), stage=h('div',{id:'stage'}),canvas=h('div',{id:'vector'}),overlay=h('div',{id:'map-overlay'});
  const status=h('span',{id:'service',role:'status'}), center=h('span',{id:'center-coord'}),cursor=h('span',{id:'cursor-coord'},'CURSOR —'),utc=h('time'),zoom=h('span',{id:'zoom-level'});
  const search=h('input',{id:'city-search',list:'known-cities',placeholder:'City or lat, lon','aria-label':'City or coordinates',oninput:e=>e.target.setCustomValidity(''),onkeydown:e=>{if(e.key==='Enter')find()}});
  const find=()=>{
    const q=search.value.trim(),known=ATLAS_CITIES.find(([n])=>n.toLowerCase()===q.toLowerCase());
    const pair=q.match(/^(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)$/);
    if(known)locate(known[1],known[2]);
    else if(pair&&Math.abs(+pair[1])<=85&&Math.abs(+pair[3])<=180)locate(+pair[1],+pair[3]);
    else{search.setCustomValidity('Choose a listed city or enter latitude, longitude.');search.reportValidity()}
  };
  const mode=action('Offline atlas','Switch map provider',()=>map?offline('Manual'):connect());
  const bar=h('div',{class:'map-bar'},search,h('datalist',{id:'known-cities'},ATLAS_CITIES.map(([value])=>h('option',{value}))),action('Locate','Locate city',find),mode,status);
  const orient=action('N','Reset north and tilt',()=>map?.resetNorthPitch());
  const controls=h('div',{id:'map-tools'},action('+','Zoom in',()=>map?.zoomIn()),action('−','Zoom out',()=>map?.zoomOut()),orient,action('◎','Reset global view',()=>map?.easeTo(home())));
  const full=action('⛶','Toggle fullscreen',()=>{if(document.fullscreenElement)document.exitFullscreen();else $('#app').requestFullscreen().catch(()=>stat('Fullscreen unavailable'))});
  const info=h('div',{id:'readout'},center,cursor,zoom,utc);
  stage.append(canvas,overlay,controls,full);full.id='map-full';host.append(bar,stage,info);
  let map=null, atlas=null,rows=[],signature='',timeout=0,frame=0,saved=null,mouse=null;
  let gesturePick=null;
  let selectedKey='',initCount=0,loaded=false,manual=false,errors=0,vectorTiles=0;
  const home=()=>({center:[-10,24],zoom:Math.max(.8,Math.log2((stage.clientHeight||650)*.96*Math.PI/512)),bearing:0,pitch:0});
  function view(){
    if(!map)return saved;
    return {center:map.getCenter().toArray(),zoom:map.getZoom(),bearing:map.getBearing(),pitch:map.getPitch()};
  }
  function remember(){if(!map)return;saved=view();persist()}
  function persist(){try{sessionStorage.setItem('sentinel.news.geo3',JSON.stringify({saved,manual}))}catch{}}
  try{
    const prev=JSON.parse(sessionStorage.getItem('sentinel.news.geo3'));
    if(prev?.saved&&[...prev.saved.center,prev.saved.zoom,prev.saved.bearing,prev.saved.pitch].every(Number.isFinite))saved=prev.saved;
    manual=prev?.manual===true;
  }catch{}
  const tick=()=>{utc.textContent=new Date().toISOString().slice(11,19)+' UTC'};
  tick();const clock=setInterval(tick,1000);
  function paint(){
    frame=0;if(!map||!stage.clientWidth)return;
    center.textContent='CENTER '+coordText(map.getCenter().wrap());
    zoom.textContent='Z '+map.getZoom().toFixed(2);
    orient.style.transform='rotate('+(-map.getBearing())+'deg)';
    const onMap=mouse&&map.transform.isPointOnMapSurface(mouse);
    cursor.textContent=onMap?'CURSOR '+coordText(map.unproject(mouse).wrap()):'CURSOR —';
    overlay.querySelectorAll(".sv-map-pin").forEach(n=>n.remove());
    const project=(lat,lon)=>{
      const p=map.project([lon,lat]);
      if(map.transform.isLocationOccluded(new maplibregl.LngLat(lon,lat))||!map.transform.isPointOnMapSurface(p))return null;
      return [p.x,p.y];
    };
    updateCallout(map,overlay,rows,project);
    SentinelVideo.mapPins(overlay,project,stage.clientWidth,stage.clientHeight,schedule);
  }
  function clearMouse(){mouse=null;schedule()}
  function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
  function changeCameras(){atlas?.update(rows);schedule()}
  function locate(lat,lon,z=12){if(map)map.flyTo({center:[lon,lat],zoom:z,duration:2050});else atlas?.focus(lat,lon,7)}
  let offlineStart;
  const atlasChanged=()=>offlineStart!==[mapState.x,mapState.y,mapState.z].join();
  function offline(reason){
    clearTimeout(timeout);
    manual=reason==='Manual';
    if(map){remember();const previous=map;map=null;previous.remove()}
    loaded=false;persist();
    status.textContent='OFFLINE · '+reason;mode.textContent='Try online';
    host.classList.add('atlas-mode');overlay.replaceChildren();
    if(!atlas){atlas=atlasMap(rows);stage.append(atlas.shell)}
    if(saved)atlas.focus(saved.center[1],saved.center[0],Math.min(14,Math.max(1,2**(saved.zoom-1.7))));
    atlas.update(rows);offlineStart=[mapState.x,mapState.y,mapState.z].join();
  }
  function featureData(){
    return {type:'FeatureCollection',features:rows.filter(c=>c.label).map(c=>({
      type:'Feature',geometry:{type:'Point',coordinates:[c.lon,c.lat]},
      properties:{name:c.label,count:c.items.length,stamp:c.last,region:c.precision==='headline region'}
    }))};
  }
  function update(next){
    rows=next;
    if(atlas){atlas.update(rows);return}
    if(!map?.getSource('reports'))return;
    if(map.getLayoutProperty('graticule','visibility')!==(deskUI.grid?'visible':'none'))map.setLayoutProperty('graticule','visibility',deskUI.grid?'visible':'none');
    const data=featureData(),key=JSON.stringify(data);
    if(key!==signature){signature=key;map.getSource('reports').setData(data)}
    const selection=data.features.filter(f=>f.properties.name===WW.sel||deskUI.cluster?.includes(f.properties.name));
    const ids=selection.map(f=>f.properties.name).join('|');
    if(ids!==selectedKey){selectedKey=ids;map.getSource('selection').setData({type:'FeatureCollection',features:selection})}
    schedule();
  }
  function layers(m){
    signalLayers(m,featureData());signature=JSON.stringify(featureData());
    let phase=0;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const animation=setInterval(()=>{
      if(!loaded||map!==m||!m.getLayer('pulse')||document.hidden||!stage.clientWidth||motion.matches||!rows.some(c=>c.label&&c.last>=Date.now()-10800000)||m.isMoving())return;
      phase=(phase+1)%22;
      m.setPaintProperty('pulse','circle-radius',13+phase*.85);
      m.setPaintProperty('pulse','circle-opacity',.48*(1-phase/22));
    },110);
    const age=setInterval(()=>{
      const color=ageColors();
      m.setFilter('pulse',['>=',['get','stamp'],Date.now()-10800000]);
      m.setPaintProperty('signals','circle-stroke-color',color);
      m.setPaintProperty('signals','circle-color',['case',['>',['get','count'],1],'#0b2131',color]);
      if(!$('#geo').hidden&&deskUI.range!=='all')render();
    },60000);
    m.once('remove',()=>{clearInterval(animation);clearInterval(age)});
    const cityLayers=m.getStyle().layers.filter(l=>l['source-layer']==='place'&&l.type==='symbol'&&/city|town|village|suburb/.test(l.id)).map(l=>l.id);
    const choose=async (point,tolerance=0)=>{
      const area=tolerance?[[point.x-tolerance,point.y-tolerance],[point.x+tolerance,point.y+tolerance]]:point;
      const hit=m.queryRenderedFeatures(area,{layers:['signals',...cityLayers]})[0];
      if(!hit)return;
      const p=hit.properties,name=hit.source==='reports'?p.name:p['name:en']||p.name_en||p.name;
      if(p.cluster){
        const leaves=await m.getSource('reports').getClusterLeaves(p.cluster_id,500,0).catch(()=>[]);
        if(m===map&&leaves.length)selectGroup(leaves.map(f=>f.properties.name));
      }else if(name)selectPlace(name);
    };
    gesturePick=point=>{if(map===m)choose(point,12).catch(e=>console.warn('Gesture selection',e))};
    m.on('click',e=>choose(e.point).catch(e=>console.warn('Map selection',e)));
    m.on('mousemove','signals',e=>{
      const p=e.features[0].properties;
      m.getCanvas().style.cursor='pointer';
      m.getCanvas().title=(p.name||p.point_count+' places')+' · '+p.count+' report(s) · '+stamp(p.stamp);
    });
    m.on('mouseleave','signals',()=>{m.getCanvas().style.cursor='';m.getCanvas().title=''});
    update(rows);
  }
  function connect(){
    if(atlas&&atlasChanged()){
      const {x,y,z}=mapState;
      saved={...saved,center:[x*.36-180,85-y/472.2222*170],zoom:Math.log2(z)+1.7,bearing:0,pitch:0};
    }
    manual=false;selectedKey='';persist();
    atlas?.destroy();atlas?.shell.remove();atlas=null;
    host.classList.remove('atlas-mode');status.textContent='Connecting…';mode.textContent='Offline atlas';
    loaded=false;errors=0;vectorTiles=0;
    try{
      const m=map=new maplibregl.Map({container:canvas,style:'https://tiles.openfreemap.org/styles/dark',...saved||home(),minZoom:0,maxZoom:18,attributionControl:false,trackResize:false});
      initCount++;
      m.addControl(new maplibregl.ScaleControl({maxWidth:100}),'bottom-left');
      m.addControl(new maplibregl.AttributionControl({compact:false}),'bottom-right');
      m.once('style.load',()=>{
        if(m!==map)return;
        m.setProjection({type:'globe'});layers(m);
      });
      m.on('sourcedata',e=>{
        if(e.sourceId!=='openmaptiles'||!e.tile)return;
        if(e.tile.state==='loaded')vectorTiles++;
        else if(e.tile.state==='errored'){errors++;status.textContent='Partial map · tile unavailable'}
      });
      m.on('error',e=>{
        if(map!==m)return;
        console.warn('Map service',e.error?.message);
        errors++;status.textContent='Partial map · data unavailable';
        if(!loaded&&(errors>=4||!m.getStyle()?.layers?.length))queueMicrotask(()=>{if(map===m)offline('Provider error')});
      });
      m.on('idle',()=>{
        if(map!==m||loaded||!m.isStyleLoaded()||!m.areTilesLoaded())return;
        if(!errors&&vectorTiles>0&&m.queryRenderedFeatures().some(f=>f.source==='openmaptiles')){
          loaded=true;clearTimeout(timeout);status.textContent='OpenFreeMap · vector';
        }
      });
      m.on('render',gestureInterface.mapFrame);m.on('move',schedule);m.on('moveend',remember);
      m.on('mousemove',e=>{mouse=e.point;schedule()});
      canvas.addEventListener('pointerleave',clearMouse);m.once('remove',()=>canvas.removeEventListener('pointerleave',clearMouse));
      timeout=setTimeout(()=>{if(map===m&&!loaded)offline('No verified map after 18 s')},18000);
      schedule();
    }catch(e){console.warn(e);offline('WebGL unavailable')}
  }
  const resize=new ResizeObserver(()=>{if(stage.clientWidth&&stage.clientHeight){map?.resize();schedule()}});
  resize.observe(stage);
  window.addEventListener('sentinel-cameras',changeCameras);
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    clearInterval(clock);clearTimeout(timeout);resize.disconnect();cancelAnimationFrame(frame);
    window.removeEventListener('sentinel-cameras',changeCameras);atlas?.destroy();map?.remove();
  });
  if(manual||location.protocol==='file:')offline(manual?'Manual':'Portable');else connect();
  gestureInterface.mount({stage,
    pan(dx,dy){if(atlas)atlas.gesturePan(dx,dy);else if(map)map.panBy([-dx,-dy],{duration:0})},
    zoom(delta,focus){
      if(atlas){atlas.gestureZoom(delta,focus);return}
      if(!map)return;
      const zoom=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),map.getZoom()+delta));
      if(zoom===map.getZoom())return;
      const point=focus&&new maplibregl.Point(focus.x,focus.y);
      // MapLibre's globe applies easeTo's around before the zoom change.
      // Solve the anchor at the new scale, then commit a single camera update.
      if(point&&map.transform.isPointOnMapSurface(point)){
        const next=map.transform.clone();
        next.setZoom(zoom);
        if(next.isPointOnMapSurface(point)){
          next.setLocationAtPoint(map.unproject(point),point);
          map.jumpTo({zoom:next.zoom,center:next.center});return;
        }
      }
      map.jumpTo({zoom});
    },
    select(x,y){
      const rect=stage.getBoundingClientRect(),hit=document.elementFromPoint(rect.left+x,rect.top+y);
      if(!hit||!stage.contains(hit)||hit.closest('.gest-panel,#map-tools,#map-full,.map-controls,.media-card,.sv-map-pin'))return;
      if(atlas){const pin=hit.closest('.map-pin');if(pin)pin.click();return}
      if(map?.getLayer('signals')){const point=new maplibregl.Point(x,y);if(map.transform.isPointOnMapSurface(point))gesturePick?.(point)}
    }
  },bar);
  return {update,locate,view,get map(){return map},get diagnostics(){return {loaded,initCount,errors,vectorTiles,view:view()}}};
}
let geoController;
function showMap(rows){
  if(!geoController)geoController=createGeo();
  geoController.update(rows);
}



