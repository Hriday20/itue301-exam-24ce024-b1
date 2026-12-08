import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      if (mode === 'register') {
        await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(form) });
      }
      const result = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email: form.email, password: form.password }) });
      login(result);
      navigate(result.user.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <section className="panel narrow"><div className="eyebrow">YOUR HEALTH, ON YOUR SCHEDULE</div><h1>{mode === 'login' ? 'Welcome to MediSlot' : 'Create patient account'}</h1>
    <form onSubmit={submit} className="form">
      {mode === 'register' && <><label>Name<input name="name" value={form.name} onChange={update} required /></label><label>Phone (10 digits)<input name="phone" pattern="[0-9]{10}" value={form.phone} onChange={update} required /></label></>}
      <label>Email<input type="email" name="email" value={form.email} onChange={update} required /></label>
      <label>Password<input type="password" name="password" minLength="6" value={form.password} onChange={update} required /></label>
      {error && <p className="error">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}</button>
    </form>
    <p>{mode === 'login' ? 'New patient?' : 'Already registered?'} <button className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create account' : 'Login'}</button></p>
  </section>;
}
