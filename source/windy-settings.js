// Secrets only travel in the body of an explicit local settings request.
function windySettings(){
  const heading=h('h2',{},'Windy Webcams v3');
  const panel=h('section',{class:'w',id:'windy-settings'},heading);
  if(!isLocalCC()){
    panel.append(h('p',{},'Run the Windows preview to configure a private key and use real webcams.'));
    return panel;
  }
  const badge=h('span',{class:'windy-source'},'Checking configuration…');
  const field=h('input',{type:'password',id:'windy-key',autocomplete:'off',autocapitalize:'none',
    spellcheck:'false',maxlength:'512',placeholder:'Paste a Windy Webcams v3 key','aria-label':'Windy API key'});
  const status=h('div',{class:'windy-feedback',role:'status','aria-live':'polite'});
  const test=h('button',{onclick:()=>request('test')},'Test connection');
  const saveKey=h('button',{class:'windy-save',onclick:()=>request('save')},'Save & connect');
  const remove=h('button',{onclick:()=>{
    if(confirm('Remove the key saved in Windows? An existing file key will take effect.'))request('remove');
  }},'Remove saved key');
  const view=h('button',{onclick:()=>{
    field.value='';V='world';render();SentinelVideo.showCameras();
  }},'View on world map ↗');
  const labels={environment:'Environment · WINDY_API_KEY',settings:'Windows account · saved',
    file:'Local file · video-secrets.json',none:'No key configured',disabled:'Isolated test server',
    unreadable:'Unable to read saved key'};
  let active={},busy=false;
  function controls(){
    const locked=busy||!active.source||['environment','disabled'].includes(active.source);
    field.disabled=locked;
    field.hidden=saveKey.hidden=['environment','disabled'].includes(active.source);
    saveKey.disabled=locked||!field.value.trim();
    test.disabled=busy||!(active.configured||field.value.trim());
    remove.hidden=!['settings','unreadable'].includes(active.source);
    remove.disabled=busy;view.hidden=!active.configured;view.disabled=busy;
  }
  async function request(action){
    if(busy)return;
    busy=true;controls();
    status.dataset.tone='';
    status.textContent=action==='remove'?'Removing…':action?'Contacting Windy…':'';
    try{
      const options={cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(18000)};
      if(action)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,key:action==='remove'?'':field.value.trim()})});
      const response=await fetch('/api/settings/windy',options);
      if(!response.ok)throw Error(response.status===400?'Check the key format.':response.status===429?
        'A connection test is already running.':'Local settings unavailable. Check the launcher and try again.');
      const data=await response.json();
      active={source:data.source,configured:data.configured};
      badge.textContent=labels[data.source]||'Configuration unavailable';
      status.dataset.tone=action?(data.ok?'ok':'error'):'';
      status.textContent=data.message||(data.source==='environment'?'Change the environment variable and restart to replace this key.':
        data.configured?'Leave the field blank to test the configured key.':'Test a key first or save it after a successful connection.');
      if(data.ok&&action!=='test'){
        field.value='';
        SentinelVideo.credentialsChanged();
      }
    }catch(e){
      status.textContent=e.name==='TimeoutError'?'Connection timed out. Retry when online.':e.message;
      status.dataset.tone='error';
      if(!active.source)badge.textContent='Settings unavailable';
    }finally{busy=false;controls()}
  }
  field.addEventListener('input',controls);
  field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!test.disabled)test.click()});
  heading.append(badge);
  panel.append(h('p',{class:'mu'},'Access public scenic webcams in World Sentinel. Saved keys are encrypted for this Windows account and excluded from exports.'),
    h('div',{class:'windy-actions'},field,test,saveKey,remove,view),status);
  request();
  return panel;
}
window.addEventListener('sentinel-windy-settings',()=>{
  SentinelVideo.open(false);V='set';render();$('#main').scrollTop=0;
});
