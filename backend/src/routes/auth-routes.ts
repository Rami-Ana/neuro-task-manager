import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth-middleware.js';

const router = Router();

router.get('/me', authMiddleware, (_req, res) => {
  res.status(200).json({
    userId: res.locals.userId,
  });
});

export default router;