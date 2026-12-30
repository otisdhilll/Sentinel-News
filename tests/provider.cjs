const {run,assert}=require('./harness.cjs');
run(async(page,b,url)=>{
 const p=await page();await p.unroute('**/api/feed?*');
 const result=await p.evaluate(async()=>{
   const load=async u=>{const r=await fetch('/api/feed?url='+encodeURIComponent(u));if(!r.ok)throw Error('HTTP '+r.status);return r.text()};
   const rss=await load('https://feeds.bbci.co.uk/news/world/rss.xml');
   const kp=probe.parseMetric('kp',await load('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'));
   return {rssItems:new DOMParser().parseFromString(rss,'text/xml').querySelectorAll('item').length,latestKp:kp.at(-1)};
 });
 console.log('LIVE crawler',result);
 assert(result.rssItems&&result.latestKp.date);
});
