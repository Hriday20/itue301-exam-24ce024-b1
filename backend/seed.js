import 'dotenv/config';
import { connectDB } from './config/db.js';
import Doctor from './models/Doctor.js';

await connectDB();
const doctors = [
  { name: 'Dr. Aisha Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Neel Patel', specialization: 'Orthopedics', consultationFee: 650, isAvailable: false }
];

for (const doctor of doctors) {
  await Doctor.updateOne({ name: doctor.name }, { $set: doctor }, { upsert: true });
}
console.log('[SEED] Three doctors inserted/updated.');
process.exit(0);
