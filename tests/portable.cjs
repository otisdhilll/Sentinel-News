const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.context().setOffline(true);
 await p.goto(pathToFileURL(process.argv[2]||'source/index.html').href);
 await p.waitForSelector('.offline .intel-map');
 await p.locator('#nav [title="World Sentinel"]').click();
 await p.getByTitle('Zoom in',{exact:true}).last().click();
 await p.screenshot({path:'evidence/alpha-6.1/offline.png'});
 await p.locator('#nav [title="Live video & webcams"]').click();
 await p.getByText('Live Webcams',{exact:true}).click();
 await p.getByText('Test mode: off').click();await p.getByText('Cameras: off').click();
 await p.locator('.sv-map-pin').first().click();
 assert.match(await p.innerText('.sv-focus'),/SIMULATED FEED/);
 assert.deepEqual(errors,[]);
 console.log('PASS portable HTML, no network, Natural Earth atlas, fixture camera');
 }finally{await b.close()}
})();
