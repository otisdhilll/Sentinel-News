const {run,assert}=require('./harness.cjs');
run(async page=>{
 const p=await page({instrument:false});
 await p.waitForFunction(()=>document.querySelector('#service')?.textContent.includes('vector'));
 assert.equal(await p.locator('#vector canvas').count(),1);
 assert.equal(await p.locator('.report-row').count(),3);
 const canvas=await p.locator('#vector canvas').elementHandle();
 await p.locator('#nav button[title="News Desk"]').click();
 assert(await canvas.evaluate(el=>el.isConnected));
 await p.locator('#desk-q').fill('Tokyo');
 assert.equal(await p.locator('.report-row').count(),1);
 await p.locator('#desk-q').fill('');
 await p.locator('#nav button[title="World Sentinel"]').click();
 await p.setViewportSize({width:920,height:600});
 assert(await p.evaluate(()=>document.querySelector('#geo-toolbar').scrollWidth<=document.querySelector('#geo-toolbar').clientWidth));
 assert.deepEqual(p.errors,[]);
 assert.deepEqual(await p.evaluate(()=>policyErrors),[]);
 console.log('PASS extracted preview, real vector map, fixture wire, search and compact layout');
},{root:process.argv[2]});
