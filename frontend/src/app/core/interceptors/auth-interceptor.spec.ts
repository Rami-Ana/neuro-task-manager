import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

import { authInterceptor } from './auth-interceptor';
import { Auth } from '../services/auth';
import { environment } from '../../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  const mockAuth = {
    getIdToken: vi.fn(),
  };

  beforeEach(() => {
    mockAuth.getIdToken.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor])
        ),
        provideHttpClientTesting(),
        { provide: Auth, useValue: mockAuth },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach the token to backend requests', async () => {
    mockAuth.getIdToken.mockResolvedValue('test-token');

    const result = firstValueFrom(
      http.get(`${environment.apiUrl}/auth/me`)
    );

    await Promise.resolve();

    const req = httpTesting.expectOne(
      `${environment.apiUrl}/auth/me`
    );

    expect(req.request.headers.get('Authorization'))
      .toBe('Bearer test-token');

    req.flush({});
    await result;
  });

  it('should not attach a token when the user is signed out', async () => {
    mockAuth.getIdToken.mockResolvedValue(null);

    const result = firstValueFrom(
      http.get(`${environment.apiUrl}/health`)
    );

    await Promise.resolve();

    const req = httpTesting.expectOne(
      `${environment.apiUrl}/health`
    );

    expect(req.request.headers.has('Authorization'))
      .toBe(false);

    req.flush({});
    await result;
  });

  it('should not send the token to external URLs', async () => {
    const url = 'https://example.com/api';

    const result = firstValueFrom(http.get(url));

    const req = httpTesting.expectOne(url);

    expect(req.request.headers.has('Authorization'))
      .toBe(false);

    expect(mockAuth.getIdToken).not.toHaveBeenCalled();

    req.flush({});
    await result;
  });
});