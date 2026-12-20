import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { Api } from './api';
import { environment } from '../../../environments/environment';

describe('Api', () => {
  let service: Api;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(Api);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve backend health status', async () => {
    const mockResponse = {
      status: 'ok',
      message: 'Backend is running',
    };

    const result = firstValueFrom(service.getHealth());

    const req = httpTesting.expectOne(
      `${environment.apiUrl}/health`
    );

    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should retrieve the authenticated user ID', async () => {
    const mockResponse = {
      userId: 'test-user-123',
    };

    const result = firstValueFrom(service.getMe());

    const req = httpTesting.expectOne(
      `${environment.apiUrl}/auth/me`
    );

    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });
});