import { Router } from 'express';
import NodeCache from 'node-cache';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';

const router = Router();
const cache = new NodeCache({ stdTTL: 60, checkperiod: 15 });
const DOCTORS_KEY = 'doctors:all';

export async function resolveDoctor(userId) {
  let doctor = await Doctor.findOne({ userId });
  if (doctor) return doctor;
  const user = await User.findById(userId).select('name');
  if (!user) return null;
  // Backward-compatible first-login link for the seeded doctor account.
  doctor = await Doctor.findOne({ name: user.name });
  if (doctor && !doctor.userId) {
    doctor.userId = user._id;
    await doctor.save();
  }
  return doctor;
}

router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(DOCTORS_KEY);
    if (cached) { res.set('X-Cache', 'HIT'); return res.json({ success: true, doctors: cached }); }
    const doctors = await Doctor.find().select('name specialization consultationFee isAvailable').sort({ name: 1 }).lean();
    cache.set(DOCTORS_KEY, doctors);
    res.set('X-Cache', 'MISS');
    return res.json({ success: true, doctors });
  } catch (error) { next(error); }
});

router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const ownDoctor = await resolveDoctor(req.user.id);
    if (!ownDoctor || ownDoctor._id.toString() !== req.params.id) {
      return res.status(403).json({ success: false, message: 'You can update only your own doctor profile.' });
    }
    if (typeof req.body.isAvailable !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isAvailable must be a boolean.' });
    }
    ownDoctor.isAvailable = req.body.isAvailable;
    await ownDoctor.save();
    cache.del(DOCTORS_KEY);
    return res.json({ success: true, doctor: ownDoctor });
  } catch (error) { next(error); }
});

export default router;
