import { Component, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CloseButton } from '../../../../shared/components/close-button/close-button';
import { Router } from '@angular/router';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { Session } from '../../../../core/services/session';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, CloseButton],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly session = inject(Session);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  private readonly bottomSheetRef = inject(MatBottomSheetRef, {
    optional: true,
  });

  readonly pendingSync = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.bottomSheetRef) {
        this.bottomSheetRef.disableClose = this.isLoading();
      }
    });
  }

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  close(): void {
    if (this.isLoading()) return;

    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss();
    } else {
      void this.router.navigate(['/welcome']);
    }
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  openRegister(): void {
    if (this.isLoading()) return;

    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss('register');
    } else {
      void this.router.navigate(['/register']);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading() || this.pendingSync()) return;

    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();

    this.isLoading.set(true);

    try {
      const credential = await this.auth.login(email, password);

      this.pendingSync.set(credential.user.uid);

      await this.synchronizeUser();
    } catch (error: unknown) {
      this.errorMessage.set(this.getLoginError(error));
    } finally {
      this.isLoading.set(false);
    }
  }

  async retrySync(): Promise<void> {
    const pending = this.pendingSync();

    if (this.isLoading() || !pending) return;

    if (this.auth.user()?.uid !== pending) {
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
    try {
      const profile = await firstValueFrom(this.api.syncUser());

      this.session.markAsSynchronized(profile.id);
    } catch {
      this.errorMessage.set('No hemos podido sincronizar tu perfil. Inténtalo de nuevo.');
      return;
    }

    this.pendingSync.set(null);
    this.loginForm.reset();

    try {
      const navigated = await this.router.navigate(['/home']);

      if (navigated) {
        this.bottomSheetRef?.dismiss();
      } else {
        this.errorMessage.set('No hemos podido abrir Inicio.');
      }
    } catch {
      this.errorMessage.set('No hemos podido abrir Inicio.');
    }
  }

  private getLoginError(error: unknown): string {
    const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null;

    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'El correo electrónico o la contraseña no son correctos.';

      case 'auth/invalid-email':
        return 'Introduce un correo electrónico válido.';

      case 'auth/too-many-requests':
        return 'Demasiados intentos. Inténtalo más tarde.';

      case 'auth/network-request-failed':
        return 'Comprueba tu conexión e inténtalo de nuevo.';

      default:
        return 'No hemos podido iniciar sesión. Inténtalo de nuevo.';
    }
  }
}
