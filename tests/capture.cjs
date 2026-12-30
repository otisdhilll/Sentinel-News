const {run,assert}=require('./harness.cjs');
run(async page=>{
 const p=await page({real:true,instrument:false,width:1920,height:1080});
 p.setDefaultTimeout(18000);
 await p.waitForFunction(()=>document.querySelector('#service')?.textContent.includes('vector'),null,{timeout:22000});
 await p.waitForFunction(()=>document.querySelector('.report-row')&&!document.querySelector('#sync-now')?.disabled,null,{timeout:95000});
 const click=selector=>p.locator(selector).first().click();
 const nav=n=>click('#nav [title="'+n+'"]');
 async function snap(label,width){
   await p.mouse.move(2,2);await p.waitForTimeout(850);
   console.log(label,width,await p.evaluate(()=>['#stage','#wire','#geo-toolbar','#readout'].map(s=>{const el=document.querySelector(s);return [el.clientWidth,el.clientHeight,el.scrollWidth]})),await p.innerText('#service'));
   await p.screenshot({path:'evidence/'+label+'-'+width+'.png'});
 }
 for(const [width,height] of [[1920,1080],[1366,768]]){
   await p.setViewportSize({width,height});
   await nav('World Sentinel');
   await p.getByLabel('Reset global view').click();await p.waitForTimeout(750);
   await snap('global',width);
   const row=p.locator('.report-row').filter({has:p.locator('.report-meta b',{hasText:/^(Havana|Kyiv|Kharkiv|Libya|Iran|Nigeria|Finland|Israel|Yemen|Cuba)$/i})}).first();
   const photo=p.locator('.report-row').filter({has:p.locator('.story img')}).filter({has:p.locator('.report-meta b',{hasText:/^(Havana|Kyiv|Kharkiv|Libya|Iran|Nigeria|Finland|Israel|Yemen|Cuba)$/i})}).first();
   await ((await photo.count())?photo:row).locator('.story').click();
   await p.waitForSelector('.expanded');
   await snap('report',width);
   await p.getByLabel('Clear region filter').click();
   await p.locator('#city-search').fill('Lisbon');await p.getByLabel('Locate city',{exact:true}).click();
   await p.waitForTimeout(5200);
   await snap('city',width);
   await click('#layer-cams');
   await p.getByText('Test mode: off').click();
   await p.getByLabel('Open camera: Lisbon panorama').click();
   await p.waitForSelector('.sv-focus');
   await snap('webcam',width);
   await p.getByText('Test mode: on').click();
   await click('#layer-cams');await p.getByLabel('Close video dock').click();
   await p.locator('#city-search').fill('');
   await nav('News Desk');await p.getByLabel('Reset global view').click();await p.waitForTimeout(800);
   await snap('desk',width);assert((await p.locator('#desk-q').boundingBox()).width>180);
 }
 assert.deepEqual(p.errors,[]);
});
