import { Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';

// Validation Schema
const registerPatientSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().transform((str) => new Date(str)),
  gender: z.string().min(1, "Gender is required"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
});

export const registerPatient = async (req: Request, res: Response) => {
  try {
    // 1. Validate input
    const validatedData = registerPatientSchema.parse(req.body);

    // 2. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'Email already registered',
      });
    }

    // 3. Hash password
    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    // 4. Create User and Patient in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: validatedData.email,
          passwordHash: passwordHash,
          role: 'PATIENT',
          firstName: validatedData.firstName,
          lastName: validatedData.lastName,
        },
      });

      const patient = await tx.patient.create({
        data: {
          userId: user.id,
          dateOfBirth: validatedData.dateOfBirth,
          gender: validatedData.gender,
          phone: validatedData.phone,
          address: validatedData.address,
          emergencyContact: validatedData.emergencyContact,
        },
      });

      return { user, patient };
    });

    // 5. Send response (without password)
    res.status(201).json({
      status: 'success',
      message: 'Patient registered successfully',
      data: {
        userId: result.user.id,
        patientId: result.patient.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
      },
    });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: error.issues,
      });
    }

    console.error('Registration error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error',
    });
  }
};

// Get My Profile (Protected)
export const getMyProfile = async (req: any, res: Response) => {
  try {
    // req.user auth middleware se aata hai
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user.userId },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    if (!patient) {
      return res.status(404).json({
        status: 'error',
        message: 'Patient profile not found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: patient,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error',
    });
  }
};

export const getAllPatients = async (req: Request, res: Response) => {
  try {
    const patients = await prisma.patient.findMany({
      include: { user: true },
    });
    res.status(200).json({ status: 'success', data: patients });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};