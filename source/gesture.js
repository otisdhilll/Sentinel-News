// Alpha 14.1. Only coordinates and handedness enter this pure state machine.
const gestureClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const gestureDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function gestureHand(points,aspect=1,side=null){
  if(!Array.isArray(points)||points.length!==21||points.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return null;
  // MediaPipe normalizes x and y independently. Measure geometry in image-height units.
  const dist=(a,b)=>Math.hypot((points[a].x-points[b].x)*aspect,points[a].y-points[b].y);
  const palm=Math.max(dist(5,17),dist(0,9)*.78,(dist(0,5)+dist(0,17))*.36);
  if(palm<.026)return null;
  const extended=t=>{
    const base=points[t-3],mid=points[t-2],tip=points[t];
    const ax=(mid.x-base.x)*aspect,ay=mid.y-base.y,bx=(tip.x-mid.x)*aspect,by=tip.y-mid.y;
    const straight=(ax*bx+ay*by)/Math.max(1e-7,Math.hypot(ax,ay)*Math.hypot(bx,by));
    return dist(t,0)-dist(t-2,0)>palm*.13||
      (straight>.64&&dist(t,t-3)>.48*palm&&dist(t,0)>dist(t-2,0));
  };
  const index=extended(8),others=+extended(12)+extended(16)+extended(20);
  const center={x:(points[0].x+points[5].x+points[9].x+points[13].x+points[17].x)/5,
    y:(points[0].y+points[5].y+points[9].y+points[13].y+points[17].y)/5};
  const label=side?.score>=.8?side.categoryName:null;
  return {center,palm,tip:points[8],pinch:dist(4,8)/palm,open:index&&others>=2,point:index&&!others,
    fist:!index&&!others,side:label==='Left'||label==='Right'?label:null};
}

// Variable-timestep, speed-dependent low-pass filter. No prediction after release.
function gestureFilter(){
  let raw=null,pos=null,out=null,last=0,vx=0,vy=0;
  const alpha=(dt,hz)=>1/(1+1/(2*Math.PI*dt*hz));
  function reset(){raw=pos=out=null;vx=vy=0;last=0}
  function step(point,now,span,amount,dead,accel=1){
    if(!raw||now<=last||now-last>gestureMaxGap){
      reset();last=now;raw=pos=out=point;return out;
    }
    const dt=Math.max(.005,(now-last)/1000),k=alpha(dt,1.7);
    vx+=k*((point.x-raw.x)/dt-vx);vy+=k*((point.y-raw.y)/dt-vy);
    raw=point;last=now;
    const speed=Math.hypot(vx,vy)/span;
    const cutoff=.8+4*(1-amount)**2+Math.min(60,36*accel*Math.max(0,speed-.025));
    const a=amount===0?1:alpha(dt,cutoff);
    pos={x:pos.x+(point.x-pos.x)*a,y:pos.y+(point.y-pos.y)*a};
    if(gestureDistance(pos,out)>dead/(1+speed*12))out=pos;
    return out;
  }
  return {reset,step};
}
// The engine requires consecutive samples to confirm a pose. Workers can
// keep posting results successfully yet miss that deadline on every frame.
const gestureMaxGap=220,gestureMaxAge=250;
function gestureOverload(){
  let recent=[];
  return {
    reset(){recent=[]},
    sample(age){
      recent.push(age);
      if(recent.length>5)recent.shift();
      return recent.filter(t=>t>gestureMaxAge).length>=3||
        recent.filter(t=>t>gestureMaxGap).length>=4;
    }
  };
}
function createGestureEngine(){
  const aimFilter=gestureFilter(),panFilter=gestureFilter();
  let mode,candidate,since,previous,aim,pinch,tracked,last,count,conflict,focus;
  function reset(){
    mode=candidate='idle';since=0;previous=aim=pinch=tracked=focus=null;last=null;count=0;conflict=null;
    aimFilter.reset();panFilter.reset();
  }
  reset();
  function step(raw,width,height,now,options={},sides=[]){
    const result={mode:'idle',cursor:null,dx:0,dy:0,dz:0,select:null};
    const aspect=options.aspect||1,span=Math.max(1,Math.hypot(width,height));
    const hands=raw.map((points,i)=>gestureHand(points,aspect,sides[i]));
    if(!hands.length||hands.some(x=>!x)||!width||!height){reset();return result}
    if(last!==null&&(now-last>gestureMaxGap||now<=last||count!==hands.length)){reset();result.cancel=true}
    const hand=hands[0];
    if(tracked&&hands.length===1){
      const shift=Math.hypot((tracked.center.x-hand.center.x)*aspect,tracked.center.y-hand.center.y);
      const changed=tracked.side&&hand.side&&tracked.side!==hand.side;
      // Ignore a single noisy label at rest. Never bridge a large jump or a hand swap.
      if(shift>Math.max(.15,1.6*tracked.palm)||(changed&&(shift>tracked.palm*.45||conflict===hand.side))){reset();result.cancel=true}
      else if(changed){conflict=hand.side;hand.side=tracked.side}
      else{conflict=null;hand.side=hand.side||tracked.side}
    }
    tracked=hand;last=now;count=hands.length;
    const sensitivity=gestureClamp(Number(options.sensitivity)||1,.35,2.5);
    const accel=gestureClamp(options.accel??1,0,2);
    const smooth=gestureClamp(options.smooth??.68,0,1);
    const dead=gestureClamp(options.dead??2,0,10)*gestureClamp(span/1200,.7,1.65);
    const confirm=gestureClamp(options.confirm??38,15,150);
    const threshold=gestureClamp(options.pinchRatio??.29,.16,.48);
    const xy=p=>({x:gestureClamp(((options.mirror!==false?1-p.x:p.x)-.10)/.80+(options.offsetX||0),.02,.98)*width,
      y:gestureClamp((p.y-.10)/.80+(options.offsetY||0),.02,.98)*height});
    const center=xy(hand.center),target=xy(hand.tip);
    const closed=hand.pinch<(candidate==='pinch'?threshold+.13:threshold);
    const want=hands.length>1?(hands.every(x=>x.open&&x.pinch>=threshold)?'zoom':'locked'):
      closed?'pinch':hand.fist?'locked':hand.open&&options.palmPan?'pan':hand.point||hand.open?'aim':'locked';
    result.intent=want;
    if(pinch)pinch.travel=Math.max(pinch.travel,gestureDistance(center,pinch.origin));
    if(want!==candidate){
      // Disarm immediately on release, tracking loss, a second hand, or a mode change.
      if(mode==='pinch'&&want==='aim'&&pinch?.armed&&now-pinch.start>=Math.max(65,confirm)&&
         now-pinch.start<=(options.tap??550)&&pinch.travel<pinch.radius)result.select=pinch.target;
      pinch=want==='pinch'?{start:now,target:aim||target,origin:center,travel:0,
        armed:mode==='aim'&&!!aim,radius:gestureClamp(hand.palm*Math.min(width,height)*.13,8,22)*((options.drag??100)/100)}:null;
      if(want==='zoom'){
        const other=xy(hands[1].center);
        focus={x:(center.x+other.x)/2,y:(center.y+other.y)/2};
      }
      candidate=want;since=now;mode='transition';previous=null;panFilter.reset();
      if(want!=='aim')aimFilter.reset();
      if(want!=='pinch')aim=null;
    }
    if(mode==='transition'&&now-since<confirm){
      result.mode='transition';result.cursor=aim;return result;
    }
    mode=want;result.mode=mode;
    if(mode==='aim'){
      aim=aimFilter.step(target,now,span,smooth,dead,accel);
      result.cursor=aim;
    }else if(mode==='pinch'||mode==='pan'){
      const point=panFilter.step(center,now,span,smooth,dead,accel);
      if(pinch&&!previous)previous=pinch.origin;
      const moving=!pinch||pinch.travel>=pinch.radius;
      if(moving&&previous){
        const dx=point.x-previous.x,dy=point.y-previous.y;
        // Slow movements accumulate inside the dead zone. Fast motions need less filtering.
        const d=Math.hypot(dx,dy);
        if(d>0){
          const gain=sensitivity*(1+accel*Math.min(.22,d/span*2));
          result.dx=gestureClamp(dx*gain,-55,55);result.dy=gestureClamp(dy*gain,-55,55);
        }
      }
      if(moving)previous=point;
      if(pinch){
        result.origin=pinch.target;
        result.dragging=moving;
        result.cursor=result.dragging?{
          x:gestureClamp(pinch.target.x+(point.x-pinch.origin.x)*sensitivity,1,width-1),
          y:gestureClamp(pinch.target.y+(point.y-pinch.origin.y)*sensitivity,1,height-1)
        }:pinch.target;
      }
    }else if(mode==='zoom'){
      result.focus=focus;
      const a=hands[0].center,b=hands[1].center;
      const distance=Math.hypot((a.x-b.x)*aspect,a.y-b.y);
      if(previous!==null&&distance>.04&&previous>.04){
        const delta=Math.log2(distance/previous);
        if(Math.abs(delta)>.017){result.dz=gestureClamp(delta*sensitivity*1.6,-.16,.16);previous=distance}
      }else previous=distance;
    }
    return result;
  }
  return {step,reset};
}


// Only click actual interactive elements in the Sentinel window, never OS input.
function gesturePointerTarget(doc,x,y){
  const hit=doc.elementFromPoint(x,y),target=hit?.closest('button,a[href],input[type=checkbox],input[type=radio],input[type=range],summary,#dock-grip,[role=button],[role=tab]');
  if(!target||!doc.querySelector('#app')?.contains(target)||target.disabled||target.getAttribute('aria-disabled')==='true'||target.closest('[hidden],[inert]'))return null;
  return target;
}
// Pinch ownership is determined while aiming and remains fixed for the hold.
// This router never sends input outside #app or into cross-origin players.
function gestureRouter(adapter,feedback){
  let hover=null,armed=null,hold=null,lastClick=null,writing=false;
  const mapPoint=(p,inside=true)=>{
    const rect=adapter.stage.getBoundingClientRect(),x=p.x-rect.left,y=p.y-rect.top;
    if(x<0||y<0||x>=rect.width||y>=rect.height)return null;
    if(inside){
      const hit=document.elementFromPoint(p.x,p.y);
      if(!hit||!adapter.stage.contains(hit)||hit.closest('button,a,input,select,summary,.gest-panel,#map-tools,#layer-tools,.sv-map-pin,[role=button]'))return null;
    }
    return {x,y};
  };
  function highlight(node){
    if(hover===node)return;
    hover?.classList.remove('gest-hover');hover=node;hover?.classList.add('gest-hover');
  }
  function reset(){
    if(writing)return;
    highlight(null);hold=null;armed=null;lastClick=null;
  }
  function scrollBox(el){
    for(let n=el;n&&n.id!=='app';n=n.parentElement){
      if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))return n;
    }
    return null;
  }
  function targetAt(p){return gesturePointerTarget(document,p.x,p.y)}
  function setRange(node,x){
    const rect=node.getBoundingClientRect();
    if(!rect.width||node.disabled)return;
    const fraction=gestureClamp((x-rect.left-7)/Math.max(1,rect.width-14),0,1);
    const min=Number(node.min||0),max=Number(node.max||100),before=node.value;
    node.value=String(min+fraction*(max-min));
    if(node.value!==before){
      writing=true;
      try{node.dispatchEvent(new Event('input',{bubbles:true}))}finally{writing=false}
    }
  }
  function tap(p,now,mode){
    const target=mode==='globe'?null:targetAt(p);
    const pt=mode==='globe'?p:mode==='auto'?mapPoint(p):null;
    const area=target||adapter.stage;
    const double=lastClick&&lastClick.area===area&&now-lastClick.time<480&&gestureDistance(lastClick.p,p)<28;
    const remember=()=>{lastClick=double?null:{area,p,time:now}};
    if(target&&target===armed&&target.isConnected){
      remember();
      if(target.matches('input[type=range]'))setRange(target,p.x);
      else if(double){
        target.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true,view:window,detail:2,
          clientX:p.x,clientY:p.y,button:0}));
      }else target.click();
      feedback(p,mode,double?'Double click':'Click');
    }else if(pt&&!target&&!armed){
      remember();
      if(double)adapter.zoom(1,pt);else adapter.select(pt.x,pt.y);
      feedback(p,mode,double?'Zoom in':'Select');
    }else lastClick=null;
  }
  function begin(p,mode){
    const element=document.elementFromPoint(p.x,p.y);
    if(!element||!document.querySelector('#app')?.contains(element))return {kind:'blocked'};
    if(armed&&targetAt(p)!==armed)return {kind:'blocked'};
    if(armed?.matches('input[type=range]'))return {kind:'slider',node:armed};
    if(armed?.id==='dock-grip')return {kind:'resize',node:armed};
    if(mode==='auto'&&mapPoint(p))return {kind:'map'};
    const box=scrollBox(element);
    if(box)return {kind:'scroll',node:box,start:box.scrollTop};
    return {kind:'blocked'};
  }
  function route(r,mode,now){
    const globe=mode==='globe';
    if(r.mode==='idle'||r.mode==='locked'||r.mode==='stale'||r.cancel){reset();return ''}
    if(r.mode==='zoom'){
      highlight(null);armed=hold=lastClick=null;
      if(mode==='pointer')return 'Zoom paused';
      const focus=globe?r.focus:mapPoint(r.focus,false);
      if(r.dz&&focus)adapter.zoom(r.dz,focus);
      return focus?'Zoom':'Center both hands over the map';
    }
    if(r.mode==='aim'&&r.cursor){
      armed=globe?null:targetAt(r.cursor);highlight(armed);hold=null;
      return armed?'Ready to click':'';
    }
    if(r.mode==='pan'){
      reset();if(r.dx||r.dy)adapter.pan(r.dx,r.dy);return '';
    }
    if(r.mode==='transition'){
      if(r.select&&!hold?.dragged)tap(r.select,now,mode);
      if(r.intent!=='pinch'){highlight(null);armed=null;hold=null}
      return '';
    }
    if(r.mode!=='pinch'||!r.cursor)return '';
    if(globe){
      if(r.dragging&&(r.dx||r.dy))adapter.pan(r.dx,r.dy);
      return '';
    }
    if(!hold)hold=begin(r.origin,mode);
    if(!r.dragging)return 'Pinched · release to click';
    hold.dragged=true;lastClick=null;highlight(null);
    const node=hold.node;
    if(node&&!node.isConnected)return 'Target changed · release';
    switch(hold.kind){
      case 'map':
        if(r.dx||r.dy)adapter.pan(r.dx,r.dy);
        return 'Dragging map';
      case 'scroll':
        node.scrollTop=hold.start-(r.cursor.y-r.origin.y)*1.65;
        return 'Scrolling';
      case 'slider':
        setRange(node,r.cursor.x);return 'Adjusting slider';
      case 'resize':
        node.dispatchEvent(new CustomEvent('sentinel-resize',{detail:r.cursor.x}));
        return 'Resizing video';
      default:return 'Drag cancelled · release';
    }
  }
  return {route,reset,get writing(){return writing},get highlighted(){return !!hover}};
}


const gestureInterface=(()=>{
  let mounted=null,panel=null,trigger=null,reticle=null,preview=null,statusText=null,modeText=null,setupBtn=null,startBtn=null,stopBtn=null,calBtn=null,video=null,stream=null,model=null,frame=0,gen=0,loading=false,active=false,setupBusy=false,setupGen=0,assets=false;
  const engine=createGestureEngine(),overload=gestureOverload();
  let metrics=null,metricsView,settingsText,runtimeText,monitor,videoTick=0;
  const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  function updateMonitor(){
    if(!metrics||metricsView.hidden)return;
    const rows=metrics.snapshot();
    rows.forEach(([label,value],i)=>{
      let node=metricsView.children[i];
      if(!node){node=h('div',{},h('span',{},label),h('b',{}));metricsView.append(node)}
      setText(node.lastChild,String(value));
    });
  }
  // Performance settings live separately from the existing gesture preferences.
  const presets={
    eco:{size:'320x240',rate:24,limit:15,num:1},
    single:{size:'640x480',rate:30,limit:30,num:1},
    balanced:{size:'640x480',rate:30,limit:30,num:2},
    fast:{size:'640x480',rate:60,limit:60,num:2}
  };
  const config={profile:'balanced',device:'',backend:'gpu',showVideo:true,bones:true,diagnose:true,...presets.balanced};
  const choices={size:['320x240','640x480','960x540','1280x720'],rate:[24,30,60],num:[1,2],limit:[15,24,30,45,60],
    profile:['eco','single','balanced','fast','custom'],backend:['cpu','gpu','main']};
  try{
    const prefs=JSON.parse(localStorage.getItem('sentinel.camera.v1')||'{}');
    for(const [key,list] of Object.entries(choices))if(list.includes(prefs[key]))config[key]=prefs[key];
    for(const key of ['device','showVideo','bones','diagnose'])if(typeof prefs[key]===typeof config[key])config[key]=prefs[key];
  }catch{}
  const saveCamera=()=>{try{localStorage.setItem('sentinel.camera.v1',JSON.stringify(config))}catch{}};
  const pickers={};
  let cameraOptions,capability;
  function syncConfig(){
    for(const [name,input] of Object.entries(pickers)){
      input.disabled=active||loading;
      input.value=String(config[name]);
    }
    preview.hidden=!config.showVideo&&!config.bones;
    metricsView.hidden=!config.diagnose;
    if(!active&&!settingsText.textContent.includes('negotiated'))setText(runtimeText,profileName()+' · '+(config.backend==='main'?'CPU compatibility':config.backend.toUpperCase()+' worker requested'));
  }
  const profileName=()=>({eco:'Low-resource',single:'One hand',balanced:'Balanced',fast:'Low-latency',custom:'Custom'})[config.profile];
  async function listCameras(){
    if(!navigator.mediaDevices?.enumerateDevices)return;
    try{
      const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);
      const options=[h('option',{value:''},'System default')];
      devices.forEach((d,i)=>options.push(h('option',{value:d.deviceId},d.label||'Camera '+(i+1))));
      if(config.device&&!devices.some(d=>d.deviceId===config.device))options.push(h('option',{value:config.device},'Saved camera · check access'));
      pickers.device.replaceChildren(...options);pickers.device.value=config.device;
    }catch{}
  }
  function cameraPanel(){
    function pick(name,title,labels){
      const input=h('select',{id:'g-'+name,'aria-label':title,onchange:e=>{
        config[name]=typeof config[name]==='number'?Number(input.value):input.value;
        if(name==='profile')Object.assign(config,presets[input.value]||{});
        else if(['size','rate','limit','num'].includes(name))config.profile='custom';
        if(!active){metricsView.replaceChildren();setText(settingsText,'Waiting for camera')}
        if(name==='device')setText(capability,'Start to inspect the selected camera.');
        syncConfig();saveCamera();
      }},(choices[name]||['']).map((v,i)=>h('option',{value:v},labels?.[i]||String(v).replace('x',' × '))));
      pickers[name]=input;
      return h('label',{},title,input);
    }
    function toggle(key,label){
      return h('label',{},h('input',{type:'checkbox',checked:config[key],onchange:e=>{
        config[key]=e.target.checked;syncConfig();saveCamera();lastPreview=0;
        if(preview.hidden)preview.getContext('2d').clearRect(0,0,preview.width,preview.height);
      }}),label);
    }
    capability=h('p',{class:'g-foot'},'Camera names and ranges may require permission. Requested modes are preferences.');
    cameraOptions=h('details',{class:'g-options'},h('summary',{},'Camera & inference'),
      pick('device','Webcam',['System default']),
      pick('size','Resolution'),pick('rate','Requested fps'),pick('limit','Inference ceiling'),
      pick('num','Hands',['One · no zoom','Two · zoom']),
      pick('backend','Processing',['CPU worker','GPU worker','CPU compatibility']),capability,
      h('small',{class:'g-foot'},'Stop to change capture settings. Hardware may negotiate a different combination.'));
    cameraOptions.ontoggle=()=>{if(cameraOptions.open)listCameras()};
    return h('div',{class:'g-config'},pick('profile','Profile',['Low-resource','One hand · no zoom','Balanced','Low-latency','Custom']),
      cameraOptions,h('div',{class:'g-switches'},toggle('showVideo','Preview'),toggle('bones','Skeleton'),toggle('diagnose','Diagnostics')));
  }
  function constraints(){
    const [width,height]=config.size.split('x').map(Number);
    const device=config.device?{deviceId:{exact:config.device}}:{facingMode:{ideal:'user'}};
    return {audio:false,video:{...device,width:{ideal:width},height:{ideal:height},frameRate:{ideal:config.rate,max:config.rate}}};
  }
  function beginMonitor(){
    const track=stream.getVideoTracks()[0],{width,height,frameRate}=track.getSettings(),caps=track.getCapabilities?.()||{};
    const range=v=>v?Number(v.min.toFixed(1))+'–'+Number(v.max.toFixed(1)):'unreported';
    setText(capability,(track.label||'Camera')+' · ranges reported separately: '+range(caps.width)+' px wide, '+range(caps.height)+' px high, '+range(caps.frameRate)+' fps.');
    setText(settingsText,(width||video.videoWidth)+' × '+(height||video.videoHeight)+' · '+(frameRate?Number(frameRate.toFixed(1)):'—')+' fps negotiated');
    opt.aspect=video.videoWidth/video.videoHeight;
    preview.height=Math.round(320/opt.aspect);
    metrics=gestureMetrics();metricsView.replaceChildren();monitor=setInterval(updateMonitor,500);listCameras();
  }
  let comparisons,historyList;
  function rememberRun(){
    const run=metrics?.summary();
    if(!run||!config.diagnose)return;
    const time=run.latency===null?'—':run.latency+' ms';
    const heading=runtimeText.textContent+' · '+config.num+'H · '+run.seconds+' s';
    historyList.prepend(h('div',{},h('b',{},heading),h('div',{},settingsText.textContent),
      h('div',{},run.fps+' fps · hands '+run.hands+'% · '+time)));
    while(historyList.children.length>4)historyList.lastChild.remove();
    comparisons.hidden=false;
  }
  function metricsPanel(){
    metricsView=h('div',{id:'g-stats'});
    runtimeText=h('div',{id:'g-runtime'});
    settingsText=h('div',{id:'g-hardware'},'Waiting for camera');
    historyList=h('div',{id:'g-history'});
    comparisons=h('details',{class:'g-options g-runs',hidden:true},h('summary',{},'Compare recent runs'),
      h('small',{class:'g-foot'},'Newest first · Session inference fps, results with hands and mean time to UI with hands. Excludes stale hands. Kept until reload.'),
      historyList,h('button',{type:'button',onclick:()=>{historyList.replaceChildren();comparisons.hidden=true}},'Clear runs'));
    return h('div',{class:'g-monitor'},settingsText,runtimeText,metricsView,
      h('small',{class:'g-foot'},'5 s rates · To UI measures dispatch through UI update, excluding physical camera and display delay.'),comparisons);
  }

  const motionDefaults={accel:1,tap:550,drag:100,smooth:.68,dead:2,confirm:38,pinchRatio:.29};
  let opt={...motionDefaults,sensitivity:1,mirror:true,palmPan:false,offsetX:0,offsetY:0};
  try{const p=JSON.parse(localStorage.getItem('sentinel.gesture.preferences')||'{}');for(const key of Object.keys(motionDefaults))if(Number.isFinite(p[key]))opt[key]=p[key];if(Number.isFinite(p.sensitivity))opt.sensitivity=gestureClamp(p.sensitivity,.35,2.5);if(typeof p.mirror==='boolean')opt.mirror=p.mirror;if(typeof p.palmPan==='boolean')opt.palmPan=p.palmPan}catch{}
  const savePref=()=>{try{localStorage.setItem('sentinel.gesture.preferences',JSON.stringify({sensitivity:opt.sensitivity,mirror:opt.mirror,palmPan:opt.palmPan,smooth:opt.smooth,dead:opt.dead,confirm:opt.confirm,pinchRatio:opt.pinchRatio,accel:opt.accel,tap:opt.tap,drag:opt.drag}))}catch{}};
  function motionSettings(){
    const sliders=[];
    function slider(name,title,min,max,step,format){
      opt[name]=gestureClamp(opt[name],min,max);
      const value=h('output',{},format(opt[name]));
      const input=h('input',{type:'range',min,max,step,value:opt[name],'aria-label':title,
        oninput:()=>{opt[name]=Number(input.value);setText(value,format(opt[name]));savePref();clearAim()}});
      sliders.push(()=>{input.value=opt[name];setText(value,format(opt[name]))});
      return h('label',{},title,input,value);
    }
    return h('details',{class:'g-options g-motion'},h('summary',{},'Motion & recognition'),
      slider('accel','Acceleration',0,2,.1,n=>n.toFixed(1)+'×'),
      slider('tap','Click window',180,900,10,n=>n+' ms'),
      slider('drag','Drag threshold',50,200,5,n=>n+'%'),
      slider('smooth','Smoothing',0,1,.01,n=>Math.round(n*100)+'%'),
      slider('dead','Dead zone',0,10,.5,n=>n+' px'),
      slider('pinchRatio','Pinch threshold',.16,.48,.01,n=>Math.round(n*100)+'%'),
      slider('confirm','Confirmation',15,150,1,n=>n+' ms'),
      h('small',{class:'g-foot'},'Raise smoothing for steadier aim. A higher pinch threshold closes the grip sooner. Confirmation sets the minimum time for a new pose.'),
      h('button',{type:'button',onclick:()=>{Object.assign(opt,motionDefaults);sliders.forEach(fn=>fn());savePref();clearAim()}},'Reset motion'));
  }
  let lastAim=null,lastPreview=0,pointerMode=false,pointerReticle=null,modeBtn=null,inputMode='globe',router=null,flash=null,flashTimer=0;
  const say=t=>{if(statusText)statusText.textContent=t};
  const controls=()=>{if(!panel)return;syncConfig();setupBtn.hidden=assets;setupBtn.disabled=setupBusy||!isLocalCC();startBtn.disabled=!assets||loading||active;stopBtn.disabled=!active&&!loading;calBtn.disabled=!active;trigger.setAttribute('aria-pressed',String(!panel.hidden));trigger.classList.toggle('gest-active',active);modeText.textContent=active?'CAMERA ACTIVE':loading?'INITIALIZING':'CAMERA OFF'};
  function clearAim(){if(router?.writing)return;router?.reset();pending=null;if(reticle)reticle.hidden=true;if(pointerReticle)pointerReticle.hidden=true;lastAim=null;engine.reset()}
  function dimensions(){return pointerMode?{w:document.documentElement.clientWidth,h:document.documentElement.clientHeight}:{w:mounted.stage.clientWidth,h:mounted.stage.clientHeight}}
  function feedback(point,mode,label){
    if(!active)return;
    const offset=mode==='globe'?mounted.stage.getBoundingClientRect():{left:0,top:0};
    flash.textContent=label;flash.hidden=false;
    flash.style.left=gestureClamp(point.x+offset.left,44,innerWidth-44)+'px';
    flash.style.top=gestureClamp(point.y+offset.top-32,14,innerHeight-18)+'px';
    clearTimeout(flashTimer);flashTimer=setTimeout(()=>{flash.hidden=true},390);
  }
  function switchMode(next){
    pointerMode=next!=='globe';inputMode=next;opt.offsetX=opt.offsetY=0;clearAim();
    for(const b of modeBtn.children)b.setAttribute('aria-pressed',String(b.dataset.mode===next));
    say(next==='globe'?'Pinch and drag to pan. Spread two hands to zoom at their midpoint.':
      next==='auto'?'Map drag and controls share one pointer. Pinch and drag a list to scroll.':
      'Pinch to click. Drag a list to scroll or a slider to adjust it. Globe movement is disabled.');
  }
  function stop(message='Camera off. Mouse and keyboard remain available.'){
    clearTimeout(flashTimer);if(flash)flash.hidden=true;
    updateMonitor();rememberRun();clearInterval(monitor);metrics=null;
    if(videoTick)video?.cancelVideoFrameCallback?.(videoTick);videoTick=0;
    gen++;active=false;loading=false;cancelAnimationFrame(frame);frame=0;clearAim();
    if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
    if(video){video.pause();video.srcObject=null;video.remove();video=null}
    releaseBackend();restarting=false;
    if(preview){const ctx=preview.getContext('2d');ctx.clearRect(0,0,preview.width,preview.height)}
    say(message);controls();
  }
  function close(){stop();setupGen++;setupBusy=false;if(panel)panel.hidden=true;controls()}
  async function request(path,method='GET'){
    const r=await fetch(path,{method,credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('Local service returned '+r.status);return r.json();
  }
  async function checkSetup(install=false){
    if(!isLocalCC()){say('Gesture control requires the Windows/local launcher. Open Run 3.0 Preview.cmd or install the app.');return}
    const token=++setupGen;setupBusy=true;controls();
    try{
      let state=await request(install?'/api/gesture/setup':'/api/gesture/status',install?'POST':'GET');
      for(let n=0;state.phase==='installing'&&n<180;n++){
        if(token!==setupGen)return;say(state.message||'Preparing local tracking assets…');await new Promise(r=>setTimeout(r,1500));if(token!==setupGen)return;state=await request('/api/gesture/status');
      }
      if(token!==setupGen)return;assets=state.phase==='ready';
      say(assets?'Tracking engine ready. Select Start camera to grant access.':state.message||'First use: install the free MediaPipe tracking engine. No API key required.');
    }catch(e){if(token===setupGen)say('Gesture setup unavailable: '+e.message+'. Relaunch the desktop app and try again.')}
    finally{if(token===setupGen){setupBusy=false;controls()}}
  }
  const chains=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
  function paint(landmarks){
    if(!preview||!video?.videoWidth)return;
    const ctx=preview.getContext('2d'),w=preview.width,h=preview.height;
    ctx.save();ctx.clearRect(0,0,w,h);if(opt.mirror){ctx.translate(w,0);ctx.scale(-1,1)}if(config.showVideo)ctx.drawImage(video,0,0,w,h);
    if(config.bones&&landmarks.length){
      ctx.strokeStyle='#8af9e6';ctx.lineWidth=1.7;ctx.fillStyle='#c5fff4';
      ctx.beginPath();
      for(const hand of landmarks)for(const chain of chains){
        const start=hand[chain[0]];ctx.moveTo(start.x*w,start.y*h);
        for(let i=1;i<chain.length;i++){const pt=hand[chain[i]];ctx.lineTo(pt.x*w,pt.y*h)}
      }
      ctx.stroke();ctx.beginPath();
      for(const hand of landmarks)for(const pt of hand){ctx.moveTo(pt.x*w+2.5,pt.y*h);ctx.arc(pt.x*w,pt.y*h,2.5,0,Math.PI*2)}
      ctx.fill();
    }
    ctx.restore();
  }
  const labels={stale:'SLOW FRAME — input suspended',idle:'NO HAND — input suspended',transition:'Acquiring gesture',aim:'AIM — pinch briefly to select',pinch:'GRAB — move hand to pan',pan:'OPEN PALM — pan',zoom:'TWO HANDS — spread / close',locked:'LOCKED — open hand to resume'};
  let lagWarning=false,firstResult=true,worker=null,cancelInit=null,watchdog=0,inFlight=false,latest=false,pending=null,dispatchAt=0,latestStamp=0;
  let runtime='',restarting=false,landmarkView=[],lastMedia=-1;
  const options=()=>({runningMode:'VIDEO',numHands:config.num,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
  function releaseBackend(){
    clearTimeout(watchdog);cancelInit?.();cancelInit=null;
    worker?.terminate();worker=null;
    if(model){try{model.close()}catch{}model=null}
    inFlight=false;latest=false;pending=null;landmarkView=[];
  }
  async function backend(token,kind){
    if(token!==gen)return;
    runtime=kind;dispatchAt=-Infinity;
    if(kind==='main'){
      const {FilesetResolver,HandLandmarker}=await import('/gesture-assets/vision_bundle.mjs');
      const files=await FilesetResolver.forVisionTasks('/gesture-assets/wasm');
      if(token!==gen)return;
      const local=await HandLandmarker.createFromOptions(files,{...options(),baseOptions:{modelAssetPath:'/gesture-assets/hand_landmarker.task',delegate:'CPU'}});
      if(token!==gen){local.close();return}
      model=local;return;
    }
    if(!window.Worker||!window.VideoFrame||!window.OffscreenCanvas)throw Error('Worker frames unsupported');
    await new Promise((resolve,reject)=>{
      const current=worker=new Worker('/gesture-worker.js');
      const timer=setTimeout(()=>fail('Initialization timed out'),18000);
      let ready=false;
      cancelInit=()=>{clearTimeout(timer);reject(Error('Stopped'))};
      function fail(reason){
        if(worker!==current||gen!==token)return;
        clearTimeout(timer);
        if(!ready)reject(Error(reason));else recover(token,reason);
      }
      current.onmessage=({data})=>{
        if(token!==gen||worker!==current)return;
        if(data.error)return fail(data.error);
        if(data.ready){clearTimeout(timer);cancelInit=null;ready=true;resolve();return}
        clearTimeout(watchdog);inFlight=false;
        receive(data);
        if(latest)dispatch();
      };
      current.onerror=e=>{e.preventDefault();fail(e.message||'Worker unavailable')};
      current.onmessageerror=()=>fail('Frame transfer failed');
      current.postMessage({init:kind.toUpperCase(),options:options()});
    });
  }
  function runtimeLabel(){
    return profileName()+' · '+(runtime==='main'?'CPU · main thread':runtime.toUpperCase()+' worker')+
      (runtime===config.backend?'':' · fallback');
  }
  async function prepare(token,kind){
    try{await backend(token,kind)}
    catch(e){
      if(token!==gen)return;
      releaseBackend();
      if(kind==='main')throw e;
      console.warn('Gesture '+kind+' backend unavailable',e.message);
      return prepare(token,kind==='gpu'?'cpu':'main');
    }
  }
  async function recover(token,reason){
    if(restarting||token!==gen)return;
    restarting=true;
    // A new backend gets its own timing summary and starts with no armed action.
    updateMonitor();rememberRun();metrics=gestureMetrics();metricsView.replaceChildren();lagWarning=false;
    overload.reset();
    setText(modeText,'Switching tracker…');
    const next=runtime==='gpu'?'cpu':'main';
    releaseBackend();clearAim();
    say(reason==='GPU too slow'?'GPU frames are late. Switching to CPU tracking…':'Switching to CPU tracking…');console.warn('Gesture fallback',reason);
    try{
      await prepare(token,next);
      if(token!==gen)return;
      restarting=false;setText(runtimeText,runtimeLabel());
      setText(modeText,'Waiting for a fresh frame…');
      say(reason==='GPU too slow'?'GPU was too slow. CPU tracking active. Escape stops the camera.':'CPU fallback active. Escape stops the camera.');
    }catch(e){if(token===gen)stop('Tracking unavailable. Try CPU compatibility.')}
  }
  function receive(data){
    if(!active)return;
    if(pending)metrics.skip();
    pending=data;if(firstResult){firstResult=false;say('Local tracking active. Escape stops the camera.')}
  }
  function dispatch(){
    if(!active||restarting||inFlight||!latest||video.readyState<2)return;
    latest=false;
    const begin=performance.now();dispatchAt=latestStamp;
    if(worker){
      let image;
      try{
        // Snapshot only the newest frame, never retain a frame queue during inference.
        image=new VideoFrame(video,{timestamp:Math.round(begin*1000)});
        inFlight=true;
        worker.postMessage({begin,image},[image]);
        const token=gen;
        watchdog=setTimeout(()=>recover(token,'Detector stalled'),runtime==='gpu'?18000:6000);
      }catch(e){image?.close();recover(gen,e.message)}
    }else if(model){
      try{
        const output=model.detectForVideo(video,begin);
        receive({begin,ms:performance.now()-begin,hands:output.landmarks||[],sides:output.handedness?.map(row=>row[0])||[]});
      }catch(e){stop('Tracking stopped. Restart the camera to retry.')}
    }
  }
  function capture(t,meta){
    if(!active)return;
    metrics.capture(t,meta?.presentedFrames);
    if(meta)videoTick=video.requestVideoFrameCallback(capture);
    if(restarting){metrics.skip();return}
    // Use camera media time for the cap, not jitter in callback delivery.
    const stamp=(meta?.mediaTime??video.currentTime)*1000;
    if(stamp-dispatchAt<1000/config.limit-2){metrics.skip();return}
    if(latest)metrics.skip();
    latestStamp=stamp;latest=true;
    if(!inFlight)dispatch();
  }
  function applyResult(result){
    const {w,h}=dimensions();
    const age=performance.now()-result.begin;
    const stale=age>gestureMaxAge;
    const slow=overload.sample(age);
    if(stale)clearAim();
    const action=engine.step(stale?[]:result.hands,w,h,result.begin,pointerMode?{...opt,palmPan:false}:opt,result.sides);
    if(stale)action.mode='stale';
    const r=action;landmarkView=stale?[]:result.hands;
    metrics.result(performance.now(),result.ms,result.hands.length,r.mode);
    const note=router.route(r,inputMode,result.begin);
    if(!active)return;
    setText(modeText,(pointerMode?inputMode.toUpperCase()+' / ':'')+(note||labels[r.mode]||labels.idle));
    const cursor=pointerMode?pointerReticle:reticle;
    if(r.cursor){
      lastAim=r.mode==='aim'?r.cursor:lastAim;cursor.hidden=false;
      cursor.style.transform='translate3d('+r.cursor.x+'px,'+r.cursor.y+'px,0) translate(-50%,-50%)';
      cursor.classList.toggle('clutched',r.mode==='pinch');
    }else{cursor.hidden=true;lastAim=null}
    pointerReticle.classList.toggle('on-target',router.highlighted);
    metrics?.submitted(performance.now(),result.begin);
    if(slow&&runtime==='gpu'){
      // Keep the existing camera stream, profile and two-hand setting.
      recover(gen,'GPU too slow');
    }else if(slow&&!lagWarning){
      lagWarning=true;
      say('Tracking is slow. Improve front lighting or try One hand for pointing. Two hands are required for zoom.');
    }else if(!slow&&lagWarning){
      lagWarning=false;say('Tracking recovered. Escape stops the camera.');
    }
  }
  function loop(now){
    if(!active)return;
    frame=requestAnimationFrame(loop);
    metrics.render(performance.now());
    if(!video.requestVideoFrameCallback&&video.currentTime!==lastMedia&&video.readyState>=2){
      lastMedia=video.currentTime;capture(now);
    }
    if(!active)return;
    try{
      if(pending){const result=pending;pending=null;applyResult(result)}
      if(active&&!preview.hidden&&!panel.classList.contains('compact')&&now-lastPreview>=(config.profile==='eco'?80:31)){
        paint(landmarkView);lastPreview=now;
      }
    }catch(e){stop('Tracking stopped: '+e.message+'. Restart the camera to retry.')}
  }
  async function start(){
    if(active||loading||!assets||!mounted||V!=='world'||document.hidden)return;
    if(!navigator.mediaDevices?.getUserMedia){say('Camera unavailable. Check Edge and Windows camera permissions.');return}
    loading=true;restarting=false;const token=++gen;controls();say('Preparing local hand tracker…');
    try{
      await prepare(token,config.backend);
      if(token!==gen)return;
      say('Allow camera access in Edge. No microphone requested.');
      const newStream=await navigator.mediaDevices.getUserMedia(constraints());
      if(token!==gen){newStream.getTracks().forEach(t=>t.stop());return}
      stream=newStream;
      const current=video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
      video.className='gest-capture';panel.append(video);
      for(const track of stream.getVideoTracks())track.addEventListener('ended',()=>{if(video===current)stop('Camera disconnected. Start again when available.')},{once:true});
      await current.play();if(token!==gen)return;
      active=true;loading=false;lastMedia=-1;lastPreview=0;lagWarning=false;overload.reset();engine.reset();cameraOptions.open=false;
      beginMonitor();controls();setText(runtimeText,runtimeLabel());
      firstResult=true;say('Warming up '+runtime.toUpperCase()+' tracking. Escape stops the camera.');
      if(video.requestVideoFrameCallback)videoTick=video.requestVideoFrameCallback(capture);
      frame=requestAnimationFrame(loop);
    }catch(e){
      if(token===gen)stop(e.name==='NotAllowedError'?'Camera denied. Allow camera access in Edge and Windows.':
        e.name==='NotReadableError'?'Camera busy. Close other webcam apps and retry.':
        e.name==='OverconstrainedError'||e.name==='NotFoundError'?'Camera unavailable. Select System default or another camera.':'Unable to start tracking: '+e.message);
    }
  }


  function mount(adapter,bar){
    mounted=adapter;const stage=adapter.stage;
    trigger=h('button',{type:'button',id:'gesture-toggle','aria-pressed':'false',title:'Optional local webcam hand tracking',onclick:()=>{if(!panel.hidden){close();return}panel.hidden=false;controls();checkSetup()}},'Gesture control');bar.append(trigger);
    reticle=h('div',{class:'gest-reticle',hidden:true,'aria-hidden':'true'});stage.append(reticle);pointerReticle=h('div',{class:'gest-reticle gest-pointer',hidden:true,'aria-hidden':'true'});document.querySelector('#app').append(pointerReticle);
    flash=h('div',{class:'gest-flash',hidden:true,'aria-hidden':'true'});
    document.querySelector('#app').append(flash);
    router=gestureRouter(adapter,feedback);
    preview=h('canvas',{width:320,height:240,'aria-label':'Local camera preview with hand landmarks'});
    modeText=h('div',{class:'gest-mode'},'CAMERA OFF');statusText=h('p',{class:'gest-status',role:'status'},'Camera off');
    setupBtn=h('button',{type:'button',onclick:()=>checkSetup(true)},'Install free tracking engine');startBtn=h('button',{type:'button',onclick:start,disabled:true},'Start camera');stopBtn=h('button',{type:'button',onclick:()=>stop(),disabled:true},'Stop camera');
    calBtn=h('button',{type:'button',disabled:true,onclick:()=>{if(!lastAim){say('Point one finger at the camera first, then calibrate.');return}const {w,h}=dimensions();opt.offsetX=gestureClamp(opt.offsetX+.5-lastAim.x/w,-.35,.35);opt.offsetY=gestureClamp(opt.offsetY+.5-lastAim.y/h,-.35,.35);clearAim();say('Aim centered. Calibration applies until reset or reload.')}},'Center aim');
    modeBtn=h('div',{class:'gest-buttons gest-mode-buttons',role:'group','aria-label':'Gesture mode'},
      ['globe','auto','pointer'].map(key=>h('button',{type:'button','data-mode':key,'aria-pressed':key===inputMode,
        onclick:()=>switchMode(key)},key[0].toUpperCase()+key.slice(1))));
    const sensitivity=h('input',{type:'range',min:.35,max:2.5,step:.05,value:opt.sensitivity,'aria-label':'Gesture sensitivity',oninput:e=>{opt.sensitivity=Number(e.target.value);savePref();clearAim()}});
    panel=h('section',{class:'gest-panel',hidden:true,'aria-label':'Gesture interface'},h('header',{},h('div',{},h('strong',{},'GESTURE INTERFACE'),h('small',{},'LOCAL OPTICAL NAVIGATION')),h('div',{class:'gest-buttons'},h('button',{type:'button',onclick:e=>{const compact=panel.classList.toggle('compact');e.target.textContent=compact?'Expand':'Minimize';e.target.setAttribute('aria-expanded',String(!compact))},'aria-expanded':'true'},'Minimize'),h('button',{type:'button',onclick:close,'aria-label':'Close gesture interface'},'×'))),modeText,modeBtn,h('div',{class:'gest-buttons g-power'},setupBtn,startBtn,stopBtn),cameraPanel(),motionSettings(),metricsPanel(),preview,statusText,h('label',{class:'gest-setting'},'Sensitivity',sensitivity),h('label',{class:'gest-setting'},h('input',{type:'checkbox',checked:opt.mirror,onchange:e=>{opt.mirror=e.target.checked;savePref();clearAim()}}),' Mirror movement'),h('label',{class:'gest-setting'},h('input',{type:'checkbox',checked:opt.palmPan,onchange:e=>{opt.palmPan=e.target.checked;savePref();clearAim()}}),' Open-palm pan (optional)'),h('div',{class:'gest-buttons'},calBtn,h('button',{type:'button',onclick:()=>{opt.offsetX=opt.offsetY=0;clearAim();say('Calibration reset.')}},'Reset aim')),h('div',{class:'gest-guide'},'Auto · Pinch to click, drag a list to scroll, drag the map to pan. Double pinch on the map to zoom. Two open hands zoom around their midpoint. Fist locks movement.'),h('small',{class:'gest-privacy'},'No recording or uploads. Camera stops on close, Escape, leaving World Sentinel or hiding the window.'));
    stage.append(panel);controls();onView(V);
  }
  function onView(view){if(!trigger)return;trigger.hidden=view!=='world';if(view!=='world'&&panel&&!panel.hidden)close()}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel&&!panel.hidden){stop();e.preventDefault()}},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(active||loading))stop('Camera stopped because the window was hidden.')});
  window.addEventListener('pagehide',()=>{if(panel)close()});
  return {mount,onView,stop,mapFrame:()=>metrics?.map()};
})();



