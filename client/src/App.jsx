import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import TopBar from './components/TopBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import AuthModal from './components/AuthModal.jsx';
import { Hero, Forecast, Trend, Skeleton } from './components/Weather.jsx';

const guestPrefs = () => {
  try {
    return { unitPref: 'metric', windPref: 'kmh', ...JSON.parse(localStorage.getItem('prefs')) };
  } catch {
    return { unitPref: 'metric', windPref: 'kmh' };
  }
};

export default function App() {
  const [user, setUser] = useState(null);
  const [prefs, setPrefs] = useState(guestPrefs);
  const [cities, setCities] = useState([]);
  const [recent, setRecent] = useState([]);
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const latest = useRef(0);
  const started = useRef(false);

  const fail = (e) => setError(e.message);
  const loadRecent = () => api('/searches').then((r) => setRecent(r.searches)).catch(() => {});

  const search = useCallback(async (city, log = true) => {
    const request = ++latest.current; // ignore responses from older searches
    setLoading(true);
    setError('');
    try {
      const q = encodeURIComponent(city);
      const weather = await api(`/weather?city=${q}&log=${log ? 1 : 0}`);
      const past = await api(`/weather/history?city=${q}&days=7`);
      if (request !== latest.current) return;
      setData(weather);
      setHistory(past.history);
      if (localStorage.getItem('token')) loadRecent();
    } catch (e) {
      if (request === latest.current) fail(e);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, []);

  const loadAccount = async (account) => {
    setUser(account);
    setPrefs({ unitPref: account.unitPref, windPref: account.windPref });
    const { cities: list } = await api('/cities');
    setCities(list);
    loadRecent();
    const def = list.find((c) => c.isDefault);
    if (def) search(def.cityName, false);
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!localStorage.getItem('token')) return;
    api('/auth/me').then((r) => loadAccount(r.user)).catch(fail);
  }, []);

  const onAuth = ({ token, user: account }) => {
    localStorage.setItem('token', token);
    setShowAuth(false);
    loadAccount(account).catch(fail);
  };
  const logout = () => {
    api('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('token');
    setUser(null);
    setCities([]);
    setRecent([]);
  };
  const changePrefs = (change) => {
    const next = { ...prefs, ...change };
    setPrefs(next);
    localStorage.setItem('prefs', JSON.stringify(next));
    if (user) api('/auth/preferences', { method: 'PATCH', body: change }).catch(fail);
  };
  const cityAction = (path, options) => api(path, options).then((r) => setCities(r.cities)).catch(fail);

  const label = data && `${data.city},${data.country}`;
  const pinned = cities.find((c) => c.cityName === label);
  const togglePin = () =>
    pinned
      ? cityAction(`/cities/${pinned.id}`, { method: 'DELETE' })
      : cityAction('/cities', { method: 'POST', body: { cityName: label, lat: data.lat, lon: data.lon } });
  const move = (i, step) => {
    const ids = cities.map((c) => c.id);
    [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
    cityAction('/cities/reorder', { method: 'PUT', body: { ids } });
  };

  return (
    <div className="min-h-screen">
      <TopBar user={user} recent={recent} prefs={prefs} onSearch={search} onPrefs={changePrefs} onLogin={() => setShowAuth(true)} onLogout={logout} />
      <div className="mx-auto grid max-w-6xl gap-4 p-4 md:grid-cols-[240px_1fr]">
        <Sidebar user={user} cities={cities} onSelect={search} onMove={move}
          onDefault={(id) => cityAction(`/cities/${id}/default`, { method: 'PATCH' })}
          onRemove={(id) => cityAction(`/cities/${id}`, { method: 'DELETE' })} />
        <main className="min-w-0 space-y-4">
          {error && <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-red-300">{error}</div>}
          {loading ? <Skeleton /> : data ? (
            <>
              <Hero data={data} prefs={prefs} pinned={!!pinned} canPin={!!user} onPin={togglePin} />
              <Forecast data={data} prefs={prefs} />
              <Trend history={history} prefs={prefs} />
            </>
          ) : (
            <div className="card py-16 text-center text-[#94a3b8]">Search for a city to see its weather.</div>
          )}
        </main>
      </div>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onAuth={onAuth} />}
    </div>
  );
}
