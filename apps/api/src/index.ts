import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';

// Controllers
import { registerPatient, getMyProfile } from './modules/patient.controller';
import { login } from './modules/auth.controller';
import { authenticate, authorize } from './middleware/auth.middleware';
import { createDepartment, registerDoctor } from './modules/admin.controller';
import { bookAppointment, getAllAppointments, getMyAppointments, getDoctorAppointments } from './modules/appointment.controller';
import { createEncounter, getPatientHistory } from './modules/encounter.controller';
import { createLabOrder, getLabOrders, getFhirPatient, submitLabResult } from './modules/lab.controller';
import { createInvoice } from './modules/billing.controller';

dotenv.config();

const app = express();

const PORT = process.env.PORT || process.env.API_PORT || 5000;
// Middleware
app.use(cors());
app.use(express.json());

// Swagger API Documentation (Route: /docs)
const swaggerDocument = YAML.load(path.join(__dirname, '../../../docs/openapi.yaml'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Health Check Route
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'MediCore API is running smoothly',
    timestamp: new Date().toISOString()
  });
});

// Public Routes
app.post('/api/v1/patients/register', registerPatient);
app.post('/api/v1/auth/login', login);

// Protected Patient Routes
app.get('/api/v1/patients/me', authenticate, authorize('PATIENT'), getMyProfile);
app.get('/api/v1/appointments/me', authenticate, authorize('PATIENT'), getMyAppointments);
app.get('/api/v1/patients/:patientId/history', authenticate, authorize('DOCTOR'), getPatientHistory);

// Admin Routes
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
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// Start Server
app.listen(PORT,'0.0.0.0', () => {
  console.log(`🚀 MediCore API Server running on http://localhost:${PORT}`);
  console.log(`📚 API Docs available at http://localhost:${PORT}/docs`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/v1/health`);
});