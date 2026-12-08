import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    let active = true;
    apiRequest('/appointments/my', { token }).then(data => { if (active) setAppointments(data.appointments || []); })
      .catch(err => {
        if (!active) return;
        setError('Unable to load your appointments. Please try again.');
        if (err.status === 401) { logout(); navigate('/'); }
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const filtered = useMemo(() => appointments.filter(a =>
    (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  ), [appointments, status, type]);

  async function cancel(appointmentNo) {
    const selected = appointments.find(a => a.appointmentNo === appointmentNo);
    if (!selected) return;
    try {
      const data = await apiRequest(`/appointments/${selected._id}/cancel`, { token, method: 'PATCH' });
      setAppointments(current => current.map(a => a._id === data.appointment._id ? data.appointment : a));
    } catch (err) { setError(err.message); if (err.status === 401) { logout(); navigate('/'); } }
  }

  if (loading) return <p>Loading your appointments…</p>;
  return <section><div className="page-heading"><div><span className="eyebrow">YOUR HEALTH HUB</span><h1>My appointments</h1></div><div className="filters">
    <label>Status<select value={status} onChange={e => setStatus(e.target.value)}>{['All','booked','checked-in','in-consultation','completed','cancelled'].map(s => <option key={s}>{s}</option>)}</select></label>
    <label>Visit type<select value={type} onChange={e => setType(e.target.value)}>{['All','in-person','video'].map(s => <option key={s}>{s}</option>)}</select></label>
  </div></div>
  {error && <p className="error">{error}</p>}
  <div className="cards">{filtered.map(a => <AppointmentCard key={a._id} appointmentNo={a.appointmentNo} doctorName={a.doctorId?.name} date={a.date} timeSlot={a.timeSlot} visitType={a.visitType} status={a.status} fee={a.fee} onCancel={cancel} />)}</div>
  {!filtered.length && <div className="empty-state"><div className="empty-icon">▦</div><h3>No appointments found</h3><p>Try changing your filters or book a new visit.</p></div>}
  </section>;
}
