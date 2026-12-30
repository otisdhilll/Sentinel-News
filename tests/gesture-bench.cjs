// Local Edge replay only. No live camera, no saved frames.
const {run,assert}=require('./harness.cjs'),fs=require('fs'),path=require('path');
const fixture=path.resolve(process.env.SENTINEL_REPLAY||'private/replay.y4m');
if(!fs.existsSync(fixture))throw Error('Set SENTINEL_REPLAY to your local 30 fps I420 Y4M clip.');
const kind=process.argv[2]||'cpu',baseline=kind==='baseline'||kind==='phase1';
const html=baseline?fs.readFileSync('private/'+kind+'.html','utf8'):null;
const instrument=s=>kind==='phase1'?s.replace('metrics.result(performance.now(),ms,landmarks.length,r.mode);','window.sample?.(ms,begin,landmarks.length);metrics.result(performance.now(),ms,landmarks.length,r.mode);'):baseline?s.replace('const out=model.detectForVideo(video,now),landmarks=out.landmarks||[],stage=mounted.stage;', 'const begin=performance.now(),out=model.detectForVideo(video,now),landmarks=out.landmarks||[],stage=mounted.stage;window.sample?.(performance.now()-begin,begin,landmarks.length);'):s.replace('const action=engine.step(', 'window.sample?.(result.ms,result.begin,result.hands.length);const action=engine.step(');
run(async page=>{
 const p=await page({width:1280,height:800});
 p.setDefaultTimeout(28000);
 p.on('console',m=>{if(/gesture|failed to initialize|wasm|Error:/.test(m.text()))console.log(m.text().slice(0,180))});
 const btn=name=>p.getByRole('button',{name,exact:true});
 await p.waitForFunction(()=>probe.geo?.diagnostics.loaded,null,{timeout:17000});
 await btn('Gesture control').click();
 if(!baseline){
   await p.locator('#g-profile').selectOption(process.argv[3]||'balanced');
   await p.locator('.g-config .g-options summary').click();
   await p.locator('#g-backend').selectOption(kind);if(process.env.ONE_HAND)await p.locator('#g-num').selectOption('1');
 }
 await btn('Start camera').click();
 try{
   await p.waitForFunction(()=>document.querySelector('#gesture-toggle')?.classList.contains('gest-active'),null,{timeout:26000});
 }catch(e){console.log(await p.innerText('.gest-status'),await p.evaluate(()=>policyErrors));throw e}
 if(!baseline)await p.waitForFunction(()=>document.querySelector('#g-stats')?.innerText.includes('Inference')&&!document.querySelector('#g-stats').innerText.includes('— / — ms'),null,{timeout:28000});await p.waitForTimeout(1300);
 const stats=await p.evaluate(async stress=>{
   const map=probe.geo.map,video=document.querySelector('.gest-capture'),track=video.srcObject.getVideoTracks()[0];
   const {width,height,frameRate}=track.getSettings();
   const gl=map.getCanvas().getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
   const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unreported';
   const ms=[],paint=[],gap=[],counts=[0,0,0];
   let cams=0,maps=0,ui=0,go=true;
   const draw=()=>{maps++;if(go&&stress)map.triggerRepaint()};
   const capture=()=>{cams++;if(go)video.requestVideoFrameCallback(capture)};
   const t0=performance.now();let last=t0;
   const render=()=>{const n=performance.now();gap.push(n-last);last=n;ui++;if(go)requestAnimationFrame(render)};
   window.sample=(time,begin,n)=>{ms.push(time);counts[n]++;requestAnimationFrame(()=>paint.push(performance.now()-begin))};
   video.requestVideoFrameCallback(capture);requestAnimationFrame(render);map.on('render',draw);map.triggerRepaint();
   await new Promise(r=>setTimeout(r,10000));
   const seconds=(performance.now()-t0)/1000;
   go=false;window.sample=null;map.off('render',draw);
   const fd=n=>+n.toFixed(1),rate=n=>fd(n/seconds),p95=a=>fd(a.sort((a,b)=>a-b)[Math.floor(a.length*.95)]||0);
   return {renderer,width,height,frameRate,camera:rate(cams),inference:rate(ms.length),ui:rate(ui),map:rate(maps),mean:fd(ms.reduce((a,x)=>a+x,0)/ms.length),p95:p95(ms),nextFrame95:p95(paint),uiGap95:p95(gap),counts,mode:document.querySelector('#g-runtime')?.textContent,diagnostics:document.querySelector('#g-stats')?.innerText};
 },process.env.SENTINEL_STRESS!=='0');
 console.log(kind,JSON.stringify(stats));assert(stats.inference>0);
 await p.evaluate(()=>window.streamToCheck=document.querySelector('.gest-capture').srcObject);
 await p.keyboard.press('Escape');
 assert(await p.evaluate(()=>streamToCheck.getTracks().every(t=>t.readyState==='ended')&&!document.querySelector('.gest-capture')));
 assert.deepEqual(p.errors,[]);
},{html,instrument,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+fixture]});







