import { Droplets, Wind, Gauge, Eye, Thermometer, Pin, PinOff } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { temp, wind } from '../api.js';

const icon = (code) => `https://openweathermap.org/img/wn/${code}@2x.png`;

export function Skeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Loading">
      {['h-64', 'h-36', 'h-72'].map((h) => <div key={h} className={`card ${h}`} />)}
    </div>
  );
}

export function Hero({ data, prefs, pinned, canPin, onPin }) {
  const c = data.current;
  const stats = [
    [Thermometer, 'Feels like', temp(c.feelsLike, prefs.unitPref)],
    [Droplets, 'Humidity', `${c.humidity}%`],
    [Wind, 'Wind', wind(c.wind, prefs.windPref)],
    [Gauge, 'Pressure', `${c.pressure} hPa`],
    [Eye, 'Visibility', c.visibility == null ? '—' : `${(c.visibility / 1000).toFixed(1)} km`],
  ];
  return (
    <section className="card bg-gradient-to-br from-indigo-500/20 to-sky-500/10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{data.city}, {data.country}</h2>
          <p className="text-xs text-[#94a3b8]">Updated {new Date(data.updatedAt).toLocaleTimeString()} · {data.source}</p>
        </div>
        {canPin && (
          <button className="btn flex items-center gap-2" onClick={onPin}>{pinned ? <><PinOff size={16} /> Unpin</> : <><Pin size={16} /> Pin</>}</button>
        )}
      </div>
      <div className="my-3 flex items-center gap-3">
        <img src={icon(c.icon)} alt={c.description} className="h-24 w-24" />
        <div>
          <p className="text-6xl font-bold">{temp(c.temp, prefs.unitPref)}</p>
          <p className="capitalize text-[#94a3b8]">{c.description}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([Icon, label, value]) => (
          <div key={label} className="rounded-xl border border-[#334155] bg-[#111827]/60 p-3">
            <p className="flex items-center gap-1 text-xs text-[#94a3b8]"><Icon size={14} /> {label}</p>
            <p className="mt-1 font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Forecast({ data, prefs }) {
  return (
    <section className="card">
      <h3 className="mb-3 font-semibold">Next 24 hours</h3>
      <div className="flex gap-3 overflow-x-auto">
        {data.forecast.map((f) => (
          <div key={f.time} className="min-w-[84px] rounded-xl border border-[#334155] p-2 text-center">
            <p className="text-xs text-[#94a3b8]">{new Date((f.time + data.timezone) * 1000).toLocaleTimeString([], { hour: 'numeric', timeZone: 'UTC' })}</p>
            <img src={icon(f.icon)} alt={f.condition} className="mx-auto h-12 w-12" />
            <p className="font-medium">{temp(f.temp, prefs.unitPref)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Trend({ history, prefs }) {
  const rows = history.map((h) => ({
    date: h.date.slice(5),
    Temperature: Math.round(prefs.unitPref === 'imperial' ? (h.temp * 9) / 5 + 32 : h.temp),
    Humidity: h.humidity,
  }));
  return (
    <section className="card">
      <h3 className="font-semibold">7-day trend</h3>
      <p className="mb-3 text-xs text-[#94a3b8]">Built from daily snapshots saved by this app, so it fills up one day at a time.</p>
      {rows.length === 0 ? (
        <p className="text-sm text-[#94a3b8]">No history yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={rows}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
            <XAxis dataKey="date" stroke="#94a3b8" />
            <YAxis yAxisId="t" stroke="#38bdf8" width={35} />
            <YAxis yAxisId="h" orientation="right" stroke="#818cf8" width={35} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155' }} />
            <Legend />
            <Line yAxisId="t" dataKey="Temperature" stroke="#38bdf8" strokeWidth={2} />
            <Line yAxisId="h" dataKey="Humidity" stroke="#818cf8" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
