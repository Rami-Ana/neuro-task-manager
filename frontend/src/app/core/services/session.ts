import { Service, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from './auth';
import { Api } from './api';
import { firstValueFrom, timeout } from 'rxjs';
import { UserProfile } from '../models/user-model';

type SessionStatus = 'initializing' | 'unauthenticated' | 'pending' | 'synchronized' | 'error';

@Service()
export class Session {
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);

  private readonly currentStatus = signal<SessionStatus>('initializing');
  private readonly currentProfile = signal<UserProfile | null>(null);

  readonly status = this.currentStatus.asReadonly();
  readonly profile = this.currentProfile.asReadonly();

  async initialize(): Promise<void> {
    this.currentStatus.set('initializing');
    this.currentProfile.set(null);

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

      this.markAsSynchronized(profile);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.currentStatus.set('pending');
      } else {
        this.currentStatus.set('error');
      }
    }
  }

  markAsSynchronized(profile: UserProfile): void {
    this.currentProfile.set(profile);
    this.currentStatus.set('synchronized');
  }

  clear(): void {
    this.currentProfile.set(null);
    this.currentStatus.set('unauthenticated');
  }

  isSynchronized(userId: string): boolean {
    return this.currentStatus() === 'synchronized' && this.currentProfile()?.id === userId;
  }
}
