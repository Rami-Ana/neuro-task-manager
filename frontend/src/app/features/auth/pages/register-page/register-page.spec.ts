import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi, type MockInstance } from 'vitest';
import { of, throwError } from 'rxjs';
import { RegisterPage } from './register-page';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { provideRouter, Router } from '@angular/router';
describe('RegisterPage', () => {
  let component: RegisterPage;
  let fixture: ComponentFixture<RegisterPage>;

  const authMock = {
    register: vi.fn(),
    user: vi.fn(),
  };

  const apiMock = {
    syncUser: vi.fn(),
  };

  let routerMock: {
    navigate: MockInstance<Router['navigate']>;
  };

  const validForm = {
    displayName: '  Test User  ',
    email: 'test@example.com',
    password: 'TestPassword123',
    confirmPassword: 'TestPassword123',
  };

  const firebaseCredential = {
    user: {
      uid: 'test-user-001',
    },
  };

  const userProfile = {
    id: 'test-user-001',
    displayName: 'Test User',
    showRecurringInCalendar: true,
    createdAt: '2026-12-23T10:00:00.000Z',
    updatedAt: '2026-12-23T10:00:00.000Z',
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    await TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        { provide: Api, useValue: apiMock },
      ],
    }).compileComponents();

    routerMock = {
      navigate: vi.spyOn(TestBed.inject(Router), 'navigate'),
    };

    fixture = TestBed.createComponent(RegisterPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initially have an invalid registration form', () => {
    expect(component.registerForm.invalid).toBe(true);
  });

  it('should accept valid registration data', () => {
    component.registerForm.setValue({
      displayName: 'Test User',
      email: 'test@example.com',
      password: 'TestPassword123',
      confirmPassword: 'TestPassword123',
    });

    expect(component.registerForm.valid).toBe(true);
  });

  it('should reject mismatched passwords', () => {
    component.registerForm.setValue({
      displayName: 'Test User',
      email: 'test@example.com',
      password: 'TestPassword123',
      confirmPassword: 'DifferentPassword123',
    });

    expect(component.registerForm.invalid).toBe(true);

    expect(component.registerForm.hasError('passwordMismatch')).toBe(true);
  });

  it('should reject a whitespace-only display name', () => {
    const displayName = component.registerForm.controls.displayName;

    displayName.setValue('   ');

    expect(displayName.invalid).toBe(true);
    expect(displayName.hasError('invalidDisplayName')).toBe(true);
  });

  it('should accept a display name with surrounding whitespace', () => {
    const displayName = component.registerForm.controls.displayName;

    displayName.setValue('  Test User  ');

    expect(displayName.valid).toBe(true);
  });

  it('should accept a display name with 50 characters', () => {
    const displayName = component.registerForm.controls.displayName;

    displayName.setValue('a'.repeat(50));

    expect(displayName.valid).toBe(true);
  });

  it('should reject a display name exceeding 50 characters', () => {
    const displayName = component.registerForm.controls.displayName;

    displayName.setValue('a'.repeat(51));

    expect(displayName.hasError('invalidDisplayName')).toBe(true);
  });

  it('should reject an invalid email address', () => {
    const email = component.registerForm.controls.email;

    email.setValue('invalid-email');

    expect(email.hasError('email')).toBe(true);
  });

  it('should reject a password shorter than six characters', () => {
    const password = component.registerForm.controls.password;

    password.setValue('12345');

    expect(password.hasError('minlength')).toBe(true);
  });

  it('should require password confirmation', () => {
    const confirmPassword = component.registerForm.controls.confirmPassword;

    confirmPassword.setValue('');

    expect(confirmPassword.hasError('required')).toBe(true);
  });

  it('should not display validation errors initially', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const errors = element.querySelectorAll('.field-error');

    expect(errors.length).toBe(0);
  });

  it('should display a validation error when the display name is touched and empty', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#displayName')!;

    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    const error = element.querySelector('#displayName-error');

    expect(error?.textContent).toContain('Introduce un nombre de entre 1 y 50 caracteres.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('displayName-error');
  });

  it('should remove the display name error when the user enters a valid name', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#displayName')!;

    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#displayName-error')).not.toBeNull();

    input.value = 'Test User';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelector('#displayName-error')).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('should display the required email error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#email')!;

    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#email-error')?.textContent).toContain(
      'Introduce tu correo electrónico.',
    );
  });

  it('should display the invalid email error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#email')!;

    input.value = 'invalid-email';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#email-error')?.textContent).toContain(
      'Introduce un correo electrónico válido.',
    );
  });

  it('should display the required password error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#password')!;

    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#password-error')?.textContent).toContain(
      'Introduce una contraseña.',
    );
  });

  it('should display the minimum password length error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#password')!;

    input.value = '12345';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#password-error')?.textContent).toContain(
      'La contraseña debe tener al menos 6 caracteres.',
    );
  });

  it('should display the required password confirmation error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#confirmPassword')!;

    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(element.querySelector('#confirmPassword-error')?.textContent).toContain(
      'Confirma tu contraseña.',
    );
  });

  it('should display and remove the password mismatch error', () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const password = element.querySelector<HTMLInputElement>('#password')!;
    const confirmation = element.querySelector<HTMLInputElement>('#confirmPassword')!;

    password.value = 'TestPassword123';
    password.dispatchEvent(new Event('input'));

    confirmation.value = 'DifferentPassword123';
    confirmation.dispatchEvent(new Event('input'));
    confirmation.dispatchEvent(new Event('blur'));

    fixture.detectChanges();

    expect(element.querySelector('#confirmPassword-error')?.textContent).toContain(
      'Las contraseñas no coinciden.',
    );
    expect(confirmation.getAttribute('aria-invalid')).toBe('true');
    expect(confirmation.getAttribute('aria-describedby')).toBe('confirmPassword-error');

    confirmation.value = 'TestPassword123';
    confirmation.dispatchEvent(new Event('input'));

    fixture.detectChanges();

    expect(element.querySelector('#confirmPassword-error')).toBeNull();
    expect(confirmation.getAttribute('aria-invalid')).toBe('false');
    expect(confirmation.hasAttribute('aria-describedby')).toBe(false);
  });

  it('should not register a user when the form is invalid', async () => {
    await component.onSubmit();

    expect(component.registerForm.controls.displayName.touched).toBe(true);
    expect(component.registerForm.controls.email.touched).toBe(true);
    expect(component.registerForm.controls.password.touched).toBe(true);
    expect(component.registerForm.controls.confirmPassword.touched).toBe(true);

    expect(authMock.register).not.toHaveBeenCalled();
    expect(apiMock.syncUser).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });

  it('should register, synchronize and navigate to home', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockResolvedValue(firebaseCredential);
    apiMock.syncUser.mockReturnValue(of(userProfile));
    routerMock.navigate.mockResolvedValue(true);

    await component.onSubmit();

    expect(authMock.register).toHaveBeenCalledExactlyOnceWith(validForm.email, validForm.password);

    expect(apiMock.syncUser).toHaveBeenCalledExactlyOnceWith('Test User');

    expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/home']);

    expect(component.pendingSync()).toBeNull();
    expect(component.errorMessage()).toBeNull();
    expect(component.isLoading()).toBe(false);
    expect(component.registerForm.controls.password.value).toBe('');
  });

  it('should display a Firebase registration error without synchronizing', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockRejectedValue({
      code: 'auth/email-already-in-use',
    });

    await component.onSubmit();

    expect(component.errorMessage()).toBe('Ya existe una cuenta con este correo electrónico.');

    expect(apiMock.syncUser).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(component.pendingSync()).toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  it('should preserve pending synchronization when the backend fails', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockResolvedValue(firebaseCredential);

    apiMock.syncUser.mockReturnValue(
      throwError(() => ({
        status: 500,
        error: { code: 'USER_SYNC_FAILED' },
      })),
    );

    await component.onSubmit();

    expect(component.pendingSync()).toEqual({
      userId: 'test-user-001',
      displayName: 'Test User',
    });

    expect(component.errorMessage()).toBe(
      'Tu cuenta se ha creado, pero no hemos podido sincronizar tu perfil. Inténtalo de nuevo.',
    );

    expect(authMock.register).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });

  it('should retry synchronization without registering the user again', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockResolvedValue(firebaseCredential);
    authMock.user.mockReturnValue(firebaseCredential.user);

    apiMock.syncUser
      .mockReturnValueOnce(
        throwError(() => ({
          status: 500,
          error: { code: 'USER_SYNC_FAILED' },
        })),
      )
      .mockReturnValueOnce(of(userProfile));

    routerMock.navigate.mockResolvedValue(true);

    await component.onSubmit();

    expect(component.pendingSync()).not.toBeNull();

    await component.retrySync();

    expect(authMock.register).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).toHaveBeenCalledTimes(2);

    expect(apiMock.syncUser).toHaveBeenNthCalledWith(1, 'Test User');
    expect(apiMock.syncUser).toHaveBeenNthCalledWith(2, 'Test User');

    expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/home']);

    expect(component.pendingSync()).toBeNull();
    expect(component.errorMessage()).toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  it('should prevent synchronization when the authenticated user has changed', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockResolvedValue(firebaseCredential);

    apiMock.syncUser.mockReturnValue(throwError(() => ({ status: 500 })));

    await component.onSubmit();

    authMock.user.mockReturnValue({
      uid: 'another-user-002',
    });

    await component.retrySync();

    expect(authMock.register).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'No hemos podido verificar tu sesión. Vuelve a iniciar sesión.',
    );

    expect(component.pendingSync()).not.toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  it('should prevent duplicate registration submissions', async () => {
    component.registerForm.setValue(validForm);

    authMock.register.mockResolvedValue(firebaseCredential);
    apiMock.syncUser.mockReturnValue(of(userProfile));
    routerMock.navigate.mockResolvedValue(true);

    const firstSubmission = component.onSubmit();

    expect(component.isLoading()).toBe(true);

    await component.onSubmit();
    await firstSubmission;

    expect(authMock.register).toHaveBeenCalledTimes(1);
    expect(apiMock.syncUser).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    expect(component.isLoading()).toBe(false);
  });

  it('should display validation errors when submitting an empty form', async () => {
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

    button.click();

    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelectorAll('.field-error').length).toBe(4);
    expect(authMock.register).not.toHaveBeenCalled();
    expect(apiMock.syncUser).not.toHaveBeenCalled();
  });
});
