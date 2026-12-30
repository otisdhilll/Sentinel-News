const {run,assert}=require('./harness.cjs');
run(async page=>{
 const p=await page();
 const responses=[];
 p.on('response',r=>{if(r.url().includes('youtube-nocookie.com/embed/'))responses.push([r.status(),r.url().split('?')[0]])});
 await p.locator('#geo-toolbar [data-sv-toggle]').click();
 await p.getByRole('button',{name:'Focus Al Jazeera English'}).click();
 await p.waitForFunction(()=>['error','playing'].includes(document.querySelector('.sv-player-state')?.dataset.state),null,{timeout:20000}).catch(()=>{});
 console.log('Actual YouTube embed',responses,await p.innerText('.sv-player-state'));
 console.log('frames',await p.locator('.sv-dock iframe').count());
 await p.getByLabel('Close video dock').click();
 console.log('after close',await p.locator('.sv-dock iframe').count());
 assert.equal(await p.locator('.sv-dock iframe').count(),0);
 assert.deepEqual(await p.evaluate(()=>policyErrors),[]);
});
