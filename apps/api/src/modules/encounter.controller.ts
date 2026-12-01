import { Response } from 'express';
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

    const appointment = await prisma.appointment.findUnique({
      where: { id: data.appointmentId },
    });

    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    }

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

      await tx.appointment.update({
        where: { id: data.appointmentId },
        data: { status: 'COMPLETED' },
      });

      return encounter;
    });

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

export const getPatientHistory = async (req: AuthRequest, res: Response) => {
  try {
    // Yahan Type Casting (as string) add ki gayi hai
    const patientId = req.params.patientId as string;

    const encounters = await prisma.encounter.findMany({
      where: { patientId: patientId }, // Yahan bhi string pass ho rahi hai
      include: {
        diagnoses: true,
        prescriptions: true,
        doctor: { include: { user: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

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