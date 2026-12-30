const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('source/gesture.js','utf8');
const c=vm.createContext({});vm.runInContext(source.slice(0,source.indexOf('const gestureInterface='))+'\nthis.engine=createGestureEngine;this.hand=gestureHand;this.target=gesturePointerTarget;',c);
function hand(x=.5,y=.58,kind='open'){
  const pts=Array.from({length:21},()=>({x,y}));
  pts[0]={x,y:y+.14};
  [5,9,13,17].forEach((id,j)=>{const xx=x+(j-1.5)*.045;pts[id]={x:xx,y};pts[id+1]={x:xx,y:y-.045};pts[id+2]={x:xx,y:y-.09};pts[id+3]={x:xx,y:y-.16};if(kind==='fist'||kind==='point'&&j>0||kind==='pinch'&&j>0)pts[id+3]={x:xx,y:y+.025}});
  pts[1]={x:x-.07,y:y+.07};pts[2]={x:x-.10,y:y+.035};pts[3]={x:x-.12,y:y-.015};pts[4]={x:x-.14,y:y-.04};
  if(kind==='pinch')pts[4]={x:pts[8].x+.004,y:pts[8].y+.004};
  return pts;
}
assert(c.hand(hand()).open);assert(c.hand(hand(.5,.58,'point')).point);assert(c.hand(hand(.5,.58,'fist')).fist);assert(c.hand(hand(.5,.58,'pinch')).pinch<.28);
let e=c.engine(),t=0;const step=(h,o={})=>e.step(h,1000,600,t+=60,{mirror:false,...o});
assert.equal(step([hand(.5,.58,'point')]).mode,'transition');let a=step([hand(.5,.58,'point')]);assert.equal(a.mode,'aim');assert(a.cursor);
step([hand(.5,.58,'pinch')]);assert.equal(step([hand(.5,.58,'pinch')]).mode,'pinch');step([hand(.5,.58,'pinch')]);assert(step([hand(.5,.58,'point')]).select);step([hand(.5,.58,'point')]);
step([hand(.5,.58,'pinch')]);step([hand(.5,.58,'pinch')]);let drag=step([hand(.55,.58,'pinch')]);assert(drag.dx>0);assert.equal(step([hand(.55,.58,'point')]).select,null);
assert.equal(step([]).mode,'idle');assert.equal(step([hand(.8,.58,'pinch')]).dx,0);assert.equal(step([hand(.8,.58,'pinch')]).dx,0);
e.reset();step([hand(.3),hand(.7)]);step([hand(.3),hand(.7)]);assert(step([hand(.24),hand(.76)]).dz>0);assert(step([hand(.31),hand(.69)]).dz<0);
assert.equal(step([hand(.3),hand(.7,.58,'fist')]).dz,0);
e.reset();step([hand(.4)],{palmPan:true});step([hand(.4)],{palmPan:true});assert(step([hand(.46)],{palmPan:true}).dx>0);assert.equal(step([hand(.5,.58,'fist')]).dx,0);assert.equal(step([]).dx,0);
e.reset();step([hand(.3,.58,'point')],{mirror:true});a=step([hand(.3,.58,'point')],{mirror:true});assert(a.cursor.x>500);
assert(source.includes('audio:false'));assert(source.includes('getTracks().forEach(t=>t.stop())'));assert(source.includes('visibilitychange'));assert(source.includes("view!=='world'"));
console.log('PASS hand classification, aim, short-pinch selection, drag without click, two-hand zoom, lock, tracking loss, mirror and camera lifecycle guards');

// Pointer hit testing rejects disabled, hidden and out-of-app controls.
const target={disabled:false,getAttribute:()=>null,closest:()=>null};
const hit={closest:()=>target};
const doc={elementFromPoint:()=>hit,querySelector:()=>({contains:()=>true})};
assert.equal(c.target(doc,20,40),target);
target.disabled=true;assert.equal(c.target(doc,20,40),null);target.disabled=false;
target.getAttribute=()=> 'true';assert.equal(c.target(doc,20,40),null);target.getAttribute=()=>null;
target.closest=()=>({});assert.equal(c.target(doc,20,40),null);target.closest=()=>null;
doc.querySelector=()=>({contains:()=>false});assert.equal(c.target(doc,20,40),null);
doc.elementFromPoint=()=>null;assert.equal(c.target(doc,20,40),null);
assert(source.includes('target===armed&&target.isConnected'));
console.log('PASS pointer hit testing and target identity guard');

// Deterministic Phase 3 comparisons use the same 16 Hz cadence as the retained UI reading.
function motionStats(factory){
 const eng=factory();let t=0;
 const feed=x=>eng.step([hand(x,.58,'point')],1000,600,t+=62.5,{mirror:false});
 for(let i=0;i<10;i++)feed(.5);
 const aims=[];
 for(let i=0;i<40;i++)aims.push(feed(.5+(i%2?.003:-.003)).cursor.x);
 const center=aims.reduce((a,b)=>a+b,0)/aims.length;
 const jitter=Math.sqrt(aims.reduce((a,x)=>a+(x-center)**2,0)/aims.length);
 let error=0;
 for(let i=1;i<=8;i++){
   const x=.5+.024*i,expected=(hand(x,.58,'point')[8].x-.1)*1250;
   error+=Math.abs(feed(x).cursor.x-expected);
 }
 return {stationaryRmsPx:+jitter.toFixed(3),rampMeanErrorPx:+(error/8).toFixed(3)};
}
const stats=motionStats(c.engine);
if(process.argv[2]){
 const old=fs.readFileSync(process.argv[2],'utf8'),before=vm.createContext({});
 vm.runInContext(old.slice(0,old.indexOf('const gestureInterface='))+'\nthis.engine=createGestureEngine;',before);
 const prior=motionStats(before.engine);console.log('P2 reference',prior);
 assert(stats.stationaryRmsPx<=prior.stationaryRmsPx&&stats.rampMeanErrorPx<prior.rampMeanErrorPx);
}
console.log('P3 motion',stats);
assert(stats.stationaryRmsPx<1.1&&stats.rampMeanErrorPx<14);
for(const gap of [16,33,62.5,110]){
 const g=c.engine(),o={mirror:false,confirm:38};
 let now=0,go=(x,kind='point',n=gap)=>g.step([hand(x,.58,kind)],1000,600,now+=n,o);
 assert.equal(go(.5).mode,'transition');
 while(now-gap<38){
   const r=go(.5);
   if(now-gap<38)assert.equal(r.mode,'transition');else assert.equal(r.mode,'aim');
 }
 go(.5,'pinch');for(let i=0;i<4;i++)go(.5,'pinch');
 const stale=go(.72,'pinch',300);
 assert.equal(stale.dx,0);assert.equal(stale.select,null);
 assert.equal(go(.72).select,null);
}
{
 const g=c.engine();let t=0;
 const go=(hands,side='Right',settings={})=>g.step(hands,1000,600,t+=62,{mirror:false,...settings},[{categoryName:side,score:.99}]);
 const point=hand(.5,.58,'point'),pinch=hand(.5,.58,'pinch');
 go([point]);go([point]);go([pinch]);go([pinch]);
 const mid=hand(.5,.58,'pinch');mid[4].x=mid[8].x+.047;
 assert.equal(go([mid]).mode,'pinch','pinch hysteresis');
 assert.equal(go([]).mode,'idle');
 go([pinch]);go([pinch]);assert.equal(go([point]).select,null,'no click after tracking loss');
 go([point]);go([pinch]);go([pinch]);
 assert.equal(go([hand(.59,.58,'pinch')],'Left').dx,0,'opposite hand cannot drag previous grab');
 assert.equal(go([point],'Left').select,null);
 const pair=[hand(.3),hand(.7)];
 go(pair);go(pair);assert.equal(go(pair.slice().reverse()).dz,0,'detector order is irrelevant');
 assert.equal(go([point]).mode,'transition');
 assert.equal(go([point]).mode,'aim');
 assert.equal(go([point], 'Left').mode,'aim','one label flip does not interrupt a steady aim');
 assert.equal(go([point], 'Left').mode,'transition','consistent new identity resets');
 assert.equal(go([Array(21).fill({x:0,y:0})]).mode,'idle');
 const scaled=point.map(p=>({x:.5+(p.x-.5)*.6,y:.5+(p.y-.5)*.6}));
 assert.equal(c.hand(scaled).point,true);
 const rotated=point.map(p=>({x:1-p.y,y:p.x}));
 assert.equal(c.hand(rotated).point,true);
 assert(Math.abs(c.hand(pinch.map(p=>({x:p.x*.75,y:p.y})),4/3).pinch-c.hand(pinch).pinch)<1e-9);
}
console.log('PASS variable cadence, hysteresis, stale grab, hand swap, recovery, scale and rotated pointing');



{
  function trial(drag,tap=550,delta=.012){
    const g=c.engine();let t=0;
    const advance=(x,kind)=>g.step([hand(x,.58,kind)],1000,600,t+=60,{mirror:false,drag,tap});
    advance(.5,'point');const aim=advance(.5,'point');
    advance(.5,'pinch');const grab=advance(.5+delta,'pinch');
    assert.deepEqual(grab.origin,aim.cursor);
    advance(.5+delta,'pinch');advance(.5+delta,'pinch');
    const release=advance(.5,'point');
    return {grab,release};
  }
  const tight=trial(50),loose=trial(200);
  assert(tight.grab.dragging&&tight.grab.dx>0&&tight.release.select===null);
  assert(!loose.grab.dragging&&loose.grab.dx===0&&loose.release.select);
  assert.equal(trial(200,180,0).release.select,null);
  const g=c.engine();
  g.step([hand(.2),hand(.6)],1000,600,0,{mirror:false});
  const a=g.step([hand(.6),hand(.2)],1000,600,70,{mirror:false});
  const b=g.step([hand(.18),hand(.8)],1000,600,140,{mirror:false});
  assert(a.focus.x<450&&b.dz>0);
  assert.deepEqual(a.focus,b.focus);
  assert(g.step([hand(.5)],1000,600,210,{mirror:false}).cancel);
}
console.log('PASS grab origin, first drag movement, thresholds, click timeout and fixed zoom focus');
{
 let now=0;
 const ctx=vm.createContext({performance:{now:()=>now}});
 vm.runInContext(fs.readFileSync('source/gesture-metrics.js','utf8')+';this.m=gestureMetrics()',ctx);
 const m=ctx.m;
 assert.equal(m.summary(),null);
 for(let i=0;i<=30;i++){
   now=i*50;
   const mode=i===30?'stale':i%2?'aim':'idle';
   m.result(now,14,mode==='idle'?0:1,mode);
   m.submitted(now,now-(mode==='aim'?19:300));
 }
 assert.deepEqual({...m.summary()},{seconds:2,fps:'20.0',hands:48,latency:'19.0'});
 console.log('PASS run summary excludes idle and stale detections from tracked latency');
}

{
 const health=vm.runInContext('gestureOverload()',c);
 for(const age of [1900,68,80,61,74,88,409,400])assert(!health.sample(age));
 assert(health.sample(262),'three stale frames trigger recovery');
 health.reset();
 for(const age of [235,100,233,235])assert(!health.sample(age));
 assert(health.sample(240),'consecutive confirmation failures trigger recovery');
 health.reset();
 for(const age of [30,112,180,218,15,240,70,90])assert(!health.sample(age));
 console.log('PASS isolated warmup, healthy cadence, sustained overload and reset');
}
