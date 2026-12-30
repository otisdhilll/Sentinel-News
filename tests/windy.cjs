const {run,assert}=require('./harness.cjs');
run(async page=>{
  const p=await page({view:'world',instrument:false});
  const btn=name=>p.getByRole('button',{name,exact:true});
  let configured=false,requests=0,empty=false;
  const sentinel='test-only-value';
  const status=()=>({configured,source:configured?'settings':'none'});
  await p.route('**/api/settings/windy',async r=>{
    const req=r.request();
    assert(!req.url().includes(sentinel));
    if(req.method()==='GET')return r.fulfill({json:status()});
    const {action,key}=req.postDataJSON();
    if(action==='remove')configured=false;
    if(action==='save'){assert.equal(key,sentinel);configured=true}
    return r.fulfill({json:{...status(),ok:true,message:'Fixture '+action+' complete'}});
  });
  await p.route('https://webcams.windy.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Test player</p>'}));
  await p.route('https://example.org/snapshot*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="teal"/></svg>'}));
  await p.route('**/api/video/webcams?*',r=>{
    const region=new URL(r.request().url()).searchParams.get('region');
    const cam={id:'windy-42',name:'Lisbon fixture',kind:'windy',lat:38.7,lon:-9.1,region,
      source:'Windy',place:'Lisbon, Portugal',live:'https://webcams.windy.com/test',status:'live-offered',
      image:'https://example.org/snapshot?v='+(++requests),url:'https://www.windy.com/webcams/42',
      updated:new Date().toISOString()};
    return r.fulfill({json:{items:empty?[]:[cam],message:'Fixture '+region}});
  });
  await p.waitForFunction(()=>document.querySelector('#service')?.textContent.includes('vector'));
  await btn('Settings').click();
  await p.waitForFunction(()=>document.querySelector('.windy-source')?.textContent==='No key configured');
  await p.screenshot({path:'evidence/alpha-6.1/windy-settings.png'});
  const input=p.getByLabel('Windy API key');
  assert.equal(await input.getAttribute('type'),'password');
  await input.fill(sentinel);
  await btn('Test connection').click();
  await p.getByText('Fixture test complete').waitFor();
  assert(!configured);
  await btn('Save & connect').click();
  await p.getByText('Fixture save complete').waitFor();
  assert(configured);
  assert.equal(await input.inputValue(),'');
  assert(!(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).includes(sentinel));
  await btn('View on world map ↗').click();
  await p.getByLabel('Open camera: Lisbon fixture').waitFor();
  await p.locator('.sv-dock select').selectOption('Europe');
  await p.getByText('Fixture Europe',{exact:true}).waitFor();
  await p.getByLabel('Open camera: Lisbon fixture').click();
  await p.waitForFunction(()=>document.querySelector('.sv-focus img')?.naturalWidth===160);
  const expiry=()=>p.evaluate(()=>{
    const old=Date.now;Date.now=()=>old()+250000;document.dispatchEvent(new Event('visibilitychange'));
  });
  const current=requests;
  await expiry();
  await p.waitForFunction(n=>document.querySelector('.sv-focus img')?.src.endsWith('v='+n),current+1);
  await btn('Open live player').click();
  await p.locator('.sv-focus iframe').waitFor();
  const player=await p.locator('.sv-focus iframe').elementHandle();
  await btn('Refresh').click();
  await p.waitForFunction(()=>!document.querySelector('.sv-status').textContent.includes('REQUESTING'));
  assert(await player.evaluate(el=>el.isConnected));
  empty=true;await btn('Refresh').click();
  await p.waitForFunction(()=>document.querySelector('.sv-status').textContent.includes('Selected camera unavailable'));
  assert.equal(await p.locator('.sv-map-pin').count(),0);
  assert.equal(await p.locator('.sv-focus iframe').count(),0);
  await btn('Close video dock').click();
  assert(await p.locator('#windy-credit').isVisible());
  await btn('Settings').click();
  p.once('dialog',d=>d.accept());
  await btn('Remove saved key').click();
  await p.getByText('Fixture remove complete').waitFor();
  assert(!configured);
  assert.deepEqual(p.errors,[]);
  assert.deepEqual(await p.evaluate(()=>policyErrors),[]);
  console.log('PASS masked setup, test, save, no browser storage, region, pin, focus, renewal, stable player, outage, attribution, removal');
});
