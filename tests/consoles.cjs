const {run,assert}=require('./harness.cjs');
run(async page=>{
 const p=await page({view:'aiwatch'});
 const nav=label=>p.locator('#nav button[title="'+label+' Sentinel"]').click();
 const tab=id=>p.locator('#sc-'+id).click();
 const main=p.locator('.specialist');
 const names=['AI','Encryption','Cyber','Orbital','Discovery','Economic'];
 await p.waitForFunction(()=>probe.channels.every(([k,n,o])=>o.at&&!o.busy)&&Object.keys(probe.M).length===11);
 for(const name of names){
   await nav(name);
   assert((await main.innerText()).includes('No news feeds reachable'),name);
   await tab('data');await tab('sources');await tab('overview');
 }
 console.log('PASS six failure states, specialist data views and source indexes');
 await p.evaluate(()=>{
  const now=Date.now();
  for(const [k,n,o] of probe.channels.slice(1)){
    o.items=[0,1].map(idx=>({
      u:'https://example.org/'+k+idx,id:k+idx,t:idx?'Newest fixture report':'Priority fixture report',s:'Fixture publisher',d:now-(idx?1:5)*3600000,
      tier:'P',lab:idx?'Preprint':'Institution',priority:idx?3:1,cats:[{aiwatch:'Models',discovery:'Robotics',economic:'Rates / central banks'}[k]||'General'],
      reason:'Priority test fixture',release:!idx,capability:!!idx,desc:'UI test only'}));
    if(k==='crypto')o.items[0].t='Priority fixture report publishes migration guidance';
    o.n=2;o.s='ok';o.at=new Date();o.health={test:{ok:true,count:2}};
  }
  const put=(name,data)=>probe.M[name]={ok:true,at:now,data};
  put('kev',{date:new Date().toISOString(),total:120,rows:['Orion','Other'].map((product,i)=>({vendor:'Test',product,added:new Date().toISOString().slice(0,10),id:'CVE-2026-000'+i,due:'2027-02-01',ransomware:'Unknown',action:'Fixture guidance '+i}))});
  put('kp',[{date:'2026-01-01T00:00:00',v:2.3}]);
  put('launch',[{name:'Past',date:new Date(now-1000).toISOString()},{name:'Scheduled test',provider:'Fixture',precision:'Minute',date:new Date(now+3700000).toISOString()}]);
  for(const name of ['SP500','UNRATE'])put(name,[{date:'2026-01-01',v:4.2},{date:'2026-02-01',v:4.1}]);
  probe.render();
 });
 for(const name of names){
   await nav(name);await tab('feed');
   const titles=()=>p.locator('.sc-results .sc-title').allTextContents();
   assert.match((await titles())[0],/Priority/);
   await p.locator('#sc-order').selectOption('recent');
   assert.match((await titles())[0],/Newest/);
   await p.locator('#sc-search').pressSequentially('Newest');
   assert.equal((await titles()).length,1);
   await p.locator('.sc-results .news-bookmark').click();
   assert.equal(await p.locator('.sc-results .news-bookmark').getAttribute('aria-pressed'),'true');
   await p.getByRole('button',{name:'Mark seen',exact:true}).click();
   assert.equal(await p.locator('.sc-unseen').innerText(),'1 unseen');
   await p.getByRole('button',{name:'Reset',exact:true}).click();
   await p.locator('#sc-stage').selectOption('Preprint');
   assert.equal((await titles()).length,1);
   await p.getByRole('button',{name:'Mark all seen'}).click();
   assert.equal(await p.locator('.sc-unseen').innerText(),'0 unseen');
   await tab('overview');
   console.log('PASS',name,'priority, chronological sort, search, bookmarks, evidence, unseen counts');
 }
 await nav('AI');await p.locator('.sc-network g').first().press('Enter');
 assert.equal(await p.locator('#sc-topic').inputValue(),'Models');
 await p.evaluate(()=>{const now=Date.now();probe.modelArchiveIngest([
 {u:'https://example.org/model-fixture1',id:'model-fixture1',t:'Introducing GPT-9.9 TEST FIXTURE',s:'OpenAI',d:now-86400000,tier:'P',lab:'Lab / official',desc:'Now available via the API.'},
 {u:'https://example.org/model-fixture2',id:'model-fixture2',t:'Qwen 9.9 benchmark TEST FIXTURE',s:'Qwen',d:now-15*86400000,tier:'N',lab:'Media',desc:'Reported benchmark result.'}
 ]);});
 await tab('data');assert.equal(await p.locator('.mr-record').count(),2);
 await p.locator('#mr-days').selectOption('7');assert.equal(await p.locator('.mr-record').count(),1);
 await p.locator('#mr-days').selectOption('90');await p.locator('#mr-dev').selectOption('Alibaba Qwen');assert.equal(await p.locator('.mr-record').count(),1);
 await p.locator('#mr-dev').selectOption('');await p.locator('#mr-search').fill('GPT-9.9');assert.equal(await p.locator('.mr-record').count(),1);
 await nav('Encryption');
 await p.getByLabel('User-set threat posture').selectOption('elev');
 await tab('data');await p.getByPlaceholder('Claim to investigate').fill('Review test only');
 await p.getByPlaceholder('Evidence note / source URL').fill('https://example.org/evidence');
 await p.getByText('Add claim',{exact:true}).click();
 assert.equal(await p.locator('.crypt-claim select').inputValue(),'Unverified');
 assert.equal(await p.locator('.crypt-claim a').getAttribute('href'),'https://example.org/evidence');
 await p.locator('.crypt-claim select').selectOption('Pending');
 await tab('history');await p.getByPlaceholder('Development headline…').fill('Test entry');await p.getByText('Add entry',{exact:true}).click();
 await p.getByText('Remove',{exact:true}).click();await tab('data');
 assert.equal(await p.locator('.crypt-claim select').inputValue(),'Pending');
 await nav('Cyber');await p.locator('#sc-product').pressSequentially('Other');
 assert.match(await p.innerText('.sc-mitigation'),/Fixture guidance 1/);
 assert.equal(await p.locator('.sc-kev-row').count(),1);
 await nav('Orbital');const clock=await p.innerText('#sc-countdown');await p.waitForFunction(before=>document.querySelector('#sc-countdown').textContent!==before,clock,{timeout:3500});assert.notEqual(await p.innerText('#sc-countdown'),clock);
 assert(!/\bPast\b/.test(await p.innerText('.sc-manifest')));
 await nav('Discovery');await p.getByLabel('Robotics · Preprint · 1').click();
 assert.equal(await p.locator('.sc-results .sc-title').count(),1);
 await nav('Economic');await p.locator('.sc-tape button[title="US unemployment"]').click();
 assert((await p.innerText('.sc-charts')).includes('-0.1 pp'));
 const before=await p.innerText('.sc-ticker a');
 await p.getByLabel('Next headline').click();assert.notEqual(before,await p.innerText('.sc-ticker a'));
 await p.setViewportSize({width:920,height:630});
 for(const name of names){await nav(name);await tab('overview');assert(await p.evaluate(()=>document.querySelector('#main').scrollWidth<=document.querySelector('#main').clientWidth+1),name)}
 assert.deepEqual(p.errors,[]);console.log('PASS interactive instruments and compact layout');
});

