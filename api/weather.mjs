export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({message: 'Método no permitido'});
  if (!process.env.OPENWEATHER_API_KEY) return res.status(503).json({message: 'Falta OPENWEATHER_API_KEY en Vercel'});
  const {q, lat, lon} = req.query;
  const params = new URLSearchParams({units: 'metric', lang: 'es', appid: process.env.OPENWEATHER_API_KEY});
  if (typeof lat === 'string' && lat.trim() && typeof lon === 'string' && lon.trim() && Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180) {
    params.set('lat', lat); params.set('lon', lon);
  } else return res.status(400).json({message: 'Ubicación inválida'});
  try {
    const upstream = await fetch(`https://api.openweathermap.org/data/2.5/weather?${params}`, {signal: AbortSignal.timeout(8000)});
    const data = await upstream.json();
    if (upstream.ok) res.setHeader('Cache-Control', 'public, s-maxage=120');
    return res.status(upstream.status).json(upstream.ok ? data : {message: `OpenWeather HTTP ${upstream.status}`});
  } catch { return res.status(502).json({message: 'No se pudo consultar OpenWeather'}); }
}
