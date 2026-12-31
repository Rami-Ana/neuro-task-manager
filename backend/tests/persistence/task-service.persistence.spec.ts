import { afterAll, afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/config/prisma.js";
import { syncUser } from "../../src/services/user-service.js";
import {
  createTask,
  getTasks,
  updateTask,
  setChecklistItemDone,
  setTaskArchived,
  setTaskCompleted,
} from "../../src/services/task-service.js";
import { getTags } from "../../src/services/tag-service.js";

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

  it("should keep a checklist consistent during concurrent completion and item updates", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Concurrent checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "First item" }],
    });

    const [item] = task.checklistItems;

    if (!item) {
      throw new Error("Expected a checklist item");
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const markedResult = await setChecklistItemDone(
        userId,
        task.id,
        item.id,
        true,
      );

      expect(markedResult.status).toBe("SUCCESS");

      const completeTask = () => setTaskCompleted(userId, task.id, true);

      const uncheckItem = () =>
        setChecklistItemDone(userId, task.id, item.id, false);

      const [firstResult, secondResult] =
        attempt % 2 === 0
          ? await Promise.all([completeTask(), uncheckItem()])
          : await Promise.all([uncheckItem(), completeTask()]);

      const completionResult = attempt % 2 === 0 ? firstResult : secondResult;

      const itemResult = attempt % 2 === 0 ? secondResult : firstResult;

      expect(["SUCCESS", "CONFLICT"]).toContain(completionResult.status);
      expect(itemResult.status).toBe("SUCCESS");

      const storedTask = await prisma.task.findUnique({
        where: { id: task.id },
        include: { checklistItems: true },
      });

      expect(storedTask).toMatchObject({
        completedAt: null,
        checklistItems: [
          {
            id: item.id,
            isDone: false,
          },
        ],
      });
    }
  }, 30_000);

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

  it("should persist checklist item states and reopen a completed checklist", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Test checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "First item" }],
    });

    const item = task.checklistItems[0]!;

    const marked = await setChecklistItemDone(userId, task.id, item.id, true);

    expect(marked.status).toBe("SUCCESS");

    const markedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(markedTask.checklistItems[0]?.isDone).toBe(true);
    expect(markedTask.completedAt).toBeNull();

    const completed = await setTaskCompleted(userId, task.id, true);

    expect(completed.status).toBe("SUCCESS");

    const unmarked = await setChecklistItemDone(
      userId,
      task.id,
      item.id,
      false,
    );

    expect(unmarked.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(storedTask.completedAt).toBeNull();
    expect(storedTask.checklistItems[0]?.id).toBe(item.id);
    expect(storedTask.checklistItems[0]?.isDone).toBe(false);
  }, 30_000);

  it("should edit, remove and create checklist items while preserving progress", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Test checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "Item to remove" }, { title: "Item to edit" }],
    });

    const removedItem = task.checklistItems[0]!;
    const retainedItem = task.checklistItems[1]!;

    const marked = await setChecklistItemDone(
      userId,
      task.id,
      retainedItem.id,
      true,
    );

    expect(marked.status).toBe("SUCCESS");

    const result = await updateTask(
      userId,
      task.id,
      {
        checklistItems: [
          { id: retainedItem.id, title: "Updated item" },
          { title: "New item" },
        ],
      },
      "2026-12-30",
    );

    expect(result.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: {
        checklistItems: {
          orderBy: { position: "asc" },
        },
      },
    });

    expect(storedTask.checklistItems).toHaveLength(2);

    expect(storedTask.checklistItems).toMatchObject([
      {
        id: retainedItem.id,
        title: "Updated item",
        position: 0,
        isDone: true,
      },
      {
        title: "New item",
        position: 1,
        isDone: false,
      },
    ]);

    const deletedItem = await prisma.checklistItem.findUnique({
      where: { id: removedItem.id },
    });

    expect(deletedItem).toBeNull();

    expect(storedTask.checklistItems[1]?.id).not.toBe(removedItem.id);
    expect(storedTask.checklistItems[1]?.id).not.toBe(retainedItem.id);
  }, 30_000);

  it("should reopen a completed checklist when adding a new item", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Completed checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "First item" }],
    });

    const item = task.checklistItems[0]!;

    const marked = await setChecklistItemDone(userId, task.id, item.id, true);

    expect(marked.status).toBe("SUCCESS");

    const completed = await setTaskCompleted(userId, task.id, true);

    expect(completed.status).toBe("SUCCESS");

    const completedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(completedTask.completedAt).toBeInstanceOf(Date);

    const result = await updateTask(
      userId,
      task.id,
      {
        checklistItems: [
          { id: item.id, title: "First item" },
          { title: "New pending item" },
        ],
      },
      "2026-12-30",
    );

    expect(result.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: {
        checklistItems: {
          orderBy: { position: "asc" },
        },
      },
    });

    expect(storedTask.completedAt).toBeNull();

    expect(storedTask.checklistItems).toMatchObject([
      {
        id: item.id,
        isDone: true,
      },
      {
        title: "New pending item",
        isDone: false,
      },
    ]);

    const rejected = await setTaskCompleted(userId, task.id, true);

    expect(rejected.status).toBe("CONFLICT");
  }, 30_000);

  it("should reject invalid checklist edits without changing stored data", async () => {
    const userId = await createTestUser();

    const task = await createTask(userId, {
      title: "Original checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "Original item" }],
    });

    const item = task.checklistItems[0]!;

    const emptyChecklist = await updateTask(
      userId,
      task.id,
      { checklistItems: [] },
      "2026-12-30",
    );

    expect(emptyChecklist.status).toBe("INVALID_CHECKLIST");

    const duplicatedItems = await updateTask(
      userId,
      task.id,
      {
        checklistItems: [
          { id: item.id, title: "First item" },
          { id: item.id, title: "Duplicated item" },
        ],
      },
      "2026-12-30",
    );

    expect(duplicatedItems.status).toBe("INVALID_CHECKLIST");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(storedTask).toEqual(task);
  }, 30_000);

  it("should prevent unauthorized and paused checklist modifications", async () => {
    const ownerId = await createTestUser();
    const otherUserId = await createTestUser();

    const task = await createTask(ownerId, {
      title: "Private checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "Private item" }],
    });

    const otherTask = await createTask(otherUserId, {
      title: "Other checklist",
      type: "CHECKLIST",
      checklistItems: [{ title: "Other item" }],
    });

    const item = task.checklistItems[0]!;
    const otherItem = otherTask.checklistItems[0]!;

    const unauthorizedChange = await setChecklistItemDone(
      otherUserId,
      task.id,
      item.id,
      true,
    );

    expect(unauthorizedChange.status).toBe("NOT_FOUND");

    const foreignItemChange = await setChecklistItemDone(
      ownerId,
      task.id,
      otherItem.id,
      true,
    );

    expect(foreignItemChange.status).toBe("NOT_FOUND");

    const unauthorizedEdit = await updateTask(
      otherUserId,
      task.id,
      {
        checklistItems: [{ id: item.id, title: "Unauthorized edit" }],
      },
      "2026-12-30",
    );

    expect(unauthorizedEdit.status).toBe("NOT_FOUND");

    const foreignItemEdit = await updateTask(
      ownerId,
      task.id,
      {
        title: "Unauthorized change",
        checklistItems: [
          { id: item.id, title: "Modified item" },
          { id: otherItem.id, title: "Foreign item" },
        ],
      },
      "2026-12-30",
    );

    expect(foreignItemEdit.status).toBe("CHECKLIST_ITEM_NOT_FOUND");

    const unchangedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    expect(unchangedTask).toEqual(task);

    const archived = await setTaskArchived(ownerId, task.id, true);

    expect(archived.status).toBe("SUCCESS");

    const pausedChange = await setChecklistItemDone(
      ownerId,
      task.id,
      item.id,
      true,
    );

    expect(pausedChange.status).toBe("CONFLICT");

    const pausedEdit = await updateTask(
      ownerId,
      task.id,
      {
        checklistItems: [{ id: item.id, title: "Unauthorized edit" }],
      },
      "2026-12-30",
    );

    expect(pausedEdit.status).toBe("CONFLICT");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
      include: { checklistItems: true },
    });

    const storedOtherTask = await prisma.task.findUniqueOrThrow({
      where: { id: otherTask.id },
      include: { checklistItems: true },
    });

    expect(storedTask.archivedAt).toBeInstanceOf(Date);
    expect(storedTask.title).toBe(task.title);
    expect(storedTask.checklistItems).toEqual(task.checklistItems);
    expect(storedOtherTask).toEqual(otherTask);
  }, 30_000);

  it("should assign, change and remove a task tag", async () => {
    const userId = await createTestUser();

    const [firstTag, secondTag] = await getTags(userId);

    if (!firstTag || !secondTag) {
      throw new Error("Expected at least two tags");
    }

    const task = await createTask(userId, {
      title: "Test task",
      type: "SIMPLE",
    });

    expect(task.tagId).toBeNull();

    const assigned = await updateTask(
      userId,
      task.id,
      { tagId: firstTag.id },
      "2026-12-31",
    );

    expect(assigned.status).toBe("SUCCESS");

    const assignedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(assignedTask.tagId).toBe(firstTag.id);

    const changed = await updateTask(
      userId,
      task.id,
      { tagId: secondTag.id },
      "2026-12-31",
    );

    expect(changed.status).toBe("SUCCESS");

    const changedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(changedTask.tagId).toBe(secondTag.id);

    const removed = await updateTask(
      userId,
      task.id,
      { tagId: null },
      "2026-12-31",
    );

    expect(removed.status).toBe("SUCCESS");

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(storedTask.tagId).toBeNull();
    expect(storedTask.title).toBe(task.title);
    expect(storedTask.type).toBe(task.type);

    expect(await prisma.tag.count({ where: { userId } })).toBe(10);
  });

  it("should reject assigning another user's tag to an existing task", async () => {
    const ownerId = await createTestUser();
    const otherUserId = await createTestUser();

    const [ownTag] = await getTags(ownerId);
    const [foreignTag] = await getTags(otherUserId);

    if (!ownTag || !foreignTag) {
      throw new Error("Expected tags for both users");
    }

    const task = await createTask(ownerId, {
      title: "Private task",
      type: "SIMPLE",
      tagId: ownTag.id,
    });

    await expect(
      updateTask(ownerId, task.id, { tagId: foreignTag.id }, "2026-12-31"),
    ).rejects.toMatchObject({
      code: "P2025",
    });

    const storedTask = await prisma.task.findUniqueOrThrow({
      where: { id: task.id },
    });

    expect(storedTask.tagId).toBe(ownTag.id);
    expect(storedTask.title).toBe(task.title);
  });
});
