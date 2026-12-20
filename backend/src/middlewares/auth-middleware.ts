import type { Request, Response, NextFunction } from 'express';
import { firebaseAuth } from '../config/firebase.js';

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {

  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({
      message: 'Authentication required',
    });
    return;
  }

  const token = authorization.slice(7);

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token, true);

    res.locals.userId = decodedToken.uid;

    next();

  } catch {
    res.status(401).json({
      message: 'Invalid or expired token',
    });
  }
}