import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { EMPTY, of } from 'rxjs';
import { MatBottomSheet } from '@angular/material/bottom-sheet';

import { WelcomePage } from './welcome-page';
import { RegisterPage } from '../register-page/register-page';
import { LoginPage } from '../login-page/login-page';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { Session } from '../../../../core/services/session';
import { UserProfile } from '../../../../core/models/user-model';

describe('WelcomePage', () => {
  let component: WelcomePage;
  let fixture: ComponentFixture<WelcomePage>;

  const currentUser = signal<{ uid: string } | null>(null);

  const sessionStatus = signal<
    'initializing' | 'unauthenticated' | 'pending' | 'synchronized' | 'error'
  >('unauthenticated');

  const authMock = {
    user: currentUser.asReadonly(),
    getAuthenticatedUser: vi.fn(),
    logout: vi.fn(),
  };

  const apiMock = {
    syncUser: vi.fn(),
  };

  const sessionMock = {
    status: sessionStatus.asReadonly(),
    isSynchronized: vi.fn(),
    initialize: vi.fn(),
    markAsSynchronized: vi.fn(),
    clear: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    currentUser.set(null);
    sessionStatus.set('unauthenticated');

    authMock.getAuthenticatedUser.mockImplementation(async () => currentUser());

    authMock.logout.mockImplementation(async () => {
      currentUser.set(null);
    });

    sessionMock.isSynchronized.mockImplementation(
      (userId: string) => sessionStatus() === 'synchronized' && currentUser()?.uid === userId,
    );

    sessionMock.markAsSynchronized.mockImplementation(() => {
      sessionStatus.set('synchronized');
    });

    sessionMock.clear.mockImplementation(() => {
      sessionStatus.set('unauthenticated');
    });

    await TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        { provide: Api, useValue: apiMock },
        { provide: Session, useValue: sessionMock },
      ],
    })
      .overrideProvider(MatBottomSheet, {
        useValue: {
          open: vi.fn().mockReturnValue({
            afterDismissed: () => EMPTY,
          }),
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(WelcomePage);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open the registration bottom sheet', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    component.openRegister();

    expect(bottomSheet.open).toHaveBeenCalledExactlyOnceWith(RegisterPage, {
      ariaLabel: 'Crear cuenta',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should open the login bottom sheet', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    component.openLogin();

    expect(bottomSheet.open).toHaveBeenCalledExactlyOnceWith(LoginPage, {
      ariaLabel: 'Iniciar sesión',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should switch from registration to login', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    vi.mocked(bottomSheet.open).mockReturnValueOnce({
      afterDismissed: () => of('login'),
    } as ReturnType<MatBottomSheet['open']>);

    component.openRegister();

    expect(bottomSheet.open).toHaveBeenCalledTimes(2);

    expect(bottomSheet.open).toHaveBeenLastCalledWith(LoginPage, expect.any(Object));
  });

  it('should switch from login to registration', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    vi.mocked(bottomSheet.open).mockReturnValueOnce({
      afterDismissed: () => of('register'),
    } as ReturnType<MatBottomSheet['open']>);

    component.openLogin();

    expect(bottomSheet.open).toHaveBeenCalledTimes(2);

    expect(bottomSheet.open).toHaveBeenLastCalledWith(RegisterPage, expect.any(Object));
  });

  // PROFILE RECOVERY

  it('should complete a missing user profile', async () => {
    currentUser.set({ uid: 'user-123' });
    sessionStatus.set('pending');

    const mockProfile: UserProfile = {
      id: 'user-123',
      displayName: 'Test User',
      showRecurringInCalendar: true,
      createdAt: '2026-12-21T10:00:00Z',
      updatedAt: '2026-12-21T10:00:00Z',
    };

    apiMock.syncUser.mockReturnValue(of(mockProfile));

    const router = TestBed.inject(Router);

    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.recoveryForm.setValue({
      displayName: '  Test User  ',
    });

    await component.completeProfile();

    expect(apiMock.syncUser).toHaveBeenCalledExactlyOnceWith('Test User');

    expect(sessionMock.markAsSynchronized).toHaveBeenCalledWith(mockProfile);

    expect(navigate).toHaveBeenCalledWith(['/home']);
    expect(component.needsRecovery()).toBe(false);
  });

  it('should retry profile retrieval without creating a user', async () => {
    currentUser.set({ uid: 'user-123' });
    sessionStatus.set('error');

    sessionMock.initialize.mockImplementation(async () => {
      sessionStatus.set('synchronized');
    });

    const router = TestBed.inject(Router);

    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await component.retryProfileCheck();

    expect(sessionMock.initialize).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should allow the user to logout during profile recovery', async () => {
    currentUser.set({ uid: 'user-123' });
    sessionStatus.set('pending');

    expect(component.needsRecovery()).toBe(true);

    await component.logout();

    expect(authMock.logout).toHaveBeenCalledTimes(1);
    expect(sessionMock.clear).toHaveBeenCalledTimes(1);
    expect(component.needsRecovery()).toBe(false);
  });
});
