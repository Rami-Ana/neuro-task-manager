import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { Session } from './session';
import { Auth } from './auth';
import { Api } from './api';
import { UserProfile } from '../models/user-model';

describe('Session', () => {
  let service: Session;

  const mockProfile: UserProfile = {
    id: 'user-123',
    displayName: 'Test User',
    showRecurringInCalendar: true,
    createdAt: '2026-12-21T10:00:00Z',
    updatedAt: '2026-12-21T10:00:00Z',
  };

  const authMock = {
    getAuthenticatedUser: vi.fn(),
  };

  const apiMock = {
    getUserProfile: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();

    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: authMock },
        { provide: Api, useValue: apiMock },
      ],
    });

    service = TestBed.inject(Session);
  });

  it('should restore an unauthenticated session', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue(null);

    await service.initialize();

    expect(service.status()).toBe('unauthenticated');
    expect(apiMock.getUserProfile).not.toHaveBeenCalled();
  });

  it('should restore a synchronized user profile', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    apiMock.getUserProfile.mockReturnValue(of(mockProfile));

    await service.initialize();

    expect(service.status()).toBe('synchronized');
    expect(service.profile()).toEqual(mockProfile);
    expect(service.isSynchronized('user-123')).toBe(true);
    expect(service.isSynchronized('another-user')).toBe(false);
  });

  it('should mark the session as pending when the profile does not exist', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    apiMock.getUserProfile.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    await service.initialize();

    expect(service.status()).toBe('pending');
    expect(service.isSynchronized('user-123')).toBe(false);
  });

  it('should handle profile retrieval errors', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    apiMock.getUserProfile.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    await service.initialize();

    expect(service.status()).toBe('error');
  });

  it('should reject a profile belonging to another user', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    apiMock.getUserProfile.mockReturnValue(of({ ...mockProfile, id: 'another-user' }));

    await service.initialize();

    expect(service.status()).toBe('error');
    expect(service.profile()).toBeNull();
    expect(service.isSynchronized('another-user')).toBe(false);
  });

  it('should clear the synchronized session on logout', () => {
    service.markAsSynchronized(mockProfile);

    expect(service.profile()).toEqual(mockProfile);

    service.clear();

    expect(service.status()).toBe('unauthenticated');
    expect(service.profile()).toBeNull();
    expect(service.isSynchronized('user-123')).toBe(false);
  });
});
