import { afterAll, afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/config/prisma.js";
import { syncUser } from "../../src/services/user-service.js";
import {
  createTask,
  getTasks,
  updateTask,
  setTaskArchived,
  setTaskCompleted,
} from "../../src/services/task-service.js";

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

  it("should update a task without modifying its checklist items", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Original checklist",
      type: "CHECKLIST",
      dueDate: "2099-01-15",
      dueTime: "17:30",
      checklistItems: [{ title: "First item" }, { title: "Second item" }],
    });

    const [firstItem, secondItem] = task.checklistItems;

    if (!firstItem || !secondItem) {
      throw new Error("Expected two checklist items");
    }

    await prisma.checklistItem.update({
      where: { id: firstItem.id },
      data: { isDone: true },
    });

    const result = await updateTask(
      userId,
      task.id,
      {
        title: "Updated checklist",
        notes: "Updated notes",
        dueDate: null,
      },
      "2026-12-29",
    );

    expect(result.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: {
        checklistItems: {
          orderBy: { position: "asc" },
        },
      },
    });

    expect(storedTask?.title).toBe("Updated checklist");
    expect(storedTask?.notes).toBe("Updated notes");
    expect(storedTask?.type).toBe("CHECKLIST");
    expect(storedTask?.dueDate).toBeNull();
    expect(storedTask?.dueTime).toBeNull();

    expect(storedTask?.checklistItems).toEqual([
      {
        ...task.checklistItems[0],
        isDone: true,
      },
      task.checklistItems[1],
    ]);
  });

  it("should reschedule an overdue task without losing its data", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Task to reschedule",
      notes: "Keep these notes",
      type: "SIMPLE",
      dueDate: "2099-01-15",
      dueTime: "17:30",
    });

    const result = await updateTask(
      userId,
      task.id,
      {
        dueDate: "2099-01-20",
        dueTime: "09:00",
      },
      "2099-01-16",
    );

    expect(result.status).toBe("SUCCESS");

    const storedTasks = await getTasks(userId);

    expect(storedTasks).toMatchObject([
      {
        id: task.id,
        title: task.title,
        notes: task.notes,
        type: "SIMPLE",
        dueDate: new Date("2099-01-20"),
        dueTime: "09:00",
        completedAt: null,
        archivedAt: null,
      },
    ]);
  });

  it("should archive and resume a task without losing its data", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Task to pause",
      type: "CHECKLIST",
      notes: "Keep these notes",
      dueDate: "2099-01-15",
      dueTime: "17:30",
      checklistItems: [{ title: "First item" }],
    });

    const archiveResult = await setTaskArchived(userId, task.id, true);

    expect(archiveResult.status).toBe("SUCCESS");
    expect(await getTasks(userId)).toEqual([]);

    const archivedTasks = await getTasks(userId, true);

    expect(archivedTasks).toMatchObject([
      {
        id: task.id,
        archivedAt: expect.any(Date),
      },
    ]);

    // Repeated archiving should preserve the original archive date.
    await setTaskArchived(userId, task.id, true);

    const repeatedArchivedTasks = await getTasks(userId, true);

    expect(repeatedArchivedTasks).toEqual(archivedTasks);

    const resumeResult = await setTaskArchived(userId, task.id, false);

    expect(resumeResult.status).toBe("SUCCESS");
    expect(await getTasks(userId, true)).toEqual([]);

    const activeTasks = await getTasks(userId);

    expect(activeTasks).toHaveLength(1);

    expect(activeTasks[0]).toMatchObject({
      id: task.id,
      title: task.title,
      notes: task.notes,
      type: task.type,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      completedAt: null,
      archivedAt: null,
      checklistItems: task.checklistItems,
    });
  });

  it("should prevent users from modifying tasks owned by another user", async () => {
    const ownerId = await createTestUser();
    const otherUserId = await createTestUser();

    const task = await createTask(ownerId, {
      title: "Private task",
      type: "SIMPLE",
    });

    const updateResult = await updateTask(
      otherUserId,
      task.id,
      { title: "Unauthorized update" },
      "2026-12-29",
    );

    const archiveResult = await setTaskArchived(otherUserId, task.id, true);

    expect(updateResult.status).toBe("NOT_FOUND");
    expect(archiveResult.status).toBe("NOT_FOUND");

    await setTaskArchived(ownerId, task.id, true);

    const resumeResult = await setTaskArchived(otherUserId, task.id, false);

    expect(resumeResult.status).toBe("NOT_FOUND");

    const archivedTasks = await getTasks(ownerId, true);

    expect(archivedTasks).toMatchObject([
      {
        id: task.id,
        title: "Private task",
        archivedAt: expect.any(Date),
      },
    ]);
  });

  it("should complete and reopen a task idempotently", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Task to complete",
      type: "SIMPLE",
    });

    const completed = await setTaskCompleted(userId, task.id, true);

    expect(completed.status).toBe("SUCCESS");

    const completedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(completedTask.completedAt).toBeInstanceOf(Date);

    // Repeated completion must preserve the original completion date.
    const repeatedCompletion = await setTaskCompleted(userId, task.id, true);

    expect(repeatedCompletion.status).toBe("SUCCESS");

    const repeatedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(repeatedTask).toEqual(completedTask);

    const reopened = await setTaskCompleted(userId, task.id, false);

    expect(reopened.status).toBe("SUCCESS");

    const repeatedReopen = await setTaskCompleted(userId, task.id, false);

    expect(repeatedReopen.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(storedTask.completedAt).toBeNull();
    expect(storedTask.title).toBe(task.title);
  });

  it("should only complete a checklist when all items are done", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Test checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "First item" }, { title: "Second item" }],
    });

    const rejected = await setTaskCompleted(userId, task.id, true);

    expect(rejected.status).toBe("CONFLICT");

    const pendingTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(pendingTask.completedAt).toBeNull();

    await prisma.checklistItem.updateMany({
      where: { taskId: task.id },
      data: { isDone: true },
    });

    const completed = await setTaskCompleted(userId, task.id, true);

    expect(completed.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(storedTask.completedAt).toBeInstanceOf(Date);
    expect(storedTask.checklistItems).toHaveLength(2);
    expect(storedTask.checklistItems.every((item) => item.isDone)).toBe(true);
  });

  it("should prevent changing the completion state of paused tasks", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Paused task",
      type: "SIMPLE",
    });

    await setTaskArchived(userId, task.id, true);

    const completeResult = await setTaskCompleted(userId, task.id, true);
    const reopenResult = await setTaskCompleted(userId, task.id, false);

    expect(completeResult.status).toBe("CONFLICT");
    expect(reopenResult.status).toBe("CONFLICT");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(storedTask.completedAt).toBeNull();
    expect(storedTask.archivedAt).toBeInstanceOf(Date);
  });

  it("should prevent users from completing or reopening another user's task", async () => {
    const ownerId = await createTestUser();
    const otherUserId = await createTestUser();

    const task = await createTask(ownerId, {
      title: "Private task",
      type: "SIMPLE",
    });

    const unauthorizedComplete = await setTaskCompleted(
      otherUserId,
      task.id,
      true,
    );

    expect(unauthorizedComplete.status).toBe("NOT_FOUND");

    const activeTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(activeTask.completedAt).toBeNull();

    await setTaskCompleted(ownerId, task.id, true);

    const completedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(completedTask.completedAt).toBeInstanceOf(Date);

    const unauthorizedReopen = await setTaskCompleted(
      otherUserId,
      task.id,
      false,
    );

    expect(unauthorizedReopen.status).toBe("NOT_FOUND");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(storedTask).toEqual(completedTask);
  });
});
