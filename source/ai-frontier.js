// Focused product intelligence: no general corporate-news expansion.
const PRODUCT_ORG=/\b(?:OpenAI|Anthropic|Google|DeepMind|Meta|Apple|Microsoft|NVIDIA|xAI|SpaceX|Starlink|Tesla|DeepSeek|Mistral|Qwen|Amazon|Figure AI|Boston Dynamics|Unitree|Samsung)\b/i;
const PRODUCT_OBJECT=/\b(?:AI (?:hardware|devices?|phones?|wearables?|glasses|speakers?|products?|assistants?|robots?|robotics)|consumer (?:AI|hardware|devices?)|humanoid robots?|Optimus|robotaxis?|smart glasses|AI-powered (?:device|robot|phone|wearable)|personal AI|physical retail|retail stores?|storefronts?|retail partnerships|retail strategy|hardware retail|retail (?:lead|channel|operations|expansion)|phone service|mobile service|cellular service|direct.to.cell|satellite.to.phone|smartphone|handset|satellite phone|AI speaker|screenless|hardware product)\b/i;
const PRODUCT_ACTION=/\b(?:launch\w*|introduc\w*|unveil\w*|releas\w*|announc\w*|deploy\w*|roll\s*out|rollout|availab\w*|shipping|ship(?:s|ped)?|commercializ\w*|develop\w*|prepar\w*|plan\w*|working on|prototype|demo\w*|opens?|opening|enter\w*|retail hiring|job listings?|recruit\w*|hir(?:e|es|ing)|partnerships?|test\w*|pilot|preorder\w*|production)\b/i;
const PRODUCT_SPEC=/\b(?:rumou?rs?|reportedly|leak\w*|could|might|alleged|unconfirmed|speculat\w*|plans? to|prepar\w*|job listings?|hir(?:e|es|ing)|recruit\w*|prototype|in development|working on|patent\w*|not yet|denies|denied|will|expected|aims? to)\b/i;
const PRODUCT_NOISE=/\b(?:stock price|shares (?:rise|fall|jump|drop)|earnings|quarterly revenue|valuation|funding round|investors?|lawsuit|executive compensation|salary|layoffs?|acquisition|merger)\b/i;
function frontierProduct(i){
 const t=String(i.t||'').slice(0,300),desc=String(i.desc||'').slice(0,500),text=t+' '+desc;
 if(!PRODUCT_ORG.test(text)||!PRODUCT_OBJECT.test(text)||!PRODUCT_ACTION.test(text))return null;
 // Non-AI phone/retail developments are only relevant for the requested frontier ventures.
 if(/\b(?:phone service|mobile service|cellular service|direct.to.cell|satellite.to.phone|smartphone|handset|satellite phone)\b/i.test(text)&&!/\b(?:SpaceX|Starlink|AI phone|AI-powered|OpenAI|xAI)\b/i.test(text))return null;
 if(/\b(?:physical retail|retail stores?|storefronts?|retail partnerships|retail strategy|hardware retail|retail (?:lead|channel|operations|expansion))\b/i.test(text)&&!/\b(?:OpenAI|Anthropic|AI hardware|AI device|AI product)\b/i.test(text))return null;
 if(PRODUCT_NOISE.test(t)&&(!PRODUCT_OBJECT.test(t)||!PRODUCT_ACTION.test(t)))return null;
 const tentative=PRODUCT_SPEC.test(text)||i.tier==='S';
 const launch=/\b(?:launch(?:es|ed)?|introduces?|unveils?|releases?|rolls out|now available|starts shipping|opens?|deployed|deploys)\b/i.test(t);
 const official=(i.tier==='P'||i.tier==='O')&&!i.indexed&&i.lab!=='Curated news index'&&i.lab!=='Preprints';
 return {status:tentative?'Emerging / reported':launch?'Reported launch / rollout':'Development / announcement',priority:tentative?2:launch?1:2,evidence:official?'Publisher / primary statement':i.tier==='S'?'Social claim':'Reported / indexed',reason:tentative?'Early product or deployment signal; availability is not established.':launch?'Reported significant new product or service launch; inspect the source for availability.':'Specific frontier product development; inspect the original report.'};
}
function aiRelevant(i){const p=frontierProduct(i);if(p)return true;const t=String(i.t||'');return !PRODUCT_NOISE.test(t)||/\b(?:model release|new model|benchmark|AGI|ASI|AI safety|AI chips?|GPU|data center|datacenter|supercomputer|research breakthrough|AI regulation|AI policy|AI infrastructure|model weights)\b/i.test(t)}
const FRONTIER_QUERIES=[
 ['Frontier products · AI hardware','(OpenAI OR Anthropic OR "Google DeepMind" OR Meta OR xAI) ("AI hardware" OR "AI device" OR "consumer hardware" OR "physical retail" OR "retail stores" OR storefront OR "retail strategy" OR "retail partnerships") when:7d'],
 ['Frontier products · robotics','(Tesla OR "Figure AI" OR "Boston Dynamics" OR Unitree) (Optimus OR humanoid OR "robot launch" OR "robot deployment") (launch OR unveil OR deploy OR announce OR production OR shipping) when:7d'],
 ['Frontier products · connectivity','(SpaceX OR Starlink) ("phone service" OR "mobile service" OR smartphone OR "direct to cell" OR "satellite to phone") (launch OR announce OR rollout OR availability OR deploy) when:7d']
];
