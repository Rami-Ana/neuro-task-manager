import { Router, type RequestHandler } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { authMiddleware } from "../middlewares/auth-middleware.js";
import {
  createTask,
  getTasks,
  setChecklistItemDone,
  setTaskArchived,
  setTaskCompleted,
  updateTask,
  type UpdateTaskData,
} from "../services/task-service.js";

const router = Router();

router.get("/", authMiddleware, async (req, res) => {
  const userId = res.locals.userId;
  const archived = req.query.archived;

  if (archived !== undefined && archived !== "true" && archived !== "false") {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Invalid archived filter",
    });
  }

  try {
    const tasks = await getTasks(userId, archived === "true");

    return res.status(200).json(tasks.map(toTaskResponse));
  } catch (error) {
    console.error("Task retrieval failed:", error);

    return res.status(500).json({
      code: "TASK_LIST_FAILED",
      message: "Unable to retrieve tasks",
    });
  }
});

router.post("/", authMiddleware, async (req, res) => {
  const userId = res.locals.userId;
  const body: unknown = req.body;

  if (!isValidCreateTaskBody(body)) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Invalid task data",
    });
  }

  try {
    const task = await createTask(userId, {
      title: body.title.trim(),
      type: body.type,
      notes: body.notes?.trim() || null,
      tagId: body.tagId ?? null,
      dueDate: body.dueDate ?? null,
      dueTime: body.dueTime ?? null,
      checklistItems: (body.checklistItems ?? []).map((item) => ({
        title: item.title.trim(),
      })),
    });

    return res.status(201).json(toTaskResponse(task));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        code: "RELATED_RESOURCE_NOT_FOUND",
        message: "Related user or tag not found",
      });
    }

    console.error("Task creation failed:", error);

    return res.status(500).json({
      code: "TASK_CREATION_FAILED",
      message: "Unable to create task",
    });
  }
});

router.patch<{ id: string; itemId: string }>(
  "/:id/checklist-items/:itemId",
  authMiddleware,
  async (req, res) => {
    const body: unknown = req.body;

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      !("isDone" in body) ||
      typeof body.isDone !== "boolean"
    ) {
      return res.status(400).json({
        code: "INVALID_INPUT",
        message: "Invalid checklist item state",
      });
    }

    try {
      const result = await setChecklistItemDone(
        res.locals.userId,
        req.params.id,
        req.params.itemId,
        body.isDone,
      );

      if (result.status === "NOT_FOUND") {
        return res.status(404).json({
          code: "CHECKLIST_ITEM_NOT_FOUND",
          message: "Task or checklist item not found",
        });
      }

      if (result.status === "CONFLICT") {
        return res.status(409).json({
          code: "TASK_STATE_CONFLICT",
          message: "Checklist item cannot be modified",
        });
      }

      return res.status(200).json(toTaskResponse(result.task));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return res.status(404).json({
          code: "CHECKLIST_ITEM_NOT_FOUND",
          message: "Task or checklist item not found",
        });
      }

      console.error("Checklist item update failed:", error);

      return res.status(500).json({
        code: "CHECKLIST_ITEM_UPDATE_FAILED",
        message: "Unable to update checklist item",
      });
    }
  },
);

router.patch("/:id/archive", authMiddleware, changeArchiveState(true));

router.patch("/:id/resume", authMiddleware, changeArchiveState(false));

router.patch("/:id/complete", authMiddleware, changeCompletionState(true));

router.patch("/:id/reopen", authMiddleware, changeCompletionState(false));

router.patch<{ id: string }>("/:id", authMiddleware, async (req, res) => {
  const body: unknown = req.body;

  if (!isValidUpdateTaskBody(body)) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Invalid task data",
    });
  }

  const data = { ...body };

  if (data.title !== undefined) {
    data.title = data.title.trim();
  }

  if (data.notes !== undefined) {
    data.notes = data.notes?.trim() || null;
  }

  if (data.tagId !== undefined) {
    data.tagId = data.tagId?.trim() || null;
  }

  if (data.checklistItems !== undefined) {
    data.checklistItems = data.checklistItems.map((item) => ({
      ...item,
      ...(item.id !== undefined ? { id: item.id.trim() } : {}),
      title: item.title.trim(),
    }));
  }

  try {
    const result = await updateTask(
      res.locals.userId,
      req.params.id,
      data,
      getTodayDate(),
    );

    if (result.status === "NOT_FOUND") {
      return res.status(404).json({
        code: "TASK_NOT_FOUND",
        message: "Task not found",
      });
    }

    if (result.status === "CONFLICT") {
      return res.status(409).json({
        code: "TASK_STATE_CONFLICT",
        message: "Paused tasks cannot be edited",
      });
    }

    if (result.status === "INVALID_SCHEDULE") {
      return res.status(400).json({
        code: "INVALID_INPUT",
        message: "Invalid task schedule",
      });
    }

    if (result.status === "INVALID_CHECKLIST") {
      return res.status(400).json({
        code: "INVALID_INPUT",
        message: "Invalid checklist data",
      });
    }

    if (result.status === "CHECKLIST_ITEM_NOT_FOUND") {
      return res.status(404).json({
        code: "CHECKLIST_ITEM_NOT_FOUND",
        message: "Checklist item not found",
      });
    }

    return res.status(200).json(toTaskResponse(result.task));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        code: "RELATED_RESOURCE_NOT_FOUND",
        message: "Task or related resource not found",
      });
    }

    console.error("Task update failed:", error);

    return res.status(500).json({
      code: "TASK_UPDATE_FAILED",
      message: "Unable to update task",
    });
  }
});

function changeArchiveState(archived: boolean): RequestHandler<{ id: string }> {
  return async (req, res) => {
    try {
      const result = await setTaskArchived(
        res.locals.userId,
        req.params.id,
        archived,
      );

      if (result.status === "NOT_FOUND") {
        return res.status(404).json({
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        });
      }

      if (result.status === "CONFLICT") {
        return res.status(409).json({
          code: "TASK_STATE_CONFLICT",
          message: "Completed tasks cannot be paused",
        });
      }

      return res.status(200).json(toTaskResponse(result.task));
    } catch (error) {
      console.error("Task archive state update failed:", error);

      return res.status(500).json({
        code: "TASK_STATUS_UPDATE_FAILED",
        message: "Unable to update task archive state",
      });
    }
  };
}

function changeCompletionState(
  completed: boolean,
): RequestHandler<{ id: string }> {
  return async (req, res) => {
    try {
      const result = await setTaskCompleted(
        res.locals.userId,
        req.params.id,
        completed,
      );

      if (result.status === "NOT_FOUND") {
        return res.status(404).json({
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        });
      }

      if (result.status === "CONFLICT") {
        return res.status(409).json({
          code: "TASK_STATE_CONFLICT",
          message: "Task completion state cannot be changed",
        });
      }

      return res.status(200).json(toTaskResponse(result.task));
    } catch (error) {
      console.error("Task completion state update failed:", error);

      return res.status(500).json({
        code: "TASK_COMPLETION_UPDATE_FAILED",
        message: "Unable to update task completion state",
      });
    }
  };
}

interface CreateTaskBody {
  title: string;
  type: "SIMPLE" | "CHECKLIST";
  notes?: string | null;
  tagId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  checklistItems?: { title: string }[];
}

function isValidTitle(value: unknown): value is string {
  return (
    typeof value === "string" && value.trim().length >= 1 && value.length <= 50
  );
}

function getTodayDate(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isValidChecklistItem(value: unknown): value is { title: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => key === "title") &&
    "title" in value &&
    isValidTitle(value.title)
  );
}

function isValidUpdateChecklistItem(
  value: unknown,
): value is { id?: string; title: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => key === "id" || key === "title") &&
    "title" in value &&
    isValidTitle(value.title) &&
    (!("id" in value) ||
      (typeof value.id === "string" && value.id.trim().length > 0))
  );
}

function isValidCreateTaskBody(body: unknown): body is CreateTaskBody {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return false;
  }

  const allowedFields = [
    "title",
    "type",
    "notes",
    "tagId",
    "dueDate",
    "dueTime",
    "checklistItems",
  ];

  if (Object.keys(body).some((key) => !allowedFields.includes(key))) {
    return false;
  }

  const data = body as Record<string, unknown>;

  if (!isValidTitle(data.title)) {
    return false;
  }

  if (data.type !== "SIMPLE" && data.type !== "CHECKLIST") {
    return false;
  }

  if (
    data.notes != null &&
    (typeof data.notes !== "string" || data.notes.length > 1000)
  ) {
    return false;
  }

  if (
    data.tagId != null &&
    (typeof data.tagId !== "string" || !data.tagId.trim())
  ) {
    return false;
  }

  if (
    data.dueDate != null &&
    (!isValidDate(data.dueDate) || data.dueDate < getTodayDate())
  ) {
    return false;
  }

  if (data.dueTime != null && (!isValidTime(data.dueTime) || !data.dueDate)) {
    return false;
  }

  if (data.type === "CHECKLIST") {
    return (
      Array.isArray(data.checklistItems) &&
      data.checklistItems.length > 0 &&
      data.checklistItems.every(isValidChecklistItem)
    );
  }

  return (
    data.checklistItems === undefined ||
    (Array.isArray(data.checklistItems) && data.checklistItems.length === 0)
  );
}

function isValidUpdateTaskBody(body: unknown): body is UpdateTaskData {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return false;
  }

  const data = body as Record<string, unknown>;

  const allowedFields = [
    "title",
    "notes",
    "tagId",
    "dueDate",
    "dueTime",
    "checklistItems",
  ];
  const fields = Object.keys(data);

  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    return false;
  }

  if (data.title !== undefined && !isValidTitle(data.title)) {
    return false;
  }

  if (
    data.notes != null &&
    (typeof data.notes !== "string" || data.notes.length > 1000)
  ) {
    return false;
  }

  if (
    data.tagId != null &&
    (typeof data.tagId !== "string" || !data.tagId.trim())
  ) {
    return false;
  }

  if (data.dueDate != null && !isValidDate(data.dueDate)) {
    return false;
  }

  if (data.dueTime != null && !isValidTime(data.dueTime)) {
    return false;
  }

  if (data.checklistItems !== undefined) {
    if (
      !Array.isArray(data.checklistItems) ||
      data.checklistItems.length === 0 ||
      !data.checklistItems.every(isValidUpdateChecklistItem)
    ) {
      return false;
    }

    const ids = data.checklistItems.flatMap((item) =>
      item.id ? [item.id.trim()] : [],
    );

    if (new Set(ids).size !== ids.length) {
      return false;
    }
  }

  return true;
}

function getTaskStatus(task: {
  dueDate: Date | null;
  completedAt: Date | null;
  archivedAt: Date | null;
}): "ACTIVE" | "COMPLETED" | "ARCHIVED" | "TO_RESCHEDULE" {
  if (task.archivedAt) {
    return "ARCHIVED";
  }

  if (task.completedAt) {
    return "COMPLETED";
  }

  if (task.dueDate) {
    const taskDate = task.dueDate.toISOString().slice(0, 10);

    if (taskDate < getTodayDate()) {
      return "TO_RESCHEDULE";
    }
  }

  return "ACTIVE";
}

function toTaskResponse(task: Awaited<ReturnType<typeof createTask>>) {
  return {
    ...task,
    dueDate: task.dueDate?.toISOString().slice(0, 10) ?? null,
    status: getTaskStatus(task),
  };
}

export default router;
