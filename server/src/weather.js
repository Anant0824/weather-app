import { prisma } from './db.js';

const TTL = 15 * 60 * 1000;
export const cityKey = (city) => city.trim().toLowerCase().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function owm(path, city) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new HttpError(500, 'OPENWEATHER_API_KEY is not set on the server');
  const url = `https://api.openweathermap.org/data/2.5/${path}?q=${encodeURIComponent(city)}&units=metric&appid=${key}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (res.status === 404) throw new HttpError(404, 'City not found');
  if (res.status === 401) throw new HttpError(502, 'Weather API key is invalid or not active yet');
  if (!res.ok) throw new HttpError(502, 'Weather service is unavailable');
  return res.json();
}

// Stores one snapshot per city per day (date in the city's local time).
export async function recordSnapshot(key, data) {
  const date = new Date(Date.now() + data.timezone * 1000).toISOString().slice(0, 10);
  await prisma.weatherHistory.createMany({
    data: [{ cityKey: key, date, temp: data.current.temp, humidity: data.current.humidity, condition: data.current.condition }],
    skipDuplicates: true,
  });
}

// All values are metric (°C, m/s); the client converts for display.
export async function getWeather(city) {
  const key = cityKey(city);
  const cached = await prisma.weatherCache.findUnique({ where: { cityKey: key } });
  if (cached && Date.now() - cached.fetchedAt.getTime() < TTL) {
    await recordSnapshot(key, cached.payloadJson);
    return { ...cached.payloadJson, source: 'cache' };
  }
  const [c, f] = await Promise.all([owm('weather', key), owm('forecast', key)]);
  const data = {
    city: c.name,
    country: c.sys.country,
    lat: c.coord.lat,
    lon: c.coord.lon,
    timezone: c.timezone,
    updatedAt: new Date().toISOString(),
    current: {
      temp: c.main.temp,
      feelsLike: c.main.feels_like,
      humidity: c.main.humidity,
      pressure: c.main.pressure,
      wind: c.wind.speed,
      visibility: c.visibility ?? null,
      condition: c.weather[0].main,
      description: c.weather[0].description,
      icon: c.weather[0].icon,
    },
    forecast: f.list.slice(0, 8).map((i) => ({ time: i.dt, temp: i.main.temp, icon: i.weather[0].icon, condition: i.weather[0].main })),
  };
  const row = { payloadJson: data, fetchedAt: new Date() };
  await prisma.weatherCache.upsert({ where: { cityKey: key }, update: row, create: { cityKey: key, ...row } });
  await recordSnapshot(key, data);
  return { ...data, source: 'live' };
}
