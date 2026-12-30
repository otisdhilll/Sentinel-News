// Network-free unit/contract tests for model evidence, source intake and retention.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..','source');
const script=fs.readFileSync(path.join(root,'model-releases.js'),'utf8');
const now=Date.now(),day=864e5,store=new Map();
const mk=(t,desc,days,u,s='Fixture publisher',tier='N',lab='Media')=>({t,desc,d:now-days*day,u:'https://example.org/'+u,s,tier,lab,id:u});
const fixtures=[
 mk('Introducing Claude Opus 9.9 — TEST FIXTURE','The model is now available via the API.',2,'claude','Anthropic'),
 mk('GPT-9.9 — TEST FIXTURE','Introducing our new model. Now available in the API.',15,'gpt','OpenAI','P','Lab / official'),
 mk('Grok 9.9 rumored launch — TEST FIXTURE','The model might launch soon.',1,'grok','xAI'),
 mk('Qwen 9.9 benchmark — TEST FIXTURE','The model outperforms a benchmark.',12,'qwen','Qwen'),
 mk('Gemini 9.9 preview — TEST FIXTURE','Limited access.',5,'gemini','Google DeepMind'),
 mk('Model launch 100 days ago','New model.',100,'old','OpenAI'),
 mk('Weekly AI roundup','Best AI models',1,'roundup','OpenAI'),
 mk('Claude 9.9 not released','The model is not yet available.',1,'negation','Anthropic')];
let requests=0;
function context(seed=[]){
 const c=vm.createContext({Date,URL,console,JSON,Map,Set,record:x=>!!x&&typeof x==='object'&&!Array.isArray(x),
 safeURL:u=>{try{return new URL(u).protocol==='https:'?new URL(u).href:''}catch{return ''}},
 readCache:k=>JSON.parse(store.get(k)||'{}'),localStorage:{setItem:(k,v)=>store.set(k,v)},WATCH_CACHE:{aiwatch:{seed:{items:seed}}},
 AX:{items:[],n:0},V:'dash',render:()=>{},aiSave:()=>({seen:[]}),sentinelAssess:i=>({...i,priority:1}),sentinelRank:(a,b)=>b.d-a.d,
 dedupWatch:items=>[...new Map(items.map(x=>[x.u,x])).values()],limited:fn=>fn(),
 parseFeed2:raw=>JSON.parse(raw), // Isolate registry from existing RSS parser; exercise provider routing separately.
 requestPublic:async u=>{requests++;if(u.includes('mistral.ai/news/rss'))throw Error('HTTP 503');if(u.includes('huggingface.co/api/models?'))return JSON.stringify(u.includes('author=Qwen&')?[{id:'Qwen/Qwen-9.9-TEST-FIXTURE',createdAt:new Date(now-8*day).toISOString(),pipeline_tag:'text-generation'},{id:'wrong/Qwen',createdAt:new Date(now).toISOString()}]:[]);if(u.includes('openai.com/news/rss.xml'))return JSON.stringify([fixtures[1],fixtures[5],fixtures[6]]);return '[]';}
 });vm.runInContext(script,c,{timeout:1500});vm.runInContext('modelRestoreFromNewsCache()',c,{timeout:1500});return c;
}
(async()=>{
 const c=context(fixtures);const run=(expr)=>vm.runInContext(expr,c,{timeout:1500});
 const ordinary=['Gemini is a powerful artificial intelligence model','Codex introduces innovative capabilities for developers','Mistral '+ 'a'.repeat(240),'Grok '+ 'longword '.repeat(80),'Qwen benchmark results from independent researchers'];
 for(const t of ordinary){const result=run('modelClassify('+JSON.stringify(mk(t,t,1,'regression'))+')');assert.ok(result.model);}
 const populated=Array.from({length:1190},(_,n)=>mk(ordinary[n%ordinary.length],ordinary[(n+1)%ordinary.length],2,'startup-'+n));
 const old=store.get('sentinel.news.model.registry.v1');context(populated);store.set('sentinel.news.model.registry.v1',old);
 assert.equal(run('modelClassify('+JSON.stringify(mk('DeepSeek R1 released','Now available',1,'r1'))+').model'),'DeepSeek R1');
 console.log('PASS: previously hanging ordinary headlines and 1190 cached reports, with bounded execution time.');
 assert.equal(run('modelRegistry().length'),6); // old and roundup excluded
 const by=c=>run(`modelRegistry().find(i=>i.id===${JSON.stringify(c)})`);
 assert.equal(by('claude').status,'Reported available');assert.equal(by('gpt').model,'GPT-9.9');assert.equal(by('grok').status,'Unconfirmed mention');assert.equal(by('gemini').status,'Preview / limited access');assert.equal(by('negation').status,'Unconfirmed mention');assert.equal(by('qwen').capability,true);
 assert.equal(run('modelRegistry().filter(i=>i.d>=Date.now()-7*864e5).length'),4);
 await run('modelReleaseSync(true)');assert.equal(run('modelRegistry().length'),7);
 assert.equal(run('modelRegistry().filter(i=>i.modelHub).length'),1);assert.equal(run('modelRegistry().find(i=>i.modelHub).status'),'Public model repository');
 assert.equal(run('modelHealth["Mistral AI · official feed"].ok'),false);assert.equal(run('modelHealth["Mistral AI · official feed"].error'),'HTTP 503');
 assert.equal(run('AX.items.some(i=>i.modelHub)'),false);assert.equal(run('AX.items.some(i=>i.t.includes("Claude Opus"))'),true);
 const first=requests;await run('modelReleaseSync()');assert.equal(requests,first,'hourly guard');
 const restored=context();assert.equal(vm.runInContext('modelRegistry().length',restored),7);
 const urls=JSON.parse(fs.readFileSync(path.join(root,'feeds.json'),'utf8'));assert.equal(run('MODEL_SOURCES.every(f=>'+JSON.stringify(urls)+'.includes(f.u))'),true);
 console.log('PASS: model release classification, capability and preview labels, negation and rumor handling, 90-day pruning, 7-day filtering, hub author validation, duplicate prevention, partial outage, daily-feed integration, hourly throttle, persistent reload, exact backend allowlist.');
})().catch(e=>{console.error(e);process.exitCode=1});
