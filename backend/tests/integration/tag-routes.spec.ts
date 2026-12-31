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

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  verifyIdToken: vi.fn(),
  findMany: vi.fn(),
  createMany: vi.fn(),
}));

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    tag: {
      findMany: mocks.findMany,
      createMany: mocks.createMany,
    },
  },
}));

vi.mock("../../src/config/firebase.js", () => ({
  firebaseAuth: {
    verifyIdToken: mocks.verifyIdToken,
  },
}));

describe("Tag endpoints", () => {
  let app: Application;

  const userId = "test-user-001";

  const mockTags = [
    { name: "Compras", normalizedName: "compras", color: "#D4AD55" },
    { name: "Social", normalizedName: "social", color: "#63B5B0" },
    { name: "Hogar", normalizedName: "hogar", color: "#E6A57E" },
    { name: "Trabajo", normalizedName: "trabajo", color: "#4D8C9D" },
    { name: "Ocio", normalizedName: "ocio", color: "#D98EAD" },
    { name: "Estudios", normalizedName: "estudios", color: "#7986CB" },
    { name: "Deporte", normalizedName: "deporte", color: "#C96F60" },
    { name: "Salud", normalizedName: "salud", color: "#78A98B" },
    {
      name: "Alimentación",
      normalizedName: "alimentacion",
      color: "#9FA85A",
    },
    {
      name: "Autocuidado",
      normalizedName: "autocuidado",
      color: "#AD8BC7",
    },
  ].map((tag, index) => ({
    ...tag,
    id: `tag-${index + 1}`,
    userId,
    createdAt: new Date("2026-12-31T10:00:00Z"),
  }));

  const tagsQuery = {
    where: {
      userId,
      normalizedName: {
        in: mockTags.map((tag) => tag.normalizedName),
      },
    },
  };

  beforeAll(async () => {
    vi.stubEnv("CORS_ORIGIN", "http://localhost:4200");

    app = (await import("../../src/app.js")).default;
  });

  beforeEach(() => {
    mocks.verifyIdToken.mockReset();
    mocks.findMany.mockReset();
    mocks.createMany.mockReset();

    mocks.verifyIdToken.mockResolvedValue({
      uid: userId,
    });
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  describe("GET /api/tags", () => {
    it("should retrieve predefined tags in the expected order", async () => {
      mocks.findMany.mockResolvedValue([...mockTags].reverse());

      const response = await request(app)
        .get("/api/tags")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(10);

      expect(response.body.map((tag: { name: string }) => tag.name)).toEqual(
        mockTags.map((tag) => tag.name),
      );

      expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith(tagsQuery);
      expect(mocks.createMany).not.toHaveBeenCalled();
    });

    it("should create missing predefined tags without duplicates", async () => {
      mocks.findMany
        .mockResolvedValueOnce([mockTags[0]])
        .mockResolvedValueOnce([...mockTags]);

      mocks.createMany.mockResolvedValue({ count: 9 });

      const response = await request(app)
        .get("/api/tags")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(10);

      expect(mocks.createMany).toHaveBeenCalledExactlyOnceWith({
        data: mockTags.slice(1).map((tag) => ({
          name: tag.name,
          normalizedName: tag.normalizedName,
          color: tag.color,
          userId,
        })),
        skipDuplicates: true,
      });

      expect(mocks.findMany).toHaveBeenCalledTimes(2);
    });

    it("should only retrieve tags for the authenticated user", async () => {
      mocks.findMany.mockResolvedValue([...mockTags]);

      const response = await request(app)
        .get("/api/tags")
        .query({ userId: "another-user" })
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(200);
      expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith(tagsQuery);
      expect(mocks.createMany).not.toHaveBeenCalled();
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get("/api/tags");

      expect(response.status).toBe(401);
      expect(response.body.code).toBe("AUTH_REQUIRED");

      expect(mocks.findMany).not.toHaveBeenCalled();
      expect(mocks.createMany).not.toHaveBeenCalled();
    });

    it("should return a controlled error when tag retrieval fails", async () => {
      mocks.findMany.mockRejectedValue(new Error("Database unavailable"));

      const response = await request(app)
        .get("/api/tags")
        .set("Authorization", "Bearer valid-test-token");

      expect(response.status).toBe(500);
      expect(response.body.code).toBe("TAG_LIST_FAILED");
    });
  });
});
