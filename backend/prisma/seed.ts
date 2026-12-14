import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { isCompanyEmail } from '../src/lib/staff-accounts';

const prisma = new PrismaClient();

async function main() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('Defina ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD no .env para criar o administrador.');
  }

  if (!isCompanyEmail(email)) {
    throw new Error('ADMIN_EMAIL deve usar o e-mail da empresa.');
  }

  if (password.length < 6) {
    throw new Error('ADMIN_PASSWORD deve ter no mínimo 6 caracteres.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    create: { name, email, passwordHash, role: 'administrador' },
    update: { name, passwordHash, role: 'administrador', isActive: true },
    select: { id: true, email: true },
  });

  console.log(`Administrador pronto: ${admin.email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
