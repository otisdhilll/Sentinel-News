// Only user-authored state migrates. Caches are replaceable and versioned separately.
const LS='sentinel.news.v2',legacyLS='sentinel.news.v1';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
let storageProblem='',originalState=null;
function validateState(raw,version){
  const x=JSON.parse(raw);
  const list=(v,test=()=>true)=>v===undefined||(Array.isArray(v)&&v.every(test));
  const flags=v=>v===undefined||(record(v)&&Object.values(v).every(a=>list(a)));
  const seen=v=>v===undefined||(record(v)&&list(v.seen)&&list(v.intelNotified)&&list(v.notified));
  if(!record(x)||x.v!==version||
     !list(x.saved,i=>record(i)&&typeof i.u==='string'&&typeof i.t==='string'&&
       (i.desc==null||typeof i.desc==='string'))||
     !seen(x.cw)||!seen(x.cw?.ww)||!seen(x.aiwatch)||
     !list(x.cw?.claims,record)||!list(x.cw?.log,record)||
     !flags(x.domainSeen)||!flags(x.domainNotified))throw Error('Unsupported state');
  return {...def(),...x,v:2};
}
function showStorageProblem(){
  if(!storageProblem||$('#storage-alert'))return;
  const alert=h('div',{id:'storage-alert',role:'alert'},storageProblem,
    h('button',{onclick:()=>{V='set';render();alert.remove()}},'View settings'));
  document.body.append(alert);
}
function storageBackup(){
  return originalState??JSON.stringify(S,null,2);
}
function save(){
  if(originalState!==null)return;
  try{
    localStorage.setItem(LS,JSON.stringify(S));
    storageProblem='';
    $('#storage-alert')?.remove();
    stat('Saved locally');
  }catch{
    storageProblem='Storage unavailable or full. Export your session before closing.';
    showStorageProblem();
  }
}
function restoreState(){
  let raw;
  try{
    const current=localStorage.getItem(LS);
    raw=current??localStorage.getItem(legacyLS);
    if(raw===null)return;
    S=validateState(raw,current===null?1:2);
    if(current===null)save();
  }catch{
    originalState=raw??null;
    storageProblem=raw==null?'Storage unavailable. Changes may only last this session.':
      'Unrecognized local data preserved. This session is read-only. Export the original in Settings.';
  }
}
restoreState();

function readCache(key){
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(record(data))return data;
  }catch{}
  return {};
}
function readReports(key){
  const cache=readCache('sentinel.news.cache.'+key);
  for(const [source,entry] of Object.entries(cache)){
    if(!Array.isArray(entry?.items)){delete cache[source];continue}
    entry.items=entry.items.filter(i=>record(i)&&safeURL(i.u)&&typeof i.s==='string'&&
      typeof i.t==='string'&&Number.isFinite(i.d)&&(!i.desc||typeof i.desc==='string')&&
      (!i.media||(Array.isArray(i.media)&&i.media.every(record))));
  }
  return cache;
}
function readMetrics(){
  const cache=readCache('sentinel.news.metrics.v2');
  for(const [key,item] of Object.entries(cache)){
    const rows=key==='kev'?item?.data?.rows:item?.data;
    if(!Number.isFinite(item?.at)||!Number.isFinite(new Date(item.at).getTime())||
       !Array.isArray(rows)||!rows.every(record))delete cache[key];
  }
  return cache;
}
