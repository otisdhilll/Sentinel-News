const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=n=>fs.readFileSync('source/'+n,'utf8'),run=(s,c)=>vm.runInContext(s,c,{timeout:3000});
const ctx=vm.createContext({console,Date,OUT:[],AI_OUT:[],S:{},channels:[],WATCH_CACHE:{},readReports:()=>({}),railIcons:{},readMetrics:()=>({}),window:{},collectionEnabled:()=>true,collectionMinutes:()=>360,collectionGroup:k=>k});
run(read('domains.js')+'\n'+read('metrics.js'),ctx);
function classify(t,desc='',s='NASA science news',lab='Official'){ctx.item={t,desc,s,lab};return run("assessDomain('discovery',item)",ctx)}
assert(classify('JWST discovers new exoplanets').cats.includes('Space / cosmos'));assert.equal(classify('JWST discovers new exoplanets').priority,1);
assert.equal(classify('Hubble captures first direct image of a galaxy').priority,0);
let theory=classify('Gravitational wave simulations test spacetime energy');assert(theory.cats.includes('Physics / spacetime'));assert(!theory.cats.includes('Energy / fusion'));assert(theory.priority>=2);
assert(classify('A novel estimate','', 'arXiv relativity','Preprint').cats.includes('Physics / spacetime'));
assert(classify('New cancer treatment research').cats.includes('Medicine / biology'));
ctx.raw=JSON.stringify([{pl_name:'Fixture A',hostname:'Fixture star',disc_year:2026,discoverymethod:'Transit',ra:125,dec:-30,sy_dist:5,pl_rade:1.2},{pl_name:'Fixture B',ra:null,dec:null}]);
let rows=run("parseMetric('exoplanets',raw)",ctx);assert.equal(rows.length,2);assert.equal(rows[0].ra,125);assert.equal(rows[1].ra,null);assert.throws(()=>run("parseMetric('exoplanets','{}')",ctx));
let feeds=JSON.parse(read('feeds.json'));let expected=run("DOMAINS.discovery.feeds.map(r=>r[1]).concat(METRICS.exoplanets[1])",ctx);for(let u of expected)assert(feeds.includes(u),u);
const fake=(tag,attrs,...kids)=>({tag,attrs:attrs||{},children:kids.flat(9).filter(x=>x!=null&&x!==false),append(...xs){this.children.push(...xs)},addEventListener(n,f){this[n]=f}});
const text=n=>typeof n==='object'&&n!==null?(n.textContent||'')+' '+(n.children||[]).map(text).join(' '):String(n??'');const locate=(n,p)=>typeof n==='object'&&n!==null?[...(p(n)?[n]:[]),...(n.children||[]).flatMap(c=>locate(c,p))]:[];
Object.assign(ctx,{h:fake,se:fake,div:(c,...nodes)=>fake('div',{class:c},...nodes),span:(c,...nodes)=>fake('span',{class:c},...nodes),note:(...n)=>fake('p',{},...n),block:(...n)=>fake('section',{},...n),button:(n,fn,attrs={})=>fake('button',{...attrs,onclick:fn},n),link:(u,n)=>fake('a',{href:u},n),story:(c,i)=>fake('p',{},i?.t||'No reports'),wire:(c,t)=>fake('div',{},t),datum:(...x)=>fake('div',{},...x),num:v=>String(v),go:()=>{},render:()=>{},filter:(c,v)=>ctx.selected=v,topics:(a,t)=>a.filter(i=>i.cats.includes(t)),publication:i=>i.lab,replication:()=>false,reportMedia:()=>[],metricMeta:k=>fake('p',{},k),flex:(...n)=>fake('div',{},n),empty:t=>fake('p',{},t)});
const source=read('consoles.js');run(source.slice(source.indexOf('  function discovery(c)'),source.indexOf('\n\n\n  const units'))+'\nthis.discovery=discovery;',ctx);
let c={all:[{t:'Hubble observes a galaxy',desc:'',cats:['Space / cosmos'],priority:1,lab:'Official',d:Date.now()}],kinds:expected=run('DOMAINS.discovery.cats',ctx),ui:{tab:'overview'}};
let empty=ctx.discovery(c);assert.match(text(empty),/Awaiting catalog response/);assert.match(text(empty),/Hubble observes a galaxy/);run("M.exoplanets={data:parseMetric('exoplanets',raw),ok:true,at:Date.now()}",ctx);let v=ctx.discovery(c);assert.match(text(v),/Research overview/);assert.match(text(v),/Fixture A/);assert.equal(locate(v,n=>n.attrs.class==='disc-planet-point').length,1);c.ui.tab='data';assert.match(text(ctx.discovery(c)),/Evidence matrix/);c.ui.tab='observatories';assert.match(text(ctx.discovery(c)),/observation schedule/);c.ui.tab='cosmos';assert.match(text(ctx.discovery(c)),/Cosmic atlas/);
// Equal treatment across research fields and image quality guard.
c.ui.tab='overview';c.all.push({t:'Fusion milestone fixture',u:'https://example.org/fusion',desc:'',cats:['Energy / fusion'],priority:0,lab:'Institution',d:Date.now()-1000});
ctx.reportMedia=()=>[{kind:'image',url:'https://example.org/preview.jpg'}];v=ctx.discovery(c);
const fields=locate(v,n=>n.attrs.class==='disc-field');assert.equal(fields.length,c.kinds.length);
for(const name of c.kinds)assert(fields.some(n=>text(n).includes(name)),name);
const highlight=locate(v,n=>n.tag==='section'&&n.children[0]==='Research highlight')[0];assert.match(text(highlight),/Fusion milestone fixture/);
const tier=locate(v,n=>n.attrs['aria-label']==='Energy / fusion · Breakthrough watch · 1')[0];tier.attrs.onclick();assert.equal(ctx.selected.topic,'Energy / fusion');assert.equal(ctx.selected.priority,'0');
const photo=locate(highlight,n=>n.attrs.class==='disc-feature-photo')[0];assert.equal(photo.attrs.hidden,true);
let small={naturalWidth:160,naturalHeight:90,hidden:true,remove(){this.removed=true}};photo.attrs.onload({target:small});assert(small.removed);assert(small.hidden);
let full={naturalWidth:800,naturalHeight:600,hidden:true,remove(){this.removed=true}};photo.attrs.onload({target:full});assert.equal(full.hidden,false);assert(!full.removed);
let bad={remove(){this.removed=true}};photo.attrs.onerror({target:bad});assert(bad.removed);
console.log('PASS all disciplines on overview, non-space lead priority, priority drill-down, thumbnail rejection and image load/error handling');
// Assert parity expressions and independent overlay paths against mocked map/DOM.
const cart=read('cartography.js');run(cart+'\nthis.ageColors=ageColors;',ctx);assert.equal(ctx.ageColors().at(-1),'#ff716d');assert(cart.includes("id:'signal-labels'"));assert(cart.includes("class:'map-callout auto-media'"));assert(read('geo.js').includes("!m.getLayer('pulse')"));
console.log('PASS discovery taxonomy, evidence priority, theory distinction, provider parser, null coordinates, allowlist, four view constructions, map parity expressions');
