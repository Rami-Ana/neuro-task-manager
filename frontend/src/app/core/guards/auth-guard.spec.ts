import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  provideRouter,
} from '@angular/router';
import { authGuard } from './auth-guard';
import { Auth } from '../services/auth';
import { Session } from '../services/session';

describe('authGuard', () => {
  let router: Router;

  const authMock = {
    getAuthenticatedUser: vi.fn(),
  };

  const sessionMock = {
    isSynchronized: vi.fn(),
  };

  const executeGuard = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    vi.resetAllMocks();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        { provide: Session, useValue: sessionMock },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('should redirect unauthenticated users to welcome', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue(null);

    expect(await executeGuard()).toEqual(router.createUrlTree(['/welcome']));
  });

  it('should allow authenticated and synchronized users', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    sessionMock.isSynchronized.mockReturnValue(true);

    expect(await executeGuard()).toBe(true);

    expect(sessionMock.isSynchronized).toHaveBeenCalledWith('user-123');
  });

  it('should redirect users without a synchronized profile', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    sessionMock.isSynchronized.mockReturnValue(false);

    expect(await executeGuard()).toEqual(router.createUrlTree(['/welcome']));
  });
});
