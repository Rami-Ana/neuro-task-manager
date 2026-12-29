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
}));

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    task: {
      create: mocks.create,
      findMany: mocks.findMany,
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
});
