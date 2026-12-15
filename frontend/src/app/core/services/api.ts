import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root',
})
export class Api {
    private readonly http = inject(HttpClient);

    getHealth() {
        return this.http.get<{ status: string; message: string }>(
            `${environment.apiUrl}/health`
        );
    }

}