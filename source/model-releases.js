const MODEL_SOURCES=[
  {
    "n": "OpenAI · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Aopenai.com)%20(GPT%20OR%20Codex)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "OpenAI"
  },
  {
    "n": "Anthropic · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Aanthropic.com)%20(Claude)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Anthropic"
  },
  {
    "n": "Google DeepMind · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Adeepmind.google)%20(Gemini%20OR%20Gemma)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Google DeepMind"
  },
  {
    "n": "xAI · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Ax.ai)%20(Grok)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "xAI"
  },
  {
    "n": "Meta · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Aai.meta.com%20OR%20site%3Aabout.fb.com)%20(Llama)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Meta"
  },
  {
    "n": "DeepSeek · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Aapi-docs.deepseek.com%20OR%20site%3Adeepseek.com)%20(DeepSeek)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "DeepSeek"
  },
  {
    "n": "Alibaba Qwen · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Aqwen.ai)%20(Qwen)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Alibaba Qwen"
  },
  {
    "n": "Mistral AI · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Amistral.ai)%20(Mistral%20OR%20Magistral%20OR%20Codestral)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Mistral AI"
  },
  {
    "n": "Microsoft · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Amicrosoft.com)%20(Phi%20OR%20MAI)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Microsoft"
  },
  {
    "n": "NVIDIA · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Ablogs.nvidia.com)%20(Nemotron)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "NVIDIA"
  },
  {
    "n": "Moonshot AI · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Akimi.ai%20OR%20site%3Amoonshot.ai)%20(Kimi)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Moonshot AI"
  },
  {
    "n": "Zhipu / Z.ai · announcement index",
    "u": "https://news.google.com/rss/search?q=(site%3Az.ai)%20(GLM)%20(model%20OR%20release%20OR%20introduces%20OR%20launch%20OR%20available%20OR%20benchmark)%20when%3A90d&hl=en-US&gl=US&ceid=US:en",
    "kind": "index",
    "developer": "Zhipu / Z.ai"
  },
  {
    "n": "Google DeepMind · model hub",
    "u": "https://huggingface.co/api/models?author=google&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Google DeepMind",
    "author": "google"
  },
  {
    "n": "Meta · model hub",
    "u": "https://huggingface.co/api/models?author=meta-llama&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Meta",
    "author": "meta-llama"
  },
  {
    "n": "DeepSeek · model hub",
    "u": "https://huggingface.co/api/models?author=deepseek-ai&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "DeepSeek",
    "author": "deepseek-ai"
  },
  {
    "n": "Alibaba Qwen · model hub",
    "u": "https://huggingface.co/api/models?author=Qwen&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Alibaba Qwen",
    "author": "Qwen"
  },
  {
    "n": "Mistral AI · model hub",
    "u": "https://huggingface.co/api/models?author=mistralai&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Mistral AI",
    "author": "mistralai"
  },
  {
    "n": "Microsoft · model hub",
    "u": "https://huggingface.co/api/models?author=microsoft&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Microsoft",
    "author": "microsoft"
  },
  {
    "n": "NVIDIA · model hub",
    "u": "https://huggingface.co/api/models?author=nvidia&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "NVIDIA",
    "author": "nvidia"
  },
  {
    "n": "Moonshot AI · model hub",
    "u": "https://huggingface.co/api/models?author=moonshotai&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Moonshot AI",
    "author": "moonshotai"
  },
  {
    "n": "Zhipu / Z.ai · model hub",
    "u": "https://huggingface.co/api/models?author=zai-org&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Zhipu / Z.ai",
    "author": "zai-org"
  },
  {
    "n": "OpenAI · model hub",
    "u": "https://huggingface.co/api/models?author=openai&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "OpenAI",
    "author": "openai"
  },
  {
    "n": "Hugging Face · model hub",
    "u": "https://huggingface.co/api/models?author=HuggingFaceTB&sort=createdAt&direction=-1&limit=30&expand%5B%5D=createdAt&expand%5B%5D=private&expand%5B%5D=disabled&expand%5B%5D=gated&expand%5B%5D=pipeline_tag",
    "kind": "hub",
    "developer": "Hugging Face",
    "author": "HuggingFaceTB"
  },
  {
    "n": "Mistral AI · official feed",
    "u": "https://mistral.ai/news/rss",
    "kind": "rss",
    "developer": "Mistral AI"
  },
  {
    "n": "OpenAI · official release archive",
    "u": "https://openai.com/news/rss.xml",
    "kind": "rss",
    "developer": "OpenAI"
  },
  {
    "n": "Google · official AI release archive",
    "u": "https://blog.google/technology/ai/rss/",
    "kind": "rss",
    "developer": "Google DeepMind"
  }
];
// Separate dated evidence register. No synthetic records or guessed release dates.
const MODEL_CONTEXT=/\b(?:models?|GPT(?:[- ]?\d+)?|Claude|Gemini|Grok|Llama|DeepSeek|Mistral|Magistral|Codestral|Qwen|Kimi|GLM|Nemotron|Gemma|Phi(?:[- ]?\d+)?|MAI|Codex|reasoning systems?|model weights|multimodal|AGI|ASI|LLMs?)\b/i;
const MODEL_FAMILIES=[['OpenAI',/\b(?:OpenAI|GPT(?:[- ]?\d+)?|ChatGPT|Codex)\b/i],['Anthropic',/\b(?:Anthropic|Claude)\b/i],['Google DeepMind',/\b(?:Google|DeepMind|Gemini|Gemma)\b/i],['xAI',/\b(?:xAI|Grok)\b/i],['Meta',/\b(?:Meta|Llama)\b/i],['DeepSeek',/\bDeepSeek\b/i],['Alibaba Qwen',/\b(?:Alibaba|Qwen)\b/i],['Mistral AI',/\b(?:Mistral|Magistral|Codestral)\b/i],['Microsoft',/\b(?:Microsoft|Phi[- ]?\d|MAI[- ]\w+)\b/i],['NVIDIA',/\b(?:NVIDIA|Nemotron)\b/i],['Moonshot AI',/\b(?:Moonshot|Kimi)\b/i],['Zhipu / Z.ai',/\b(?:Zhipu|Z\.ai|GLM)\b/i],['Hugging Face',/\bHugging Face\b/i]];
const MODEL_NAME=/\b(?:GPT[- ]?\d+(?:\.\d+)*(?:[- ](?:mini|nano|pro|turbo|astra|sol|luna|codex|cyber|terra|flash|sunburst|flare))?|Claude\s+(?:(?:Opus|Sonnet|Haiku)\s*\d+(?:\.\d+)*|\d+(?:\.\d+)*(?:\s+(?:Opus|Sonnet|Haiku))?)|(?:Gemini|Gemma|Grok|Llama|DeepSeek|Qwen|Kimi|GLM|Phi|Nemotron|Mistral|Magistral|Codestral|MAI|Codex)[- ](?:[A-Za-z]{1,24}[- ]){0,3}[A-Za-z]{0,8}\d+(?:\.\d+)*(?:[- ](?:pro|flash|ultra|lite|mini|nano|thinking|instruct|base|chat|coder|reasoning|[0-9]+[bBmM]))?|(?:GPT|Claude|Gemini|Grok|Llama|DeepSeek|Qwen|Kimi|GLM|Phi|Nemotron|Mistral|Magistral|Codestral|Gemma|Codex))\b/i;
const RELEASE_CUE=/\b(?:releas(?:e[sd]?|ing)|launch(?:es|ed|ing)?|unveil(?:s|ed)?|introduc(?:e[sd]?|ing|tion)|announc(?:e[sd]?|ement|ing)|debut(?:s|ed)?|ships?|now available|general availability|open[- ]sourc(?:e[sd]?|ing)|open weights|open[- ]weight|roll(?:s|ed|ing)? out|preview|available (?:now|in|on|via|to)|meet (?:our|the)|new (?:AI |reasoning |language )?models?)\b/i;
const CLAIM_CUE=/\b(?:breakthrough|state[- ]of[- ]the[- ]art|new record|outperform\w*|surpass\w*|human[- ]level|superhuman|unprecedented|benchmark\w*|capabilit(?:y|ies)|reasoning performance|evaluation results?|sets? a record|improved performance)\b/i;
const UNCERTAIN=/\b(?:rumou?rs?|leak(?:ed|s)?|reportedly|alleged|speculat\w*|could|might|expected to|will (?:release|launch)|plans? to|not (?:yet )?available|not released|has not (?:released|launched)|teas(?:e[sd]?|er|ing))\b/i;
const NON_RELEASE=/\b(?:how to|best (?:AI|models)|roundup|recap|review of|comparison of|price comparison|model retirement|deprecat\w*|discontinu\w*|security patch|software update|SDK release)\b/i;
function modelClassify(i){
 const title=String(i.t||'').slice(0,240),desc=String(i.desc||'').slice(0,400),text=title+' '+desc,model=MODEL_NAME.exec(title)?.[0]||MODEL_NAME.exec(desc)?.[0]||'';
 const developer=i.modelDeveloper||MODEL_FAMILIES.find(([,r])=>r.test(title))?.[0]||MODEL_FAMILIES.find(([,r])=>r.test(i.s||''))?.[0]||MODEL_FAMILIES.find(([,r])=>r.test(desc))?.[0]||'Other / unspecified';
 const context=MODEL_CONTEXT.test(title)||(MODEL_CONTEXT.test(desc)&&!!model);
 const release=context&&!NON_RELEASE.test(title)&&(RELEASE_CUE.test(title)||(!!model&&RELEASE_CUE.test(desc)))&&!(i.lab==='Preprints'&&!RELEASE_CUE.test(title));
 const capability=context&&CLAIM_CUE.test(text)&&!NON_RELEASE.test(title);
 const uncertain=UNCERTAIN.test(text)||i.tier==='S';
 let status=uncertain?'Unconfirmed mention':release?(/\b(?:preview|beta|early access|limited access)\b/i.test(text)?'Preview / limited access':/\b(?:now available|general availability|available (?:now|in|on|via|to)|released|releases|launches|ships|open[- ]weights?)\b/i.test(text)?'Reported available':'Announcement / mention'):'Capability claim';
 if(i.modelHub)status='Public model repository';
 return {release:release||!!i.modelHub,capability,developer,model:i.modelName||model||'Model not named',status,uncertain};
}
const MODEL_ARCHIVE_KEY='sentinel.news.model.registry.v1',MODEL_AGE=90*864e5,MODEL_MAX=1200;
let modelStore=readCache(MODEL_ARCHIVE_KEY),modelRows=Array.isArray(modelStore.rows)?modelStore.rows.filter(i=>record(i)&&safeURL(i.u)&&typeof i.t==='string'&&typeof i.s==='string'&&Number.isFinite(i.d)&&(!i.desc||typeof i.desc==='string')&&(!i.modelDeveloper||typeof i.modelDeveloper==='string')&&(!i.modelName||typeof i.modelName==='string')):[],modelHealth=record(modelStore.health)?modelStore.health:{},modelLast=Number(modelStore.at)||0,modelBusy=false,modelSaveFailed=false;
function modelArchiveIngest(items){
 const cutoff=Date.now()-MODEL_AGE,merged=new Map();
 for(const i of [...modelRows,...items]){
  if(!safeURL(i.u)||!i.t||!Number.isFinite(i.d)||i.d<cutoff||i.d>Date.now()+600000)continue;
  const m=modelClassify(i);if(!m.release&&!m.capability)continue;
  const u=new URL(i.u);for(const k of [...u.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$/i.test(k))u.searchParams.delete(k);
  const key=u.href,old=merged.get(key);
  const clean={id:i.id||key,u:key,t:i.t.slice(0,240),s:i.s.slice(0,120),d:i.d,desc:(i.desc||'').slice(0,400),tier:i.tier,lab:i.lab,modelDeveloper:i.modelDeveloper,modelName:i.modelName,modelHub:!!i.modelHub,indexed:!!i.indexed};
  if(!old||(!i.cached&&(old.tier!=='P'||clean.tier==='P')))merged.set(key,clean);
 }
 modelRows=[...merged.values()].sort((a,b)=>b.d-a.d).slice(0,MODEL_MAX);modelPersist();
}
function modelPersist(){try{localStorage.setItem(MODEL_ARCHIVE_KEY,JSON.stringify({rows:modelRows,health:modelHealth,at:modelLast}));modelSaveFailed=false}catch{modelSaveFailed=true}}
function modelRegistry(){return modelRows.filter(i=>i.d>=Date.now()-MODEL_AGE).map(i=>({...i,...modelClassify(i)}));}
// Recover eligible older cache reports before the next daily crawl replaces them.
function modelRestoreFromNewsCache(){modelArchiveIngest(Object.values(WATCH_CACHE.aiwatch).flatMap(e=>e.items||[]));}
function parseModelHub(raw,f){const data=JSON.parse(raw);if(!Array.isArray(data))throw Error('Invalid model hub response');return data.flatMap(row=>{
 if(!record(row))return [];
 const id=row.id||row.modelId,created=Date.parse(row.createdAt||'');
 if(typeof id!=='string'||!id.toLowerCase().startsWith(f.author.toLowerCase()+'/')||!/^[-\w.]+\/[-\w.]+$/.test(id)||row.private||row.disabled||!created)return [];
 return [{t:id.split('/')[1],u:'https://huggingface.co/'+id,d:created,s:f.author+' · Hugging Face',desc:'Public model repository creation date (not necessarily model release date). '+(row.pipeline_tag?'Task: '+row.pipeline_tag+'. ':'')+(row.gated?'Access may require approval.':'Consult the model card for weights, license and availability.'),tier:'P',lab:'Model hub metadata',modelDeveloper:f.developer,modelName:id.split('/')[1],modelHub:true}];
 });}
function parseModelSource(raw,f){if(f.kind==='hub')return parseModelHub(raw,f);return parseFeed2(raw).flatMap(i=>{
 if(!i.d||!safeURL(i.u)||!i.t)return [];
 // Indexed publisher labels are not proof of first-party authorship.
 const name=f.kind==='index'?(i.o||'Indexed publisher'):f.developer;
 if(f.kind==='index'&&!MODEL_FAMILIES.find(([n])=>n===f.developer)?.[1].test(i.t+' '+i.desc+' '+name))return [];
 const t=f.kind==='index'&&i.o&&i.t.endsWith(' - '+i.o)?i.t.slice(0,-3-i.o.length):i.t;
 const item={...i,t,s:name,tier:f.kind==='index'?'N':'P',lab:f.kind==='index'?'Curated news index':'Lab / official',modelDeveloper:f.developer,indexed:false};
 const c=modelClassify(item);return c.release||c.capability?[item]:[];
 });}
function modelRecentReports(){return modelRegistry().filter(i=>!i.modelHub&&i.d>=Date.now()-7*864e5).map(i=>({...i,cached:true}));}
async function modelReleaseSync(force=false){
 if(modelBusy||(!force&&modelLast&&Date.now()-modelLast<3600000))return;
 if(typeof collectionMark==='function')collectionMark('models');modelBusy=true;if(V==='aiwatch')render();
 try{const all=[];await Promise.all(MODEL_SOURCES.map(f=>limited(async()=>{try{const rows=parseModelSource(await requestPublic(f.u),f).filter(i=>i.d>=Date.now()-MODEL_AGE&&i.d<=Date.now()+600000);all.push(...rows);modelHealth[f.n]={ok:true,at:Date.now(),count:rows.length};if(rows.length)modelArchiveIngest(rows)}catch(e){modelHealth[f.n]={ok:false,at:Date.now(),error:String(e.message||e).slice(0,100)}}finally{if(typeof queueNewsPaint==='function')queueNewsPaint()}},'models')));modelLast=Date.now();modelArchiveIngest(all);AX.items=dedupWatch([...AX.items,...all.filter(i=>!i.modelHub&&i.d>=Date.now()-7*864e5),...modelRecentReports()].map(i=>({...i,id:i.id||i.u}))).map(sentinelAssess).sort(sentinelRank).slice(0,180);AX.n=AX.items.filter(i=>!(aiSave().seen||[]).includes(i.id)).length}finally{modelBusy=false;if(V==='aiwatch'||V==='control')render()}
}
