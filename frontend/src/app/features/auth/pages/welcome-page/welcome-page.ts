import { Component, computed, inject, signal } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { RegisterPage } from '../register-page/register-page';
import { LoginPage } from '../login-page/login-page';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { Session } from '../../../../core/services/session';

@Component({
  selector: 'app-welcome-page',
  imports: [MatBottomSheetModule, ReactiveFormsModule],
  templateUrl: './welcome-page.html',
  styleUrl: './welcome-page.scss',
})
export class WelcomePage {
  private readonly bottomSheet = inject(MatBottomSheet);

  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly needsRecovery = computed(() => {
    const user = this.auth.user();

    return user !== null && !this.session.isSynchronized(user.uid);
  });

  readonly sessionStatus = this.session.status;

  readonly recoveryForm = this.fb.group({
    displayName: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)]],
  });

  openRegister(): void {
    if (this.needsRecovery() || this.isLoading()) return;
    const sheetRef = this.bottomSheet.open(RegisterPage, {
      ariaLabel: 'Crear cuenta',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result === 'login') {
        this.openLogin();
      }
    });
  }

  openLogin(): void {
    if (this.needsRecovery() || this.isLoading()) return;
    const sheetRef = this.bottomSheet.open(LoginPage, {
      ariaLabel: 'Iniciar sesión',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result === 'register') {
        this.openRegister();
      }
    });
  }

  async retryProfileCheck(): Promise<void> {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      await this.session.initialize();

      const user = await this.auth.getAuthenticatedUser();

      if (user && this.session.isSynchronized(user.uid)) {
        const navigated = await this.router.navigate(['/home']);

        if (!navigated) {
          this.errorMessage.set('No hemos podido abrir Inicio.');
        }
      } else if (this.session.status() === 'error') {
        this.errorMessage.set('No hemos podido comprobar tu perfil. Inténtalo de nuevo.');
      }
    } catch {
      this.errorMessage.set('No hemos podido recuperar tu sesión.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async completeProfile(): Promise<void> {
    if (this.isLoading() || this.session.status() !== 'pending') {
      return;
    }

    this.errorMessage.set(null);

    if (this.recoveryForm.invalid) {
      this.recoveryForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);

    try {
      const user = await this.auth.getAuthenticatedUser();

      if (!user) {
        this.session.clear();
        return;
      }

      const { displayName } = this.recoveryForm.getRawValue();

      const profile = await firstValueFrom(this.api.syncUser(displayName.trim()));

      const currentUser = await this.auth.getAuthenticatedUser();

      if (profile.id !== user.uid || currentUser?.uid !== user.uid) {
        this.errorMessage.set('No hemos podido verificar tu sesión.');
        return;
      }

      this.session.markAsSynchronized(profile.id);
      this.recoveryForm.reset();

      const navigated = await this.router.navigate(['/home']);

      if (!navigated) {
        this.errorMessage.set('No hemos podido abrir Inicio.');
      }
    } catch {
      this.errorMessage.set('No hemos podido completar tu perfil. Inténtalo de nuevo.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async logout(): Promise<void> {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      await this.auth.logout();
      this.session.clear();
      this.recoveryForm.reset();
    } catch {
      this.errorMessage.set('No hemos podido cerrar tu sesión. Inténtalo de nuevo.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
