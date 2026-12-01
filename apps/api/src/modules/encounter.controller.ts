import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createAuditLog } from '../lib/audit';

const createEncounterSchema = z.object({
  appointmentId: z.string().uuid(),
  notes: z.string().min(1, "Notes are required"),
  diagnosis: z.object({
    icdCode: z.string().min(1, "ICD Code required"),
    description: z.string().min(1, "Description required"),
  }),
  prescription: z.object({
    medication: z.string().min(1),
    dosage: z.string().min(1),
    frequency: z.string().min(1),
    duration: z.string().min(1),
  }),
});

export const createEncounter = async (req: AuthRequest, res: Response) => {
  try {
    const data = createEncounterSchema.parse(req.body);

    // 1. Get the appointment to find patient and doctor
    const appointment = await prisma.appointment.findUnique({
      where: { id: data.appointmentId },
    });

    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    }

    // 2. Create Encounter, Diagnosis, and Prescription in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const encounter = await tx.encounter.create({
        data: {
          appointmentId: data.appointmentId,
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          notes: data.notes,
        },
      });

      await tx.diagnosis.create({
        data: {
          encounterId: encounter.id,
          icdCode: data.diagnosis.icdCode,
          description: data.diagnosis.description,
        },
      });

      await tx.prescription.create({
        data: {
          encounterId: encounter.id,
          medication: data.prescription.medication,
          dosage: data.prescription.dosage,
          frequency: data.prescription.frequency,
          duration: data.prescription.duration,
        },
      });

      // 3. Mark appointment as completed
      await tx.appointment.update({
        where: { id: data.appointmentId },
        data: { status: 'COMPLETED' },
      });

      return encounter;
    });

    // AUDIT LOG
    await createAuditLog(req, req.user!.userId, 'CREATE_ENCOUNTER', 'Encounter', result.id);

    res.status(201).json({
      status: 'success',
      message: 'Encounter and prescription saved successfully',
      data: result,
    });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', errors: error.issues });
    }
    console.error('Encounter error:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};


// Get Patient's Full Medical History (For Doctor)
export const getPatientHistory = async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.params.patientId;

    // 1. Fetch Encounters, Diagnoses, Prescriptions for this patient
    const encounters = await prisma.encounter.findMany({
      where: { patientId },
      include: {
        diagnoses: true,
        prescriptions: true,
        doctor: { include: { user: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. AUDIT LOG: Record that this doctor viewed this patient's history
    await createAuditLog(
      req,
      req.user!.userId,
      'VIEW_PATIENT_HISTORY',
      'Patient',
      patientId
    );

    res.status(200).json({
      status: 'success',
      data: encounters,
    });

  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};