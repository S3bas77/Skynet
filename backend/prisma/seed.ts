import { PrismaClient, Role, Status } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const saltRounds = 10;

  const adminPassword = await bcrypt.hash('admin123', saltRounds);
  const teacherPassword = await bcrypt.hash('teacher123', saltRounds);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      fullName: 'Administrador',
      email: 'admin@test.com',
      role: Role.admin,
      status: Status.active,
      passwordHash: adminPassword,
    },
  });

  const teacher = await prisma.user.create({
    data: {
      username: 'teacher1',
      fullName: 'Profesor 1',
      email: 'teacher@test.com',
      role: Role.teacher,
      status: Status.active,
      passwordHash: teacherPassword,
    },
  });

  const group = await prisma.group.create({
    data: {
      name: 'Grupo 1',
      description: 'Grupo inicial',
    },
  });

  await prisma.groupMembership.create({
    data: {
      groupId: group.id,
      userId: teacher.id,
      role: 'member',
    },
  });

  console.log('🌱 Seed ejecutado');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });