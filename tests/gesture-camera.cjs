// Uses Edge's generated camera. Never opens a physical device.
const {run,assert}=require('./harness.cjs');
run(async page=>{
  const p=await page({instrument:false,offline:true,width:768,height:870,init:()=>{
    window.requests=[];
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async constraints=>{
      requests.push(constraints);
      const stream=await get(constraints);window.checked=stream;return stream;
    };
    // Force the first worker (GPU) to fail. CPU fallback uses real MediaPipe.
    const Native=window.Worker;
    let first=true;
    window.Worker=class extends Native{
      constructor(url,opts){
        if(first&&String(url)==='/gesture-worker.js'){first=false;throw Error('GPU test failure')}
        super(url,opts);
      }
    };
  }});
  const btn=name=>p.getByRole('button',{name,exact:true});
  await btn('Gesture control').click();
  await p.waitForSelector('.offline .intel-map',{timeout:22000});
  assert.equal(await p.evaluate(()=>requests.length),0);
  await p.locator('.g-motion summary').click();
  const delay=p.getByRole('slider',{name:'Confirmation'});
  assert.equal(await delay.inputValue(),'38');
  await delay.press('ArrowRight');
  assert.equal(await delay.inputValue(),'39');
  await btn('Reset motion').click();
  assert.equal(await delay.inputValue(),'38');
  await p.locator('.g-motion summary').click();
  await p.locator('.g-config .g-options summary').click();
  await p.locator('#g-backend').selectOption('gpu');
  await p.locator('#g-rate').selectOption('60');
  assert.equal(await p.locator('#g-profile').inputValue(),'custom');
  await p.locator('#g-profile').selectOption('single');
  assert.equal(await p.locator('#g-num').inputValue(),'1');
  assert.equal(await p.locator('#g-limit').inputValue(),'30');
  await p.locator('#g-profile').selectOption('balanced');
  assert.equal(await p.locator('#g-num').inputValue(),'2');
  await btn('Start camera').click();
  await p.waitForFunction(()=>document.querySelector('#g-runtime').textContent.includes('CPU worker · fallback'),null,{timeout:25000});
  await p.waitForFunction(()=>document.querySelector('#g-stats').innerText.includes('idle'),null,{timeout:18000});
  assert(await p.evaluate(()=>requests[0].audio===false&&!checked.getAudioTracks().length));
  assert(await p.evaluate(()=>requests[0].video.frameRate.ideal===30));
  for(const mode of ['auto','pointer','globe']){
    const control=p.locator('.gest-mode-buttons [data-mode='+mode+']');
    await control.click();
    assert.equal(await control.getAttribute('aria-pressed'),'true');
    assert(await p.evaluate(()=>checked.active&&requests.length===1));
  }
  await p.screenshot({path:'evidence/gesture-compact.png'});
  await p.getByLabel('Preview',{exact:true}).uncheck();
  assert(await p.locator('.gest-panel canvas').isVisible());
  await p.getByLabel('Skeleton',{exact:true}).uncheck();
  assert(await p.locator('.gest-panel canvas').isHidden());
  await p.getByLabel('Diagnostics',{exact:true}).uncheck();
  assert(await p.locator('#g-stats').isHidden());
  assert(await p.evaluate(()=>checked.active));
  await p.getByLabel('Diagnostics',{exact:true}).check();
  const feed=p.waitForRequest(r=>r.url().includes('/api/feed?'));
  await p.locator('#sync-now').click();
  await feed;
  await p.waitForFunction(()=>document.querySelector('#g-stats b').textContent.match(/\d+\.\d+ \/ \d+\.\d+ fps/));
  await p.waitForTimeout(1200);
  assert(await p.evaluate(()=>checked.active));
  await btn('Minimize').click();
  await p.keyboard.press('Escape');
  const stopped=()=>p.evaluate(()=>!checked.active&&!document.querySelector('.gest-capture'));
  assert(await stopped());
  await btn('Expand').click();
  await p.locator('.g-runs summary').click();
  assert.match(await p.innerText('#g-history'),/CPU worker · fallback.*2H/);
  await btn('Clear runs').click();
  assert.equal(await p.locator('#g-history>div').count(),0);
  await btn('Start camera').click();
  await p.waitForSelector('.gest-active',{timeout:20000});
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});
  assert(await stopped());
  await btn('Start camera').click();
  await p.waitForSelector('.gest-active',{timeout:20000});
  await btn('News Desk').click();
  assert(await stopped());
  assert.deepEqual(p.errors,[]);
  assert.deepEqual(await p.evaluate(()=>policyErrors),[]);
  console.log('PASS camera opt-in, CPU fallback, offline tracking, independent previews, no audio, Escape, hidden and view exit.');
},{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});

