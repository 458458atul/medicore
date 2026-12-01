import { bookAppointment, getAllAppointments, getMyAppointments } from './modules/appointment.controller';
import { bookAppointment, getAllAppointments } from './modules/appointment.controller';
import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { registerPatient, getMyProfile } from './modules/patient.controller';
import { login } from './modules/auth.controller';
import { authenticate, authorize } from './middleware/auth.middleware';
import { createDepartment, registerDoctor } from './modules/admin.controller';
import { bookAppointment } from './modules/appointment.controller';

import { createInvoice } from './modules/billing.controller';


import { createLabOrder, getLabOrders, getFhirPatient, submitLabResult } from './modules/lab.controller';

import { createEncounter } from './modules/encounter.controller';

import { createLabOrder, getLabOrders, getFhirPatient } from './modules/lab.controller';

import { createEncounter, getPatientHistory } from './modules/encounter.controller';

import { bookAppointment, getAllAppointments, getMyAppointments, getDoctorAppointments } from './modules/appointment.controller';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health Check Route
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'MediCore API is running smoothly',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/v1/appointments', authenticate, authorize('ADMIN', 'RECEPTIONIST', 'DOCTOR'), getAllAppointments);

app.get('/api/v1/appointments/me', authenticate, authorize('PATIENT'), getMyAppointments);


// Lab & FHIR Routes
app.post('/api/v1/lab-orders', authenticate, authorize('DOCTOR'), createLabOrder);
app.get('/api/v1/lab-orders', authenticate, authorize('LAB_TECHNICIAN', 'DOCTOR', 'ADMIN'), getLabOrders);
app.get('/api/v1/fhir/Patient/:id', authenticate, getFhirPatient); // FHIR standard


app.post('/api/v1/invoices', authenticate, authorize('BILLING_OFFICER', 'ADMIN'), createInvoice);



// Public Routes
app.post('/api/v1/patients/register', registerPatient);
app.post('/api/v1/auth/login', login);

// Protected Routes
app.get('/api/v1/patients/me', authenticate, authorize('PATIENT'), getMyProfile);



app.get('/api/v1/patients/:patientId/history', authenticate, authorize('DOCTOR'), getPatientHistory);


app.get('/api/v1/appointments/doctor', authenticate, authorize('DOCTOR'), getDoctorAppointments);


// Admin Routes
app.post('/api/v1/departments', authenticate, authorize('ADMIN'), createDepartment);
app.post('/api/v1/doctors/register', authenticate, authorize('ADMIN'), registerDoctor);



app.post('/api/v1/lab-results', authenticate, authorize('LAB_TECHNICIAN'), submitLabResult);


app.post('/api/v1/encounters', authenticate, authorize('DOCTOR'), createEncounter);

// Appointment Routes (Only Receptionist or Admin can book)
app.post('/api/v1/appointments', authenticate, authorize('ADMIN', 'RECEPTIONIST'), bookAppointment);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 MediCore API Server running on http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/v1/health`);
});