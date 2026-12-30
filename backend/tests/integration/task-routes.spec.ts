import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import type { Application } from "express";
import { Prisma } from "../../src/generated/prisma/client.js";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  verifyIdToken: vi.fn(),
  create: vi.fn(),
  findMany: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    task: {
      create: mocks.create,
      findMany: mocks.findMany,
      findFirst: mocks.findFirst,
      update: mocks.update,
      updateMany: mocks.updateMany,
    },
  },
}));

vi.mock("../../src/config/firebase.js", () => ({
  firebaseAuth: {
    verifyIdToken: mocks.verifyIdToken,
  },
}));

describe("Task endpoints", () => {
  let app: Application;

  const userId = "test-user-001";

  const mockTask = {
    id: "test-task-001",
    userId,
    tagId: null,
    title: "Test task",
    notes: null,
    type: "SIMPLE",
    dueDate: null,
    dueTime: null,
    completedAt: null,
    archivedAt: null,
    createdAt: new Date("2026-12-28T10:00:00Z"),
    updatedAt: new Date("2026-12-28T10:00:00Z"),
    checklistItems: [],
  };

  beforeAll(async () => {
    vi.stubEnv("CORS_ORIGIN", "http://localhost:4200");

    app = (await import("../../src/app.js")).default;
  });

  beforeEach(() => {
    mocks.verifyIdToken.mockReset();
    mocks.create.mockReset();
    mocks.findMany.mockReset();
    mocks.findFirst.mockReset();
    mocks.update.mockReset();
    mocks.updateMany.mockReset();

    mocks.verifyIdToken.mockResolvedValue({
      uid: userId,
    });
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  describe("POST /api/tasks", () => {
    it("should create a simple task for the authenticated user", async () => {
      mocks.create.mockResolvedValue(mockTask);

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "  Test task  ",
          type: "SIMPLE",
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBe(mockTask.id);
      expect(response.body.userId).toBe(userId);
      expect(response.body.title).toBe("Test task");
      expect(response.body.status).toBe("ACTIVE");
      expect(response.body.checklistItems).toEqual([]);

      expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
        data: {
          user: {
            connect: { id: userId },
          },
          title: "Test task",
          type: "SIMPLE",
          notes: null,
          dueDate: null,
          dueTime: null,
        },
        include: {
          checklistItems: {
            orderBy: {
              position: "asc",
            },
          },
        },
      });
    });

    it("should create a checklist with ordered items", async () => {
      const checklistItems = [
        {
          id: "item-001",
          taskId: mockTask.id,
          title: "First item",
          position: 0,
          isDone: false,
        },
        {
          id: "item-002",
          taskId: mockTask.id,
          title: "Second item",
          position: 1,
          isDone: false,
        },
      ];

      mocks.create.mockResolvedValue({
        ...mockTask,
        type: "CHECKLIST",
        checklistItems,
      });

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Test task",
          type: "CHECKLIST",
          checklistItems: [
            { title: "  First item  " },
            { title: "Second item" },
          ],
        });

      expect(response.status).toBe(201);
      expect(response.body.type).toBe("CHECKLIST");
      expect(response.body.checklistItems).toEqual(checklistItems);

      expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
        data: {
          user: {
            connect: { id: userId },
          },
          title: "Test task",
          type: "CHECKLIST",
          notes: null,
          dueDate: null,
          dueTime: null,
          checklistItems: {
            create: [
              { title: "First item", position: 0 },
              { title: "Second item", position: 1 },
            ],
          },
        },
        include: {
          checklistItems: {
            orderBy: {
              position: "asc",
            },
          },
        },
      });
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).post("/api/tasks").send({
        title: "Test task",
        type: "SIMPLE",
      });

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.create).not.toHaveBeenCalled();
    });

    it("should reject a user ID provided by the client", async () => {
      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Test task",
          type: "SIMPLE",
          userId: "another-user",
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.create).not.toHaveBeenCalled();
    });

    it.each([
      { title: "", type: "SIMPLE" },
      { title: "   ", type: "SIMPLE" },
      { title: "a".repeat(51), type: "SIMPLE" },
      { title: "Test task", type: "INVALID" },
      { title: "Test task", type: "SIMPLE", dueTime: "12:00" },
      { title: "Test task", type: "SIMPLE", dueDate: "2020-01-01" },
      { title: "Test task", type: "SIMPLE", dueDate: "2099-02-30" },
      { title: "Test task", type: "CHECKLIST", checklistItems: [] },
      {
        title: "Test task",
        type: "CHECKLIST",
        checklistItems: [{ title: "   " }],
      },
      {
        title: "Test task",
        type: "SIMPLE",
        checklistItems: [{ title: "Unexpected item" }],
      },
    ])("should reject invalid task data: %j", async (body) => {
      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.create).not.toHaveBeenCalled();
    });

    it("should create a task with a scheduled date and time", async () => {
      mocks.create.mockResolvedValue({
        ...mockTask,
        dueDate: new Date("2099-01-15T00:00:00.000Z"),
        dueTime: "17:30",
      });

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Test task",
          type: "SIMPLE",
          dueDate: "2099-01-15",
          dueTime: "17:30",
        });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBe("2099-01-15");
      expect(response.body.dueTime).toBe("17:30");
      expect(response.body.status).toBe("ACTIVE");

      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dueDate: new Date("2099-01-15T00:00:00.000Z"),
            dueTime: "17:30",
          }),
        }),
      );
    });

    it("should return a controlled error when task creation fails", async () => {
      mocks.create.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Test task",
          type: "SIMPLE",
        });

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("TASK_CREATION_FAILED");
    });

    it("should return 404 when a related resource is not accessible", async () => {
      mocks.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("Record not found", {
          code: "P2025",
          clientVersion: "7.10.1",
        }),
      );

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Test task",
          type: "SIMPLE",
          tagId: "another-user-tag",
        });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe("RELATED_RESOURCE_NOT_FOUND");
    });
  });

  describe("GET /api/tasks", () => {
    it("should retrieve only non-archived tasks for the authenticated user", async () => {
      mocks.findMany.mockResolvedValue([mockTask]);

      const response = await request(app)
        .get("/api/tasks")
        .query({ userId: "another-user" })
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(mockTask.id);
      expect(response.body[0].userId).toBe(userId);

      expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          userId,
          archivedAt: null,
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
    });

    it("should return an empty array when the user has no tasks", async () => {
      mocks.findMany.mockResolvedValue([]);

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get("/api/tasks");

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.findMany).not.toHaveBeenCalled();
    });

    it("should calculate task statuses correctly", async () => {
      mocks.findMany.mockResolvedValue([
        {
          ...mockTask,
          id: "active-task",
        },
        {
          ...mockTask,
          id: "overdue-task",
          dueDate: new Date("2020-01-01T00:00:00.000Z"),
        },
        {
          ...mockTask,
          id: "completed-task",
          dueDate: new Date("2020-01-01T00:00:00.000Z"),
          completedAt: new Date("2020-01-02T10:00:00.000Z"),
        },
      ]);

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);

      expect(
        response.body.map((task: { status: string }) => task.status),
      ).toEqual(["ACTIVE", "TO_RESCHEDULE", "COMPLETED"]);

      expect(response.body[1].dueDate).toBe("2020-01-01");
    });

    it("should return a controlled error when task retrieval fails", async () => {
      mocks.findMany.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("TASK_LIST_FAILED");
    });

    it("should retrieve only archived tasks for the authenticated user", async () => {
      const archivedTask = {
        ...mockTask,
        dueDate: new Date("2020-01-01T00:00:00.000Z"),
        archivedAt: new Date("2026-12-28T10:00:00.000Z"),
      };

      mocks.findMany.mockResolvedValue([archivedTask]);

      const response = await request(app)
        .get("/api/tasks")
        .query({
          archived: "true",
          userId: "another-user",
        })
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].status).toBe("ARCHIVED");

      expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          userId,
          archivedAt: { not: null },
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
    });

    it.each([
      "/api/tasks?archived=invalid",
      "/api/tasks?archived=true&archived=false",
    ])("should reject invalid archived filters: %s", async (url) => {
      const response = await request(app)
        .get(url)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.findMany).not.toHaveBeenCalled();
    });
  });

  describe("PATCH /api/tasks/:id", () => {
    it("should update a task owned by the authenticated user", async () => {
      mocks.findFirst.mockResolvedValue(mockTask);

      mocks.update.mockResolvedValue({
        ...mockTask,
        title: "Updated task",
        notes: "Updated notes",
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}`)
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "  Updated task  ",
          notes: "  Updated notes  ",
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe("Updated task");
      expect(response.body.notes).toBe("Updated notes");
      expect(response.body.status).toBe("ACTIVE");

      expect(mocks.findFirst).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
        },
        include: {
          checklistItems: {
            orderBy: {
              position: "asc",
            },
          },
        },
      });

      expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
          archivedAt: null,
        },
        data: {
          title: "Updated task",
          notes: "Updated notes",
        },
        include: {
          checklistItems: {
            orderBy: {
              position: "asc",
            },
          },
        },
      });
    });

    it.each([
      {},
      { title: "   " },
      { title: "a".repeat(51) },
      { userId: "another-user" },
      { type: "CHECKLIST" },
      { dueDate: "2099-02-30" },
      { dueTime: "25:00" },
    ])("should reject invalid update data: %j", async (body) => {
      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}`)
        .set("Authorization", "Bearer valid-test-token")
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.findFirst).not.toHaveBeenCalled();
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should return 404 when the task is not accessible", async () => {
      mocks.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .patch("/api/tasks/another-user-task")
        .set("Authorization", "Bearer valid-test-token")
        .send({ title: "Updated task" });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe("TASK_NOT_FOUND");

      expect(mocks.findFirst).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: "another-user-task",
          userId,
        },
        include: {
          checklistItems: {
            orderBy: {
              position: "asc",
            },
          },
        },
      });

      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should reject editing a paused task", async () => {
      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        archivedAt: new Date(),
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}`)
        .set("Authorization", "Bearer valid-test-token")
        .send({ title: "Updated task" });

      expect(response.status).toBe(409);
      expect(response.body.code).toBe("TASK_STATE_CONFLICT");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it.each([{ dueTime: "12:00" }, { dueDate: "2020-01-01" }])(
      "should reject an invalid schedule: %j",
      async (body) => {
        mocks.findFirst.mockResolvedValue(mockTask);

        const response = await request(app)
          .patch(`/api/tasks/${mockTask.id}`)
          .set("Authorization", "Bearer valid-test-token")
          .send(body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe("INVALID_INPUT");
        expect(mocks.update).not.toHaveBeenCalled();
      },
    );

    it("should allow editing an overdue task without changing its date", async () => {
      const overdueTask = {
        ...mockTask,
        dueDate: new Date("2020-01-01T00:00:00.000Z"),
      };

      mocks.findFirst.mockResolvedValue(overdueTask);

      mocks.update.mockResolvedValue({
        ...overdueTask,
        title: "Updated overdue task",
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}`)
        .set("Authorization", "Bearer valid-test-token")
        .send({
          title: "Updated overdue task",
          dueDate: "2020-01-01",
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe("Updated overdue task");
      expect(response.body.dueDate).toBe("2020-01-01");
      expect(response.body.status).toBe("TO_RESCHEDULE");

      expect(mocks.update).toHaveBeenCalledOnce();
    });
  });

  describe("Task archive state endpoints", () => {
    it("should archive a task owned by the authenticated user", async () => {
      mocks.updateMany.mockResolvedValue({ count: 1 });

      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        archivedAt: new Date(),
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/archive`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ARCHIVED");
      expect(response.body.archivedAt).not.toBeNull();

      expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
          archivedAt: null,
          completedAt: null,
        },
        data: {
          archivedAt: expect.any(Date),
        },
      });
    });

    it("should resume an archived task and preserve its schedule", async () => {
      mocks.updateMany.mockResolvedValue({ count: 1 });

      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        dueDate: new Date("2020-01-01T00:00:00.000Z"),
        dueTime: "12:00",
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/resume`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body.archivedAt).toBeNull();
      expect(response.body.dueDate).toBe("2020-01-01");
      expect(response.body.dueTime).toBe("12:00");
      expect(response.body.status).toBe("TO_RESCHEDULE");

      expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
          archivedAt: { not: null },
        },
        data: {
          archivedAt: null,
        },
      });
    });

    it("should reject archiving a completed task", async () => {
      mocks.updateMany.mockResolvedValue({ count: 0 });

      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        completedAt: new Date(),
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/archive`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(409);
      expect(response.body.code).toBe("TASK_STATE_CONFLICT");
    });

    it.each(["archive", "resume"])(
      "should reject changing the archive state of an inaccessible task: %s",
      async (action) => {
        mocks.updateMany.mockResolvedValue({ count: 0 });
        mocks.findFirst.mockResolvedValue(null);

        const response = await request(app)
          .patch(`/api/tasks/another-user-task/${action}`)
          .set("Authorization", "Bearer valid-test-token");

        expect(response.status).toBe(404);
        expect(response.body.code).toBe("TASK_NOT_FOUND");

        expect(mocks.updateMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              id: "another-user-task",
              userId,
            }),
          }),
        );
      },
    );
  });

  describe("Task completion state endpoints", () => {
    it("should complete a simple task owned by the authenticated user", async () => {
      const completedAt = new Date();

      mocks.updateMany.mockResolvedValue({ count: 1 });
      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        completedAt,
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/complete`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("COMPLETED");
      expect(response.body.completedAt).toBe(completedAt.toISOString());

      expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
          archivedAt: null,
          completedAt: null,
          OR: [
            { type: "SIMPLE" },
            {
              type: "CHECKLIST",
              checklistItems: {
                some: {},
                none: { isDone: false },
              },
            },
          ],
        },
        data: {
          completedAt: expect.any(Date),
        },
      });
    });

    it.each([
      { dueDate: null, status: "ACTIVE" },
      {
        dueDate: new Date("2020-01-01T00:00:00.000Z"),
        status: "TO_RESCHEDULE",
      },
    ])(
      "should reopen a task with status $status",
      async ({ dueDate, status }) => {
        mocks.updateMany.mockResolvedValue({ count: 1 });
        mocks.findFirst.mockResolvedValue({
          ...mockTask,
          dueDate,
          completedAt: null,
        });

        const response = await request(app)
          .patch(`/api/tasks/${mockTask.id}/reopen`)
          .set("Authorization", "Bearer valid-test-token");

        expect(response.status).toBe(200);
        expect(response.body.status).toBe(status);
        expect(response.body.completedAt).toBeNull();

        expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
          where: {
            id: mockTask.id,
            userId,
            archivedAt: null,
            completedAt: { not: null },
          },
          data: {
            completedAt: null,
          },
        });
      },
    );

    it("should reject completing a checklist with pending items", async () => {
      mocks.updateMany.mockResolvedValue({ count: 0 });
      mocks.findFirst.mockResolvedValue({
        ...mockTask,
        type: "CHECKLIST",
        checklistItems: [
          {
            id: "item-001",
            taskId: mockTask.id,
            title: "Pending item",
            position: 0,
            isDone: false,
          },
        ],
      });

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/complete`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(409);
      expect(response.body.code).toBe("TASK_STATE_CONFLICT");
    });

    it.each(["complete", "reopen"])(
      "should reject changing the completion state of a paused task: %s",
      async (action) => {
        mocks.updateMany.mockResolvedValue({ count: 0 });
        mocks.findFirst.mockResolvedValue({
          ...mockTask,
          archivedAt: new Date(),
        });

        const response = await request(app)
          .patch(`/api/tasks/${mockTask.id}/${action}`)
          .set("Authorization", "Bearer valid-test-token");

        expect(response.status).toBe(409);
        expect(response.body.code).toBe("TASK_STATE_CONFLICT");
      },
    );

    it.each(["complete", "reopen"])(
      "should reject changing the completion state of an inaccessible task: %s",
      async (action) => {
        mocks.updateMany.mockResolvedValue({ count: 0 });
        mocks.findFirst.mockResolvedValue(null);

        const response = await request(app)
          .patch(`/api/tasks/another-user-task/${action}`)
          .set("Authorization", "Bearer valid-test-token");

        expect(response.status).toBe(404);
        expect(response.body.code).toBe("TASK_NOT_FOUND");

        expect(mocks.updateMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              id: "another-user-task",
              userId,
            }),
          }),
        );
      },
    );

    it("should return a controlled error when completion fails", async () => {
      mocks.updateMany.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .patch(`/api/tasks/${mockTask.id}/complete`)
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("TASK_COMPLETION_UPDATE_FAILED");
    });
  });

  describe("Task mutation authentication", () => {
    it.each([
      "/api/tasks/test-task-001",
      "/api/tasks/test-task-001/archive",
      "/api/tasks/test-task-001/resume",
      "/api/tasks/test-task-001/complete",
      "/api/tasks/test-task-001/reopen",
    ])("should reject unauthenticated requests: %s", async (url) => {
      const response = await request(app).patch(url);

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.findFirst).not.toHaveBeenCalled();
      expect(mocks.update).not.toHaveBeenCalled();
      expect(mocks.updateMany).not.toHaveBeenCalled();
    });
  });

  describe("Checklist mutations", () => {
    const checklistTask = {
      ...mockTask,
      type: "CHECKLIST",
      checklistItems: [
        {
          id: "item-001",
          taskId: mockTask.id,
          title: "First item",
          position: 0,
          isDone: true,
        },
        {
          id: "item-002",
          taskId: mockTask.id,
          title: "Second item",
          position: 1,
          isDone: false,
        },
      ],
    };

    const taskUrl = `/api/tasks/${mockTask.id}`;
    const itemUrl = `${taskUrl}/checklist-items/item-001`;

    it("should update, remove and create checklist items", async () => {
      const updatedItems = [
        {
          ...checklistTask.checklistItems[0],
          title: "Updated item",
        },
        {
          id: "item-003",
          taskId: mockTask.id,
          title: "New item",
          position: 1,
          isDone: false,
        },
      ];

      mocks.findFirst.mockResolvedValue(checklistTask);

      mocks.update.mockResolvedValue({
        ...checklistTask,
        checklistItems: updatedItems,
      });

      const response = await request(app)
        .patch(taskUrl)
        .set("Authorization", "Bearer valid-test-token")
        .send({
          checklistItems: [
            { id: " item-001 ", title: " Updated item " },
            { title: " New item " },
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body.checklistItems).toEqual(updatedItems);

      expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: mockTask.id,
          userId,
          archivedAt: null,
        },
        data: {
          completedAt: null,
          checklistItems: {
            deleteMany: {
              id: { in: ["item-002"] },
            },
            update: [
              {
                where: { id: "item-001" },
                data: {
                  title: "Updated item",
                  position: 0,
                },
              },
            ],
            create: [
              {
                title: "New item",
                position: 1,
                isDone: false,
              },
            ],
          },
        },
        include: {
          checklistItems: {
            orderBy: { position: "asc" },
          },
        },
      });
    });

    it.each(
      [
        [],
        [{ title: "   " }],
        [{ title: "Unauthorized state", isDone: true }],
        [
          { id: "item-001", title: "First item" },
          { id: " item-001 ", title: "Duplicated item" },
        ],
      ].map((checklistItems) => ({ checklistItems })),
    )("should reject invalid checklist data: %j", async (body) => {
      const response = await request(app)
        .patch(taskUrl)
        .set("Authorization", "Bearer valid-test-token")
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.findFirst).not.toHaveBeenCalled();
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should reject checklist items on a simple task", async () => {
      mocks.findFirst.mockResolvedValue(mockTask);

      const response = await request(app)
        .patch(taskUrl)
        .set("Authorization", "Bearer valid-test-token")
        .send({
          checklistItems: [{ title: "Unexpected item" }],
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should reject checklist items that do not belong to the task", async () => {
      mocks.findFirst.mockResolvedValue(checklistTask);

      const response = await request(app)
        .patch(taskUrl)
        .set("Authorization", "Bearer valid-test-token")
        .send({
          checklistItems: [
            { id: "another-task-item", title: "Unauthorized item" },
          ],
        });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe("CHECKLIST_ITEM_NOT_FOUND");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it.each([true, false])(
      "should update a checklist item state to %s",
      async (isDone) => {
        mocks.update.mockResolvedValue({
          ...checklistTask,
          checklistItems: [
            {
              ...checklistTask.checklistItems[0],
              isDone,
            },
            checklistTask.checklistItems[1],
          ],
        });

        const response = await request(app)
          .patch(itemUrl)
          .set("Authorization", "Bearer valid-test-token")
          .send({ isDone });

        expect(response.status).toBe(200);
        expect(response.body.checklistItems[0].isDone).toBe(isDone);

        expect(mocks.findFirst).not.toHaveBeenCalled();

        expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
          where: {
            id: mockTask.id,
            userId,
            archivedAt: null,
            type: "CHECKLIST",
            checklistItems: {
              some: { id: "item-001" },
            },
          },
          data: {
            ...(!isDone ? { completedAt: null } : {}),
            checklistItems: {
              update: {
                where: { id: "item-001" },
                data: { isDone },
              },
            },
          },
          include: {
            checklistItems: {
              orderBy: { position: "asc" },
            },
          },
        });
      },
    );

    it.each([{}, { isDone: "true" }, { isDone: true, userId: "another-user" }])(
      "should reject invalid item state data: %j",
      async (body) => {
        const response = await request(app)
          .patch(itemUrl)
          .set("Authorization", "Bearer valid-test-token")
          .send(body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe("INVALID_INPUT");
        expect(mocks.update).not.toHaveBeenCalled();
      },
    );

    it("should reject unauthenticated checklist item updates", async () => {
      const response = await request(app).patch(itemUrl).send({ isDone: true });

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it.each([
      {
        currentTask: null,
        status: 404,
        code: "CHECKLIST_ITEM_NOT_FOUND",
      },
      {
        currentTask: {
          ...checklistTask,
          archivedAt: new Date(),
        },
        status: 409,
        code: "TASK_STATE_CONFLICT",
      },
    ])(
      "should handle an unsuccessful checklist update with status $status",
      async ({ currentTask, status, code }) => {
        mocks.update.mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError("Record not found", {
            code: "P2025",
            clientVersion: "7.10.1",
          }),
        );

        mocks.findFirst.mockResolvedValue(currentTask);

        const response = await request(app)
          .patch(itemUrl)
          .set("Authorization", "Bearer valid-test-token")
          .send({ isDone: true });

        expect(response.status).toBe(status);
        expect(response.body.code).toBe(code);

        expect(mocks.findFirst).toHaveBeenCalledExactlyOnceWith({
          where: {
            id: mockTask.id,
            userId,
            checklistItems: {
              some: { id: "item-001" },
            },
          },
        });
      },
    );

    it("should return a controlled error when a checklist item update fails", async () => {
      mocks.update.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .patch(itemUrl)
        .set("Authorization", "Bearer valid-test-token")
        .send({ isDone: true });

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("CHECKLIST_ITEM_UPDATE_FAILED");
    });
  });
});
