import type { Request, Response, NextFunction } from "express";
import { firebaseAuth } from "../config/firebase.js";

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      code: "AUTH_REQUIRED",
      message: "Authentication required",
    });
    return;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    res.status(401).json({
      code: "AUTH_REQUIRED",
      message: "Authentication required",
    });
    return;
  }

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token, true);

    res.locals.userId = decodedToken.uid;
    res.locals.firebaseDisplayName = decodedToken.name;
    res.locals.firebaseEmail = decodedToken.email;
  } catch (error) {
    const errorCode =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (errorCode === "auth/id-token-expired") {
      res.status(401).json({
        code: "TOKEN_EXPIRED",
        message: "Token expired",
      });
      return;
    }

    if (
      errorCode === "auth/argument-error" ||
      errorCode === "auth/invalid-id-token" ||
      errorCode === "auth/id-token-revoked" ||
      errorCode === "auth/user-disabled" ||
      errorCode === "auth/user-not-found"
    ) {
      res.status(401).json({
        code: "INVALID_TOKEN",
        message: "Invalid authentication token",
      });
      return;
    }

    console.error("Authentication verification failed:", errorCode);

    res.status(500).json({
      code: "AUTH_INTERNAL_ERROR",
      message: "Authentication service error",
    });
    return;
  }

  next();
}
