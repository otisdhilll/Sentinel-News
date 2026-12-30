const {run,assert}=require('./harness.cjs'),fs=require('node:fs');
run(async page=>{
 const p=await page({view:'aiwatch',real:true,width:1366,height:768});
 const out='evidence/alpha-6.1';fs.mkdirSync(out,{recursive:true});
 await p.waitForFunction(()=>probe.channels.every(([k,n,o])=>o.at&&!o.busy)&&Object.keys(probe.M).length===9,null,{timeout:100000});
 console.log('feeds',await p.evaluate(()=>probe.channels.map(([k,n,o])=>[k,o.items.length,Object.values(o.health||{}).filter(v=>v.ok).length])));
 console.log('sources',await p.evaluate(()=>Object.entries(probe.M).map(([key,m])=>[key,m.ok,m.data?.total||m.data?.length,m.error])));
 console.log('launch',await p.evaluate(()=>probe.M.launch?.data?.[0]));
 for(const [width,height] of [[1366,768],[1920,1080]]){
   await p.setViewportSize({width,height});
   for(const [key,name] of [['aiwatch','AI'],['crypto','Encryption'],['cyber','Cyber'],['orbital','Orbital'],['discovery','Discovery'],['economic','Economic']]){
     await p.locator('#nav [title="'+name+' Sentinel"]').click();
     await p.waitForSelector('.sc-'+key);
     await p.mouse.move(3,3);
     await p.screenshot({path:out+'/'+key+'-'+width+'.png'});
     assert(await p.evaluate(()=>document.getElementById('main').scrollWidth<=document.getElementById('main').clientWidth+1),name);
   }
 }
 assert.deepEqual(p.errors,[]);
 console.log('PASS all six live consoles at both screen sizes');
});
