import { prisma } from "../config/prisma.js";
import type { TaskType } from "../generated/prisma/client.js";

interface CreateTaskData {
  title: string;
  type: TaskType;
  notes?: string | null;
  tagId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  checklistItems?: { title: string }[];
}

export async function createTask(userId: string, data: CreateTaskData) {
  return prisma.task.create({
    data: {
      user: {
        connect: { id: userId },
      },
      title: data.title,
      type: data.type,
      notes: data.notes ?? null,
      dueDate: data.dueDate ? new Date(`${data.dueDate}T00:00:00.000Z`) : null,
      dueTime: data.dueTime ?? null,

      ...(data.tagId
        ? {
            tag: {
              connect: {
                id: data.tagId,
                userId,
              },
            },
          }
        : {}),

      ...(data.type === "CHECKLIST"
        ? {
            checklistItems: {
              create: (data.checklistItems ?? []).map((item, index) => ({
                title: item.title,
                position: index,
              })),
            },
          }
        : {}),
    },

    include: {
      checklistItems: {
        orderBy: {
          position: "asc",
        },
      },
    },
  });
}

export async function getTasks(userId: string, archived = false) {
  return prisma.task.findMany({
    where: {
      userId,
      archivedAt: archived ? { not: null } : null,
    },
    include: {
      checklistItems: {
        orderBy: {
          position: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}
