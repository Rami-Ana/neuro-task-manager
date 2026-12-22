import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { UserProfile } from '../models/user-model';

@Service()

export class Api {
    private readonly http = inject(HttpClient);

    getHealth() {
        return this.http.get<{ status: string; message: string }>(
            `${environment.apiUrl}/health`
        );
    }

    getMe() {
        return this.http.get<{ userId: string }>(
            `${environment.apiUrl}/auth/me`
        );
    }
    syncUser(displayName?: string) {
        return this.http.post<UserProfile>(
            `${environment.apiUrl}/auth/sync`,
            { displayName }
        );
    }

}