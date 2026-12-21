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

describe('Authentication endpoints', () => {
  let app: Application;

  beforeAll(async () => {
    vi.stubEnv('CORS_ORIGIN', 'http://localhost:4200');

    app = (await import('../../src/app.js')).default;
  });

  beforeEach(() => {
    mocks.verifyIdToken.mockReset();
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('AUTH_REQUIRED');
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it('should return 401 when the authorization header is invalid', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Basic invalid-header');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('AUTH_REQUIRED');
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it('should return the user UID when the token is valid', async () => {
    mocks.verifyIdToken.mockResolvedValue({
      uid: 'test-user-001',
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer valid-test-token');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: 'test-user-001',
    });

    expect(mocks.verifyIdToken).toHaveBeenCalledWith(
      'valid-test-token',
      true
    );
  });

  it('should return 401 when the token has expired', async () => {
    mocks.verifyIdToken.mockRejectedValue({
      code: 'auth/id-token-expired',
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer expired-test-token');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('TOKEN_EXPIRED');
  });

  it.each([
    'auth/argument-error',
    'auth/invalid-id-token',
    'auth/id-token-revoked',
    'auth/user-disabled',
    'auth/user-not-found',
  ])('should return 401 for Firebase error %s', async (errorCode) => {
    mocks.verifyIdToken.mockRejectedValue({
      code: errorCode,
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-test-token');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_TOKEN');
  });

  it('should return 500 when authentication verification fails internally', async () => {
    mocks.verifyIdToken.mockRejectedValue({
      code: 'auth/internal-error',
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer test-token');

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('AUTH_INTERNAL_ERROR');
  });
});