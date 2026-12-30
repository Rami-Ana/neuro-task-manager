import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  syncUser,
  updateUserProfile,
} from "../../src/services/user-service.js";
import { Prisma } from "../../src/generated/prisma/client.js";

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  update: vi.fn(),
}));

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    user: {
      upsert: mocks.upsert,
      update: mocks.update,
    },
  },
}));

describe("syncUser", () => {
  const mockUser = {
    id: "test-user-001",
    displayName: "Test User",
    showRecurringInCalendar: true,
    createdAt: new Date("2026-12-21T10:00:00Z"),
    updatedAt: new Date("2026-12-21T10:00:00Z"),
  };

  beforeEach(() => {
    mocks.upsert.mockReset();
  });

  it("should synchronize a user using the Firebase UID", async () => {
    mocks.upsert.mockResolvedValue(mockUser);

    const result = await syncUser("test-user-001", "Test User");

    expect(mocks.upsert).toHaveBeenCalledOnce();

    expect(mocks.upsert).toHaveBeenCalledWith({
      where: {
        id: "test-user-001",
      },
      create: {
        id: "test-user-001",
        displayName: "Test User",
      },
      update: {},
    });

    expect(result).toEqual(mockUser);
  });

  it("should preserve the existing user profile", async () => {
    const existingUser = {
      ...mockUser,
      displayName: "Custom Name",
      showRecurringInCalendar: false,
    };

    mocks.upsert.mockResolvedValue(existingUser);

    const result = await syncUser("test-user-001", "Firebase Name");

    expect(mocks.upsert).toHaveBeenCalledWith({
      where: {
        id: "test-user-001",
      },
      create: {
        id: "test-user-001",
        displayName: "Firebase Name",
      },
      update: {},
    });

    expect(result).toEqual(existingUser);
  });

  it("should propagate database errors", async () => {
    const error = new Error("Database unavailable");

    mocks.upsert.mockRejectedValue(error);

    await expect(syncUser("test-user-001", "Test User")).rejects.toBe(error);
  });
  it("should retry synchronization when a unique constraint conflict occurs", async () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "7.10.1",
      },
    );

    mocks.upsert.mockRejectedValueOnce(error).mockResolvedValueOnce(mockUser);

    const result = await syncUser("test-user-001", "Test User");

    expect(mocks.upsert).toHaveBeenCalledTimes(2);
    expect(mocks.upsert.mock.calls[1]).toEqual(mocks.upsert.mock.calls[0]);
    expect(result).toEqual(mockUser);
  });
});

describe("updateUserProfile", () => {
  beforeEach(() => {
    mocks.update.mockReset();
  });

  it("should update only the display name of the authenticated user", async () => {
    const updatedUser = {
      id: "test-user-001",
      displayName: "New Name",
      showRecurringInCalendar: false,
      createdAt: new Date("2026-12-21T10:00:00Z"),
      updatedAt: new Date("2026-12-26T10:00:00Z"),
    };

    mocks.update.mockResolvedValue(updatedUser);

    const result = await updateUserProfile("test-user-001", "New Name");

    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "test-user-001" },
      data: { displayName: "New Name" },
    });

    expect(result).toEqual(updatedUser);
  });
});
