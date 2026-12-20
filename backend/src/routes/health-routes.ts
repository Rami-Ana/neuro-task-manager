import { Router } from "express";
import { prisma } from "../config/prisma.js";

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Backend is running',
  });
});

router.get('/health/db', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'ok',
      message: 'Database connection is working',
    });
  } catch {
    res.status(503).json({
      status: 'error',
      message: 'Database connection failed',
    });
  }
});

export default router;