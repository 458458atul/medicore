import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

const createInvoiceSchema = z.object({
  patientId: z.string().uuid(),
  encounterId: z.string().uuid().optional(),
  totalAmount: z.number().positive(),
});

export const createInvoice = async (req: AuthRequest, res: Response) => {
  try {
    const data = createInvoiceSchema.parse(req.body);
    const invoice = await prisma.invoice.create({
      data: {
        patientId: data.patientId,
        encounterId: data.encounterId,
        totalAmount: data.totalAmount,
        status: 'ISSUED',
      },
    });
    res.status(201).json({ status: 'success', data: invoice });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ status: 'error', errors: error.issues });
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};