import { Component, effect, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { CloseButton } from '../../../../shared/components/close-button/close-button';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Session } from '../../../../core/services/session';

const displayNameValidator: ValidatorFn = (control) => {
  const value = control.value;

  if (typeof value !== 'string') {
    return { invalidDisplayName: true };
  }

  const name = value.trim();

  return name.length >= 1 && name.length <= 50 ? null : { invalidDisplayName: true };
};

const passwordsMatchValidator: ValidatorFn = (control) => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  return password === confirmPassword ? null : { passwordMismatch: true };
};

@Component({
  imports: [CloseButton, ReactiveFormsModule],
  selector: 'app-register-page',
  styleUrl: './register-page.scss',
  templateUrl: './register-page.html',
})
export class RegisterPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly session = inject(Session);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly pendingSync = signal<{
    userId: string;
    displayName: string;
  } | null>(null);

  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly registerForm = this.fb.group(
    {
      displayName: ['', displayNameValidator],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: passwordsMatchValidator,
    },
  );
  private readonly bottomSheetRef = inject(MatBottomSheetRef, {
    optional: true,
  });

  constructor() {
    effect(() => {
      if (this.bottomSheetRef) {
        this.bottomSheetRef.disableClose = this.isLoading();
      }
    });
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((value) => !value);
  }

  close(): void {
    if (this.isLoading()) return;

    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss();
    } else {
      void this.router.navigate(['/welcome']);
    }
  }

  openLogin(): void {
    if (this.isLoading()) return;

    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss('login');
    } else {
      void this.router.navigate(['/login']);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading() || this.pendingSync()) {
      return;
    }

    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { displayName, email, password } = this.registerForm.getRawValue();

    this.isLoading.set(true);

    try {
      const credential = await this.auth.register(email, password);

      this.pendingSync.set({
        userId: credential.user.uid,
        displayName: displayName.trim(),
      });

      await this.synchronizeUser();
    } catch (error: unknown) {
      this.errorMessage.set(this.getRegistrationError(error));
    } finally {
      this.isLoading.set(false);
    }
  }

  async retrySync(): Promise<void> {
    const pending = this.pendingSync();

    if (this.isLoading() || !pending) {
      return;
    }

    if (this.auth.user()?.uid !== pending.userId) {
      this.errorMessage.set('No hemos podido verificar tu sesión. Vuelve a iniciar sesión.');
      return;
    }

    this.errorMessage.set(null);
    this.isLoading.set(true);

    try {
      await this.synchronizeUser();
    } finally {
      this.isLoading.set(false);
    }
  }

  private async synchronizeUser(): Promise<void> {
    const pending = this.pendingSync();

    if (!pending) {
      return;
    }

    try {
      const profile = await firstValueFrom(this.api.syncUser(pending.displayName));

      this.session.markAsSynchronized(profile.id);
    } catch {
      this.errorMessage.set(
        'Tu cuenta se ha creado, pero no hemos podido sincronizar tu perfil. Inténtalo de nuevo.',
      );
      return;
    }

    this.pendingSync.set(null);
    this.registerForm.reset();

    try {
      const navigated = await this.router.navigate(['/home']);

      if (navigated) {
        this.bottomSheetRef?.dismiss();
      } else {
        this.errorMessage.set('Tu cuenta está preparada, pero no hemos podido abrir Inicio.');
      }
    } catch {
      this.errorMessage.set('Tu cuenta está preparada, pero no hemos podido abrir Inicio.');
    }
  }

  private getRegistrationError(error: unknown): string {
    const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null;

    switch (code) {
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta con este correo electrónico.';

      case 'auth/invalid-email':
        return 'Introduce un correo electrónico válido.';

      case 'auth/weak-password':
        return 'La contraseña no cumple los requisitos de seguridad.';

      case 'auth/network-request-failed':
        return 'No hemos podido conectar. Comprueba tu conexión e inténtalo de nuevo.';

      case 'auth/too-many-requests':
        return 'Demasiados intentos. Inténtalo más tarde.';

      default:
        return 'No hemos podido crear tu cuenta. Inténtalo de nuevo.';
    }
  }
}
