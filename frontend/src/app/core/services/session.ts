import { Service, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from './auth';
import { Api } from './api';
import { firstValueFrom, timeout } from 'rxjs';

type SessionStatus = 'initializing' | 'unauthenticated' | 'pending' | 'synchronized' | 'error';

@Service()
export class Session {
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);

  private readonly currentStatus = signal<SessionStatus>('initializing');
  private readonly synchronizedUserId = signal<string | null>(null);

  readonly status = this.currentStatus.asReadonly();

  async initialize(): Promise<void> {
    this.currentStatus.set('initializing');
    this.synchronizedUserId.set(null);

    try {
      const user = await this.auth.getAuthenticatedUser();

      if (!user) {
        this.clear();
        return;
      }

      const profile = await firstValueFrom(this.api.getUserProfile().pipe(timeout(15000)));

      if (profile.id !== user.uid) {
        this.currentStatus.set('error');
        return;
      }

      this.markAsSynchronized(profile.id);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.currentStatus.set('pending');
      } else {
        this.currentStatus.set('error');
      }
    }
  }

  markAsSynchronized(userId: string): void {
    this.synchronizedUserId.set(userId);
    this.currentStatus.set('synchronized');
  }

  clear(): void {
    this.synchronizedUserId.set(null);
    this.currentStatus.set('unauthenticated');
  }

  isSynchronized(userId: string): boolean {
    return this.currentStatus() === 'synchronized' && this.synchronizedUserId() === userId;
  }
}
