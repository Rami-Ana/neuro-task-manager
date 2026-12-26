import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Api } from '../../../../core/services/api';
import { Session } from '../../../../core/services/session';
import { getUserInitials } from '../../../../shared/utils/user-initials';

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
})
export class ProfilePage {
  private readonly api = inject(Api);
  private readonly session = inject(Session);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly profile = this.session.profile;

  readonly initials = computed(() => getUserInitials(this.profile()?.displayName ?? ''));

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly isLoggingOut = signal(false);
  readonly logoutErrorMessage = signal<string | null>(null);

  readonly profileForm = this.fb.group({
    displayName: [
      this.profile()?.displayName ?? '',
      [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)],
    ],
  });

  get displayName() {
    return this.profileForm.controls.displayName;
  }

  get hasChanges(): boolean {
    return this.displayName.value.trim() !== this.profile()?.displayName;
  }

  async onSubmit(): Promise<void> {
    if (this.isSaving() || this.isLoggingOut()) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const currentProfile = this.profile();

    if (!currentProfile || !this.hasChanges) return;

    this.isSaving.set(true);

    try {
      const updatedProfile = await firstValueFrom(
        this.api.updateUserProfile(this.displayName.value.trim()),
      );

      if (
        updatedProfile.id !== currentProfile.id ||
        !this.session.isSynchronized(currentProfile.id)
      ) {
        this.errorMessage.set('No hemos podido actualizar tu perfil.');
        return;
      }

      this.session.markAsSynchronized(updatedProfile);

      this.profileForm.reset({
        displayName: updatedProfile.displayName,
      });

      this.successMessage.set('Perfil actualizado correctamente.');
    } catch {
      this.errorMessage.set('No hemos podido guardar los cambios. Inténtalo de nuevo.');
    } finally {
      this.isSaving.set(false);
    }
  }

  async logout(): Promise<void> {
    if (this.isLoggingOut() || this.isSaving()) return;

    this.isLoggingOut.set(true);
    this.logoutErrorMessage.set(null);

    try {
      await this.auth.logout();
      this.session.clear();
    } catch {
      this.logoutErrorMessage.set('No hemos podido cerrar tu sesión. Inténtalo de nuevo.');
      this.isLoggingOut.set(false);
      return;
    }

    try {
      const navigated = await this.router.navigate(['/welcome']);

      if (!navigated) {
        this.logoutErrorMessage.set('Sesión cerrada, pero no hemos podido abrir Bienvenida.');
      }
    } catch {
      this.logoutErrorMessage.set('Sesión cerrada, pero no hemos podido abrir Bienvenida.');
    } finally {
      this.isLoggingOut.set(false);
    }
  }
}
