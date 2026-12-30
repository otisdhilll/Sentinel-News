const {run,assert}=require('./harness.cjs');
run(async (page,b,url)=>{
 const p=await page();
 await p.waitForFunction(()=>probe.geo?.diagnostics.loaded&&probe.WW.items.length===3,null,{timeout:21000});
 console.log('Real provider',await p.evaluate(()=>probe.geo.diagnostics));
 const nav=name=>p.locator('#nav button[title="'+name+'"]').click();
 const test=await p.evaluate(()=>{
   const m=probe.geo.map;
   m.jumpTo({center:[0,50],zoom:5.2,bearing:12,pitch:23});
   window.start={m,canvas:m.getCanvas(),container:m.getContainer(),view:probe.geo.view()};
   const geo=t=>probe.locateReport({t})?.label;
   return [geo('Reports in Kyiv, Ukraine'),geo('Paris and Rome talks'),geo('Putin speaks'),geo('Japan earthquake'),geo('Ukraine peace talks')];
 });
 assert.deepEqual(test,['Kyiv',undefined,undefined,'Japan','Ukraine']);
 async function stable(label){
   await p.waitForTimeout(280);
   const d=await p.evaluate(()=>{
    const m=probe.geo.map;
    return {...probe.geo.diagnostics,sameMap:m===start.m,sameCanvas:m?.getCanvas()===start.canvas&&start.canvas.isConnected,sameContainer:m?.getContainer()===start.container,start:start.view};
   });
   assert(d.sameMap&&d.sameCanvas&&d.sameContainer&&d.initCount===1,label+JSON.stringify(d));
   const vals=v=>[...v.center,v.zoom,v.pitch,v.bearing];
   assert(vals(d.start).every((x,i)=>Math.abs(x-vals(d.view)[i])<1e-6),label+JSON.stringify(d));
   console.log('PASS',label,'same map, canvas, container, viewport',JSON.stringify(d.view));
 }
 await p.waitForFunction(()=>probe.geo.map.queryRenderedFeatures({layers:['signals']}).length>0);
 const [x,y]=await p.evaluate(()=>{const m=probe.geo.map,q=m.project([-.13,51.51]),r=m.getCanvas().getBoundingClientRect();return [q.x+r.left,q.y+r.top]});
 await p.mouse.click(x,y);
 assert.equal(await p.evaluate(()=>probe.WW.sel),'London');
 await stable('marker click');
 await p.getByText('US-associated only',{exact:false}).last().click();
 await stable('filter');
 await p.getByText('US-associated only',{exact:false}).last().click();
 await p.getByRole('button',{name:'Crawl now'}).click();
 await p.waitForFunction(()=>!probe.WW.busy);
 await stable('refresh');
 await p.locator('#wire button[title="Save to reading list"]').first().click();
 await stable('bookmark');
 await p.route('https://**/*youtube*/**',r=>r.abort());
 await nav('Live video & webcams');
 await p.getByRole('button',{name:'Single focus'}).click();
 await p.waitForSelector('.sv-dock iframe');
 await p.evaluate(()=>window.frame=document.querySelector('.sv-dock iframe'));
 await p.getByLabel('Toggle wide video dock').click();
 await p.evaluate(()=>probe.render());
 await stable('video open / widen / news render');
 assert(await p.evaluate(()=>frame.isConnected&&document.querySelector('.sv-dock iframe')===frame&&document.querySelector('#app').classList.contains('video-open')));
 await p.getByLabel('Close video dock').click();
 assert.equal(await p.locator('.sv-dock iframe').count(),0);
 await p.setViewportSize({width:1500,height:850});await stable('close and resize');
 await nav('News Desk');await stable('News Desk');
 for(const name of ['Encryption','AI','Cyber','Orbital','Discovery','Market']){
   await nav(name+' Sentinel');
   assert((await p.innerText('#views')).length>90,name);
   if(name==='Encryption'){
    await p.getByRole('button',{name:/Claims tracker/i}).first().click();
    await p.getByPlaceholder('Claim to investigate').fill('UI test only');
    await p.getByRole('button',{name:'Add claim'}).click();
    assert((await p.innerText('#views')).includes('UI test only'));
   }
 }
 await nav('Reading list');assert((await p.innerText('#views')).includes('London'));
 await nav('Source health');assert.match(await p.innerText('#views'),/World Sentinel/i);
 await nav('Settings');await p.locator('#views select').selectOption('light');await p.locator('#views select').selectOption('dark');
 await nav('World Sentinel');await stable('all consoles, claims, source health, settings and return');
 const fixtures=await p.evaluate(()=>{
 const parse=probe.parseMetric;return [
 parse('kev',JSON.stringify({vulnerabilities:[{cveID:'CVE-2025-1234'}]})).total,
 parse('kp',JSON.stringify([['time','kp'],['2026-01-01',3]])).length,
 parse('launch',JSON.stringify({results:[{net:new Date(Date.now()+1e8).toISOString()}]})).length,
 parse('SP500','DATE,SP500\n2026-01-01,1').length]});
 assert.deepEqual(fixtures,[1,1,1,1]);
 await p.getByLabel('Switch map provider').click();await p.waitForSelector('.offline .intel-map');
 await p.evaluate(()=>{window.oldAtlas=document.querySelector('.map-base');probe.render()});
 assert(await p.evaluate(()=>oldAtlas.isConnected));
 assert.deepEqual(p.errors,[]);
 const q=await page({offline:true});
 await q.waitForSelector('.offline .intel-map',{timeout:22000});
 assert.equal(await q.evaluate(()=>probe.geo.diagnostics.loaded),false);
 assert.deepEqual(q.errors,[]);
 console.log('PASS metrics fixtures, manual atlas identity and blocked provider fallback',await q.innerText('#service'));
 const response=await fetch(url+'api/feed?url=https://example.com',{headers:{'Sec-Fetch-Site':'same-origin'}});
 assert.equal(response.status,403);
 console.log('PASS unlisted crawler URL rejected');
});

