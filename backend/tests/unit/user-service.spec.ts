import { beforeEach, describe, expect, it, vi } from 'vitest';

import { syncUser } from '../../src/services/user-service.js';

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
}));

vi.mock('../../src/config/prisma.js', () => ({
  prisma: {
    user: {
      upsert: mocks.upsert,
    },
  },
}));

describe('syncUser', () => {
  const mockUser = {
    id: 'test-user-001',
    displayName: 'Test User',
    showRecurringInCalendar: true,
    createdAt: new Date('2026-12-21T10:00:00Z'),
    updatedAt: new Date('2026-12-21T10:00:00Z'),
  };

  beforeEach(() => {
    mocks.upsert.mockReset();
  });

  it('should synchronize a user using the Firebase UID', async () => {
    mocks.upsert.mockResolvedValue(mockUser);

    const result = await syncUser(
      'test-user-001',
      'Test User'
    );

    expect(mocks.upsert).toHaveBeenCalledOnce();

    expect(mocks.upsert).toHaveBeenCalledWith({
      where: {
        id: 'test-user-001',
      },
      create: {
        id: 'test-user-001',
        displayName: 'Test User',
      },
      update: {},
    });

    expect(result).toEqual(mockUser);
  });

  it('should preserve the existing user profile', async () => {
    const existingUser = {
      ...mockUser,
      displayName: 'Custom Name',
      showRecurringInCalendar: false,
    };

    mocks.upsert.mockResolvedValue(existingUser);

    const result = await syncUser(
      'test-user-001',
      'Firebase Name'
    );

    expect(mocks.upsert).toHaveBeenCalledWith({
      where: {
        id: 'test-user-001',
      },
      create: {
        id: 'test-user-001',
        displayName: 'Firebase Name',
      },
      update: {},
    });

    expect(result).toEqual(existingUser);
  });

  it('should propagate database errors', async () => {
    const error = new Error('Database unavailable');

    mocks.upsert.mockRejectedValue(error);

    await expect(
      syncUser('test-user-001', 'Test User')
    ).rejects.toBe(error);
  });
});