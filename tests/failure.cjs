const {run,assert}=require('./harness.cjs');
run(async page=>{
 const p=await page({offline:'tiles'});
 await p.waitForSelector('.offline .intel-map',{timeout:22000});
 const state=await p.evaluate(()=>probe.geo.diagnostics);
 assert(!state.loaded&&state.errors>0);
 console.log('PASS rejected 503 tile responses',state.errors,await p.innerText('#service'));
 const q=await page();
 await q.waitForFunction(()=>probe.geo.diagnostics.loaded);
 await q.evaluate(()=>{const m=probe.geo.map;m.jumpTo({center:[-9.14,38.72],zoom:8.1});window.before=probe.geo.view()});
 await q.waitForFunction(()=>probe.geo.map.queryRenderedFeatures().some(f=>f.sourceLayer==='place'&&f.layer.id.startsWith('place_city')));
 const hit=await q.evaluate(()=>{
  const m=probe.geo.map,r=m.getCanvas().getBoundingClientRect();
  for(const f of m.queryRenderedFeatures().filter(f=>f.layer.id.startsWith('place_city'))){
   const a=m.project(f.geometry.coordinates);
   if(a.x<80||a.x>r.width-90||a.y<100||a.y>r.height-130)continue;
   for(let dx=0;dx<55;dx+=3){
    const x=a.x+dx,y=a.y;
    if(m.queryRenderedFeatures([x,y],{layers:[f.layer.id]}).length)return [x+r.x,y+r.y];
   }
  }
 });
 assert(hit,'Expected a rendered city label');
 await q.mouse.click(...hit);
 await q.waitForFunction(()=>probe.WW.sel);
 assert(await q.evaluate(()=>JSON.stringify(probe.geo.view())===JSON.stringify(before)));
 console.log('PASS real place label click without movement',await q.evaluate(()=>probe.WW.sel));
 await q.getByLabel('Toggle fullscreen').click();
 await q.waitForFunction(()=>!!document.fullscreenElement);
 await q.getByLabel('Toggle fullscreen').click();
 await q.waitForFunction(()=>!document.fullscreenElement);
 assert(await q.evaluate(()=>JSON.stringify(probe.geo.view())===JSON.stringify(before)));
 console.log('PASS fullscreen round trip');
 assert.deepEqual(q.errors,[]);
});
