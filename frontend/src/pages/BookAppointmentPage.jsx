import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ doctorId: '', date: '', timeSlot: '09:00', visitType: 'in-person' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiRequest('/doctors').then(data => setDoctors(data.doctors || [])).catch(err => { setError(err.message); if (err.status === 401) logout(); }).finally(() => setLoading(false));
  }, []);
  const selectedDoctor = doctors.find(d => d._id === form.doctorId);
  const payableFee = useMemo(() => selectedDoctor ? Math.round(selectedDoctor.consultationFee * (form.visitType === 'video' ? 0.8 : 1)) : 0, [selectedDoctor, form.visitType]);

  async function submit(e) {
    e.preventDefault(); setMessage(''); setError('');
    try {
      const data = await apiRequest('/appointments', { token, method: 'POST', body: JSON.stringify(form) });
      setMessage(`Appointment booked successfully. Appointment No: ${data.appointment.appointmentNo}`);
    } catch (err) { setError(err.message); if (err.status === 401) logout(); }
  }
  if (loading) return <p>Loading doctors…</p>;
  return <section className="panel"><h1>Book an appointment</h1><form className="form grid-form" onSubmit={submit}>
    <label>Doctor<select required value={form.doctorId} onChange={e => setForm({ ...form, doctorId: e.target.value })}><option value="">Select doctor</option>{doctors.map(d => <option key={d._id} value={d._id} disabled={!d.isAvailable}>{d.name} — {d.specialization} {!d.isAvailable ? '(Unavailable)' : `· ₹${d.consultationFee}`}</option>)}</select></label>
    <label>Date<input type="date" required min={new Date().toISOString().slice(0,10)} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
    <label>Time slot<select value={form.timeSlot} onChange={e => setForm({ ...form, timeSlot: e.target.value })}>{slots.map(s => <option key={s}>{s}</option>)}</select></label>
    <label>Visit type<select value={form.visitType} onChange={e => setForm({ ...form, visitType: e.target.value })}><option value="in-person">In-person</option><option value="video">Video</option></select></label>
    <p className="fee">Payable fee: ₹{payableFee}</p>
    {error && <p className="error">{error}</p>}{message && <p className="success">{message}</p>}
    <button disabled={!selectedDoctor || !selectedDoctor.isAvailable}>Book appointment</button>
  </form></section>;
}
