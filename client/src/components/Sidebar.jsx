import { Star, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

export default function Sidebar({ user, cities, onSelect, onDefault, onRemove, onMove }) {
  return (
    <aside className="card h-fit">
      <h2 className="mb-3 font-semibold">Saved cities</h2>
      {!user && <p className="text-sm text-[#94a3b8]">Log in to pin your favourite cities.</p>}
      {user && cities.length === 0 && <p className="text-sm text-[#94a3b8]">No cities yet. Search one and press Pin.</p>}
      <ul className="space-y-2">
        {cities.map((c, i) => (
          <li key={c.id} className="rounded-lg border border-[#334155] p-2">
            <button className="w-full truncate text-left hover:text-sky-400" onClick={() => onSelect(c.cityName)}>{c.cityName}</button>
            <div className="mt-1 flex items-center gap-3 text-[#94a3b8]">
              <button aria-label="Set as default" title="Set as default" onClick={() => onDefault(c.id)}><Star size={15} className={c.isDefault ? 'fill-sky-400 text-sky-400' : ''} /></button>
              {c.isDefault && <span className="text-xs text-sky-400">Default</span>}
              <button className="ml-auto disabled:opacity-30" aria-label="Move up" disabled={i === 0} onClick={() => onMove(i, -1)}><ChevronUp size={15} /></button>
              <button className="disabled:opacity-30" aria-label="Move down" disabled={i === cities.length - 1} onClick={() => onMove(i, 1)}><ChevronDown size={15} /></button>
              <button aria-label="Remove" onClick={() => onRemove(c.id)}><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
