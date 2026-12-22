import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterPage } from './register-page';

describe('RegisterPage', () => {
  let component: RegisterPage;
  let fixture: ComponentFixture<RegisterPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterPage],
    }).compileComponents();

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
});
