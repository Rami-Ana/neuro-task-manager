import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";

export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
  });
}

export async function updateUserProfile(userId: string, displayName: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { displayName },
  });
}

export async function syncUser(userId: string, displayName: string) {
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
      error.code === "P2002"
    ) {
      return prisma.user.upsert(upsertData);
    }

    throw error;
  }
}
