import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';

import { Auth } from './auth';
import { FIREBASE_AUTH } from '../config/firebase';

describe('Auth', () => {
  let service: Auth;

  const fakeUser = {
    uid: 'test-user-001',
    displayName: 'Test User',
    getIdToken: vi.fn(),
  };

  const firebaseUser = fakeUser as unknown as User;

  const firebaseMock = {
    auth: {
      currentUser: null as User | null,
      authStateReady: vi.fn(),
    },

    onAuthStateChanged: vi.fn<
      (auth: unknown, callback: (user: User | null) => void) => void
    >(),

    createUserWithEmailAndPassword: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
    GoogleAuthProvider: class { },
  };

  beforeEach(() => {
    vi.resetAllMocks();

    firebaseMock.auth.currentUser = null;
    firebaseMock.auth.authStateReady.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: FIREBASE_AUTH,
          useValue: firebaseMock,
        },
      ],
    });

    service = TestBed.inject(Auth);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initially have no authenticated user', () => {
    expect(service.user()).toBeNull();
  });

  it('should update the user when the authentication state changes', () => {
    const callback =
      firebaseMock.onAuthStateChanged.mock.calls[0]?.[1];

    expect(callback).toBeDefined();

    callback?.(firebaseUser);
    expect(service.user()).toEqual(firebaseUser);

    callback?.(null);
    expect(service.user()).toBeNull();
  });

  it('should return null when no user is authenticated', async () => {
    const token = await service.getIdToken();

    expect(firebaseMock.auth.authStateReady).toHaveBeenCalledOnce();
    expect(token).toBeNull();
  });

  it('should return the ID token when a user is authenticated', async () => {
    firebaseMock.auth.currentUser = firebaseUser;

    fakeUser.getIdToken.mockResolvedValue('test-id-token');

    const token = await service.getIdToken();

    expect(firebaseMock.auth.authStateReady).toHaveBeenCalledOnce();
    expect(token).toBe('test-id-token');
    expect(fakeUser.getIdToken).toHaveBeenCalledOnce();
  });

  it('should register a user with email and password', async () => {
    const mockCredential = {
      user: firebaseUser,
    };

    firebaseMock.createUserWithEmailAndPassword
      .mockResolvedValue(mockCredential);

    const result = await service.register(
      'test@example.com',
      'TestPassword123'
    );

    expect(
      firebaseMock.createUserWithEmailAndPassword
    ).toHaveBeenCalledExactlyOnceWith(
      firebaseMock.auth,
      'test@example.com',
      'TestPassword123'
    );

    expect(result).toEqual(mockCredential);
  });

  it('should propagate Firebase registration errors', async () => {
    const mockError = {
      code: 'auth/email-already-in-use',
      message: 'Email already in use',
    };

    firebaseMock.createUserWithEmailAndPassword
      .mockRejectedValue(mockError);

    await expect(
      service.register(
        'test@example.com',
        'TestPassword123'
      )
    ).rejects.toEqual(mockError);
  });

});