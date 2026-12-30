const {run}=require('./harness.cjs');
run(async page=>{
 const p=await page({real:true});
 await p.waitForFunction(()=>probe.WW.at&&probe.channels.every(([k,n,o])=>!o.busy),null,{timeout:100000}).catch(()=>{});
 console.log(await p.evaluate(()=>[probe.channels.map(([k,n,o])=>[k,o.items.length,Object.values(o.health||{}).filter(x=>x.ok).length]),probe.WW.items.filter(i=>probe.locateReport(i)).map(i=>[probe.locateReport(i).label,i.media?.length]),Object.keys(probe.M),probe.geo.diagnostics]));
});
