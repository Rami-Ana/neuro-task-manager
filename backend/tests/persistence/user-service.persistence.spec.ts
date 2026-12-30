import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../src/config/prisma.js';
import { syncUser } from '../../src/services/user-service.js';

describe('User synchronization persistence', () => {
  const userIds: string[] = [];

  function createTestUserId(): string {
    const id = `test-${randomUUID()}`;
    userIds.push(id);
    return id;
  }

  afterEach(async () => {
    await prisma.user.deleteMany({
      where: {
        id: { in: userIds },
      },
    });

    userIds.length = 0;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should persist a new user in the database', async () => {
    const userId = createTestUserId();

    const user = await syncUser(userId, 'Test User');

    const storedUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    expect(user.id).toBe(userId);
    expect(storedUser).toEqual(user);
    expect(storedUser?.displayName).toBe('Test User');
    expect(storedUser?.showRecurringInCalendar).toBe(true);
  });

  it('should not create duplicate users when synchronized twice', async () => {
    const userId = createTestUserId();

    const firstUser = await syncUser(userId, 'Test User');
    const secondUser = await syncUser(userId, 'Test User');

    const count = await prisma.user.count({
      where: { id: userId },
    });

    expect(count).toBe(1);
    expect(secondUser).toEqual(firstUser);
  });

  it('should preserve existing user profile and preferences', async () => {
    const userId = createTestUserId();

    await syncUser(userId, 'Initial Name');

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        displayName: 'Custom Name',
        showRecurringInCalendar: false,
      },
    });

    const synchronizedUser = await syncUser(userId, 'New Firebase Name');

    expect(synchronizedUser).toEqual(updatedUser);
  });

  it('should not create duplicate users during concurrent synchronization', async () => {
    const userId = createTestUserId();

    const results = await Promise.allSettled([
      syncUser(userId, 'Test User'),
      syncUser(userId, 'Test User'),
      syncUser(userId, 'Test User'),
    ]);

    for (const result of results) {
      expect(result.status).toBe('fulfilled');
    }

    const users = results
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value);

    expect(users).toHaveLength(3);

    const count = await prisma.user.count({
      where: { id: userId },
    });

    expect(count).toBe(1);

    for (const user of users) {
      expect(user).toEqual(users[0]);
    }
  });

});