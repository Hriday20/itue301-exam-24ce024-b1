import mongoose from 'mongoose';
import { TIME_SLOTS, VISIT_TYPES } from '../constants.js';

export default function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;
  if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ success: false, message: 'A valid doctorId is required.' });
  const parsed = new Date(date);
  if (!date || Number.isNaN(parsed.getTime())) return res.status(400).json({ success: false, message: 'A valid date is required.' });
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const normalized = new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
  if (normalized < today) return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past.' });
  if (!TIME_SLOTS.includes(timeSlot)) return res.status(400).json({ success: false, message: 'Invalid time slot.' });
  if (!VISIT_TYPES.includes(visitType)) return res.status(400).json({ success: false, message: 'Invalid visit type.' });
  req.appointmentInput = { doctorId, date: normalized, timeSlot, visitType };
  next();
}
