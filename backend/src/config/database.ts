import { PrismaClient } from '@prisma/client';

declare global {
	var __prismaClient: PrismaClient | undefined;
}

const globalForPrisma = globalThis as typeof globalThis & {
	__prismaClient?: PrismaClient;
	process?: {
		env?: {
			NODE_ENV?: string;
		};
	};
};

const isDevelopment = globalForPrisma.process?.env?.NODE_ENV === 'development';

const prisma =
	globalForPrisma.__prismaClient ??
	new PrismaClient({
		log: isDevelopment ? ['query', 'info', 'warn', 'error'] : ['error'],
	});

if (isDevelopment) {
	globalForPrisma.__prismaClient = prisma;
}

export default prisma;
