const {run,assert}=require('./harness.cjs'),fs=require('node:fs');
run(async page=>{
 const p=await page({context:{recordVideo:{dir:process.env.TEMP,size:{width:1366,height:768}}}});
 const video=p.video();
 await p.waitForFunction(()=>probe.geo.diagnostics.loaded&&probe.WW.items.length);
 await p.evaluate(()=>{window.originalCanvas=probe.geo.map.getCanvas();window.before=probe.geo.view()});
 const pin=await p.evaluate(()=>{const m=probe.geo.map,a=m.project([-.13,51.51]),r=m.getCanvas().getBoundingClientRect();return [a.x+r.left,a.y+r.top]});
 await p.mouse.move(...pin,{steps:20});await p.waitForTimeout(500);await p.mouse.click(...pin);
 await p.waitForSelector('.expanded');
 await p.waitForTimeout(1250);
 assert(await p.evaluate(()=>probe.WW.sel==='London'&&originalCanvas.isConnected&&JSON.stringify(probe.geo.view())===JSON.stringify(before)));
 await p.getByLabel('Locate report').click();
 await p.waitForFunction(()=>probe.geo.map.getZoom()>9.9&&!probe.geo.map.isMoving());
 await p.waitForTimeout(1400);
 await p.getByLabel('Zoom in').click();await p.waitForTimeout(1400);
 assert(await p.evaluate(()=>originalCanvas===probe.geo.map.getCanvas()&&originalCanvas.isConnected&&probe.geo.diagnostics.initCount===1));
 await p.close();await video.saveAs('evidence/selection-and-zoom.webm');await video.delete();
 console.log('PASS clip with London test fixture, real map, one continuous canvas');
});
