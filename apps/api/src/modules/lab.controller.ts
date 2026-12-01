import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createAuditLog } from '../lib/audit';

const createLabOrderSchema = z.object({
  encounterId: z.string().uuid(),
  testName: z.string().min(2, "Test name required"),
});

// Doctor creates a lab order
export const createLabOrder = async (req: AuthRequest, res: Response) => {
  try {
    const data = createLabOrderSchema.parse(req.body);

    // Verify encounter exists
    const encounter = await prisma.encounter.findUnique({ where: { id: data.encounterId } });
    if (!encounter) return res.status(404).json({ status: 'error', message: 'Encounter not found' });

    const labOrder = await prisma.labOrder.create({
      data: {
        encounterId: data.encounterId,
        testName: data.testName,
        status: 'PENDING',
      },
    });

    await createAuditLog(req, req.user!.userId, 'CREATE_LAB_ORDER', 'LabOrder', labOrder.id);

    res.status(201).json({ status: 'success', data: labOrder });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ status: 'error', errors: error.issues });
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// Lab Tech views all pending orders
export const getLabOrders = async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.labOrder.findMany({
      include: {
        encounter: {
          include: {
            patient: { include: { user: true } },
            doctor: { include: { user: true } },
          }
        }
      },
      orderBy: { orderedAt: 'desc' },
    });
    res.status(200).json({ status: 'success', data: orders });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// FHIR Integration Mock (Assessment 08 requirement)
export const getFhirPatient = async (req: AuthRequest, res: Response) => {
  try {
    const patientId = req.params.id;
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      include: { user: true },
    });

    if (!patient) return res.status(404).json({ status: 'error', message: 'Patient not found' });

    // Convert to FHIR format
    const fhirPatient = {
      resourceType: "Patient",
      id: patient.id,
      active: true,
      name: [{ family: patient.user.lastName, given: [patient.user.firstName] }],
      telecom: [{ system: "phone", value: patient.phone }],
      gender: patient.gender.toLowerCase(),
      birthDate: patient.dateOfBirth.toISOString().split('T')[0],
    };

    res.status(200).json(fhirPatient);
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

const submitLabResultSchema = z.object({
  labOrderId: z.string().uuid(),
  value: z.string().min(1, "Value required"),
  unit: z.string().min(1, "Unit required"),
  referenceRange: z.string().min(1, "Reference range required"),
  isAbnormal: z.boolean().optional(),
});

// Lab Technician submits result
export const submitLabResult = async (req: AuthRequest, res: Response) => {
  try {
    const data = submitLabResultSchema.parse(req.body);

    // 1. Check if lab order exists
    const labOrder = await prisma.labOrder.findUnique({ where: { id: data.labOrderId } });
    if (!labOrder) return res.status(404).json({ status: 'error', message: 'Lab order not found' });

    // 2. Create Result and update order status in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const labResult = await tx.labResult.create({
        data: {
          labOrderId: data.labOrderId,
          value: data.value,
          unit: data.unit,
          referenceRange: data.referenceRange,
          isAbnormal: data.isAbnormal || false,
        },
      });

      await tx.labOrder.update({
        where: { id: data.labOrderId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });

      return labResult;
    });

    await createAuditLog(req, req.user!.userId, 'SUBMIT_LAB_RESULT', 'LabOrder', data.labOrderId);

    res.status(201).json({ status: 'success', message: 'Lab result saved', data: result });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ status: 'error', errors: error.issues });
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};