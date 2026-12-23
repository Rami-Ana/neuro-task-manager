import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { Session } from '../../../../core/services/session';

@Component({
  imports: [],
  selector: 'app-home-page',
  styleUrl: './home-page.scss',
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly session = inject(Session);

  readonly isLoggingOut = signal(false);
  readonly errorMessage = signal<string | null>(null);

  async logout(): Promise<void> {
    if (this.isLoggingOut()) return;

    this.isLoggingOut.set(true);
    this.errorMessage.set(null);

    try {
      await this.auth.logout();
      this.session.clear();
    } catch {
      this.errorMessage.set('No hemos podido cerrar tu sesión. Inténtalo de nuevo.');
      this.isLoggingOut.set(false);
      return;
    }

    try {
      const navigated = await this.router.navigate(['/welcome']);

      if (!navigated) {
        this.errorMessage.set('Sesión cerrada, pero no hemos podido abrir Bienvenida.');
      }
    } catch {
      this.errorMessage.set('Sesión cerrada, pero no hemos podido abrir Bienvenida.');
    } finally {
      this.isLoggingOut.set(false);
    }
  }
}
