import { useState } from 'react';
import { CloudSun, Search, LogOut, User } from 'lucide-react';

export default function TopBar({ user, recent, prefs, onSearch, onPrefs, onLogin, onLogout }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  const submit = (city) => {
    if (!city.trim()) return;
    onSearch(city.trim());
    setText('');
    setOpen(false);
    document.activeElement?.blur();
  };

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-[#334155] bg-[#111827] px-4 py-3">
      <h1 className="flex items-center gap-2 text-lg font-semibold"><CloudSun className="text-sky-400" /> SkyCast</h1>
      <form className="relative order-last w-full sm:order-none sm:mx-auto sm:max-w-md sm:flex-1" onSubmit={(e) => { e.preventDefault(); submit(text); }}>
        <Search size={16} className="absolute left-3 top-3 text-[#94a3b8]" />
        <input className="input pl-9" placeholder="Search a city…" aria-label="Search a city" value={text}
          onChange={(e) => setText(e.target.value)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
        {open && recent.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full rounded-lg border border-[#334155] bg-[#1e293b] py-1 shadow-xl">
            <li className="px-3 py-1 text-xs text-[#94a3b8]">Recent searches</li>
            {recent.map((c) => (
              <li key={c}><button type="button" className="w-full px-3 py-1.5 text-left hover:bg-[#334155]" onMouseDown={(e) => e.preventDefault()} onClick={() => submit(c)}>{c}</button></li>
            ))}
          </ul>
        )}
      </form>
      <div className="ml-auto flex items-center gap-2 sm:ml-0">
        <button className="btn" onClick={() => onPrefs({ unitPref: prefs.unitPref === 'metric' ? 'imperial' : 'metric' })}>{prefs.unitPref === 'metric' ? '°C' : '°F'}</button>
        <button className="btn" onClick={() => onPrefs({ windPref: prefs.windPref === 'kmh' ? 'mph' : 'kmh' })}>{prefs.windPref === 'kmh' ? 'km/h' : 'mph'}</button>
        {user ? (
          <div className="relative">
            <button className="btn" aria-label="Account menu" onClick={() => setMenu(!menu)}><User size={18} /></button>
            {menu && (
              <div className="card absolute right-0 z-20 mt-1 w-56 !p-3">
                <p className="truncate text-sm text-[#94a3b8]">{user.email}</p>
                <button className="btn mt-2 flex w-full items-center gap-2" onClick={() => { setMenu(false); onLogout(); }}><LogOut size={16} /> Logout</button>
              </div>
            )}
          </div>
        ) : (
          <button className="btn" onClick={onLogin}>Login / Register</button>
        )}
      </div>
    </header>
  );
}
