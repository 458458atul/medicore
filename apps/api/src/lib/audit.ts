import { prisma } from './prisma';
import { Request } from 'express';

export const createAuditLog = async (
  req: Request,
  userId: string,
  action: string,
  entityType: string,
  entityId: string
) => {
  try {
    // Get IP address from request
    const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';

    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        ipAddress,
      },
    });
  } catch (error) {
    console.error('Audit log failed:', error);
    // Audit log fail hone par bhi main request fail nahi honi chahiye
  }
};