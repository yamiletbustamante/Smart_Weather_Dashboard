const types = new Set(['city','town','village','hamlet','suburb','locality','district','county','municipality','state','neighbourhood','borough']);
async function photon(q) {
 const u=new URL('https://photon.komoot.io/api/'); u.search=new URLSearchParams({q,limit:'15'});
 const r=await fetch(u,{signal:AbortSignal.timeout(4500)}); if(!r.ok) throw Error('Photon');
 return ((await r.json()).features||[]).flatMap(f=>{const p=f.properties||{},[lon,lat]=f.geometry?.coordinates||[];return p.name&&Number.isFinite(lat)&&Number.isFinite(lon)&&types.has(p.type)?[{name:p.name,lat,lon,type:p.type,address:{city:p.city||p.name,state:p.state||'',country_code:p.countrycode||''}}]:[];});
}
async function meteo(q){
 const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name:q,count:'10',language:'es',format:'json'});
 const r=await fetch(u,{signal:AbortSignal.timeout(4500)});if(!r.ok)throw Error('Geocoding');
 return ((await r.json()).results||[]).filter(p=>p.name&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)).map(p=>({name:p.name,lat:p.latitude,lon:p.longitude,type:'locality',address:{city:p.name,state:p.admin1||'',country_code:p.country_code||''}}));
}
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Método no permitido'});
 const q=req.query?.q;if(typeof q!=='string'||q.trim().length<2||q.length>150)return res.status(400).json({error:'Consulta inválida'});
 const results=await Promise.allSettled([photon(q.trim()),meteo(q.trim())]);
 if(results.every(r=>r.status==='rejected'))return res.status(502).json({error:'Buscador no disponible'});
 const places=[];for(const r of results)if(r.status==='fulfilled')for(const p of r.value){if(!places.some(x=>x.name.toLowerCase()===p.name.toLowerCase()&&Math.abs(x.lat-p.lat)<.08&&Math.abs(x.lon-p.lon)<.08))places.push(p);}
 const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();const query=norm(q.trim());
 const score=p=>(norm(p.name)===query?100:norm(p.name).startsWith(query)?50:0)+(['city','town','village','locality'].includes(p.type)?10:0);
 places.sort((a,b)=>score(b)-score(a));if(places.length)res.setHeader('Cache-Control','public, s-maxage=300');return res.status(200).json({places:places.slice(0,10)});
}
