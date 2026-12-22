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

    expect(
      component.registerForm.hasError('passwordMismatch')
    ).toBe(true);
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

});
