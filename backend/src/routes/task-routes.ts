import { Router } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { authMiddleware } from "../middlewares/auth-middleware.js";
import { createTask } from "../services/task-service.js";

const router = Router();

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

    return res.status(201).json({
      ...task,
      dueDate: task.dueDate?.toISOString().slice(0, 10) ?? null,
      status: getInitialTaskStatus(task.dueDate),
    });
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

function getInitialTaskStatus(
  dueDate: Date | null,
): "ACTIVE" | "TO_RESCHEDULE" {
  if (!dueDate) {
    return "ACTIVE";
  }

  const today = getTodayDate();

  const taskDate = dueDate.toISOString().slice(0, 10);

  return taskDate < today ? "TO_RESCHEDULE" : "ACTIVE";
}

export default router;
