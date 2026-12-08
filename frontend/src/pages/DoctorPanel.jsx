import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const NEXT = { booked: ['checked-in', 'Check in'], 'checked-in': ['in-consultation', 'Start consultation'], 'in-consultation': ['completed', 'Complete visit'] };
const formatDate = value => new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // Keep cancelled records out of the working schedule unless the doctor asks to see them.
  const [appointmentFilter, setAppointmentFilter] = useState('active');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await apiRequest('/appointments/doctor/my', { token });
      setDoctor(data.doctor); setAppointments(data.appointments || []);
    } catch (err) { setError(err.message); if (err.status === 401) logout(); }
    finally { setLoading(false); }
  }, [token, logout]);
  useEffect(() => { load(); }, [load]);

  const today = new Date().toISOString().slice(0, 10);
  const activeAppointments = useMemo(() => appointments.filter(a => a.status !== 'cancelled'), [appointments]);
  const visibleAppointments = useMemo(() => {
    if (appointmentFilter === 'cancelled') return appointments.filter(a => a.status === 'cancelled');
    if (appointmentFilter === 'all') return appointments;
    return activeAppointments;
  }, [appointments, activeAppointments, appointmentFilter]);
  const stats = useMemo(() => ({ total: activeAppointments.length, today: activeAppointments.filter(a => new Date(a.date).toISOString().slice(0,10) === today).length, pending: activeAppointments.filter(a => ['booked','checked-in','in-consultation'].includes(a.status)).length, completed: activeAppointments.filter(a => a.status === 'completed').length }), [activeAppointments, today]);

  async function toggleAvailability() {
    try {
      const data = await apiRequest(`/doctors/${doctor._id}`, { token, method: 'PATCH', body: JSON.stringify({ isAvailable: !doctor.isAvailable }) });
      setDoctor(data.doctor); setNotice(`You are now ${data.doctor.isAvailable ? 'available' : 'unavailable'} for new bookings.`);
    } catch (err) { setError(err.message); }
  }
  async function advance(appointment) {
    const [nextStatus] = NEXT[appointment.status] || [];
    if (!nextStatus) return;
    setBusyId(appointment._id); setError(''); setNotice('');
    try {
      const data = await apiRequest(`/appointments/${appointment._id}/status`, { token, method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      setAppointments(current => current.map(a => a._id === appointment._id ? data.appointment : a));
      setNotice(`Appointment ${appointment.appointmentNo} updated to ${nextStatus}.`);
    } catch (err) { setError(err.message); }
    finally { setBusyId(''); }
  }

  if (loading) return <div className="loading-panel">Loading your clinical dashboard…</div>;
  return <section className="dashboard-page">
    <div className="dashboard-hero"><div><span className="eyebrow">CLINIC WORKSPACE</span><h1>Good day, {doctor?.name || 'Doctor'}</h1><p>Manage your schedule and move each visit through its next step.</p></div>
      {doctor && <div className="availability-box"><span className={`availability-dot ${doctor.isAvailable ? 'online' : ''}`} /><div><strong>{doctor.isAvailable ? 'Accepting appointments' : 'Not accepting bookings'}</strong><small>Booking availability</small></div><button className={doctor.isAvailable ? 'button-light' : 'button-primary'} onClick={toggleAvailability}>{doctor.isAvailable ? 'Go unavailable' : 'Go available'}</button></div>}
    </div>
    {error && <div className="alert error-alert">{error}</div>}{notice && <div className="alert success-alert">{notice}</div>}
    <div className="stat-grid">
      <div className="stat-card"><span>Total appointments</span><strong>{stats.total}</strong><small>Excluding cancelled visits</small></div>
      <div className="stat-card"><span>Today's visits</span><strong>{stats.today}</strong><small>Scheduled for today</small></div>
      <div className="stat-card"><span>In progress</span><strong>{stats.pending}</strong><small>Awaiting completion</small></div>
      <div className="stat-card"><span>Completed</span><strong>{stats.completed}</strong><small>Finished visits</small></div>
    </div>
    <div className="section-title-row"><div><span className="eyebrow">YOUR SCHEDULE</span><h2>Patient appointments</h2></div><div className="schedule-controls"><label className="schedule-filter">Show <select value={appointmentFilter} onChange={e => setAppointmentFilter(e.target.value)}><option value="active">Active appointments</option><option value="cancelled">Cancelled only</option><option value="all">All appointments</option></select></label><button className="button-secondary" onClick={load}>Refresh</button></div></div>
    {!visibleAppointments.length ? <div className="empty-state"><div className="empty-icon">✓</div><h3>{appointmentFilter === 'cancelled' ? 'No cancelled appointments' : appointments.length ? 'No appointments in this view' : 'No appointments yet'}</h3><p>{appointmentFilter === 'cancelled' ? 'Cancelled bookings will appear here and remain available for your records.' : 'New patient bookings assigned to you will appear here.'}</p></div> : <div className="doctor-appointment-list">{visibleAppointments.map(a => <article className="doctor-appointment" key={a._id}>
      <div className="appointment-time"><strong>{a.timeSlot}</strong><span>{formatDate(a.date)}</span></div>
      <div className="patient-details"><strong>{a.patientId?.name || 'Patient'}</strong><span>{a.patientId?.phone || a.patientId?.email || 'Contact unavailable'}</span><small>{a.appointmentNo} · {a.visitType} · ₹{a.fee}</small></div>
      <span className={`badge status-${a.status}`}>{a.status}</span>
      <div className="appointment-action">{NEXT[a.status] ? <button disabled={busyId === a._id} onClick={() => advance(a)}>{busyId === a._id ? 'Updating…' : NEXT[a.status][1]}</button> : <span className="finished-label">{a.status === 'completed' ? 'Visit completed' : a.status}</span>}</div>
    </article>)}</div>}
  </section>;
}
