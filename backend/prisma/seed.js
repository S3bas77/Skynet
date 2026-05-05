"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma = new client_1.PrismaClient();
async function main() {
    const saltRounds = 10;
    const adminPassword = await bcrypt_1.default.hash('admin123', saltRounds);
    const teacherPassword = await bcrypt_1.default.hash('teacher123', saltRounds);
    const admin = await prisma.user.create({
        data: {
            username: 'admin',
            fullName: 'Administrador',
            email: 'admin@test.com',
            role: client_1.Role.admin,
            status: client_1.Status.active,
            passwordHash: adminPassword,
        },
    });
    const teacher = await prisma.user.create({
        data: {
            username: 'teacher1',
            fullName: 'Profesor 1',
            email: 'teacher@test.com',
            role: client_1.Role.teacher,
            status: client_1.Status.active,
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
