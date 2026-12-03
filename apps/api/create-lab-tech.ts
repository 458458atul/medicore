import { PrismaClient } from './src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = "postgresql://neondb_owner:npg_r7sJgWj3RZTY@ep-shy-truth-bixws7if-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"; 

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  const labTech = await prisma.user.upsert({
    where: { email: 'lab@medicore.com' },
    update: { passwordHash, role: 'LAB_TECHNICIAN' },
    create: {
      email: 'lab@medicore.com',
      passwordHash,
      role: 'LAB_TECHNICIAN',
      firstName: 'Lab',
      lastName: 'Tech',
    },
  });

  console.log('✅ Lab Technician created:', labTech.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });