// Rolling 5 s measurements. Timestamps use the page's monotonic time origin.
// Each series has a fixed upper bound regardless of session duration.
function gestureMetrics(){
  const size=1024;
  function series(){
    const at=new Float64Array(size),value=new Float32Array(size);
    let index=0,count=0;
    return {
      add(t,v=1){at[index]=t;value[index]=v;index=(index+1)%size;count=Math.min(size,count+1)},
      read(from){
        const a=[];
        for(let n=0;n<count;n++){
          const i=(index+size-1-n)%size;
          if(at[i]<from)break;
          a.push(value[i]);
        }
        return a;
      }
    };
  }
  const camera=series(),inference=series(),ui=series(),maps=series(),submit=series();
  const start=performance.now();
  // Constant-size session counters. No frames, landmarks or device identifiers.
  let first=0,results=0,withHands=0,activeLatency=0,activeCount=0,activeBegin=0;
  let previous=0,skipped=0,missed=0,lost=0,hands=0,gesture='waiting',lastPaint=0,slow=0;
  const avg=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'—';
  const p95=a=>a.length?a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1].toFixed(1):'—';
  return {
    capture(t,number){
      camera.add(t);
      if(number&&previous)missed+=Math.max(0,number-previous-1);
      previous=number||0;
    },
    skip(){skipped++},
    result(t,ms,n,mode){
      if(!results)first=t;
      results++;
      activeBegin=n>0&&mode!=='stale';
      if(activeBegin)withHands++;
      inference.add(t,ms);
      if(hands&&!n)lost++;
      hands=n;gesture=mode;
    },
    submitted(t,begin){
      submit.add(t,t-begin);
      if(activeBegin){activeLatency+=t-begin;activeCount++}
    },
    summary(){
      const elapsed=(performance.now()-first)/1000;
      if(results<2||elapsed<1)return null;
      return {seconds:Math.round(elapsed),fps:((results-1)/elapsed).toFixed(1),
        hands:Math.round(100*withHands/results),latency:activeCount?(activeLatency/activeCount).toFixed(1):null};
    },
    render(t){ui.add(t);if(lastPaint&&t-lastPaint>34)slow++;lastPaint=t},
    map(){maps.add(performance.now())},
    snapshot(){
      const now=performance.now(),from=Math.max(start,now-5000),sec=(now-from)/1000;
      const rate=a=>sec<.45?'—':(a.length/sec).toFixed(1);
      const duration=inference.read(from),latency=submit.read(from);
      return [
        ['Camera / inference',rate(camera.read(from))+' / '+rate(duration)+' fps'],
        ['UI / vector map',rate(ui.read(from))+' / '+(document.querySelector('.atlas-mode')?'atlas':rate(maps.read(from))+' fps')],
        ['Inference mean / p95',avg(duration)+' / '+p95(duration)+' ms'],
        ['To UI mean / p95',avg(latency)+' / '+p95(latency)+' ms'],
        ['Skipped / missed',skipped+' / '+missed],
        ['Hands / losses',hands+' / '+lost],
        ['Gesture / UI gaps >34 ms',gesture+' / '+slow]
      ];
    }
  };
}

