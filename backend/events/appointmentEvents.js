import { EventEmitter } from 'node:events';

class AppointmentEvents extends EventEmitter {}
const appointmentEvents = new AppointmentEvents();
export default appointmentEvents;
