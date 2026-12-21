import { prisma } from '../config/prisma.js';

export async function syncUser(
    userId: string,
    displayName: string
) {
    return prisma.user.upsert({
        where: {
            id: userId,
        },
        create: {
            id: userId,
            displayName,
        },
        update: {},
    });
}