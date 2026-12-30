// Classic worker: MediaPipe 0.10.21 loads its WASM glue with importScripts.
// Accept exactly one transferable per dispatch and return landmarks only.
'use strict';
let detector;
self.onmessage=async ({data})=>{
  const image=data.image;
  try{
    if(data.init){
      const base=self.location.origin+'/gesture-assets/';
      const {FilesetResolver,HandLandmarker}=await import(base+'vision_bundle.mjs');
      const files=await FilesetResolver.forVisionTasks(base+'wasm');
      detector=await HandLandmarker.createFromOptions(files,{
        ...data.options,baseOptions:{delegate:data.init,modelAssetPath:base+'hand_landmarker.task'}
      });
      self.postMessage({ready:true});
    }else{
      const before=performance.now();
      const output=detector.detectForVideo(image,data.begin);
      const ms=performance.now()-before;
      self.postMessage({begin:data.begin,ms,hands:output.landmarks||[],sides:output.handedness?.map(row=>row[0])||[]});
    }
  }catch(e){self.postMessage({error:String(e.message||e).slice(0,180)})}
  finally{image?.close()}
};
