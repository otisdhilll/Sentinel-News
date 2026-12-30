const MARKET_SERIES={
  "SP500": {
    "name": "S&P 500",
    "short": "S&P 500",
    "unit": "index points",
    "group": "Equities"
  },
  "NASDAQCOM": {
    "name": "Nasdaq Composite",
    "short": "Nasdaq",
    "unit": "index points",
    "group": "Equities"
  },
  "DJIA": {
    "name": "Dow Jones Industrial Average",
    "short": "Dow",
    "unit": "index points",
    "group": "Equities"
  },
  "VIXCLS": {
    "name": "CBOE Volatility Index",
    "short": "VIX",
    "unit": "index points",
    "group": "Equities"
  },
  "DGS10": {
    "name": "US 10-year yield",
    "short": "US 10Y",
    "unit": "%",
    "group": "Rates"
  },
  "DGS2": {
    "name": "US 2-year yield",
    "short": "US 2Y",
    "unit": "%",
    "group": "Rates"
  },
  "DCOILWTICO": {
    "name": "WTI crude",
    "short": "WTI",
    "unit": "USD/bbl",
    "group": "Energy"
  },
  "DCOILBRENTEU": {
    "name": "Brent crude",
    "short": "Brent",
    "unit": "USD/bbl",
    "group": "Energy"
  },
  "DTWEXBGS": {
    "name": "Broad US dollar index",
    "short": "USD broad",
    "unit": "index points",
    "group": "FX"
  },
  "DEXUSEU": {
    "name": "US dollars per euro",
    "short": "EUR/USD",
    "unit": "USD/EUR",
    "group": "FX"
  },
  "DEXJPUS": {
    "name": "Japanese yen per US dollar",
    "short": "USD/JPY",
    "unit": "JPY/USD",
    "group": "FX"
  },
  "CBBTCUSD": {
    "name": "Coinbase Bitcoin",
    "short": "BTC/USD",
    "unit": "USD",
    "group": "Crypto"
  },
  "CBETHUSD": {
    "name": "Coinbase Ether",
    "short": "ETH/USD",
    "unit": "USD",
    "group": "Crypto"
  },
  "UNRATE": {
    "name": "US unemployment",
    "short": "Unemployment",
    "unit": "%",
    "group": "Macro"
  },
  "CPIAUCSL": {
    "name": "US CPI index",
    "short": "CPI",
    "unit": "index points",
    "group": "Macro"
  },
  "FEDFUNDS": {
    "name": "Effective fed funds rate",
    "short": "Fed funds",
    "unit": "%",
    "group": "Macro"
  }
};
// Observation dates belong to the provider. Direction compares the last two observations, not intraday prices.
function marketObservation(id,metrics=M){const rows=metrics[id]?.data;const valid=Array.isArray(rows)?rows.filter(r=>r&&Number.isFinite(r.v)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a,b)=>a.date.localeCompare(b.date)):[];const last=valid.at(-1),prior=valid.at(-2);const delta=last&&prior?last.v-prior.v:null;return {last,prior,delta,percent:delta!=null&&prior.v!==0?delta/Math.abs(prior.v)*100:null,dir:delta>0?'up':delta<0?'down':'flat',cached:metrics[id]?.ok===false};}
function marketChange(id,o){if(o.delta==null)return '—';const v=MARKET_SERIES[id].unit==='%'?o.delta:o.percent;return v==null?'—':(v>0?'▲ +':v<0?'▼ ':'— ')+v.toFixed(2)+(MARKET_SERIES[id].unit==='%'?' pp':'%');}
let tapeModes={world:'wire',economic:'market'},tapePaused=false,tapeSignature='';
function updateSignalTape(){const root=document.getElementById('signal-tape');if(!root)return;const enabled=V==='world'||V==='economic';root.hidden=!enabled;document.getElementById('main').classList.toggle('tape-active',enabled);if(!enabled){tapeSignature='';return}const mode=tapeModes[V],market=mode==='market';const items=market?Object.keys(MARKET_SERIES).map(id=>({id,...marketObservation(id)})):(V==='world'?WW.items:DS.economic.items).filter(i=>safeURL(i.u)).slice().sort((a,b)=>b.d-a.d).slice(0,18);const sig=JSON.stringify([V,mode,items.map(i=>market?[i.id,i.last,i.prior,i.cached]:[i.u,i.t,i.d,i.cached])]);if(sig===tapeSignature)return;tapeSignature=sig;
const label=market?'MARKET TAPE':V==='world'?'GLOBAL WIRE':'MARKET WIRE';const modeButton=h('button',{type:'button',title:'Switch ticker content',onclick:()=>{tapeModes[V]=market?'wire':'market';updateSignalTape()}},market?'Headlines':'Markets');const pause=h('button',{type:'button','aria-pressed':String(tapePaused),title:'Pause ticker',onclick:e=>{tapePaused=!tapePaused;root.classList.toggle('paused',tapePaused);e.currentTarget.textContent=tapePaused?'Play':'Pause';e.currentTarget.setAttribute('aria-pressed',String(tapePaused))}},tapePaused?'Play':'Pause');
const itemNode=i=>market?h('a',{class:'tape-item',href:'https://fred.stlouisfed.org/series/'+i.id,target:'_blank',rel:'noopener noreferrer'},h('b',{},MARKET_SERIES[i.id].short),h('span',{},i.last?i.last.v.toLocaleString('en-US',{maximumFractionDigits:4})+' '+MARKET_SERIES[i.id].unit:'Unavailable'),h('span',{class:'tape-'+i.dir},marketChange(i.id,i)),h('small',{},i.last?i.last.date+(i.cached?' / cached':''):i.cached?'Source failed':'Awaiting data')):h('a',{class:'tape-item',href:safeURL(i.u),target:'_blank',rel:'noopener noreferrer'},h('b',{},i.s),h('span',{},i.t),h('small',{},new Date(i.d).toISOString().slice(11,16)+'Z'+(i.cached?' / cached':'')));
const group=h('div',{class:'tape-group'},items.map(itemNode));const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.inert=true;const track=h('div',{class:'tape-track'},group,clone);track.style.animationDuration=Math.max(30,items.length*(market?4:8))+'s';root.replaceChildren(h('div',{class:'tape-label'},h('b',{},label),h('small',{},market?'DATED / FRED':'PUBLIC REPORTS')),h('div',{class:'tape-window'},items.length?track:h('span',{class:'tape-empty'},'Awaiting source reports…')),h('div',{class:'tape-controls'},modeButton,pause));root.classList.toggle('paused',tapePaused);root.classList.toggle('market-mode',market);}
