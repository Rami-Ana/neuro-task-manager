import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user-model';

@Service()
export class Api {
  private readonly http = inject(HttpClient);

  getHealth() {
    return this.http.get<{ status: string; message: string }>(`${environment.apiUrl}/health`);
  }

  getMe() {
    return this.http.get<{ userId: string }>(`${environment.apiUrl}/auth/me`);
  }

  getUserProfile() {
    return this.http.get<UserProfile>(`${environment.apiUrl}/auth/profile`);
  }

  updateUserProfile(displayName: string) {
    return this.http.patch<UserProfile>(`${environment.apiUrl}/auth/profile`, { displayName });
  }

  syncUser(displayName?: string) {
    return this.http.post<UserProfile>(`${environment.apiUrl}/auth/sync`, { displayName });
  }
}
