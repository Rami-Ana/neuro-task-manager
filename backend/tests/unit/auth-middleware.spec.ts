import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";

import { authMiddleware } from "../../src/middlewares/auth-middleware.js";

const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
}));

vi.mock("../../src/config/firebase.js", () => ({
  firebaseAuth: {
    verifyIdToken: mocks.verifyIdToken,
  },
}));

describe("authMiddleware", () => {
  beforeEach(() => {
    mocks.verifyIdToken.mockReset();
  });

  function createContext(authorization: string) {
    const req = {
      headers: { authorization },
    } as Request;

    const res = {
      locals: {},
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    const next = vi.fn();

    return { req, res, next };
  }

  it("should reject an empty Bearer token", async () => {
    const { req, res, next } = createContext("Bearer ");

    await authMiddleware(req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      code: "AUTH_REQUIRED",
      message: "Authentication required",
    });

    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("should continue with the verified user UID, Firebase display name and email", async () => {
    const { req, res, next } = createContext("Bearer valid-token");

    mocks.verifyIdToken.mockResolvedValue({
      uid: "test-user-001",
      name: "Test User",
      email: "test@example.com",
    });

    await authMiddleware(req, res as unknown as Response, next);

    expect(res.locals).toStrictEqual({
      userId: "test-user-001",
      firebaseDisplayName: "Test User",
      firebaseEmail: "test@example.com",
    });

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("should continue when the Firebase display name is missing", async () => {
    const { req, res, next } = createContext("Bearer valid-token");

    mocks.verifyIdToken.mockResolvedValue({
      uid: "test-user-001",
    });

    await authMiddleware(req, res as unknown as Response, next);

    expect(res.locals).toStrictEqual({
      userId: "test-user-001",
      firebaseDisplayName: undefined,
      firebaseEmail: undefined,
    });

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("should stop execution when the token is invalid", async () => {
    const { req, res, next } = createContext("Bearer invalid-token");

    mocks.verifyIdToken.mockRejectedValue({
      code: "auth/invalid-id-token",
    });

    await authMiddleware(req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
