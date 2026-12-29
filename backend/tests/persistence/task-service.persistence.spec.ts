import { afterAll, afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/config/prisma.js";
import { syncUser } from "../../src/services/user-service.js";
import { createTask, getTasks } from "../../src/services/task-service.js";

describe("Task persistence", () => {
  const userIds: string[] = [];

  async function createTestUser(): Promise<string> {
    const id = `test-${randomUUID()}`;

    userIds.push(id);

    await syncUser(id, "Test User");

    return id;
  }

  afterEach(async () => {
    await prisma.checklistItem.deleteMany({
      where: {
        task: {
          userId: { in: userIds },
        },
      },
    });

    await prisma.task.deleteMany({
      where: {
        userId: { in: userIds },
      },
    });

    await prisma.tag.deleteMany({
      where: {
        userId: { in: userIds },
      },
    });

    await prisma.user.deleteMany({
      where: {
        id: { in: userIds },
      },
    });

    userIds.length = 0;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("should persist a simple task with its schedule", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Test task",
      type: "SIMPLE",
      notes: "Test notes",
      dueDate: "2099-01-15",
      dueTime: "17:30",
    });

    const storedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(storedTask).toEqual(task);
    expect(storedTask?.userId).toBe(userId);
    expect(storedTask?.dueDate).toEqual(new Date("2099-01-15T00:00:00.000Z"));
    expect(storedTask?.dueTime).toBe("17:30");
    expect(storedTask?.completedAt).toBeNull();
    expect(storedTask?.archivedAt).toBeNull();
    expect(storedTask?.checklistItems).toEqual([]);
  });

  it("should persist a checklist with its ordered items", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Test checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "First item" }, { title: "Second item" }],
    });

    const storedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: {
        checklistItems: {
          orderBy: { position: "asc" },
        },
      },
    });

    expect(storedTask).toEqual(task);
    expect(storedTask?.checklistItems).toHaveLength(2);

    expect(storedTask?.checklistItems).toMatchObject([
      {
        taskId: task.id,
        title: "First item",
        position: 0,
        isDone: false,
      },
      {
        taskId: task.id,
        title: "Second item",
        position: 1,
        isDone: false,
      },
    ]);
  });

  it("should retrieve non-archived and archived tasks only for their owner", async () => {
    const firstUserId = await createTestUser();
    const secondUserId = await createTestUser();

    const ownTask = await createTask(firstUserId, {
      title: "Own task",
      type: "SIMPLE",
    });

    const archivedTask = await createTask(firstUserId, {
      title: "Archived task",
      type: "SIMPLE",
    });

    const otherTask = await createTask(secondUserId, {
      title: "Other user's task",
      type: "SIMPLE",
    });

    await prisma.task.update({
      where: { id: archivedTask.id },
      data: { archivedAt: new Date() },
    });

    const firstUserTasks = await getTasks(firstUserId);
    const secondUserTasks = await getTasks(secondUserId);

    expect(firstUserTasks.map((task) => task.id)).toEqual([ownTask.id]);

    expect(secondUserTasks.map((task) => task.id)).toEqual([otherTask.id]);

    const firstUserArchivedTasks = await getTasks(firstUserId, true);
    const secondUserArchivedTasks = await getTasks(secondUserId, true);

    expect(firstUserArchivedTasks.map((task) => task.id)).toEqual([
      archivedTask.id,
    ]);

    expect(secondUserArchivedTasks).toEqual([]);
  });

  it("should allow a task to use a tag owned by the user", async () => {
    const userId = await createTestUser();

    const tag = await prisma.tag.create({
      data: {
        userId,
        name: "Work",
        normalizedName: "work",
      },
    });

    const task = await createTask(userId, {
      title: "Tagged task",
      type: "SIMPLE",
      tagId: tag.id,
    });

    expect(task.tagId).toBe(tag.id);
  });

  it("should reject another user's tag without persisting the task or its items", async () => {
    const firstUserId = await createTestUser();
    const secondUserId = await createTestUser();

    const tag = await prisma.tag.create({
      data: {
        userId: secondUserId,
        name: "Private tag",
        normalizedName: "private tag",
      },
    });

    await expect(
      createTask(firstUserId, {
        title: "Unauthorized checklist",
        type: "CHECKLIST",
        tagId: tag.id,
        checklistItems: [{ title: "Unauthorized item" }],
      }),
    ).rejects.toMatchObject({
      code: "P2025",
    });

    const taskCount = await prisma.task.count({
      where: { userId: firstUserId },
    });

    const itemCount = await prisma.checklistItem.count({
      where: {
        task: { userId: firstUserId },
      },
    });

    expect(taskCount).toBe(0);
    expect(itemCount).toBe(0);
  });
});
