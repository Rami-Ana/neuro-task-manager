import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginPage } from './login-page';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;

  const authMock = {
    login: vi.fn(),
    user: signal({ uid: 'test-uid' }),
  };

  const apiMock = {
    syncUser: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authMock.login.mockResolvedValue({
      user: { uid: 'test-uid' },
    });

    apiMock.syncUser.mockReturnValue(of({ id: 'test-uid', displayName: 'Usuario' }));

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        { provide: Api, useValue: apiMock },
      ],
    }).compileComponents();

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not submit an invalid form', async () => {
    await component.onSubmit();

    expect(authMock.login).not.toHaveBeenCalled();
    expect(component.email.touched).toBe(true);
  });

  it('should login, synchronize the user and navigate home', async () => {
    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'password123',
    });

    await component.onSubmit();

    expect(authMock.login).toHaveBeenCalledWith('test@example.com', 'password123');
    expect(apiMock.syncUser).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should display an error when credentials are invalid', async () => {
    authMock.login.mockRejectedValue({
      code: 'auth/invalid-credential',
    });

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'incorrect',
    });

    await component.onSubmit();

    expect(component.errorMessage()).toBe(
      'El correo electrónico o la contraseña no son correctos.',
    );
    expect(apiMock.syncUser).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });

  it('should retry synchronization without repeating login', async () => {
    apiMock.syncUser.mockReturnValueOnce(throwError(() => new Error('API unavailable')));

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'password123',
    });

    await component.onSubmit();

    expect(component.pendingSync()).toBe('test-uid');
    expect(component.errorMessage()).toBeTruthy();
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();

    await component.retrySync();

    expect(authMock.login).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).toHaveBeenCalledTimes(2);
    expect(component.pendingSync()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/home']);
  });
});
