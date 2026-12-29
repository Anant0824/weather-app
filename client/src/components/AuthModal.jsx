import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api.js';

export default function AuthModal({ onClose, onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onAuth(await api(`/auth/${mode}`, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const field = (name, type) => (
    <input className="input" type={type} required minLength={name === 'password' ? 8 : undefined} placeholder={name === 'email' ? 'Email' : 'Password (8+ characters)'}
      value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
  );

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4">
      <form className="card w-full max-w-sm space-y-3" onSubmit={submit}>
        <div className="flex justify-between">
          <h2 className="text-lg font-semibold">{mode === 'login' ? 'Login' : 'Create account'}</h2>
          <button type="button" aria-label="Close" onClick={onClose}><X /></button>
        </div>
        {error && <p className="rounded-lg bg-red-500/15 p-2 text-sm text-red-300">{error}</p>}
        {field('email', 'email')}
        {field('password', 'password')}
        <button className="w-full rounded-lg bg-indigo-500 py-2 font-medium disabled:opacity-50" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}</button>
        <button type="button" className="w-full text-sm text-sky-400" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Register' : 'Have an account? Login'}
        </button>
      </form>
    </div>
  );
}
