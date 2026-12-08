import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';
import validateAppointment from '../middleware/validateAppointment.js';
import appointmentEvents from '../events/appointmentEvents.js';
import { STATUS_FLOW } from '../constants.js';
import { resolveDoctor } from './doctorRoutes.js';

const router = Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.appointmentInput;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) return res.status(400).json({ success: false, message: 'Doctor does not exist or is not available.' });

    const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
    if (clash) return res.status(409).json({ success: false, message: 'This doctor is already booked for the selected slot.' });

    const fee = Math.round(doctor.consultationFee * (visitType === 'video' ? 0.8 : 1));
    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    const appointment = await Appointment.create({
      appointmentNo, patientId: req.user.id, doctorId, date, timeSlot, visitType, fee, status: 'booked'
    });

    // Fire-and-forget: the response does not wait for the 2-second reminder.
    appointmentEvents.emit('appointment-booked', {
      appointmentNo, doctorName: doctor.name, date: date.toISOString().slice(0, 10), timeSlot
    });

    return res.status(201).json({ success: true, message: 'Appointment booked.', appointment });
  } catch (error) { next(error); }
});

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });
    return res.json({ success: true, appointments });
  } catch (error) { next(error); }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (appointment.patientId.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'You can cancel only your own appointment.' });
    if (appointment.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    return res.json({ success: true, appointment });
  } catch (error) { next(error); }
});

router.get('/doctor/my', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await resolveDoctor(req.user.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'No doctor profile is linked to this account. Ensure the doctor user name matches the seeded doctor name.' });
    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization consultationFee isAvailable')
      .sort({ date: 1, timeSlot: 1, createdAt: 1 });
    return res.json({ success: true, doctor, appointments });
  } catch (error) { next(error); }
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await resolveDoctor(req.user.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor profile not found.' });
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (appointment.doctorId.toString() !== doctor._id.toString()) return res.status(403).json({ success: false, message: 'You can update only your own patients.' });
    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    const requested = req.body.status;
    if (currentIndex < 0 || requested !== STATUS_FLOW[currentIndex + 1]) {
      return res.status(400).json({ success: false, message: 'Status must move forward exactly one step.' });
    }
    appointment.status = requested;
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name specialization consultationFee isAvailable');
    return res.json({ success: true, appointment });
  } catch (error) { next(error); }
});

export default router;
