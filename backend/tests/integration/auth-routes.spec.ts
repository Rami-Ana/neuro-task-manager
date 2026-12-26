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
  upsert: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
}));

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    user: {
      upsert: mocks.upsert,
      findUnique: mocks.findUnique,
      update: mocks.update,
    },
  },
}));

vi.mock("../../src/config/firebase.js", () => ({
  firebaseAuth: {
    verifyIdToken: mocks.verifyIdToken,
  },
}));

describe("Authentication endpoints", () => {
  let app: Application;

  beforeAll(async () => {
    vi.stubEnv("CORS_ORIGIN", "http://localhost:4200");

    app = (await import("../../src/app.js")).default;
  });

  beforeEach(() => {
    mocks.verifyIdToken.mockReset();
    mocks.upsert.mockReset();
    mocks.findUnique.mockReset();
    mocks.update.mockReset();
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  // GET /api/auth/me

  it("should return 401 when no token is provided", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("AUTH_REQUIRED");
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it("should return 401 when the authorization header is invalid", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Basic invalid-header");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("AUTH_REQUIRED");
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it("should return the user UID when the token is valid", async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: "test-user-001",
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer valid-test-token");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: "test-user-001",
    });

    expect(mocks.verifyIdToken).toHaveBeenCalledWith("valid-test-token", true);
  });

  it("should return 401 when the token has expired", async () => {
    mocks.verifyIdToken.mockRejectedValue({
      code: "auth/id-token-expired",
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer expired-test-token");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("TOKEN_EXPIRED");
  });

  it.each([
    "auth/argument-error",
    "auth/invalid-id-token",
    "auth/id-token-revoked",
    "auth/user-disabled",
    "auth/user-not-found",
  ])("should return 401 for Firebase error %s", async (errorCode) => {
    mocks.verifyIdToken.mockRejectedValue({
      code: errorCode,
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-test-token");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("INVALID_TOKEN");
  });

  it("should return 500 when authentication verification fails internally", async () => {
    mocks.verifyIdToken.mockRejectedValue({
      code: "auth/internal-error",
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(500);
    expect(response.body.code).toBe("AUTH_INTERNAL_ERROR");
  });

  describe("GET /api/auth/profile", () => {
    const mockUser = {
      id: "test-user-001",
      displayName: "Test User",
      showRecurringInCalendar: true,
      createdAt: new Date("2026-12-21T10:00:00Z"),
      updatedAt: new Date("2026-12-21T10:00:00Z"),
    };

    beforeEach(() => {
      mocks.verifyIdToken.mockResolvedValue({
        uid: "test-user-001",
      });
    });

    it("should retrieve the authenticated user profile", async () => {
      mocks.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .get("/api/auth/profile")
        .query({ userId: "another-user" })
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(mockUser.id);
      expect(response.body.displayName).toBe(mockUser.displayName);

      expect(mocks.findUnique).toHaveBeenCalledExactlyOnceWith({
        where: { id: "test-user-001" },
      });

      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get("/api/auth/profile");

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.findUnique).not.toHaveBeenCalled();
    });

    it("should return 404 when the profile does not exist", async () => {
      mocks.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(404);
      expect(response.body.code).toBe("USER_NOT_FOUND");
      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should return a controlled error when profile retrieval fails", async () => {
      mocks.findUnique.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("USER_PROFILE_FAILED");
    });
  });

  describe("PATCH /api/auth/profile", () => {
    const mockUser = {
      id: "test-user-001",
      displayName: "New Name",
      showRecurringInCalendar: false,
      createdAt: new Date("2026-12-21T10:00:00Z"),
      updatedAt: new Date("2026-12-26T10:00:00Z"),
    };

    beforeEach(() => {
      mocks.verifyIdToken.mockResolvedValue({
        uid: "test-user-001",
      });

      mocks.update.mockResolvedValue(mockUser);
    });

    it("should update the authenticated user profile", async () => {
      const response = await request(app)
        .patch("/api/auth/profile")
        .query({ userId: "another-user" })
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "  New Name  " });

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(mockUser.id);
      expect(response.body.displayName).toBe("New Name");
      expect(response.body.showRecurringInCalendar).toBe(false);

      expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
        where: { id: "test-user-001" },
        data: { displayName: "New Name" },
      });
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app)
        .patch("/api/auth/profile")
        .send({ displayName: "New Name" });

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should reject an invalid display name", async () => {
      const response = await request(app)
        .patch("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "   " });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should reject a UID provided by the client", async () => {
      const response = await request(app)
        .patch("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token")
        .send({
          id: "another-user-001",
          displayName: "New Name",
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it("should return 404 when the profile does not exist", async () => {
      mocks.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("Record not found", {
          code: "P2025",
          clientVersion: "7.10.1",
        }),
      );

      const response = await request(app)
        .patch("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "New Name" });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe("USER_NOT_FOUND");
      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should return a controlled error when profile update fails", async () => {
      mocks.update.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .patch("/api/auth/profile")
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "New Name" });

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("USER_PROFILE_UPDATE_FAILED");
    });
  });

  // POST /api/auth/sync

  describe("POST /api/auth/sync", () => {
    const mockUser = {
      id: "test-user-001",
      displayName: "Test User",
      showRecurringInCalendar: true,
      createdAt: new Date("2026-12-21T10:00:00Z"),
      updatedAt: new Date("2026-12-21T10:00:00Z"),
    };

    beforeEach(() => {
      mocks.verifyIdToken.mockResolvedValue({
        uid: "test-user-001",
        name: "Firebase Name",
        email: "ana.ramirez@example.com",
      });

      mocks.upsert.mockResolvedValue(mockUser);
    });

    it("should synchronize an authenticated user", async () => {
      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "  Test User  " });

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(mockUser.id);
      expect(response.body.displayName).toBe("Test User");

      expect(mocks.upsert).toHaveBeenCalledWith({
        where: { id: "test-user-001" },
        create: {
          id: "test-user-001",
          displayName: "Test User",
        },
        update: {},
      });
    });

    it("should use the Firebase display name when no name is provided", async () => {
      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({});

      expect(response.status).toBe(200);

      expect(mocks.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: {
            id: "test-user-001",
            displayName: "Firebase Name",
          },
        }),
      );
    });

    it("should use the email prefix when no display name is available", async () => {
      mocks.verifyIdToken.mockResolvedValue({
        uid: "test-user-001",
        email: "ana.ramirez@example.com",
      });

      mocks.upsert.mockResolvedValue({
        ...mockUser,
        displayName: "ana.ramirez",
      });

      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.displayName).toBe("ana.ramirez");

      expect(mocks.upsert).toHaveBeenCalledWith({
        where: { id: "test-user-001" },
        create: {
          id: "test-user-001",
          displayName: "ana.ramirez",
        },
        update: {},
      });
    });

    it("should use a default name when Firebase has no valid name", async () => {
      mocks.verifyIdToken.mockResolvedValue({
        uid: "test-user-001",
      });

      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);

      expect(mocks.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: {
            id: "test-user-001",
            displayName: "Usuario",
          },
        }),
      );
    });

    it("should return the existing user profile without overwriting it", async () => {
      const existingUser = {
        ...mockUser,
        displayName: "Custom Name",
        showRecurringInCalendar: false,
      };

      mocks.upsert.mockResolvedValue(existingUser);

      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({ displayName: "New Name" });

      expect(response.status).toBe(200);
      expect(response.body.displayName).toBe("Custom Name");
      expect(response.body.showRecurringInCalendar).toBe(false);

      expect(mocks.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ update: {} }),
      );
    });

    // Sad paths

    it.each(["", "   ", "a".repeat(51), 123, null])(
      "should reject invalid display name %s",
      async (displayName) => {
        const response = await request(app)
          .post("/api/auth/sync")
          .set("Authorization", "Bearer valid-test-token")
          .send({ displayName });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe("INVALID_INPUT");
        expect(mocks.upsert).not.toHaveBeenCalled();
      },
    );

    it("should reject a UID provided by the client", async () => {
      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({ id: "another-user-001" });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_INPUT");
      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).post("/api/auth/sync").send({});

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");
      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should reject invalid tokens", async () => {
      mocks.verifyIdToken.mockRejectedValue({
        code: "auth/invalid-id-token",
      });

      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer invalid-test-token")
        .send({});

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("INVALID_TOKEN");
      expect(mocks.upsert).not.toHaveBeenCalled();
    });

    it("should return a controlled error when synchronization fails", async () => {
      mocks.upsert.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .post("/api/auth/sync")
        .set("Authorization", "Bearer valid-test-token")
        .send({});

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("USER_SYNC_FAILED");
    });
  });
});
