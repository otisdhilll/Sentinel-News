// Mission significance is distinct from launch status and evidence of success.
const ORBIT_TIERS=['Historic watch','Major mission','Notable','Routine'];
function orbitalRank(r){
 const t=[r.name,r.description,r.type,r.orbit,r.body].filter(Boolean).join(' ').slice(0,6000).toLowerCase();
 const tags=[]; let p=2,why='Operational or scientific mission; inspect provider details.';
 if(/\b(lunar|moon|artemis|cislunar|blue ghost)\b/.test(t)) tags.push('Lunar');
 if(/\b(mars|interplanetary|deep space|asteroid|venus|jupiter|saturn)\b/.test(t))tags.push('Deep space');
 if(/\b(data cent(?:er|re)s?|starcloud|suncatcher|orbital comput\w*|space.based comput\w*|ai comput\w*)\b/.test(t))tags.push('Orbital infrastructure');
 if(/\b(crewed|astronauts?|crew[- ]\d+|human spaceflight|soyuz ms|shenzhou)\b/.test(t)&&! /\buncrewed\b/.test(t))tags.push('Human spaceflight');
 if(/\b(starship|super heavy|orbital refuel\w*|reusability|upper.stage recovery|full vehicle recovery|both stages|maiden flight|test flight)\b/.test(t))tags.push('Experimental / reuse');
 if(/\b(telescope|observatory|science mission|scientific)\b/.test(t))tags.push('Science');
 if(/\b(space station|orbital station|in.space manufacturing)\b/.test(t))tags.push('Orbital infrastructure');
 if(/\b(first(?: ever| successful)? (?:crewed lunar landing|full (?:rocket|vehicle|spacecraft) recovery|orbital refueling)|(?:recover\w*|catch\w*|caught|land\w*) both (?:rocket )?stages|first (?:successful )?(?:double catch|upper.stage catch)|first (?:orbital|lunar) data cent(?:er|re))\b/.test(t)){p=0;why='Potential first-of-kind achievement or mission objective; verify outcome separately.'}
 else if(tags.some(x=>x!=='Science')){p=1;why='Strategic exploration, crewed flight, experimental vehicle or infrastructure.'}
 else if(/\b(starlink|oneweb|kuiper|leo group|constellation replenishment)\b/.test(t)){p=3;why='Routine constellation deployment unless new evidence warrants elevation.'}
 return {priority:p,tags:[...new Set(tags.length?tags:['Other missions'])],why};
}
function orbitalLaunchRows(raw,upcoming=true){
 const j=JSON.parse(raw);if(!Array.isArray(j.results))throw Error('Invalid launch list');
 const txt=(v,n=500)=>typeof v==='string'?v.slice(0,n):'';
 return j.results.filter(r=>Number.isFinite(Date.parse(r.net))&&(upcoming?Date.parse(r.net)>=Date.now():Date.parse(r.net)<=Date.now())).slice(0,60).map(r=>{
 const row={id:txt(r.id,100),name:txt(r.name)||'Unnamed mission',date:r.net,status:txt(r.status?.name)||'Status unknown',provider:txt(r.launch_service_provider?.name),precision:txt(r.net_precision?.name),description:txt(r.mission?.description,1800),type:txt(r.mission?.type),orbit:txt(r.mission?.orbit?.name),body:txt(r.mission?.orbit?.celestial_body?.name),location:txt(r.pad?.location?.name),image:safeURL(r.image?.image_url||r.image?.thumbnail_url|| (typeof r.image==='string'?r.image:''))||'',credit:txt(r.image?.credit),source:safeURL(r.url)||'',videos:[...(Array.isArray(r.vid_urls)?r.vid_urls:[]),...(Array.isArray(r.mission?.vid_urls)?r.mission.vid_urls:[])].slice(0,12).map(v=>({url:safeURL(v?.url||v),title:txt(v?.title)||'Provider webcast',live:v?.live===true})).filter(v=>v.url)};
 return {...row,...orbitalRank(row)};
 });
}
const ORBIT_VIDEO=[
 {name:'Earth from orbit',provider:'NASA / ISS HD views',id:'ROboUHfPUrU',type:'Provider live channel · may show recorded loops'},
 {name:'Inside & outside the ISS',provider:'NASA / ISS',id:'M3HKLzjvKPc',type:'Provider live channel · availability varies'},
 {name:'Starbase Live',provider:'NASASpaceflight',id:'mhJRzQsLZGg',type:'Public launch coverage · provider stream'},
 {name:'Space Coast Live',provider:'NASASpaceflight',id:'Jm8wRjD3xVA',type:'Public launch coverage · provider stream'}
];
const ORBIT_LINKS=[['Spaceflight Now','https://spaceflightnow.com/launch-schedule/','Launch schedule / mission reports'],['Next Spaceflight','https://nextspaceflight.com/','Mission calendar / watch links'],['NASA Live','https://www.nasa.gov/live/','Official broadcast schedule'],['NASASpaceflight','https://www.youtube.com/@NASASpaceflight/streams','Public launch coverage'],['NASA Eyes','https://eyes.nasa.gov/apps/solar-system/#/home','Interactive NASA mission data visualization']];
function orbitalYouTubeId(url){try{const u=new URL(url);if(u.protocol!=='https:')return null;const id=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)?(u.searchParams.get('v')||u.pathname.match(/^\/(?:live|embed)\/([^/]+)/)?.[1]):null;return /^[\w-]{11}$/.test(id||'')?id:null}catch{return null}}
function orbitalWatch(id,title,provider){if(!/^[\w-]{11}$/.test(id))return;const url='https://www.youtube.com/watch?v='+id;const frame=h('iframe',{src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute=1&playsinline=1',title,allow:'autoplay; encrypted-media; picture-in-picture; fullscreen',allowfullscreen:true,referrerpolicy:'strict-origin-when-cross-origin',class:'orb-player'});const overlay=modal(title,h('div',{class:'orb-modal-body'},h('p',{class:'mu'},provider+' · Playback and live status are controlled by the broadcaster. May be unavailable or replayed.'),frame,h('a',{href:url,target:'_blank',rel:'noopener noreferrer'},'Open broadcaster on YouTube ↗')));overlay.querySelector('.md').classList.add('orb-wide-modal');}
function orbitalEyes(){const url=ORBIT_LINKS[4][1];const overlay=modal('NASA Eyes / Solar System',h('div',{class:'orb-modal-body'},h('p',{class:'mu'},'NASA/JPL interactive visualization using mission data. Not live spacecraft telemetry.'),h('iframe',{src:url,title:'NASA Eyes on the Solar System',allow:'fullscreen; accelerometer',allowfullscreen:true,class:'orb-player orb-eyes'}),h('a',{href:url,target:'_blank',rel:'noopener noreferrer'},'Open NASA Eyes in browser ↗')));overlay.querySelector('.md').classList.add('orb-wide-modal');}
function orbSvg(tag,attrs,...children){const n=se(tag,attrs);for(const child of children.flat(9)){if(child!=null)n.append(child.nodeType?child:document.createTextNode(String(child)))}return n}
