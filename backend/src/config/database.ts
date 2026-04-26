import type { PrismaClient as PrismaClientType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

declare global {
	// eslint-disable-next-line no-var
	var __prismaClient: PrismaClientType | undefined;
}

const globalForPrisma = globalThis as typeof globalThis & {
	__prismaClient?: PrismaClientType;
	process?: {
		env?: {
			NODE_ENV?: string;
		};
	};
};

const isDevelopment = process.env.NODE_ENV === 'development';

const prisma: PrismaClientType =
	globalForPrisma.__prismaClient ??
	new PrismaClient({
		log: isDevelopment ? ['query', 'info', 'warn', 'error'] : ['error'],
	});

if (isDevelopment) {
	globalForPrisma.__prismaClient = prisma;
}

export default prisma;
