import { afterAll, afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/config/prisma.js";
import { syncUser } from "../../src/services/user-service.js";
import { getTags } from "../../src/services/tag-service.js";

describe("Tag persistence", () => {
  const userIds: string[] = [];

  async function createTestUser(): Promise<string> {
    const id = `test-${randomUUID()}`;

    userIds.push(id);

    await syncUser(id, "Test User");

    return id;
  }

  afterEach(async () => {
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

  it("should persist ten predefined tags for a user", async () => {
    const userId = await createTestUser();

    const tags = await getTags(userId);

    const storedTags = await prisma.tag.findMany({
      where: { userId },
    });

    expect(tags).toHaveLength(10);
    expect(storedTags).toHaveLength(10);

    expect(tags.map((tag) => tag.name)).toEqual([
      "Compras",
      "Social",
      "Hogar",
      "Trabajo",
      "Ocio",
      "Estudios",
      "Deporte",
      "Salud",
      "Alimentación",
      "Autocuidado",
    ]);

    expect(tags.every((tag) => tag.userId === userId)).toBe(true);
    expect(tags.every((tag) => /^#[0-9A-Fa-f]{6}$/.test(tag.color ?? ""))).toBe(
      true,
    );
  });

  it("should preserve existing tag identifiers without creating duplicates", async () => {
    const userId = await createTestUser();

    const firstTags = await getTags(userId);
    const secondTags = await getTags(userId);

    expect(secondTags).toEqual(firstTags);

    const count = await prisma.tag.count({
      where: { userId },
    });

    expect(count).toBe(10);
  });

  it("should isolate predefined tags between users", async () => {
    const firstUserId = await createTestUser();
    const secondUserId = await createTestUser();

    const firstTags = await getTags(firstUserId);
    const secondTags = await getTags(secondUserId);

    expect(firstTags).toHaveLength(10);
    expect(secondTags).toHaveLength(10);

    expect(firstTags.every((tag) => tag.userId === firstUserId)).toBe(true);

    expect(secondTags.every((tag) => tag.userId === secondUserId)).toBe(true);

    const firstIds = firstTags.map((tag) => tag.id);

    expect(secondTags.every((tag) => !firstIds.includes(tag.id))).toBe(true);
  });

  it("should prevent duplicate tags during concurrent requests", async () => {
    const userId = await createTestUser();

    const [firstTags, secondTags] = await Promise.all([
      getTags(userId),
      getTags(userId),
    ]);

    expect(firstTags).toEqual(secondTags);
    expect(firstTags).toHaveLength(10);

    const count = await prisma.tag.count({
      where: { userId },
    });

    expect(count).toBe(10);
  });
});
