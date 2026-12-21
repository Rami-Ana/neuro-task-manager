import { prisma } from '../config/prisma.js';
import { Prisma } from '../generated/prisma/client.js';

export async function syncUser(
    userId: string,
    displayName: string
) {
    const upsertData = {
        where: { id: userId },
        create: { id: userId, displayName },
        update: {},
    };

    try {
        return await prisma.user.upsert(upsertData);
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
        ) {
            return prisma.user.upsert(upsertData);
        }

        throw error;
    }
}