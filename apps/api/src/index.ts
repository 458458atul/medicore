import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Controllers
import { registerPatient, getMyProfile, getAllPatients } from './modules/patient.controller';
import { login } from './modules/auth.controller';
import { authenticate, authorize } from './middleware/auth.middleware';
import { createDepartment, registerDoctor, getDepartments, getAllDoctors } from './modules/admin.controller';
import { bookAppointment, getAllAppointments, getMyAppointments, getDoctorAppointments } from './modules/appointment.controller';
import { createEncounter, getPatientHistory } from './modules/encounter.controller';
import { createLabOrder, getLabOrders, getFhirPatient, submitLabResult } from './modules/lab.controller';
import { createInvoice } from './modules/billing.controller';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

// Middleware
app.use(cors());
app.use(express.json());

// Health Check Route
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'success', message: 'MediCore API is running smoothly' });
});

// Public Routes
app.post('/api/v1/patients/register', registerPatient);
app.post('/api/v1/auth/login', login);

// Protected Patient Routes
app.get('/api/v1/patients/me', authenticate, authorize('PATIENT'), getMyProfile);
app.get('/api/v1/appointments/me', authenticate, authorize('PATIENT'), getMyAppointments);
app.get('/api/v1/patients/:patientId/history', authenticate, authorize('DOCTOR'), getPatientHistory);

// Admin Routes (List fetch & Create)
app.get('/api/v1/departments', authenticate, authorize('ADMIN'), getDepartments);
app.get('/api/v1/patients', authenticate, authorize('ADMIN', 'RECEPTIONIST'), getAllPatients);
app.get('/api/v1/doctors', authenticate, authorize('ADMIN', 'RECEPTIONIST'), getAllDoctors);
app.post('/api/v1/departments', authenticate, authorize('ADMIN'), createDepartment);
app.post('/api/v1/doctors/register', authenticate, authorize('ADMIN'), registerDoctor);

// Appointment Routes
app.post('/api/v1/appointments', authenticate, authorize('ADMIN', 'RECEPTIONIST'), bookAppointment);
app.get('/api/v1/appointments', authenticate, authorize('ADMIN', 'RECEPTIONIST'), getAllAppointments);
app.get('/api/v1/appointments/doctor', authenticate, authorize('DOCTOR'), getDoctorAppointments);

// Clinical Routes
app.post('/api/v1/encounters', authenticate, authorize('DOCTOR'), createEncounter);

// Lab Routes
app.post('/api/v1/lab-orders', authenticate, authorize('DOCTOR'), createLabOrder);
app.get('/api/v1/lab-orders', authenticate, authorize('LAB_TECHNICIAN', 'DOCTOR', 'ADMIN'), getLabOrders);
app.post('/api/v1/lab-results', authenticate, authorize('LAB_TECHNICIAN'), submitLabResult);

// Billing Route
app.post('/api/v1/invoices', authenticate, authorize('BILLING_OFFICER', 'ADMIN'), createInvoice);

// FHIR Route
app.get('/api/v1/fhir/Patient/:id', authenticate, getFhirPatient);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ status: 'error', message: `Route ${req.originalUrl} not found` });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 MediCore API Server running on http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/v1/health`);
});