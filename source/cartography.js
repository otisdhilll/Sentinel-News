// Apply a local presentation to OpenFreeMap Dark while retaining provider layers and attribution.
function styleEarth(m){
  const colors={background:'#1b3345',water:'#07182a',waterway:'#124161',landcover_ice_shelf:'#516677',landcover_glacier:'#475f70',landuse_residential:'#1c3345',landcover_wood:'#183c40',landuse_park:'#164246',building:'#2c4558',highway_path:'#354958',highway_minor:'#475e70',highway_major_inner:'#66849a',highway_motorway_inner:'#c69a61',highway_major_subtle:'#557383',highway_motorway_subtle:'#ad956e',boundary_state:'#374e5d','boundary_country_z0-4':'#527386','boundary_country_z5-':'#668696'};
  for(const l of m.getStyle().layers){
    if(l.id==='place_state')m.setLayerZoomRange(l.id,4.25,l.maxzoom||24);
    if(l.id.startsWith('place_country'))m.setLayoutProperty(l.id,'text-letter-spacing',.07);
    if(colors[l.id])m.setPaintProperty(l.id,l.type+'-color',colors[l.id]);
    if(l.type==='symbol'&&l.layout?.['text-field']){
      m.setPaintProperty(l.id,'text-color',l.id.startsWith('place_country')?'#a5c4d4':l.id==='water_name'?'#6e9dbb':'#c3d5dd');
      m.setPaintProperty(l.id,'text-halo-color','#0b1d2a');
      m.setPaintProperty(l.id,'text-halo-width',1.3);
      if(l['source-layer']==='place')m.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:en'],['get','name_en'],['get','name:latin'],['get','name']]);
    }
  }
  m.setSky({'sky-color':'#030910','horizon-color':'#173753','fog-color':'#153850','sky-horizon-blend':0.1,'atmosphere-blend':['interpolate',['linear'],['zoom'],0,.42,4,.24,6,0]});
  const lines=[];
  for(let lon=-180;lon<180;lon+=15)lines.push(Array.from({length:85},(_,i)=>[lon,i*2-84]));
  for(let lat=-75;lat<=75;lat+=15)lines.push(Array.from({length:181},(_,i)=>[i*2-180,lat]));
  m.addSource('geographic-grid',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:lines}}});
  m.addLayer({id:'graticule',type:'line',source:'geographic-grid',maxzoom:6,paint:{'line-color':'#7da4bf','line-width':.7,'line-opacity':['interpolate',['linear'],['zoom'],1,.24,4,.14,6,0]}});
}
function ageColors(){
  const now=Date.now();
  return ['step',['get','stamp'],'#8395a4',now-43200000,'#ffbe68',now-10800000,'#ff716d'];
}
function signalLayers(m,data){
  styleEarth(m);
  m.addSource('reports',{type:'geojson',data,cluster:true,clusterRadius:36,clusterMaxZoom:9,clusterProperties:{count:['+',['get','count']],stamp:['max',['get','stamp']]}});
  const multi=['>', ['get','count'],1],r=['case',multi,13,7];
  m.addLayer({id:'pulse',type:'circle',source:'reports',filter:['>=',['get','stamp'],Date.now()-10800000],paint:{'circle-color':'#ff716d','circle-opacity':.38,'circle-radius':18,'circle-opacity-transition':{duration:0},'circle-radius-transition':{duration:0}}});
  m.addLayer({id:'signals',type:'circle',source:'reports',paint:{'circle-color':['case',multi,'#0b2131',ageColors()],'circle-radius':r,'circle-stroke-color':ageColors(),'circle-stroke-width':1.8}});
  m.addLayer({id:'signal-numbers',type:'symbol',source:'reports',filter:multi,layout:{'text-allow-overlap':true,'text-ignore-placement':true,'text-field':['to-string',['get','count']],'text-font':['Noto Sans Regular'],'text-size':12},paint:{'text-color':'#ffffff'}});
  m.addLayer({id:'signal-labels',type:'symbol',source:'reports',filter:['!', ['has','point_count']],layout:{'text-field':['concat',['get','name'],' · ',['to-string',['get','count']]],'text-font':['Noto Sans Regular'],'text-size':12,'text-offset':[0,1.6],'text-anchor':'top','text-optional':true},paint:{'text-color':'#e5f3f8','text-halo-color':'#06131d','text-halo-width':1.7}});
  m.addSource('selection',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  m.addLayer({id:'selected',type:'circle',source:'selection',paint:{'circle-radius':17,'circle-color':'transparent','circle-stroke-width':2,'circle-stroke-color':'#fff'}});
}
// Keep the short media leader inside the map, away from controls and attribution.
function updateCallout(m,overlay,rows,project){
  const old=[...overlay.querySelectorAll('.map-callout')];
  let lines=overlay.querySelector('.online-media-lines');
  const w=overlay.clientWidth,b=overlay.clientHeight;
  if(!deskUI.media||w<530||b<200){old.forEach(n=>n.remove());lines?.remove();return}
  const candidates=rows.filter(c=>c.label&&(!WW.sel||c.label===WW.sel)).map(c=>{
    const p=project(c.lat,c.lon);if(!p||p[0]<10||p[0]>w-10||p[1]<45||p[1]>b-40)return null;
    const items=[...c.items].reverse();const item=items.find(i=>i.u===deskUI.selected)||items.find(i=>reportMedia(i).some(v=>v.kind==='image'))||items[0];
    const photo=reportMedia(item).find(v=>v.kind==='image');return {c,p,item,photo};
  }).filter(Boolean).filter(v=>WW.sel||v.photo).sort((a,b)=>b.c.last-a.c.last).slice(0,Math.min(3,Math.max(1,Math.floor((b-150)/119))));
  if(!lines){lines=se('svg',{class:'online-media-lines','aria-hidden':'true'});overlay.prepend(lines)}
  lines.setAttribute('viewBox',`0 0 ${w} ${b}`);lines.replaceChildren();
  const keep=new Set();
  for(const [j,v] of candidates.entries()){
    const {c,p,item,photo}=v,key=item.u+'|'+(photo?.url||'');let card=old.find(n=>n.dataset.key===key);
    if(!card){card=action([photo&&h('img',{src:photo.url,alt:'',referrerpolicy:'no-referrer',onerror:e=>{brokenMedia.add(photo.url);e.target.remove()}}),h('b',{},c.label+' · '+stamp(item.d)),h('span',{},item.t),h('small',{},photo?'Capture location unverified':c.precision+' · approximate')],'Inspect associated report',()=>{WW.sel=c.label;deskUI.cluster=null;deskUI.selected=item.u;deskUI.collapsed=false;render()},{class:'map-callout auto-media','data-key':key});overlay.append(card)}
    keep.add(card);const x=p[0]>w/2?12:w-247,y=68+j*115;card.style.left=x+'px';card.style.top=y+'px';
    lines.append(se('line',{x1:p[0],y1:p[1],x2:p[0]>w/2?x+190:x,y2:y+52,stroke:'#94c4cc','stroke-opacity':.72,'stroke-width':1,'stroke-dasharray':'4 4'}));
  }
  old.filter(n=>!keep.has(n)).forEach(n=>n.remove());
}

