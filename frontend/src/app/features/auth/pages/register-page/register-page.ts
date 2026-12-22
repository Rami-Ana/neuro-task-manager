import { Component, inject } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';

const displayNameValidator: ValidatorFn = (control) => {
  const value = control.value;

  if (typeof value !== 'string') {
    return { invalidDisplayName: true };
  }

  const name = value.trim();

  return name.length >= 1 && name.length <= 50
    ? null
    : { invalidDisplayName: true };
};

const passwordsMatchValidator: ValidatorFn = (control) => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  return password === confirmPassword
    ? null
    : { passwordMismatch: true };
};

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-register-page',
  styleUrl: './register-page.scss',
  templateUrl: './register-page.html',
})
export class RegisterPage {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly registerForm = this.fb.group(
    {
      displayName: ['', displayNameValidator],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: passwordsMatchValidator,
    }
  );
}