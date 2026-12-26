import { Router } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { authMiddleware } from "../middlewares/auth-middleware.js";
import {
  getUserProfile,
  syncUser,
  updateUserProfile,
} from "../services/user-service.js";

const router = Router();

router.get("/me", authMiddleware, (_req, res) => {
  res.status(200).json({
    userId: res.locals.userId,
  });
});

router.get("/profile", authMiddleware, async (_req, res) => {
  const userId = res.locals.userId;

  try {
    const user = await getUserProfile(userId);

    if (!user) {
      return res.status(404).json({
        code: "USER_NOT_FOUND",
        message: "User profile not found",
      });
    }

    return res.status(200).json(user);
  } catch (error) {
    console.error("User profile retrieval failed:", error);

    return res.status(500).json({
      code: "USER_PROFILE_FAILED",
      message: "Unable to retrieve user profile",
    });
  }
});

router.patch("/profile", authMiddleware, async (req, res) => {
  const userId = res.locals.userId;
  const body: unknown = req.body;

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => key !== "displayName")
  ) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Invalid request body",
    });
  }

  const { displayName } = body as {
    displayName?: unknown;
  };

  if (!isValidDisplayName(displayName)) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Display name must contain between 1 and 50 characters",
    });
  }

  try {
    const user = await updateUserProfile(userId, displayName.trim());

    return res.status(200).json(user);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        code: "USER_NOT_FOUND",
        message: "User profile not found",
      });
    }

    console.error("User profile update failed:", error);

    return res.status(500).json({
      code: "USER_PROFILE_UPDATE_FAILED",
      message: "Unable to update user profile",
    });
  }
});

router.post("/sync", authMiddleware, async (req, res) => {
  const userId = res.locals.userId;
  const firebaseDisplayName = res.locals.firebaseDisplayName;
  const firebaseEmail = res.locals.firebaseEmail;

  const body: unknown = req.body === undefined ? {} : req.body;

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => key !== "displayName")
  ) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Invalid request body",
    });
  }

  const { displayName } = body as {
    displayName?: unknown;
  };

  if (displayName !== undefined && !isValidDisplayName(displayName)) {
    return res.status(400).json({
      code: "INVALID_INPUT",
      message: "Display name must contain between 1 and 50 characters",
    });
  }

  const initialDisplayName = isValidDisplayName(displayName)
    ? displayName.trim()
    : isValidDisplayName(firebaseDisplayName)
      ? firebaseDisplayName.trim()
      : getDisplayNameFromEmail(firebaseEmail);

  try {
    const user = await syncUser(userId, initialDisplayName);

    return res.status(200).json(user);
  } catch (error) {
    console.error("User synchronization failed:", error);

    return res.status(500).json({
      code: "USER_SYNC_FAILED",
      message: "Unable to synchronize user. Please try again.",
    });
  }
});

function isValidDisplayName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= 1 &&
    value.trim().length <= 50
  );
}

function getDisplayNameFromEmail(email: unknown): string {
  if (typeof email !== "string") {
    return "Usuario";
  }

  const atIndex = email.lastIndexOf("@");

  if (atIndex <= 0) {
    return "Usuario";
  }

  const displayName = email.slice(0, atIndex).trim().slice(0, 50);

  return isValidDisplayName(displayName) ? displayName : "Usuario";
}

export default router;
