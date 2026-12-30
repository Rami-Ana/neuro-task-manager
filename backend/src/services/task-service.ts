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
const taskInclude = {
  checklistItems: {
    orderBy: {
      position: "asc" as const,
    },
  },
};

export interface UpdateTaskData {
  title?: string;
  notes?: string | null;
  tagId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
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

    include: taskInclude,
  });
}

export async function getTasks(userId: string, archived = false) {
  return prisma.task.findMany({
    where: {
      userId,
      archivedAt: archived ? { not: null } : null,
    },
    include: taskInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function setTaskArchived(
  userId: string,
  taskId: string,
  archived: boolean,
) {
  await prisma.task.updateMany({
    where: {
      id: taskId,
      userId,
      archivedAt: archived ? null : { not: null },
      ...(archived ? { completedAt: null } : {}),
    },
    data: {
      archivedAt: archived ? new Date() : null,
    },
  });

  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      userId,
    },
    include: taskInclude,
  });

  if (!task) {
    return { status: "NOT_FOUND" } as const;
  }

  if (archived && !task.archivedAt && task.completedAt) {
    return { status: "CONFLICT" } as const;
  }

  return { status: "SUCCESS", task } as const;
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: UpdateTaskData,
  today: string,
) {
  const currentTask = await prisma.task.findFirst({
    where: {
      id: taskId,
      userId,
    },
  });

  if (!currentTask) {
    return { status: "NOT_FOUND" } as const;
  }

  if (currentTask.archivedAt) {
    return { status: "CONFLICT" } as const;
  }

  const currentDate = currentTask.dueDate?.toISOString().slice(0, 10) ?? null;

  const nextDate = data.dueDate !== undefined ? data.dueDate : currentDate;

  const nextTime =
    data.dueTime !== undefined
      ? data.dueTime
      : data.dueDate === null
        ? null
        : currentTask.dueTime;

  const scheduleChanged =
    data.dueDate !== undefined || data.dueTime !== undefined;

  if (data.dueDate && data.dueDate !== currentDate && data.dueDate < today) {
    return { status: "INVALID_SCHEDULE" } as const;
  }

  if (scheduleChanged && nextTime && !nextDate) {
    return { status: "INVALID_SCHEDULE" } as const;
  }

  const task = await prisma.task.update({
    where: {
      id: taskId,
      userId,
      archivedAt: null,
    },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),

      ...(data.tagId !== undefined
        ? {
            tag:
              data.tagId === null
                ? { disconnect: true }
                : { connect: { id: data.tagId, userId } },
          }
        : {}),

      ...(scheduleChanged
        ? {
            dueDate: nextDate ? new Date(`${nextDate}T00:00:00.000Z`) : null,
            dueTime: nextTime,
          }
        : {}),
    },
    include: taskInclude,
  });

  return { status: "SUCCESS", task } as const;
}

export async function setTaskCompleted(
  userId: string,
  taskId: string,
  completed: boolean,
) {
  await prisma.task.updateMany({
    where: {
      id: taskId,
      userId,
      archivedAt: null,
      completedAt: completed ? null : { not: null },

      ...(completed
        ? {
            OR: [
              { type: "SIMPLE" as const },
              {
                type: "CHECKLIST" as const,
                checklistItems: {
                  some: {},
                  none: { isDone: false },
                },
              },
            ],
          }
        : {}),
    },
    data: {
      completedAt: completed ? new Date() : null,
    },
  });

  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      userId,
    },
    include: taskInclude,
  });

  if (!task) {
    return { status: "NOT_FOUND" } as const;
  }

  if (task.archivedAt || (completed && !task.completedAt)) {
    return { status: "CONFLICT" } as const;
  }

  return { status: "SUCCESS", task } as const;
}
