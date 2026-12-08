import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import requestLogger from './middleware/requestLogger.js';
import authRoutes from './routes/authRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import { notFound, errorHandler } from './middleware/errors.js';
import './listeners/reminderListener.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(requestLogger);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'MediSlot API is running.' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5003;
try {
  await connectDB();
  app.listen(PORT, () => console.log(`[SERVER] MediSlot API listening on ${PORT}`));
} catch (error) {
  console.error('[SERVER] Startup failed:', error.message);
  process.exit(1);
}
