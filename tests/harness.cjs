const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const url='http://127.0.0.1:18767/';
async function run(fn,opts={}){
  const server=cp.spawn('python',['launcher.pyw','--preview','--serve-only','--test-server'],{cwd:opts.root||'source',windowsHide:true,stdio:'inherit',env:{...process.env,WINDY_API_KEY:'',YOUTUBE_API_KEY:''}});
  let b;
  try{
    for(let n=0;n<40;n++){
      try{assert.equal(await (await fetch(url+'health')).text(),'sentinel-news-intelligence-v3.0-alpha-14.1');break}catch{if(n===39)throw Error('Test server unavailable');await new Promise(r=>setTimeout(r,100))}
    }
    assert.equal(server.exitCode,null,'Preview port is already in use');
    b=await chromium.launch({channel:'msedge',headless:true,args:opts.args||[]});
    const page=async({view='world',real=false,offline=false,width=1366,height=768,context={},instrument=true,init}={})=>{
      const p=await b.newPage({viewport:{width,height},...context});
      p.setDefaultTimeout(12000);p.errors=[];
      p.on('pageerror',e=>{p.errors.push(e.message);console.error(e)});
      if(init)await p.addInitScript(init);
      await p.addInitScript(()=>{window.policyErrors=[];document.addEventListener('securitypolicyviolation',e=>policyErrors.push([e.effectiveDirective,e.blockedURI]))});
      p.on('console',msg=>{if(msg.type()==='warning'&&msg.text().startsWith('Map service'))console.warn(msg.text().slice(0,200))});
      await p.addInitScript(view=>window.top===window&&localStorage.setItem('sentinel.news.view',view),view);
      if(instrument)await p.route(url,async r=>{
        const res=await r.fetch();
        const original=opts.html||await res.text();
        const body=(opts.instrument?opts.instrument(original):original).replace('loaded=true;stat(\'Local news edition\')',"window.probe={get geo(){return geoController},WW,DS,M,locateReport,render,channels,parseMetric,modelArchiveIngest,modelRegistry,modelClassify};loaded=true;stat('Local news edition')");
        // Authorize only the changed test script. Keep all other policy checks active.
        const hash=s=>require('node:crypto').createHash('sha256').update(s.split('<script>').at(-1).split('</script>')[0]).digest('base64');
        await r.fulfill({response:res,body:body.replace(hash(original),hash(body))});
      });
      if(!real){
        await p.route('**/api/feed?*',r=>{
          const feed=new URL(r.request().url()).searchParams.get('url');
          if(feed!=='https://www.whitehouse.gov/feed/')return r.fulfill({status:503,body:'Test outage'});
          const item=(title,id)=>'<item><title>Test fixture · '+title+'</title><link>https://example.org/'+id+'</link><pubDate>'+new Date(Date.now()-id*3600000).toUTCString()+'</pubDate></item>';
          return r.fulfill({contentType:'text/xml',body:'<rss><channel>'+item('London peace talks',1)+item('Tokyo earthquake',7)+item('Paris and Rome peace talks',8)+'</channel></rss>'});
        });
        await p.route('**/api/article-media?*',r=>r.fulfill({json:{media:[]}}));
      }
      if(offline==='tiles')await p.route(/https:\/\/tiles\.openfreemap\.org\/.*\.pbf(\?.*)?$/,r=>r.fulfill({status:503,body:'Fixture error tile'}));
      else if(offline)await p.route('https://tiles.openfreemap.org/**',r=>r.abort());
      await p.goto(url,{waitUntil:'domcontentloaded'});return p;
    };
    await fn(page,b,url);
  }finally{await b?.close();server.kill()}
}
module.exports={run,assert,url};


