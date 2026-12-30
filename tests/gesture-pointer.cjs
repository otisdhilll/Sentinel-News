// Inject a test-only input port into the isolated page. The release never exposes input hooks.
const {run,assert}=require('./harness.cjs');
const instrument=s=>s.replace('router=gestureRouter(adapter,feedback);',String.raw`
 router=gestureRouter(adapter,feedback);
 window.gestTest={adapter,router,engine,mode:switchMode,send:(r,t)=>router.route(r,inputMode,t)};
`);
run(async page=>{
  const p=await page({width:1440,height:900});
  await p.waitForFunction(()=>probe.geo.diagnostics.loaded,null,{timeout:24000});
  await p.locator('#gesture-toggle').click();
  await p.locator('.gest-mode-buttons [data-mode=auto]').click();
  const outcomes=await p.evaluate(()=>{
    const {send}=gestTest;
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    function center(elem){
      const b=elem.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};
    }
    const aim=p=>send({mode:'aim',cursor:p},100);
    function pinch(p,t=160){
      send({mode:'transition',intent:'pinch',cursor:p},t);
      send({mode:'pinch',origin:p,cursor:p},t+60);
    }
    function release(p,t=300){send({mode:'transition',intent:'aim',select:p},t)}
    const fixture=document.createElement('div');
    fixture.style.cssText='position:fixed;right:22px;top:92px;z-index:1000;width:240px;height:240px;background:#123;overflow-y:auto';
    const button=document.createElement('button');
    button.textContent='Test target';
    button.style.cssText='display:block;width:170px;height:52px';
    const slider=document.createElement('input');
    slider.type='range';slider.style.width='200px';slider.value=50;
    const spacer=document.createElement('div');spacer.style.height='1400px';
    fixture.append(button,slider,spacer);document.querySelector('#app').append(fixture);
    let clicks=0,doubles=0,inputs=0;
    button.onclick=()=>clicks++;button.ondblclick=()=>doubles++;
    slider.oninput=()=>inputs++;
    const a=center(button);
    aim(a);check(button.classList.contains('gest-hover'),'missing hover');pinch(a);release(a);
    check(clicks===1,'missing click');
    aim(a);pinch(a,390);release(a,540);
    check(doubles===1&&clicks===1,'duplicate toggle or missing double click');
    aim(a);pinch(a);send({mode:'idle'},250);release(a);
    check(clicks===1,'click after loss');
    const b=center(slider);
    aim(b);pinch(b);send({mode:'pinch',cursor:{x:b.x+64,y:b.y},origin:b,dragging:true},250);
    check(slider.valueAsNumber>70&&inputs===1,'slider drag');
    send({mode:'transition',intent:'aim'},300);
    aim(a);pinch(a);
    send({mode:'pinch',cursor:{x:a.x,y:a.y-80},origin:a,dragging:true},250);
    check(fixture.scrollTop>70,'list scroll');release(a);
    check(clicks===1,'drag became click');
    fixture.scrollTop=0;aim(a);pinch(a);button.disabled=true;release(a);
    check(clicks===1,'disabled target clicked');
    fixture.remove();
    const map=probe.geo.map,stage=gestTest.adapter.stage;
    const bcr=stage.getBoundingClientRect();
    const q={x:bcr.left+bcr.width*.57,y:bcr.top+bcr.height*.48};
    const before=map.getCenter();
    aim(q);pinch(q);
    send({mode:'pinch',origin:q,cursor:{x:q.x+50,y:q.y},dx:50,dy:0,dragging:true},290);
    send({mode:'transition',intent:'aim'},360);
    check(Math.abs(before.lng-map.getCenter().lng)>.01,'map did not pan');
    const local=[q.x-bcr.left,q.y-bcr.top];
    const fixed=map.unproject(local),z=map.getZoom();
    send({mode:'zoom',focus:q,dz:.15},410);
    const projected=map.project(fixed);
    const error=Math.hypot(projected.x-local[0],projected.y-local[1]);
    check(error<3&&map.getZoom()>z,'focus drift '+error);
    gestTest.mode('pointer');
    const view=map.getCenter();
    aim(q);pinch(q);send({mode:'pinch',origin:q,cursor:q,dx:40,dy:0,dragging:true},220);
    check(map.getCenter().lng===view.lng,'pointer mode moved map');
    gestTest.mode('auto');
    aim(q);pinch(q);release(q,700);aim(q);pinch(q,810);release(q,950);
    check(map.getZoom()>z+.6,'map double pinch');
    return {clicks,doubles,inputs,anchorError:error,init:probe.geo.diagnostics.initCount};
  });
  assert.equal(outcomes.init,1);
  console.log('PASS hover, click, double, lost/disabled targets, list and slider drag, auto pan, anchored zoom and pointer isolation',outcomes);
  await p.locator('#gesture-toggle').click();
  await p.locator('#layer-cams').click();
  await p.waitForSelector('#dock-grip');
  const dock=await p.evaluate(()=>{
    const grip=document.querySelector('#dock-grip'),b=grip.getBoundingClientRect();
    const pt={x:b.left+b.width/2,y:b.top+b.height/2},send=gestTest.send;
    send({mode:'aim',cursor:pt},1000);
    send({mode:'pinch',origin:pt,cursor:pt},1090);
    send({mode:'pinch',origin:pt,cursor:{x:pt.x-65,y:pt.y},dragging:true},1150);
    send({mode:'transition',intent:'aim'},1180);
    const size=Number(grip.getAttribute('aria-valuenow'));
    const box=grip.getBoundingClientRect(),q={x:box.left+box.width/2,y:box.top+box.height/2};
    for(const t of [1250,1490]){
      send({mode:'aim',cursor:q},t);
      send({mode:'pinch',origin:q,cursor:q},t+80);
      send({mode:'transition',intent:'aim',select:q},t+165);
    }
    return {size,expected:Math.round(innerWidth-pt.x+65),reset:Number(grip.getAttribute('aria-valuenow'))};
  });
  assert.equal(dock.size,dock.expected);
  assert.equal(dock.reset,Math.round(.34*1440));
  console.log('PASS video divider drag and double pinch reset');
  await p.getByLabel('Close video dock').click();
  await p.getByLabel('Switch map provider').click();
  await p.waitForSelector('.offline .intel-map');
  await p.evaluate(()=>{
    gestTest.mode('globe');
    const b=gestTest.adapter.stage.getBoundingClientRect();
    const r={mode:'zoom',focus:{x:b.width*.6,y:b.height*.45},dz:.16};
    const el=document.querySelector('.offline .map-base');
    const prev=el.getAttribute('viewBox');gestTest.send(r,500);
    const after=el.getAttribute('viewBox');
    if(prev===after)throw Error('offline zoom not applied');
    gestTest.send({mode:'pinch',cursor:r.focus,origin:r.focus,dragging:true,dx:35,dy:0},600);
    if(after===el.getAttribute('viewBox'))throw Error('offline pan not applied');
  });
  assert.deepEqual(p.errors,[]);
  console.log('PASS offline atlas gesture zoom and pan');
},{instrument});

