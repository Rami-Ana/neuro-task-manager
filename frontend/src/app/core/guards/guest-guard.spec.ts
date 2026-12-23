import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  provideRouter,
} from '@angular/router';
import { guestGuard } from './guest-guard';
import { Auth } from '../services/auth';
import { Session } from '../services/session';

describe('guestGuard', () => {
  let router: Router;

  const authMock = {
    getAuthenticatedUser: vi.fn(),
  };

  const sessionMock = {
    isSynchronized: vi.fn(),
  };

  const executeGuard = () =>
    TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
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

  it('should allow unauthenticated users', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue(null);

    expect(await executeGuard()).toBe(true);
  });

  it('should redirect synchronized users to home', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    sessionMock.isSynchronized.mockReturnValue(true);

    expect(await executeGuard()).toEqual(router.createUrlTree(['/home']));
  });

  it('should allow authenticated users to recover their profile', async () => {
    authMock.getAuthenticatedUser.mockResolvedValue({
      uid: 'user-123',
    });

    sessionMock.isSynchronized.mockReturnValue(false);

    expect(await executeGuard()).toBe(true);
  });
});
