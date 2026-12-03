import { Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';

// --- DEPARTMENT ---
const createDeptSchema = z.object({
  name: z.string().min(2, "Department name required"),
});

export const createDepartment = async (req: Request, res: Response) => {
  try {
    const { name } = createDeptSchema.parse(req.body);
    const dept = await prisma.department.create({ data: { name } });
    res.status(201).json({ status: 'success', data: dept });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ status: 'error', errors: error.issues });
    console.error('❌ Create Department Error:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error', details: error.message });
  }
};

// --- DOCTOR REGISTRATION ---
const registerDoctorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  departmentId: z.string().uuid(),
  licenseNumber: z.string().min(3),
  specialty: z.string().min(2),
});

export const registerDoctor = async (req: Request, res: Response) => {
  try {
    console.log('📝 Doctor registration attempt:', req.body.email);
    const data = registerDoctorSchema.parse(req.body);

    // Check if email or license exists
    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      console.log('❌ Email already registered');
      return res.status(400).json({ status: 'error', message: 'Email already registered' });
    }

    const existingLicense = await prisma.doctor.findUnique({ where: { licenseNumber: data.licenseNumber } });
    if (existingLicense) {
      console.log('❌ License number already exists');
      return res.status(400).json({ status: 'error', message: 'License number already exists' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    console.log('🔐 Password hashed');

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          role: 'DOCTOR',
          firstName: data.firstName,
          lastName: data.lastName,
        },
      });
      console.log('✅ User created:', user.id);

      const doctor = await tx.doctor.create({
        data: {
          userId: user.id,
          departmentId: data.departmentId,
          licenseNumber: data.licenseNumber,
          specialty: data.specialty,
        },
      });
      console.log('✅ Doctor profile created:', doctor.id);

      return { user, doctor };
    });

    res.status(201).json({
      status: 'success',
      message: 'Doctor registered successfully',
      data: { doctorId: result.doctor.id, userId: result.user.id, email: result.user.email },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      console.log('❌ Validation Error:', error.issues);
      return res.status(400).json({ status: 'error', errors: error.issues });
    }
    console.error('❌ Register Doctor Error:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error', 
      details: error.message // <-- Ye line asli error dikhayegi
    });
  }
};



export const getDepartments = async (req: Request, res: Response) => {
  try {
    const departments = await prisma.department.findMany();
    res.status(200).json({ status: 'success', data: departments });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

export const getAllDoctors = async (req: Request, res: Response) => {
  try {
    const doctors = await prisma.doctor.findMany({
      include: { user: true, department: true },
    });
    res.status(200).json({ status: 'success', data: doctors });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};