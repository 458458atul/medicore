import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createAuditLog } from '../lib/audit';

const bookAppointmentSchema = z.object({
  patientId: z.string().uuid("Invalid patient ID"),
  doctorId: z.string().uuid("Invalid doctor ID"),
  startTime: z.string().transform((str) => new Date(str)),
  endTime: z.string().transform((str) => new Date(str)),
  reason: z.string().optional(),
});

export const bookAppointment = async (req: AuthRequest, res: Response) => {
  try {
    const data = bookAppointmentSchema.parse(req.body);

    if (data.startTime >= data.endTime) {
      return res.status(400).json({
        status: 'error',
        message: 'Start time must be before end time',
      });
    }

    const overlappingAppointment = await prisma.appointment.findFirst({
      where: {
        doctorId: data.doctorId,
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        OR: [
          {
            startTime: { lt: data.endTime },
            endTime: { gt: data.startTime },
          },
        ],
      },
    });

    if (overlappingAppointment) {
      // AUDIT LOG: Failed booking attempt
      if (req.user) {
        await createAuditLog(req, req.user.userId, 'BOOK_APPOINTMENT_FAILED', 'Appointment', data.doctorId);
      }

      return res.status(409).json({
        status: 'error',
        message: 'Doctor is not available at this time. Appointment overlaps with an existing one.',
        conflictingAppointment: {
          startTime: overlappingAppointment.startTime,
          endTime: overlappingAppointment.endTime,
        },
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        startTime: data.startTime,
        endTime: data.endTime,
        reason: data.reason,
        status: 'SCHEDULED',
      },
    });

    // AUDIT LOG: Successful booking
    if (req.user) {
      await createAuditLog(req, req.user.userId, 'BOOK_APPOINTMENT_SUCCESS', 'Appointment', appointment.id);
    }

    res.status(201).json({
      status: 'success',
      message: 'Appointment booked successfully',
      data: appointment,
    });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', errors: error.issues });
    }
    console.error('Booking error:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// Get All Appointments (For Admin Dashboard)
export const getAllAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await prisma.appointment.findMany({
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
      orderBy: { startTime: 'desc' },
    });
    res.status(200).json({ status: 'success', data: appointments });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};



// Get My Appointments (For Patient Dashboard)
export const getMyAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!patient) {
      return res.status(404).json({ status: 'error', message: 'Patient profile not found' });
    }

    const appointments = await prisma.appointment.findMany({
      where: { patientId: patient.id },
      include: {
        doctor: { include: { user: true, department: true } },
      },
      orderBy: { startTime: 'desc' },
    });

    res.status(200).json({ status: 'success', data: appointments });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// Get Doctor's Appointments
export const getDoctorAppointments = async (req: AuthRequest, res: Response) => {
  try {
    // Find doctor profile
    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!doctor) {
      return res.status(404).json({ status: 'error', message: 'Doctor profile not found' });
    }

    const appointments = await prisma.appointment.findMany({
      where: { doctorId: doctor.id },
      include: {
        patient: { include: { user: true } },
      },
      orderBy: { startTime: 'asc' },
    });

    res.status(200).json({ status: 'success', data: appointments });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};