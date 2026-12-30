const {run,assert}=require('./harness.cjs');
const fs=require('node:fs');
run(async page=>{
  const p=await page({view:'saved',offline:true,instrument:false,init:()=>{
    if(localStorage.getItem('sentinel.news.v1'))return;
    localStorage.setItem('sentinel.news.v1',JSON.stringify({
      v:1,theme:'light',rail3:false,custom:'kept',
      saved:[{channel:'world',u:'https://example.org/story',t:'<b>Saved item</b>',s:'Fixture',d:Date.now()}],
      cw:{claims:[{t:'Fixture claim',s:'Unverified',n:'Note',d:'2025-01-01'}],log:[],ww:{seen:['a']}},
      aiwatch:{seen:['test'],notified:[]},domainSeen:{economic:['old']}
    }));
    localStorage.setItem('sentinel.news.cache.world','{"fixture":{"items":false}}');
    localStorage.setItem('sentinel.news.metrics.v2','null');
  }});
  await p.waitForSelector('.news-title');
  assert.equal(await p.innerText('.news-title'),'<b>Saved item</b>');
  assert.equal(await p.locator('.news-title b').count(),0);
  const read=()=>p.evaluate(()=>[1,2].map(n=>JSON.parse(localStorage.getItem('sentinel.news.v'+n))));
  const [old,current]=await read();
  assert.equal(old.v,1);assert.equal(current.v,2);
  for(const key of ['saved','theme','custom','rail3','domainSeen','aiwatch'])assert.deepEqual(current[key],old[key]);
  assert.deepEqual(current.cw.claims,old.cw.claims);
  assert.deepEqual(current.cw.ww.seen,['a']);
  await p.getByTitle('Remove from reading list').click();
  await p.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual((await read())[0],old);
  assert.deepEqual((await read())[1].saved,[]);
  assert.deepEqual(p.errors,[]);
  await p.close();
  for(const raw of ['{broken',JSON.stringify({v:3}),JSON.stringify({v:2,saved:{}})]){
    const q=await page({view:'set',instrument:false,offline:true});
    // Seed on navigation before startup. The old page may still be saving feed counters.
    await q.addInitScript(value=>localStorage.setItem('sentinel.news.v2',value),raw);
    await q.reload({waitUntil:'domcontentloaded'});
    await q.waitForSelector('#storage-alert');
    await q.locator('#views select').first().selectOption('light');
    const download=q.waitForEvent('download');
    await q.getByText('Export original data',{exact:true}).click();
    assert.equal(fs.readFileSync(await (await download).path(),'utf8'),raw);
    assert.equal(await q.evaluate(()=>localStorage.getItem('sentinel.news.v2')),raw);
    assert.deepEqual(q.errors,[]);
    await q.close();
  }
  const full=await page({view:'set',offline:true,instrument:false,init:()=>{
    const store=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='sentinel.news.v2')throw new DOMException('Full','QuotaExceededError');
      return store.call(this,k,v);
    };
  }});
  await full.locator('#views select').first().selectOption('light');
  assert.match(await full.innerText('#storage-alert'),/unavailable or full/);
  assert.deepEqual(full.errors,[]);
  console.log('PASS v1 snapshot, v2 reload, saved report, claims, escaped text, invalid caches, raw recovery, quota warning');
});
