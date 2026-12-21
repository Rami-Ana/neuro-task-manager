import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Application } from 'express';

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  verifyIdToken: vi.fn(),
}));

vi.mock('../../src/config/prisma.js', () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
  },
}));

vi.mock('../../src/config/firebase.js', () => ({
  firebaseAuth: {
    verifyIdToken: mocks.verifyIdToken,
  },
}));

describe('Health endpoints', () => {
  let app: Application;

  beforeAll(async () => {
    vi.stubEnv('CORS_ORIGIN', 'http://localhost:4200');

    app = (await import('../../src/app.js')).default;
  });

  beforeEach(() => {
    mocks.queryRaw.mockReset();
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('should return 200 when the backend is running', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      message: 'Backend is running',
    });

    expect(mocks.queryRaw).not.toHaveBeenCalled();
  });

  it('should return 200 when the database connection works', async () => {
    mocks.queryRaw.mockResolvedValue([{ result: 1 }]);

    const response = await request(app).get('/api/health/db');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      message: 'Database connection is working',
    });

    expect(mocks.queryRaw).toHaveBeenCalledOnce();
  });

  it('should return 503 when the database connection fails', async () => {
    mocks.queryRaw.mockRejectedValue(new Error('Connection failed'));

    const response = await request(app).get('/api/health/db');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Database connection failed',
    });
  });
});