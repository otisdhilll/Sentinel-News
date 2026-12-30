// Specialist workspaces share the existing crawler, review state and media viewer.
const specialists=(()=>{
  const specs={
    aiwatch:['03','Model releases','Frontier systems'],
    crypto:['02','Claims tracker','Standards & migration'],
    cyber:['04','KEV catalog','Defensive review'],
    orbital:['05','Launch manifest','Mission control'],
    discovery:['06','Evidence','Frontier observatory'],
    economic:['07','Series data','Market intelligence / macro terminal']
  };
  const initial=()=>({order:'rank',q:'',topic:'',priority:'',stage:'',scope:'',limit:24});
  const states=Object.fromEntries(Object.keys(specs).map(k=>[k,{...initial(),tab:'overview',series:'SP500',length:60,offset:0,kev:'',focusId:null,modelDays:'90',modelDev:'',modelStatus:'',modelQuery:'',modelLimit:30}]));
  const div=(c,...nodes)=>h('div',{class:c},nodes);
  const span=(c,...nodes)=>h('span',{class:c},nodes);
  const note=(...nodes)=>h('p',{class:'sc-note'},nodes);
  const button=(label,fn,attr={})=>h('button',{type:'button',onclick:fn,...attr},label);
  const link=(url,label,cls='')=>safeURL(url)?h('a',{href:safeURL(url),target:'_blank',rel:'noopener noreferrer',class:cls},label):span(cls,label);
  const num=v=>v==null?'—':v.toLocaleString('en-US',{maximumFractionDigits:3});
  const utc=d=>Number.isFinite(+new Date(d))?new Date(d).toISOString().slice(0,16).replace('T',' ')+'Z':'Date unknown';
  const block=(title,info,...nodes)=>h('section',{class:'sc-block'},div('sc-caption',h('h2',{},title),info&&span('',info)),nodes);
  const flex=(...children)=>div('sc-flex',...children);
  const empty=msg=>div('sc-empty',msg);
  const noItems=c=>empty(c.o.busy?'Checking public feeds…':c.o.s==='err'?'Feeds unavailable. Check Sources for details.':'No retained reports match this view.');
  const topics=(list,topic)=>list.filter(i=>i.cats.includes(topic));
  const within=(list,hours)=>list.filter(i=>i.d<=Date.now()&&i.d>=Date.now()-hours*3600000);
  const datum=(title,value,unit='')=>div('sc-stat',span('',title),h('strong',{},value),unit&&h('small',{},unit));
  const chooser=(id,label,values,value,change)=>{
    const field=sel(values,value,change,id);
    field.setAttribute('aria-label',label);return field;
  };
  function go(c,tab){
    c.ui.tab=tab;
    $('#main').scrollTop=0;$('#views').scrollTop=0;render();
    document.getElementById('sc-'+tab)?.focus({preventScroll:true});
  }
  function filter(c,values){
    Object.assign(c.ui,initial(),values);
    go(c,'feed');
  }
  function context(k){
    const ai=k==='aiwatch',crypto=k==='crypto',o=ai?AX:crypto?CX:DS[k];
    const all=(ai?sentinelData():crypto?cryptoData():o.items).filter(i=>safeURL(i.u));
    const seen=ai?(aiSave().seen??=[]):crypto?(cw().seen??=[]):domainSeen(k);
    const levels=ai?SENT_LEVELS:crypto?CRYPTO_LEVELS:domainLevels(k);
    const kinds=ai?SENT_CATEGORIES:crypto?['PQC / Migration','Guidance','Claims','Research','Key voices','Breaks / Analysis']:DOMAINS[k].cats;
    return {k,ai,crypto,o,all,seen,levels,kinds,ui:states[k],spec:specs[k]};
  }
  function mark(c,items){
    const ids=new Set([...c.seen,...items.map(i=>i.id)]);
    c.seen.splice(0,c.seen.length,...[...ids].slice(-1000));
    c.o.n=c.all.filter(i=>!c.seen.includes(i.id)).length;
    save();render();
  }
  const publication=i=>i.lab==='Preprint'||i.lab==='Preprints'||/arxiv|eprint/i.test(i.s)?'Preprint':
    i.lab==='Institution'?'Institutional claim':i.lab==='Journal / reporting'?'Journal coverage':
    i.lab==='Official'?'Official':i.tier==='S'?'Social claim':i.lab==='Index'?'Indexed report':
    i.tier==='P'||i.tier==='O'?'Primary source':'Reporting';
  const release=i=>i.release===true;
  const capability=i=>i.capability===true;
  const replication=i=>/\b(?:replicat(?:ion|ed|es)|reproducibility|independently reproduced)\b/i.test(i.t);
  const scopeTests={releases:release,claims:capability,replication,unseen:null};
  const scopeNames={releases:'Release mentions',claims:'Capability claims',replication:'Replication mentions',unseen:'Unseen only'};
  function story(c,i,style=''){
    if(!i)return noItems(c);
    const seen=c.seen.includes(i.id),full=style!=='compact';
    const description=i.desc&&!i.desc.startsWith(i.t)?i.desc:'';
    return h('article',{class:'sc-story '+style},
      div('sc-meta',span('sc-rank r'+i.priority,c.levels[i.priority]),span('',publication(i)),i.cached&&span('sc-cached','Cached'),!seen&&span('sc-new','New'),
        h('time',{dateTime:new Date(i.d).toISOString()},(i.indexed?'Indexed ':'')+utc(i.d))),
      link(i.u,i.t,'sc-title'),
      full&&description&&h('p',{class:'sc-desc'},description.slice(0,280)+(description.length>280?'…':'')),
      full&&note(i.reason),
      div('sc-author',span('',i.s),full&&span('sc-topics',i.cats.join(' / ')),div('sc-actions',
        reportMedia(i).length?button('Media',()=>mediaModal(i)):null,
        bookmark(i,c.k),button(seen?'Seen':'Mark seen',()=>mark(c,[i]),{disabled:seen,'aria-label':seen?'Seen':'Mark seen'}))));
  }
  function selection(c){
    const u=c.ui,q=u.q.trim().toLowerCase();
    const list=c.all.filter(i=>(!q||[i.t,i.s,i.desc,...i.cats].join(' ').toLowerCase().includes(q))&&
      (!u.topic||i.cats.includes(u.topic))&&(!u.priority||(u.priority==='major+'?i.priority<=1:String(i.priority)===u.priority))&&
      (!u.stage||publication(i)===u.stage)&&(!u.scope||(u.scope==='unseen'?!c.seen.includes(i.id):scopeTests[u.scope](i))));
    return list.sort((a,b)=>u.order==='recent'?b.d-a.d:a.priority-b.priority||b.d-a.d);
  }
  function feed(c){
    const u=c.ui,list=selection(c);
    const update=(k,v)=>{u[k]=v;u.limit=24;render()};
    const choices=(id,label,opts)=>chooser('sc-'+id,label,[['',label],...opts],u[id],v=>update(id,v));
    const scopes=['unseen',...(c.ai?['releases','claims']:c.k==='discovery'?['replication']:[])];
    return div('sc-report-feed',
      div('sc-filters',h('input',{id:'sc-search',value:u.q,type:'search',placeholder:'Find headline, topic or publisher','aria-label':'Search specialist feed',oninput:e=>update('q',e.target.value)}),
      chooser('sc-order','Sort reports',[['rank','Priority first'],['recent','Newest first']],u.order,v=>update('order',v)),
      choices('topic','All topics',[...c.kinds,'General']),choices('priority','All priorities',[...(c.k==='discovery'?[['major+','Breakthrough / major']]:[]),...c.levels.map((s,p)=>[String(p),s])]),
      choices('stage','All source types',[...new Set([...c.all.map(publication),u.stage].filter(Boolean))].sort()),
      choices('scope','All reports',scopes.map(v=>[v,scopeNames[v]])),button('Reset',()=>filter(c,{})),span('sc-count',list.length+' reports')),
      list.length?div('sc-results',list.slice(0,u.limit).map(i=>story(c,i))):noItems(c),
      list.length>u.limit&&button('Show more',()=>{u.limit+=24;render()}));
  }
  function sources(c){
    const index=c.ai?aiSourcePanel():c.crypto?sourcePanel('crypto'):domainSources(c.k);
    if(index.tagName==='DETAILS')index.open=true;
    const ids=c.k==='economic'?Object.keys(units):c.k==='orbital'?['kp','launch','launchLunar','launchPast']:c.k==='cyber'?['kev']:c.k==='discovery'?['exoplanets']:[];
    return div('sc-sources',ids.length>0&&block('Structured data','Separate refresh schedule',ids.map(id=>flex(metricMeta(id),span('',collectionLabel(id)+' cadence')))),
      index,c.ai&&modelSourceHealth(),c.ai&&block('Official references','Manual links',flex(AI_X.map(([n,x])=>link('https://x.com/'+x,n)))));
  }
  function bars(values,label,top){
    const peak=top||Math.max(1,...values.map(v=>v.n));
    return div('sc-bars',values.map(v=>div('sc-bin',h('i',{style:'height:'+100*v.n/peak+'%',title:v.title}))),
      h('span',{class:'sc-sr'},label+' '+values.map(v=>v.title).join(', ')));
  }
  function hourly(c){
    const end=Date.now(),hour=3600000,items=within(c.all,24);
    const values=Array.from({length:24},(_,j)=>{
      const t=end-(24-j)*hour,n=items.filter(i=>i.d>=t&&i.d<t+hour).length;
      return {n,title:utc(t)+' · '+n+' reports'};
    });
    return div('sc-hourly',div('sc-meta',span('',items.length+' published / indexed in 24h'),span('','Peak '+Math.max(...values.map(v=>v.n))+' / hour')),
      bars(values,'Publication activity'),div('sc-scale',span('','−24h'),span('','−12h'),span('','Now')));
  }
  function wire(c,title,list=c.all,limit=5){
    return block(title,button('Full feed ↗',()=>go(c,'feed')),list.length?list.slice(0,limit).map(i=>story(c,i,'compact')):noItems(c));
  }
  function graph(c){
    const list=within(c.all,24),labels=SENT_CATEGORIES,amounts=labels.map(t=>topics(list,t).length),max=Math.max(1,...amounts);
    const svg=se('svg',{viewBox:'0 0 480 294',class:'sc-network',role:'group','aria-label':'AI topics in the last 24 hours. Select a topic to filter the retained feed.'});
    const points=labels.map((_,i)=>{const a=2*Math.PI*i/labels.length-Math.PI/2;return [240+137*Math.cos(a),146+103*Math.sin(a)]});
    for(const scale of [.4,.7,1])svg.append(se('polygon',{points:points.map(([x,y])=>[240+(x-240)*scale,146+(y-146)*scale].join(',')).join(' '),fill:'none',stroke:'#324765','stroke-dasharray':scale===1?'0':'3 5'}));
    points.forEach(([x,y],i)=>{
      points.slice(0,i).forEach(([x2,y2],j)=>{
        const count=topics(topics(list,labels[i]),labels[j]).length;
        if(!count)return;
        const path=se('path',{d:'M'+x+','+y+' Q240,146 '+x2+','+y2,fill:'none',stroke:'#698cff','stroke-width':Math.min(8,1+Math.sqrt(count)),opacity:.64});
        path.append(se('title',{},labels[i]+' + '+labels[j]+' · '+count));svg.append(path);
      });
    });
    const n=within(list,1).length;
    svg.append(se('circle',{cx:240,cy:146,r:43,fill:'#0c1831',stroke:'#5672b0'}),se('text',{x:240,y:150,class:'sc-graph-n'},String(n)),se('text',{x:240,y:169},'PAST HOUR'));
    points.forEach(([x,y],i)=>{
      const qty=amounts[i],r=7+Math.sqrt(qty/max)*12,tx=x+(i===0?0:x>240?39:-39),ty=y+(i===0?-28:y>200?31:-16);
      const g=se('g',{tabindex:0,role:'button','aria-label':labels[i]+' · '+qty+' reports'});
      const open=()=>filter(c,{topic:labels[i]});
      g.onclick=open;g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();open()}};
      g.append(se('circle',{cx:x,cy:y,r,fill:qty?'#183762':'#101c30',stroke:qty?'#7bebff':'#637696','stroke-width':1.6}),
        se('text',{x,y:y+4},String(qty)),se('text',{x:tx,y:ty,class:'sc-graph-name'},labels[i].toUpperCase()));
      svg.append(g);
    });
    return block('Topic connections','Past 24h',svg,note('Lines connect topics in the same reports. Select a topic to explore all seven days.'),hourly(c));
  }
  function modelSourceHealth(){
    const ok=MODEL_SOURCES.filter(f=>modelHealth[f.n]?.ok).length;
    return block('Model source diagnostics',ok+' / '+MODEL_SOURCES.length+' reachable',
      note(modelBusy?'Checking dedicated model sources…':modelLast?'Last checked '+utc(modelLast)+' · '+collectionLabel('models')+' cadence':'Dedicated sources awaiting first check.'),
      note('Index results depend on publisher coverage; a successful request with zero matches is not evidence that no models were released.'),
      h('details',{class:'mr-diagnostics'},h('summary',{},'Inspect '+MODEL_SOURCES.length+' dedicated sources'),
        MODEL_SOURCES.map(f=>{const x=modelHealth[f.n];return div('mr-health-row',link(f.u,f.n),span('mr-health '+(x?.ok?'ok':x?'fail':''),x?.ok?x.count+' matches':x?'Unavailable: '+x.error:'Not checked'))})));
  }
  function modelCard(i,c){
    const source=i.modelHub?'MODEL HUB METADATA':i.tier==='P'&&i.lab==='Lab / official'?'DEVELOPER FEED':i.tier==='S'?'SOCIAL CLAIM':i.lab==='Preprints'?'PREPRINT':'REPORTED / INDEXED';
    const color=i.status==='Reported available'?'available':i.status==='Unconfirmed mention'?'uncertain':i.status==='Preview / limited access'?'preview':'neutral';
    return h('article',{class:'mr-record '+color},
      div('mr-record-top',span('mr-status '+color,i.status),span('mr-evidence',source)),
      h('h3',{},link(i.u,i.model==='Model not named'?'Model name not specified':i.model,'mr-name')),div('mr-dev',i.developer),
      link(i.u,i.t,'mr-headline'),i.desc&&h('p',{class:'mr-summary'},i.desc.slice(0,270)),
      div('mr-record-foot',span('',(i.modelHub?'Repo created: ':i.indexed?'Indexed: ':'Published: ')+utc(i.d)),bookmark(i,c.k)));
  }
  function modelReleaseView(c){
    const u=c.ui,all=modelRegistry(),windowed=all.filter(i=>i.d>=Date.now()-Number(u.modelDays)*864e5),q=u.modelQuery.trim().toLowerCase();
    const rows=windowed.filter(i=>(!u.modelDev||i.developer===u.modelDev)&&(!u.modelStatus||i.status===u.modelStatus)&&(!q||[i.model,i.t,i.s,i.developer,i.desc].join(' ').toLowerCase().includes(q)));
    const releases=windowed.filter(i=>i.release&&!i.modelHub),hubs=windowed.filter(i=>i.modelHub),claims=windowed.filter(i=>i.capability);
    const update=(k,v)=>{u[k]=v;u.modelLimit=30;render()};
    const known=[...new Set([...MODEL_FAMILIES.map(x=>x[0]),...all.map(i=>i.developer)])].sort();
    return div('mr-registry',div('mr-hero',div('mr-title',span('mr-eyebrow','AI SENTINEL / MODEL INTELLIGENCE'),h('h2',{},'Frontier model registry'),note('Dated release reports, capability claims and model-card records. Evidence-first, not a definitive catalog of every model.')),
      div('mr-refresh',button(modelBusy?'Checking…':'↻ Refresh model sources',()=>modelReleaseSync(true),{disabled:modelBusy}),span('',modelLast?'Last check '+utc(modelLast):'Awaiting first check'))),
      div('mr-metrics',datum('Release reports',num(releases.length),u.modelDays+' day window'),datum('Capability claims',num(claims.length),'May overlap release reports'),datum('Model repositories',num(hubs.length),'Creation dates, not launch dates'),datum('Sources reachable',MODEL_SOURCES.filter(f=>modelHealth[f.n]?.ok).length+' / '+MODEL_SOURCES.length,'Dedicated source checks')),
      div('mr-filterbar',chooser('mr-days','History window',[['7','7 days'],['30','30 days'],['90','90 days']],u.modelDays,v=>update('modelDays',v)),
        chooser('mr-dev','Developer',[['','All developers'],...known],u.modelDev,v=>update('modelDev',v)),
        chooser('mr-status','Release status',[['','All evidence / statuses'],...['Reported available','Announcement / mention','Preview / limited access','Unconfirmed mention','Capability claim','Public model repository']],u.modelStatus,v=>update('modelStatus',v)),
        h('input',{id:'mr-search',type:'search',placeholder:'Search models, headlines or sources',value:u.modelQuery,'aria-label':'Search model registry',oninput:e=>update('modelQuery',e.target.value)}),span('mr-count',rows.length+' records')),
      modelSaveFailed&&div('sc-warning','Registry storage is full or unavailable. History may not persist after closing.'),
      rows.length?div('mr-records',rows.slice(0,u.modelLimit).map(i=>modelCard(i,c))):empty(modelBusy?'Collecting model releases and public model-card records…':!modelLast?'No retained records yet. Refresh model sources to begin.':!MODEL_SOURCES.some(f=>modelHealth[f.n]?.ok)?'Dedicated sources unavailable. See diagnostics below; no release conclusion can be drawn.':'No records match these filters. Try 90 days, all developers and all statuses.'),
      rows.length>u.modelLimit&&button('Show more records',()=>{u.modelLimit+=30;render()}),
      modelSourceHealth(),note('Registry retains collected evidence for up to 90 days (maximum 1,200 records). Initial history depends on what providers return. Multiple reports may describe the same model. Availability and capability claims require review of original evidence.'));
  }
  function frontierNetwork(c){
    const items=within(c.all,24),sources=[['DIRECT',i=>['P','O'].includes(i.tier)&&i.lab!=='Preprints'],['PREPRINTS',i=>i.lab==='Preprints'],['REPORTING',i=>!['P','O','S'].includes(i.tier)],['SOCIAL',i=>i.tier==='S']],topicsList=[...SENT_CATEGORIES,'General'],levels=c.levels;
    const svg=se('svg',{viewBox:'0 0 880 400',class:'frontier-network',role:'group','aria-label':'Report flow from source types to topics and reading priority, last 24 hours'});
    const cols=[sources.map(([name,test])=>({name,items:items.filter(test)})),topicsList.map(name=>({name,items:topics(items,name),topic:name})),levels.map((name,p)=>({name,items:items.filter(i=>i.priority===p),priority:p}))];
    const x=[124,440,756],pos=cols.map((a,j)=>a.map((n,i)=>[x[j],48+304*(i+.5)/a.length]));
    for(let j=0;j<3;j++){svg.append(se('text',{x:x[j],y:25,class:'fn-column'},['SOURCE INTAKE','INTELLIGENCE TOPICS','REVIEW PRIORITY'][j]));}
    for(let j=0;j<2;j++)cols[j].forEach((a,i)=>{const ids=new Set(a.items.map(v=>v.id));cols[j+1].forEach((b,k)=>{const linked=b.items.filter(v=>ids.has(v.id)),count=linked.length;if(!count)return;const [ax,ay]=pos[j][i],[bx,by]=pos[j+1][k],d=`M${ax+87},${ay} C${ax+180},${ay} ${bx-180},${by} ${bx-87},${by}`;
      const path=se('path',{d,fill:'none',class:'fn-link',stroke:j===1?SENT_COLORS[k]:'#79bfff','stroke-width':Math.min(7,.8+Math.sqrt(count)),opacity:.45});path.append(se('title',{},a.name+' → '+b.name+' · '+count+' reports'));svg.append(path);
      if(linked.some(v=>Date.now()-v.d<3600000))svg.append(se('path',{d,fill:'none',stroke:j===1?SENT_COLORS[k]:'#b9f6ff','stroke-width':1.5,class:'fn-flow','aria-hidden':'true'}));
    })});
    cols.forEach((col,j)=>col.forEach((n,i)=>{const [xx,yy]=pos[j][i],click=j===1?()=>filter(c,{topic:n.topic}):j===2?()=>filter(c,{priority:String(n.priority)}):null;
      const attrs={class:'fn-node '+(n.items.length?'active':''),...(click?{tabindex:0,role:'button','aria-label':n.name+' '+n.items.length+' reports'}:{})},g=se('g',attrs),accent=j===2?SENT_COLORS[i]:'#77dfff';
      g.append(se('rect',{x:xx-87,y:yy-14,width:174,height:28,rx:4,fill:'#0a1830',stroke:n.items.length?accent:'#314861','stroke-opacity':n.items.length?.8:.5}),se('circle',{cx:xx-76,cy:yy,r:3,fill:n.items.length?accent:'#455c76'}),se('text',{x:xx-66,y:yy+4,class:'fn-name'},n.name),se('text',{x:xx+77,y:yy+4,class:'fn-count',fill:accent},String(n.items.length)));if(click){g.onclick=click;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}}}svg.append(g);
    }));
    svg.append(se('text',{x:440,y:383,class:'fn-column'},'CO-OCCURRENCE / '+items.length+' REPORTS · LAST 24H'));
    return div('frontier-graph',svg,note('Connections count reports shared between layers. Animated paths contain a report published or indexed in the past hour. Topic counts may overlap; this is an information-flow diagram, not a model’s internal neural network.'));
  }
  function productCard(c,i){return div('frontier-product',div('frontier-product-meta',span('fp-status',i.product.status),span('',i.product.evidence)),story(c,i,'compact'),note(i.product.reason))}
  function artificial(c){
    if(c.ui.tab==='data')return modelReleaseView(c);
    const archive=modelRegistry(),products=c.all.filter(i=>i.product),focus=c.all.find(i=>i.priority<=1)||c.all[0],last24=within(c.all,24),hour=within(c.all,1),latest=archive.find(i=>i.release&&!i.modelHub&&!i.uncertain)||archive.find(i=>i.modelHub),ok=Object.values(c.o.health||{}).filter(v=>v.ok).length;
    if(c.ui.tab==='products')return div('frontier-products-page',div('frontier-banner',span('frontier-eyebrow','FRONTIER / PRODUCTS & VENTURES'),h('h2',{},'Technology entering the real world'),note('Significant new products, hardware, robotics and frontier services. No general corporate-news feed. Early signals are not proof of release.')),products.length?div('sc-results',products.map(i=>productCard(c,i))):noItems(c));
    return div('frontier-console',div('frontier-banner',div('',span('frontier-eyebrow','FRONTIER INTELLIGENCE / SIGNAL PROCESSING'),h('h2',{},'AI Intelligence Core'),note('Models · research · capabilities · real-world deployment')),div('frontier-status',span('',c.o.busy?'COLLECTING SOURCES':c.o.at?'LAST CHECK '+utc(c.o.at):'AWAITING COLLECTION'),span('',ok+' / '+AIFEEDS.length+' feeds reachable'))),
      div('frontier-kpis',datum('Reports / 24h',num(last24.length),'Published / indexed'),datum('Incoming / 1h',num(hour.length),'Report timestamps'),datum('Major + breakthrough',num(last24.filter(i=>i.priority<=1).length),'Review priority / 24h'),datum('Model evidence',num(archive.length),'Retained / 90d'),datum('Product signals',num(products.length),'Retained / 7d')),
      div('frontier-top',block('Neural signal architecture','Source → Topic → Priority',frontierNetwork(c)),div('frontier-stack',block('Priority transmission',focus?c.levels[focus.priority]:'No reports',story(c,focus,'lead')),block('Model release monitor',button('Open registry ↗',()=>go(c,'data')),latest?modelCard(latest,c):empty(modelBusy?'Checking dedicated model sources…':'No retained model records yet.')))),
      div('frontier-bottom',block('Signal frequency','24-hour publication activity',hourly(c),div('frontier-priorities',c.levels.map((n,p)=>button([span('sc-rank r'+p,n),h('b',{},String(last24.filter(i=>i.priority===p).length))],()=>filter(c,{priority:String(p)}))))),block('Products & ventures',button('All product signals ↗',()=>go(c,'products')),products.length?products.slice(0,3).map(i=>productCard(c,i)):empty('No matching product developments retained.')),wire(c,'Frontier intelligence wire',c.all.filter(i=>i!==focus),5)));
  }

  function encryption(c){
    if(c.ui.tab==='data'){
      const tracker=claims8();
      tracker.querySelectorAll('.crypt-claim').forEach((row,index)=>{
        const r=cw().claims[index],url=safeURL((r.n||'').trim());
        if(url)row.firstChild.append(link(url,'Open evidence ↗'));
        row.querySelector('select').setAttribute('aria-label','Review status for '+r.t);
      });
      return div('sc-terminal',tracker);
    }
    if(c.ui.tab==='history')return div('sc-terminal',cryptoLog8());
    const saved=cw().claims,posture=cryptoThreatPanel();
    posture.querySelector('select').setAttribute('aria-label','User-set threat posture');
    const migration=c.all.filter(i=>i.cats.includes('PQC / Migration')||i.cats.includes('Guidance'));
    return div('sc-terminal',
      div('sc-console-line',span('','REVIEW LOG'),span('',saved.length+' saved claims'),span('',migration.length+' guidance or migration reports'),span('','Manual status only')),
      div('sc-crypto-grid',
        div('sc-stack',posture,
          block('Claims register',button('Open tracker ↗',()=>go(c,'data')),
            div('sc-register',CST.map(status=>div('',span('',status),h('b',{},saved.filter(item=>item.s===status).length)))),
            saved.length?saved.slice(0,4).map(r=>div('sc-ledger',span('',r.d),h('b',{},r.t),span('',r.s))):note('No claims saved. Record an assertion and its evidence in Claims tracker.'),
            note('You assign each status. A published claim alone does not establish a compromise.')),
          block('Review queue','7 days',c.levels.map((label,n)=>button([label,h('b',{},c.all.filter(i=>i.priority===n).length)],()=>filter(c,{priority:String(n)}),{class:'sc-line'})))),
        wire(c,'Standards & migration',migration,5),
        div('sc-stack',block('Priority report','Review required',story(c,c.all[0])),cryptoPeoplePanel())));
  }
  const kevLink='https://www.cisa.gov/known-exploited-vulnerabilities-catalog';
  function pending(k){
    return empty(mBusy.has(k)?'Retrieving '+METRICS[k][0]+'…':M[k]?.ok?'No observations in this window.':M[k]?.error?'Source unavailable. '+M[k].error:'No observations retrieved.');
  }
  function cyber(c){
    const u=c.ui,full=u.tab==='data',d=M.kev?.data,rows=d?.rows||[];
    const matches=rows.filter(r=>[r.vendor,r.product,r.id].join(' ').toLowerCase().includes(u.kev.trim().toLowerCase()));
    const selected=matches.find(r=>r.id===u.focusId)||matches[0];
    const days=Array.from({length:30},(_,j)=>new Date(Date.now()-(29-j)*864e5).toISOString().slice(0,10));
    const series=days.map(date=>{const n=rows.filter(r=>r.added===date).length;return {n,title:date+' · '+n+' added'}});
    const recent=series.reduce((n,v)=>n+v.n,0);
    const list=full?matches:matches.slice(0,7);
    const current=selected?div('sc-mitigation',div('sc-meta',span('sc-new',selected.id),span('','Added '+selected.added)),
      h('h3',{},selected.vendor+' / '+selected.product),
      div('sc-split',datum('CISA due',selected.due||'—'),datum('Ransomware use',selected.ransomware)),
      h('h4',{},'Required action'),h('p',{},selected.action||'Review the catalog for product-specific guidance.'),
      flex(link(kevLink+'?search_api_fulltext='+encodeURIComponent(selected.id),'CISA mitigation ↗'),link('https://nvd.nist.gov/vuln/detail/'+selected.id,'NVD references ↗')),
      note('Due dates apply to US federal remediation. Catalog entries do not establish exposure on your device.')):empty('No entry selected.');
    const catalog=block('Known exploited vulnerabilities',full?'Latest 100':button('Browse catalog ↗',()=>go(c,'data')),
      div('sc-kev-tools',h('input',{id:'sc-product',type:'search',value:u.kev,placeholder:'CVE, vendor or product','aria-label':'Filter catalog',oninput:e=>{u.kev=e.target.value;u.focusId=null;render()}}),span('',list.length+' of '+matches.length+' matches')),
      div('sc-kev-head',span('','Identifier'),span('','Affected product'),span('','Added')),
      !d?pending('kev'):list.length?list.map(r=>button([span('',r.id),span('',r.vendor+' / '+r.product),span('',r.added||'—')],()=>{u.focusId=r.id;render()},{class:'sc-kev-row','aria-pressed':String(selected===r)})):empty('No matching entries.'));
    return div('sc-cyber',
      div('sc-alert-band',datum('CISA KEV',num(d?.total),'catalog entries'),datum('Last 30 UTC dates',d?num(recent):'—','in latest '+rows.length),
        datum('Urgent review',c.all.filter(i=>i.priority===0).length,'retained headlines'),
        div('sc-activity',bars(series,'Recent catalog additions'),div('sc-scale',span('',days[0]),span('','Daily additions · latest '+rows.length),span('',days.at(-1))))),
      flex(metricMeta('kev'),d?.date&&span('sc-count','Published '+utc(d.date)),link(kevLink,'Full catalog ↗')),
      div('sc-pair kev-body',catalog,div('sc-sticky',block('Remediation brief','CISA',current))),
      !full&&wire(c,'Security reports',c.all,5));
  }
  function countdown(){
    const out=$('#sc-countdown');
    if(!out||V!=='orbital'||document.hidden)return;
    const left=Number(out.dataset.time)-Date.now();
    if(left<=0){out.textContent='Target time reached';return}
    const sec=Math.floor(left/1000),pair=n=>String(n).padStart(2,'0');
    out.textContent='T− '+(sec>=86400?Math.floor(sec/86400)+'d ':'')+pair(Math.floor(sec/3600)%24)+':'+pair(Math.floor(sec/60)%60)+':'+pair(sec%60);
  }
  const timer=setInterval(countdown,1000);
  window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer)});
  function orbital(c){
    const u=c.ui,full=u.tab==='data',now=Date.now();
    const unique=new Map();for(const r of [...(M.launchLunar?.data||[]),...(M.launch?.data||[])])if(Date.parse(r.date)>now)unique.set(r.id||r.name+'|'+r.date,{...r,...orbitalRank(r)});
    const launches=[...unique.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)),ranked=[...launches].sort((a,b)=>a.priority-b.priority||Date.parse(a.date)-Date.parse(b.date));
    const past=(M.launchPast?.data||[]).map(r=>({...r,...orbitalRank(r)}));
    const first=launches[0],selected=launches.find(r=>(r.id||r.name)===u.orbFocus)||ranked[0],kp=M.kp?.data||[],last=kp.at(-1);
    const dateText=r=>/day|month|quarter|year/i.test(r.precision)?r.date.slice(0,10):utc(r.date);
    const tier=r=>span('orb-tier p'+r.priority,ORBIT_TIERS[r.priority]);
    const refs=div('orb-ref',ORBIT_LINKS.map(([n,url,d])=>link(url,n+' ↗')));
    const status=r=>span('orb-state',r.status||'Status unknown');
    const select=r=>{u.orbFocus=r.id||r.name;go(c,'overview')};
    const list=(rows,limit=40)=>div('orb-list',rows.length?rows.slice(0,limit).map(r=>h('button',{class:'orb-row',onclick:()=>select(r)},div('orb-rank p'+r.priority,String(r.priority+1).padStart(2,'0')),div('orb-rowtext',h('b',{},r.name),note([r.provider,r.tags.join(' / '),r.precision].filter(Boolean).join(' · '))),div('orb-rowdate',span('',dateText(r)),tier(r)))):note('No matching missions in available provider data.'));
    const focus=block('Mission focus',selected?tier(selected):'Awaiting schedule',selected?div('orb-focus',selected.image&&h('img',{class:'orb-mission-img',src:selected.image,alt:'Provider mission illustration',loading:'lazy',onerror:e=>e.target.remove()}),div('orb-focus-content',span('orb-overline','STRATEGIC MISSION / '+selected.tags.join(' · ')),h('h2',{},selected.name),flex(status(selected),span('','NET '+dateText(selected))),note(selected.why),div('orb-facts',datum('Operator',selected.provider||'Unknown','Launch provider'),datum('Destination',selected.orbit||selected.body||'Not supplied','Provider orbit field'),datum('Date precision',selected.precision||'Unknown','Schedule reference')),selected.description&&h('p',{class:'orb-description'},selected.description),selected.image&&note('Provider mission image · '+(selected.credit||'credit via Launch Library 2')+' · not current footage'),flex(selected.source&&link(selected.source,'Mission source ↗'),...(selected.videos||[]).map(v=>{const id=orbitalYouTubeId(v.url);return id?button(v.title+' ▶',()=>orbitalWatch(id,v.title,'Mission provider')):link(v.url,v.title+' ↗')})))):pending('launch'),metricMeta('launch'),metricMeta('launchLunar'));
    const hero=block('Next scheduled launch',first?.status,first?div('orb-clock',span('orb-overline','NEXT EVENT / UTC'),h('h3',{},first.name),h('div',{id:'sc-countdown','data-time':Date.parse(first.date)},'Time pending'),note('NET '+dateText(first)+' · '+(first.precision||'Precision unknown')),note('Countdown to published target, not live flight telemetry.')):pending('launch'),metricMeta('launch'));
    const weather=block('Space weather','NOAA / observed Kp',last?div('orb-weather',flex(h('strong',{},last.v.toFixed(2)),span('','/ 9'),span('sc-count',last.v>=5?'Storm threshold reached':'Below storm threshold')),bars(kp.map(r=>({n:r.v,title:r.date+' UTC · '+r.v})),'NOAA Kp',9),note(last.date+' UTC · observations, not forecast')):pending('kp'),metricMeta('kp'));
    const theater=block('Launch theater','PUBLIC VIDEO / SELECT TO PLAY',div('orb-video-grid',ORBIT_VIDEO.map(v=>h('button',{class:'orb-video-card',onclick:()=>orbitalWatch(v.id,v.name,v.provider)},h('img',{src:'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg',alt:'',loading:'lazy',onerror:e=>e.target.remove()}),div('orb-video-shade'),span('orb-play','▶'),div('orb-video-caption',h('b',{},v.name),note(v.provider),span('',v.type))))),note('Thumbnails are previews, not live images. Playback status is not independently verified.'),refs);
    const explore=block('Solar system explorer','NASA / JPL',div('orb-solar',orbSvg('svg',{viewBox:'0 0 520 240',role:'img','aria-label':'Schematic solar system, not current planet positions'},orbSvg('defs',{},orbSvg('radialGradient',{id:'orb-sun'},orbSvg('stop',{offset:'0%', 'stop-color':'#fff7b7'}),orbSvg('stop',{offset:'100%','stop-color':'#c97a27'}))),...[45,78,119,164,215].map(r=>orbSvg('ellipse',{cx:260,cy:120,rx:r,ry:r*.43,fill:'none',stroke:'#557e9e','stroke-width':.8,'stroke-dasharray':'2 5'})),orbSvg('circle',{cx:260,cy:120,r:18,fill:'url(#orb-sun)'}),...[[295,107,4,'Mercury'],[209,145,7,'Venus'],[367,144,9,'Earth'],[123,89,6,'Mars'],[446,166,13,'Outer planets']].flatMap(([x,y,r,n])=>[orbSvg('circle',{cx:x,cy:y,r,fill:n==='Earth'?'#6dcaff':'#9ab2c5'}),orbSvg('text',{x:x+12,y:y-9,fill:'#a8c8df','font-size':10},n)])),div('orb-solar-label',span('orb-overline','SCHEMATIC / NOT EPHEMERIS'),button('Explore NASA Eyes ↗',orbitalEyes),note('Interactive NASA visualization opens on demand.'))));
    const topics=['All','Lunar','Deep space','Human spaceflight','Experimental / reuse','Orbital infrastructure','Science','Other missions'];
    const missionFilter=h('select',{value:u.orbTopic||'All','aria-label':'Mission category',onchange:e=>{u.orbTopic=e.target.value;render()}},topics.map(t=>h('option',{value:t},t)));
    const filtered=ranked.filter(r=>!u.orbTopic||u.orbTopic==='All'||r.tags.includes(u.orbTopic));
    const board=block('Strategic mission board',filtered.length+' scheduled matches',div('orb-register',ORBIT_TIERS.map((t,p)=>button(t+' · '+launches.filter(r=>r.priority===p).length,()=>{u.orbTier=String(p);go(c,'data')},{class:'orb-tier p'+p}))),missionFilter,list(filtered,full?60:6),note('Rank reflects mission objectives, not likelihood of success. Lunar supplement is limited to provider coverage.'));
    const milestones=block('Recent launch records','Provider outcomes',past.length?div('orb-past',past.sort((a,b)=>a.priority-b.priority||Date.parse(b.date)-Date.parse(a.date)).slice(0,8).map(r=>div('orb-past-row',tier(r),h('b',{},r.name),status(r),note(dateText(r)+' · '+r.provider),r.source&&link(r.source,'Mission record ↗')))):pending('launchPast'),metricMeta('launchPast'),note('Launch success does not establish booster or upper-stage recovery. Consult mission reports.'));
    const strategy=block('Strategic program watch','REFERENCE / NOT LIVE STATUS',div('orb-programs', [['Artemis','Crewed lunar exploration','https://www.nasa.gov/humans-in-space/artemis/'],['SC-1L / Starcloud','Announced lunar computing demonstration · not operational','https://fireflyspace.com/news/firefly-aerospace-signs-starcloud-as-commercial-customer-demonstrating-data-center-capabilities-around-the-moon/'],['Starship','Reusable launch-system development','https://www.spacex.com/vehicles/starship/']].map(([n,d,url])=>div('orb-program',h('b',{},n),note(d),link(url,'Official program ↗')))),note('Long-horizon reference programs remain visible even without a firm launch date.'));
    queueMicrotask(countdown);
    if(u.tab==='theater')return div('orb-console',theater,explore);
    if(u.tab==='milestones')return div('orb-console',milestones,wire(c,'Mission milestone reports',c.all.filter(i=>orbitalRank({name:i.t,description:i.desc}).priority<=1),12),strategy);
    if(full){const filtered2=launches.filter(r=>(!u.orbTier||String(r.priority)===u.orbTier)&&(!u.orbTopic||u.orbTopic==='All'||r.tags.includes(u.orbTopic)));return div('orb-console',block('Launch manifest','Chronological / UTC',flex(missionFilter,h('select',{value:u.orbTier||'','aria-label':'Mission significance',onchange:e=>{u.orbTier=e.target.value;render()}},h('option',{value:''},'All priorities'),ORBIT_TIERS.map((t,i)=>h('option',{value:String(i)},t)))),list(filtered2,60),metricMeta('launch'),metricMeta('launchLunar')),weather,milestones);}
    return div('orb-console',div('orb-hero-grid',focus,div('orb-side',hero,weather)),div('orb-dual',board,theater),div('orb-dual',strategy,explore),div('orb-dual',milestones,wire(c,'Space intelligence wire',c.all,6)));
  }
  function discovery(c){
    const types=['Preprint','Institutional claim','Journal coverage','Official','Reporting','Indexed report','Primary source','Social claim'];
    const cosmic=topics(c.all,'Space / cosmos'),theory=topics(c.all,'Physics / spacetime');
    const frontier=c.all.filter(i=>i.cats.includes('Space / cosmos')||i.cats.includes('Physics / spacetime'));
    const ranked=[...c.all].sort((a,b)=>a.priority-b.priority||b.d-a.d), lead=ranked[0];
    const stage=lead?publication(lead):'';
    const grid=div('sc-lab-table disc-evidence-grid',span('','Field'),types.map(t=>button(t,()=>filter(c,{stage:t}))));
    for(const topic of [...c.kinds,'General']){
      const set=topics(c.all,topic);
      grid.append(button(topic,()=>filter(c,{topic})),...types.map(stage=>{const n=set.filter(i=>publication(i)===stage).length;return button(String(n),()=>filter(c,{topic,stage}),{disabled:!n,'aria-label':topic+' · '+stage+' · '+n,style:'--density:'+Math.min(78,14+Math.sqrt(n)*13)+'%'})}));
    }
    const matrix=block('Evidence matrix','Retained / up to 30 days',grid,note('Topics overlap. Source type does not establish peer review or replication.'));
    const review=block('Evidence register','Source labels',types.map(t=>button([t,h('b',{},c.all.filter(i=>publication(i)===t).length)],()=>filter(c,{stage:t}),{class:'sc-line'})),button(['Replication mentions',h('b',{},c.all.filter(replication).length)],()=>filter(c,{scope:'replication'}),{class:'sc-line'}),note('A replication mention is not proof of independent replication.'));
    const records=Array.isArray(M.exoplanets?.data)?M.exoplanets.data:[], u=c.ui;
    const methods=[...new Set(records.map(r=>r.method))].sort();
    const visible=records.filter(r=>!u.discMethod||r.method===u.discMethod);
    const selected=visible.find(r=>r.name===u.discPlanet)||visible[0];
    const svg=se('svg',{viewBox:'0 0 720 340',class:'disc-sky',role:'img','aria-label':'Equatorial map of '+visible.filter(r=>r.ra!=null&&r.dec!=null).length+' catalogued exoplanets. Right ascension and declination, not distance.'});
    const xy=r=>[52+(360-r.ra)/360*616,28+(90-r.dec)/180*264];
    for(let i=0;i<=12;i++){const x=52+i*616/12;svg.append(se('line',{x1:x,y1:28,x2:x,y2:292,stroke:'#34516d','stroke-width':.7,'stroke-dasharray':'2 4'}));if(i%2===0)svg.append(Object.assign(se('text',{x,y:312,'text-anchor':'middle',fill:'#9cbdd0','font-size':10}),{textContent:(24-i*2)+'h'}))}
    for(let deg=-90;deg<=90;deg+=30){const y=28+(90-deg)/180*264;svg.append(se('line',{x1:52,y1:y,x2:668,y2:y,stroke:deg===0?'#8ac8dd':'#34516d','stroke-width':.7,'stroke-dasharray':'2 4'}),Object.assign(se('text',{x:44,y:y+3,'text-anchor':'end',fill:'#9cbdd0','font-size':10}),{textContent:deg+'°'}))}
    svg.append(Object.assign(se('text',{x:360,y:332,'text-anchor':'middle',fill:'#9cbdd0','font-size':10}),{textContent:'RIGHT ASCENSION / HOURS · EQUATORIAL COORDINATES'}));
    const selectPlanet=r=>{u.discPlanet=r.name;render()};
    for(const r of visible){if(r.ra==null||r.dec==null)continue;const [x,y]=xy(r),on=selected===r;const dot=se('circle',{cx:x,cy:y,r:on?5:2.7,fill:on?'#fff2ba':'#7ee3ff',opacity:on?1:.65,class:'disc-planet-point'});dot.append(Object.assign(se('title',{}),{textContent:r.name+' · '+(r.year||'Year unknown')}));dot.addEventListener('click',()=>selectPlanet(r));svg.append(dot);if(on)svg.append(se('circle',{cx:x,cy:y,r:11,fill:'none',stroke:'#f9d286','stroke-width':1.4,'pointer-events':'none'}))}
    const chooserNode=h('select',{value:selected?.name||'','aria-label':'Select catalog planet',onchange:e=>{u.discPlanet=e.target.value;render()}},visible.map(r=>h('option',{value:r.name},r.name+' · '+(r.year||'—'))));
    const catalog=block('Cosmic atlas',records.length?'NASA archive / '+records.length+' records':'Awaiting NASA catalog',div('disc-skyframe',div('disc-skyhead',span('','DEEP SKY / EQUATORIAL SURVEY'),span('','RA / DEC')),svg,!records.length&&div('disc-skyempty',h('b',{},'Awaiting catalog response'),note('No astronomical positions are simulated.')),div('disc-skyfoot',span('','Coordinate frame: right ascension / declination'),span('',visible.length+' matching records'))),flex(h('select',{value:u.discMethod||'','aria-label':'Discovery method',onchange:e=>{u.discMethod=e.target.value;u.discPlanet=null;render()}},h('option',{value:''},'All discovery methods'),methods.map(m=>h('option',{value:m},m))),visible.length?chooserNode:null),selected?div('disc-planet-data',datum('Planet',selected.name,selected.host),datum('Discovery year',selected.year??'—',selected.method),datum('Distance',selected.dist==null?'—':num(selected.dist)+' pc','Catalog distance'),datum('Radius',selected.radius==null?'—':num(selected.radius)+' R⊕','Earth radii')):note('No selected catalog object.'),metricMeta('exoplanets'),note('Up to 500 confirmed-planet records, newest discovery year first; alphabetical ties. Not a complete catalog, a count of all planets, or live sky positions.'),link('https://science.nasa.gov/exoplanets/discoveries-dashboard/','NASA discoveries dashboard ↗'));
    const refs=[['JWST','Infrared / deep universe','https://spacetelescopelive.org/webb','View observation schedule'],['HUBBLE','Visible / ultraviolet astronomy','https://spacetelescopelive.org/hubble','View observation schedule'],['ROMAN','Wide-field survey mission','https://science.nasa.gov/mission/roman-space-telescope/','Mission reference'],['RUBIN','Time-domain astronomy','https://rubinobservatory.org/','Observatory reference']];
    const observatories=block('Observatory network','Public science portals',div('disc-observatories',refs.map(([n,d,url,label],j)=>div('disc-scope-card',div('disc-scope-icon',se('svg',{viewBox:'0 0 100 70','aria-hidden':'true'},se('circle',{cx:50,cy:35,r:27,fill:'none',stroke:'#627eae','stroke-dasharray':'3 5'}),se('path',{d:j===0?'M50 13 69 24 69 46 50 57 31 46 31 24Z M50 13V57 M31 24 69 46 M69 24 31 46':'M30 20 62 8 75 36 43 49Z M43 49 30 61 M43 49 66 61 M24 17 32 36',fill:'none',stroke:'#8bd9ee','stroke-width':2}))),h('b',{},n),note(d),link(url,label+' ↗')))),note('Webb/Hubble targets use provider schedules, not live camera video.'));
    const explorers=block('Exploration deck','External interactive viewers',div('disc-explorer-links',[['Cosmoscope','3D universe','https://www.cosmoscope.space/'],['Space Atlas','Satellite catalog','https://www.spaceatlas.tech/'],['TheSkyLive','Solar system','https://theskylive.com/3dsolarsystem'],['NASA Eyes','Solar system & missions','https://eyes.nasa.gov/apps/solar-system/#/home'],['Space Dashboard','Space reference','https://spacedashboard.com/']].map(([n,d,url])=>div('disc-explorer-link',link(url,n+' ↗'),note(d)))));
    const disciplineIcons=['M5 17 19 7M5 7 19 17M12 3v18M3 12h18','M2 16C6 16 6 6 12 6s6 10 10 10M2 20h20','M9 3v5l-5 10q-1 3 3 3h10q4 0 3-3L15 8V3M8 3h8M7 15h10','M13 2 5 13h6l-1 9 9-12h-6z','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-6 5-6 13 0 18M12 3c6 5 6 13 0 18','M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4','M12 2 22 8v8l-10 6L2 16V8zM2 8l10 6 10-6M12 14v8','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-6 5-6 13 0 18'];
    const tierNames=['Breakthrough watch','Major','Notable','Background'];
    const distribution=list=>[0,1,2,3].map(p=>list.filter(i=>i.priority===p).length);
    const sectors=block('Scientific disciplines','All fields / retained reports',div('disc-field-grid',c.kinds.map((n,j)=>{
      const list=topics(ranked,n), counts=distribution(list), best=list[0];
      return div('disc-field',div('disc-field-head',se('svg',{viewBox:'0 0 24 24',width:22,height:22,'aria-hidden':'true'},se('path',{d:disciplineIcons[j%disciplineIcons.length],fill:'none',stroke:'currentColor','stroke-width':1.3,'stroke-linejoin':'round'})),button(n,()=>filter(c,{topic:n}),{class:'disc-field-link'}),h('strong',{class:'disc-field-count'},list.length)),
        div('disc-tier-bar',counts.map((count,p)=>count?button('',()=>filter(c,{topic:n,priority:String(p)}),{class:'disc-tier-segment tier-'+p,style:'flex:'+count,title:tierNames[p]+': '+count,'aria-label':n+' · '+tierNames[p]+' · '+count}):null)),
        div('disc-field-meta',button((counts[0]+counts[1])+' major+',()=>filter(c,{topic:n,priority:'major+'}),{class:'disc-major-link',disabled:!(counts[0]+counts[1])}),span('',''+counts[2]+' notable · '+counts[3]+' background')),
        best?div('disc-field-story',span('sc-rank r'+best.priority,tierNames[best.priority]),link(best.u,best.t,'disc-field-headline')):note('No matching reports retained.'));
    })),div('disc-tier-legend',tierNames.map((name,p)=>span('disc-tier-key',span('disc-tier-dot tier-'+p),name))),note('Segments show report counts by editorial review priority, not evidence quality. Reports may span disciplines.'));
    // Publisher images are opt-in to the feature layout only after actual dimensions are known.
    // Never stretch a thumbnail or crop research diagrams; article remains usable if media fails.
    const photo=lead&&reportMedia(lead).find(m=>m.kind==='image');
    const image=photo?h('img',{class:'disc-feature-photo',hidden:true,src:photo.url,alt:'Publisher image accompanying research report',referrerpolicy:'no-referrer',onload:e=>{const im=e.target;if(im.naturalWidth>=480&&im.naturalHeight>=260){im.hidden=false}else im.remove()},onerror:e=>e.target.remove()}):null;
    const highlight=block('Research highlight',stage||'Awaiting research',div('disc-feature',story(c,lead,'lead'),image),lead&&div('disc-evidence-tags',span('',stage),span('','Peer review: not established here'),span('','Replication: '+(replication(lead)?'mentioned':'not established'))),button('Review evidence ↗',()=>go(c,'data')));
    const major=ranked.filter(i=>i.priority<=1), summary=distribution(ranked);
    const priorityBoard=block('Priority research queue',button('All major reports ↗',()=>filter(c,{priority:'major+'})),major.filter(i=>i!==lead).length?major.filter(i=>i!==lead).slice(0,4).map(i=>story(c,i,'compact')):empty('No additional breakthrough-watch or major reports retained.'),note('Ranked across all disciplines. Priority is not proof of a breakthrough.'));
    const science=block('Frontier research wire',button('Full feed ↗',()=>go(c,'feed')),frontier.filter(i=>i!==lead).length?frontier.filter(i=>i!==lead).slice(0,6).map(i=>story(c,i,'compact')):empty('No additional cosmic or spacetime reports retained.'));
    if(u.tab==='data')return div('disc-console',matrix,review);
    if(u.tab==='cosmos')return div('disc-console',catalog,science,explorers);
    if(u.tab==='observatories')return div('disc-console',observatories,block('Telescope & observatory reports','Retained reports',frontier.filter(i=>/webb|jwst|hubble|roman|rubin|observator|telescope/i.test(i.t+' '+i.desc)).slice(0,16).map(i=>story(c,i,'compact'))),explorers);
    return div('disc-console disc-overview',div('disc-command',div('disc-command-title',span('','SCIENCE INTELLIGENCE / RESEARCH MONITOR'),h('h2',{},'Research overview'),note('All scientific disciplines · Retained reports up to 30 days')),div('disc-command-stat',datum('Reports',ranked.length,'All fields'),...summary.map((count,p)=>button([span('sc-rank r'+p,tierNames[p]),h('strong',{},count)],()=>filter(c,{priority:String(p)}),{class:'disc-stat-filter'})))),sectors,div('disc-priority-layout',highlight,priorityBoard),div('disc-main',catalog,observatories),div('disc-main',science,explorers),wire(c,'Latest research across disciplines',[...ranked].sort((a,b)=>b.d-a.d).filter(i=>i!==lead),8));
  }


  const units=Object.fromEntries(Object.entries(MARKET_SERIES).map(([id,s])=>[id,s.unit]));
  function changes(id){
    const data=Array.isArray(M[id]?.data)?M[id].data:[],last=data.at(-1),prior=data.at(-2);
    const delta=prior?+(last.v-prior.v).toFixed(4):null;
    const dir=delta>0?'up':delta<0?'down':'flat';
    const label=delta==null?'No comparison':(dir==='up'?'▲ +':dir==='down'?'▼ ':'▬ ')+num(delta)+' '+(units[id]==='%'?'pp':units[id]);
    return {last,prior,data,dir,label};
  }
  function priceChart(id,rows){
    if(!rows.length)return pending(id);
    if(rows.length===1)return note('One observation available. A trend needs at least two observations.');
    const svg=se('svg',{class:'sc-plot',viewBox:'0 0 700 225',role:'img','aria-label':METRICS[id][0]+' in '+units[id]+', '+rows[0].date+' to '+rows.at(-1).date});
    const hi=Math.max(...rows.map(r=>r.v)),lo=Math.min(...rows.map(r=>r.v)),range=hi-lo||1;
    const t=Date.parse(rows[0].date),length=Date.parse(rows.at(-1).date)-t||1;
    const points=rows.map(r=>[12+587*(Date.parse(r.date)-t)/length,hi===lo?102:185-160*(r.v-lo)/range]);
    const defs=se('defs'),gradient=se('linearGradient',{id:'sc-fill',x1:0,x2:0,y1:0,y2:1});
    for(const [offset,opacity] of [[0,.32],[1,.01]])gradient.append(se('stop',{offset,'stop-color':'#ffb356','stop-opacity':opacity}));
    defs.append(gradient);svg.append(defs);
    for(let j=0;j<5;j++){
      const y=25+j*40;
      svg.append(se('line',{x1:12,x2:603,y1:y,y2:y,stroke:'#35383d','stroke-dasharray':'3 3'}));
      if(hi!==lo||j===2)svg.append(se('text',{x:612,y:y+4},num(hi-(hi-lo)*j/4)));
    }
    const d='M'+points.map(p=>p.join(',')).join(' L');
    svg.append(se('path',{d:d+' V190 H12 Z',fill:'url(#sc-fill)'}),se('path',{d,fill:'none',stroke:'#ffb454','stroke-width':2.4}));
    const detail=span('sc-observation',rows.at(-1).date+'  /  '+num(rows.at(-1).v)+' '+units[id]);
    const marker=se('circle',{cx:points.at(-1)[0],cy:points.at(-1)[1],r:5,fill:'#ffce82',stroke:'#10151c','stroke-width':2});
    svg.append(marker,se('text',{x:12,y:213},rows[0].date),se('text',{x:599,y:213,'text-anchor':'end'},rows.at(-1).date));
    function inspect(j){
      marker.setAttribute('cx',points[j][0]);marker.setAttribute('cy',points[j][1]);
      detail.textContent=rows[j].date+'  /  '+num(rows[j].v)+' '+units[id];
    }
    svg.onpointermove=e=>{
      const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
      inspect(points.reduce((j,p,i)=>Math.abs(x-p[0])<Math.abs(x-points[j][0])?i:j,0));
    };
    svg.onpointerleave=()=>inspect(rows.length-1);
    return div('sc-graph',svg,detail);
  }
  function economic(c){
    const u=c.ui,id=u.series,{last,prior,data,dir,label}=changes(id),full=u.tab==='data',rows=data.slice(-u.length);
    const groups=['Overview','All','Equities','Rates','Energy','FX','Crypto','Macro'];const group=u.marketGroup||'Overview';const overview=['SP500','NASDAQCOM','DJIA','VIXCLS','DGS10','DCOILWTICO'];const strip=div('sc-tape',Object.keys(units).filter(key=>group==='All'||(group==='Overview'?overview.includes(key):MARKET_SERIES[key].group===group)).map(key=>{
      const v=changes(key);
      return button([span('',MARKET_SERIES[key].short),h('b',{},v.last?num(v.last.v)+' '+units[key]:'—'),v.data.length>1?spark(v.data.slice(-20),v.dir==='up'?'#77dfb0':v.dir==='down'?'#ff9499':'#8a9dab'):null,span('sc-'+v.dir,marketChange(key,marketObservation(key))),span('',(v.last?.date||'Unavailable')+(M[key]?.ok===false&&v.last?' · cached':''))],
        ()=>{u.series=key;render()},{'aria-pressed':String(key===id),title:METRICS[key][0]});
    }));
    const chart=block(METRICS[id][0],'FRED / '+id,flex(h('strong',{class:'sc-value'},last?num(last.v)+' '+units[id]:'—'),
      prior&&span('sc-'+dir,label+' vs '+prior.date),
      chooser('sc-window','Observation window',[['12','Last 12 observations'],['30','Last 30 observations'],['60','Last 60 observations']],u.length,v=>{u.length=Number(v);render()})),
      priceChart(id,rows),metricMeta(id),note('Dated observations may be delayed or revised. Changes in rates use percentage points (pp).'));
    const ordered=[...c.all].sort((a,b)=>b.d-a.d);
    const policy=ordered.filter(i=>i.lab==='Official'||i.cats.some(t=>['Rates / central banks','Inflation / jobs','Macro / growth'].includes(t)));
    const history=full?block('Observation register',units[id],rows.length?[...rows].reverse().map(r=>div('sc-ledger',span('',r.date),h('b',{},num(r.v)))):pending(id)):
      block('Policy & publications','UTC',policy.length?policy.slice(0,5).map(i=>div('sc-event',span('',utc(i.d)),div('',link(i.u,i.t),note(i.s+(i.cached?' · cached':''))))):noItems(c));
    const headline=ordered[u.offset%ordered.length];
    const cycle=step=>{u.offset=(u.offset+ordered.length+step)%ordered.length;render()};
    const ticker=headline&&div('sc-ticker',span('','LATEST'),button('‹',()=>cycle(-1),{'aria-label':'Previous headline'}),span('',utc(headline.d)),link(headline.u,headline.t),span('',headline.s+(headline.cached?' · cached':'')),button('›',()=>cycle(1),{'aria-label':'Next headline'}));
    const ready=Object.keys(units).filter(k=>marketObservation(k).last).length;
    const moverIds=Object.keys(units).filter(k=>units[k]!=='%'&&MARKET_SERIES[k].group!=='Macro').map(k=>[k,marketObservation(k)]).filter(([k,o])=>o.percent!=null).sort((a,b)=>Math.abs(b[1].percent)-Math.abs(a[1].percent)).slice(0,3);
    const moverBoard=block('Largest observed moves','Latest vs prior observation · dates differ',moverIds.length?div('market-movers',moverIds.map(([k,o])=>button([h('b',{},MARKET_SERIES[k].short),span('sc-'+o.dir,marketChange(k,o)),h('small',{},o.last.date+(o.cached?' · cached':''))],()=>{u.series=k;render()},{class:'market-'+o.dir}))):note('Awaiting comparable source observations.'));
    return div('sc-finance',div('market-topline',h('strong',{},'GLOBAL MARKETS / MACRO INTELLIGENCE'),span('',ready+' / '+Object.keys(units).length+' series available · FRED · not real-time quotes')),div('market-group-tabs',groups.map(g=>button(g,()=>{u.marketGroup=g;render()},{'aria-pressed':String(group===g)}))),strip,ticker,div('sc-pair sc-charts',chart,history),!full&&moverBoard,!full&&wire(c,'Market intelligence wire',c.all));
  }
  const views={aiwatch:artificial,crypto:encryption,cyber,orbital,discovery,economic};
  function specialist(k){
    const c=context(k),{ui:oView,o,all,spec}=c;
    const tabs=[['overview','Overview'],['data',spec[1]],...(c.ai?[['products','Products & ventures']]:[]),...(c.crypto?[['history','History']]:[]),...(k==='orbital'?[['theater','Launch theater'],['milestones','Milestones']]:[]),...(k==='discovery'?[['cosmos','Cosmic atlas'],['observatories','Observatories']]:[]),['feed','Report feed'],['sources','Sources']];
    const status=Object.values(o.health||{}),ok=status.filter(s=>s.ok).length;
    const refresh=()=>{if(c.ai){aiWatchSync(true);modelReleaseSync(true);}else if(c.crypto)syncCx(true);else{syncDomain(k);refreshMetrics()}};
    const toolbar=h('header',{class:'sc-header'},span('sc-brand','SENTINEL'),railIcon(k),
      div('sc-name',h('h1',{},channelName(k)),span('',spec[2])),
      div('sc-check',h('b',{},o.busy||o.s==='cached'?loadingText(o):o.at?utc(o.at):'Awaiting first check'),span('',status.length?ok+' / '+status.length+' feeds reachable':'Source health pending')),
      button(o.busy?'Checking…':'↻ Refresh',refresh,{disabled:o.busy,'aria-label':'Refresh '+channelName(k)}));
    const nav=h('nav',{class:'sc-tabs','aria-label':channelName(k)+' sections'},tabs.map(([id,n])=>button(n,()=>go(c,id),{id:'sc-'+id,'aria-pressed':String(oView.tab===id)})),
      button((o.n||0)+' unseen',()=>filter(c,{scope:'unseen'}),{class:'sc-unseen'}),
      button('Mark all seen',()=>mark(c,all),{disabled:!o.n}));
    const content=oView.tab==='feed'?feed(c):oView.tab==='sources'?sources(c):views[k](c);
    return div('specialist sc-'+k,toolbar,nav,
      o.s==='err'&&div('sc-warning','No news feeds reachable. Retained items are marked cached.'),
      div('sc-body',newsLoadingPanel([o]),content),
      h('footer',{},'Priority guides reading order. Times refer to publication or indexing. All times UTC.'));
  }
  return specialist;
})();

