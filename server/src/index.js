import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from './db.js';
import { getWeather, cityKey, HttpError } from './weather.js';

const { JWT_SECRET, CLIENT_URL = 'http://localhost:5173', PORT = 4000 } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is not set (copy .env.example to .env)');

const app = express();
app.use(cors({ origin: CLIENT_URL.split(',').map((s) => s.trim().replace(/\/$/, '')) }));
app.use(express.json({ limit: '10kb' }));

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const readUser = (req) => {
  try {
    return jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET).id;
  } catch {
    return null;
  }
};
const auth = (req, res, next) => {
  req.userId = readUser(req);
  if (!req.userId) return res.status(401).json({ error: 'Please log in again' });
  next();
};

const city = z.string().trim().min(1).max(80);
const id = z.coerce.number().int().positive();
const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});
const publicUser = ({ id, email, unitPref, windPref }) => ({ id, email, unitPref, windPref });
const session = (user) => ({ token: jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' }), user: publicUser(user) });

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/auth/register', wrap(async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, 'Email already registered');
  const user = await prisma.user.create({ data: { email, passwordHash: await bcrypt.hash(password, 10) } });
  res.status(201).json(session(user));
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Wrong email or password');
  res.json(session(user));
}));

// Tokens are stateless: logging out means the client discards its token.
app.post('/api/auth/logout', (req, res) => res.status(204).end());

app.get('/api/auth/me', auth, wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new HttpError(401, 'Account not found');
  res.json({ user: publicUser(user) });
}));

app.patch('/api/auth/preferences', auth, wrap(async (req, res) => {
  const data = z.object({ unitPref: z.enum(['metric', 'imperial']), windPref: z.enum(['kmh', 'mph']) }).partial().parse(req.body);
  const user = await prisma.user.update({ where: { id: req.userId }, data });
  res.json({ user: publicUser(user) });
}));

app.get('/api/weather/history', wrap(async (req, res) => {
  const q = z.object({ city, days: z.coerce.number().int().min(1).max(30).default(7) }).parse(req.query);
  const since = new Date(Date.now() - (q.days - 1) * 86400000).toISOString().slice(0, 10);
  const history = await prisma.weatherHistory.findMany({
    where: { cityKey: cityKey(q.city), date: { gte: since } },
    orderBy: { date: 'asc' },
  });
  res.json({ history });
}));

app.get('/api/weather', wrap(async (req, res) => {
  const q = z.object({ city, log: z.enum(['0', '1']).default('1') }).parse(req.query);
  const data = await getWeather(q.city);
  const userId = readUser(req);
  if (userId && q.log === '1') {
    await prisma.searchHistory.create({ data: { userId, cityName: `${data.city},${data.country}` } }).catch(() => {});
  }
  res.json(data);
}));

app.get('/api/searches', auth, wrap(async (req, res) => {
  const rows = await prisma.searchHistory.findMany({ where: { userId: req.userId }, orderBy: { searchedAt: 'desc' }, take: 100 });
  res.json({ searches: [...new Set(rows.map((r) => r.cityName))].slice(0, 8) });
}));

const listCities = (userId) => prisma.savedCity.findMany({ where: { userId }, orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }] });
const sendCities = async (req, res) => res.json({ cities: await listCities(req.userId) });
const ownCity = async (req) => {
  const found = await prisma.savedCity.findFirst({ where: { id: id.parse(req.params.id), userId: req.userId } });
  if (!found) throw new HttpError(404, 'Saved city not found');
  return found;
};

app.get('/api/cities', auth, wrap(sendCities));

app.post('/api/cities', auth, wrap(async (req, res) => {
  const body = z.object({ cityName: city, lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }).parse(req.body);
  const existing = await listCities(req.userId);
  if (existing.length >= 20) throw new HttpError(400, 'You can save up to 20 cities');
  const order = existing.length ? existing.at(-1).displayOrder + 1 : 0;
  await prisma.savedCity.upsert({
    where: { userId_cityName: { userId: req.userId, cityName: body.cityName } },
    update: {},
    create: { ...body, userId: req.userId, displayOrder: order, isDefault: existing.length === 0 },
  });
  await sendCities(req, res);
}));

app.put('/api/cities/reorder', auth, wrap(async (req, res) => {
  const { ids } = z.object({ ids: z.array(id).max(20) }).parse(req.body);
  await prisma.$transaction(ids.map((cid, i) => prisma.savedCity.updateMany({ where: { id: cid, userId: req.userId }, data: { displayOrder: i } })));
  await sendCities(req, res);
}));

app.patch('/api/cities/:id/default', auth, wrap(async (req, res) => {
  const found = await ownCity(req);
  await prisma.$transaction([
    prisma.savedCity.updateMany({ where: { userId: req.userId }, data: { isDefault: false } }),
    prisma.savedCity.update({ where: { id: found.id }, data: { isDefault: true } }),
  ]);
  await sendCities(req, res);
}));

app.delete('/api/cities/:id', auth, wrap(async (req, res) => {
  const found = await ownCity(req);
  await prisma.savedCity.delete({ where: { id: found.id } });
  await sendCities(req, res);
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err instanceof HttpError || status < 500 ? err.message : 'Something went wrong' });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
