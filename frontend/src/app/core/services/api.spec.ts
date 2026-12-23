import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { Api } from './api';
import { environment } from '../../../environments/environment';

describe('Api', () => {
  let service: Api;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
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

    const req = httpTesting.expectOne(`${environment.apiUrl}/health`);

    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should retrieve the authenticated user ID', async () => {
    const mockResponse = {
      userId: 'test-user-123',
    };

    const result = firstValueFrom(service.getMe());

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/me`);

    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should retrieve the authenticated user profile', async () => {
    const mockResponse = {
      id: 'test-user-123',
      displayName: 'Test User',
      showRecurringInCalendar: true,
      createdAt: '2026-12-22T10:00:00.000Z',
      updatedAt: '2026-12-22T10:00:00.000Z',
    };

    const result = firstValueFrom(service.getUserProfile());

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/profile`);

    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should synchronize the authenticated user profile', async () => {
    const mockResponse = {
      id: 'test-user-123',
      displayName: 'Test User',
      showRecurringInCalendar: true,
      createdAt: '2026-12-22T10:00:00.000Z',
      updatedAt: '2026-12-22T10:00:00.000Z',
    };

    const result = firstValueFrom(service.syncUser('Test User'));

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/sync`);

    expect(req.request.method).toBe('POST');

    expect(req.request.body).toEqual({
      displayName: 'Test User',
    });

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should synchronize the user profile without a display name', async () => {
    const mockResponse = {
      id: 'test-user-123',
      displayName: 'Usuario',
      showRecurringInCalendar: true,
      createdAt: '2026-12-22T10:00:00.000Z',
      updatedAt: '2026-12-22T10:00:00.000Z',
    };

    const result = firstValueFrom(service.syncUser());

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/sync`);

    expect(req.request.method).toBe('POST');
    expect(req.request.serializeBody()).toBe('{}');

    req.flush(mockResponse);

    expect(await result).toEqual(mockResponse);
  });

  it('should propagate user synchronization errors', async () => {
    const result = firstValueFrom(service.syncUser('Test User'));

    const assertion = expect(result).rejects.toMatchObject({
      status: 500,
      error: {
        code: 'USER_SYNC_FAILED',
      },
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/auth/sync`);

    req.flush(
      {
        code: 'USER_SYNC_FAILED',
        message: 'Unable to synchronize user. Please try again.',
      },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    );

    await assertion;
  });
});
