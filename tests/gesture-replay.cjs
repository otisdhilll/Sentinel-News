// Local opt-in regression. Use a private, looping I420 Y4M clip of two open hands
// moving apart and together. The video is never bundled with the tests.
const {run,assert}=require('./harness.cjs');
const fs=require('node:fs'),path=require('node:path');
const fixture=path.resolve(process.env.SENTINEL_REPLAY||'private/hands.y4m');
if(!fs.existsSync(fixture))throw Error('Supply a two-hand zoom clip via SENTINEL_REPLAY');
const backend=process.argv[2]||'gpu';
const online=process.argv.includes('--online');
const slow=backend==='slow',baseline=process.argv.includes('--baseline');
const instrument=s=>s.replace('current.onmessage=({data})=>{',`
   current.onmessage=event=>{
     const lag=${slow}&&kind==='gpu'&&event.data.hands?400-(performance.now()-event.data.begin):0;
     if(lag>0)setTimeout(()=>deliver(event),lag);else deliver(event);
   };
   const deliver=({data})=>{`).replace('const r=action;landmarkView=',`
   window.results.push({n:result.hands.length,ms:result.ms,mode:action.mode,dz:action.dz,runtime});
   const r=action;landmarkView=`);
run(async page=>{
 const p=await page({offline:!online,width:1440,height:900,init:()=>{
   window.results=[];
   window.streams=[];
   const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=async c=>{
     const s=await original(c);window.streams.push(s);return s;
   };
 }});
 if(online)await p.waitForFunction(()=>probe.geo.diagnostics.loaded,null,{timeout:24000});
 else await p.waitForSelector('.offline .intel-map',{timeout:24000});
 p.on('console',m=>{if(m.text().includes('Gesture'))console.log(m.text().slice(0,180))});
 await p.locator('#gesture-toggle').click();
 await p.locator('#g-profile').selectOption('balanced');
 await p.locator('.g-config .g-options summary').click();
 await p.locator('#g-backend').selectOption(slow?'gpu':backend);
 await p.locator('.g-power').getByText('Start camera').click();
 await p.waitForFunction(()=>results.length>0,null,{timeout:30000});
 await p.evaluate(()=>{
   window.views=new Set();
   if(probe.geo.map){
     probe.geo.map.on('zoom',()=>views.add(probe.geo.map.getZoom()));
     return;
   }
   const el=document.querySelector('.offline .map-base');
   new MutationObserver(()=>views.add(el.getAttribute('viewBox'))).observe(el,{attributes:true,attributeFilter:['viewBox']});
 });
 await p.waitForTimeout(slow?16500:12500);
 await p.keyboard.press('Escape');
 const outcome=await p.evaluate(()=>{
  const hist={};
  for(const r of results){
    const row=hist[r.runtime]??={total:0,two:0,stale:0,in:0,out:0,ms:0};
    row.total++;row.two+=+(r.n===2);row.stale+=+(r.mode==='stale');row.ms+=r.ms;
    row.in+=+(r.dz>0);row.out+=+(r.dz<0);
  }
  for(const row of Object.values(hist))row.ms=Math.round(row.ms/row.total);
  return {hist,views:views.size,streams:streams.length,stopped:streams.every(s=>!s.active)};
 });
 console.log(online?'vector':'atlas',backend,JSON.stringify(outcome));
 assert.equal(outcome.streams,1);assert(outcome.stopped);
 assert.deepEqual(p.errors,[]);
 if(baseline)return;
 const row=outcome.hist[slow?'cpu':backend];
 if(slow){
   assert(outcome.hist.gpu.stale>=3);
   assert(!outcome.hist.gpu.in&&!outcome.hist.gpu.out);
 }
 assert(row?.two&&row.in&&row.out&&outcome.views>=2,'Expected actual zoom in both directions');
},{instrument,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+fixture]});

