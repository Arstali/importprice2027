// Deploy only to Workers Free. Set SERPAPI_KEY and ACCESS_TOKEN as secrets.
// This endpoint searches indexed Google Shopping results; it never contacts marketplaces directly.
const ORIGIN='https://arstali.github.io', REGIONS={ru:{gl:'ru',hl:'ru',currency:'RUB'},us:{gl:'us',hl:'en',currency:'USD'},de:{gl:'de',hl:'de',currency:'EUR'},gb:{gl:'gb',hl:'en',currency:'GBP'}};
const clip=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const link=s=>{try{let u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
export function parseResults(data,region){
 const {currency}=REGIONS[region];let list=Array.isArray(data.shopping_results)?data.shopping_results:[];
 return list.flatMap(x=>{
  const price=Number(x.extracted_price), raw=clip(x.price,80), title=clip(x.title,250), seller=clip(x.source,160),url=link(x.link||x.product_link);
  if(!title||!seller||!url||!raw||!Number.isFinite(price)||price<=0||x.installment||x.unit_price||/\b(?:monthly|per month|installment|monatlich)\b|\/мес/i.test(raw))return [];
  const matches=currency==='RUB'?/₽|руб\.?|\bRUB\b/i.test(raw):currency==='USD'?/\$|\bUSD\b/.test(raw)&&!/(CA\$|AU\$|CAD|AUD)/i.test(raw):currency==='EUR'?/€|\bEUR\b/i.test(raw):/£|\bGBP\b/i.test(raw);
  if(!matches)return [];
  return [{title,seller,url,price,currency,raw,condition:clip(x.second_hand_condition,80),delivery:clip(x.delivery,150)}];
 }).slice(0,20);
}
const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
export default {async fetch(request,env){
 if(request.headers.get('Origin')!==ORIGIN)return json({error:'Origin not allowed'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(new URL(request.url).pathname!=='/search'||request.method!=='POST')return json({error:'Not found'},404);
 if(!env.ACCESS_TOKEN||!env.SERPAPI_KEY)return json({error:'Поиск ещё не настроен'},503);
 const token=request.headers.get('Authorization');if(token!=='Bearer '+env.ACCESS_TOKEN)return json({error:'Неверный код доступа'},401);
 if(Number(request.headers.get('Content-Length')||0)>4096)return json({error:'Слишком большой запрос'},413);
 let body;try{const raw=await request.text();if(raw.length>4096)return json({error:'Слишком большой запрос'},413);body=JSON.parse(raw);}catch{return json({error:'Неверный JSON'},400);}
 const q=typeof body.q==='string'?body.q.trim():'',region=body.region;
 if(!q||q.length>180||!Object.hasOwn(REGIONS,region))return json({error:'Укажи название и регион'},400);
 const params=new URLSearchParams({engine:'google_shopping',q,gl:REGIONS[region].gl,hl:REGIONS[region].hl,api_key:env.SERPAPI_KEY});
 try{
  const result=await fetch('https://serpapi.com/search.json?'+params,{signal:AbortSignal.timeout(20000),headers:{Accept:'application/json'}});
  if(result.status===429)return json({error:'Бесплатный лимит поисковых запросов исчерпан или превышена частота'},429);
  if(!result.ok)return json({error:'Источник цен временно недоступен или ключ не настроен'},502);
  const data=await result.json();if(data.error)return json({error:'Источник вернул ошибку поиска'},502);
  return json({source:'Google Shopping / SerpApi',checkedAt:new Date().toISOString(),sourceAt:clip(data.search_metadata?.processed_at,70),offers:parseResults(data,region)});
 }catch{return json({error:'Источник цен не ответил вовремя'},502);}
}};
