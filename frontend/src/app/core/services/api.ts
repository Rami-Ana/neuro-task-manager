import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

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

}