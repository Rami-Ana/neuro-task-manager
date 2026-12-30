import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ProfilePage } from './profile-page';
import { Auth } from '../../../../core/services/auth';
import { Api } from '../../../../core/services/api';
import { Session } from '../../../../core/services/session';
import { UserProfile } from '../../../../core/models/user-model';

describe('ProfilePage', () => {
  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;

  const mockProfile: UserProfile = {
    id: 'test-user-001',
    displayName: 'Test User',
    showRecurringInCalendar: true,
    createdAt: '2026-12-21T10:00:00Z',
    updatedAt: '2026-12-21T10:00:00Z',
  };

  const profile = signal<UserProfile | null>(null);

  const authMock = {
    logout: vi.fn(),
  };

  const apiMock = {
    updateUserProfile: vi.fn(),
  };

  const sessionMock = {
    profile: profile.asReadonly(),
    isSynchronized: vi.fn(),
    markAsSynchronized: vi.fn(),
    clear: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    profile.set({ ...mockProfile });

    authMock.logout.mockResolvedValue(undefined);

    sessionMock.isSynchronized.mockReturnValue(true);

    sessionMock.markAsSynchronized.mockImplementation((updatedProfile: UserProfile) => {
      profile.set(updatedProfile);
    });

    sessionMock.clear.mockImplementation(() => {
      profile.set(null);
    });

    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
        { provide: Api, useValue: apiMock },
        { provide: Session, useValue: sessionMock },
      ],
    }).compileComponents();

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should initialize the form with the current profile', () => {
    expect(component.displayName.value).toBe('Test User');
    expect(component.initials()).toBe('TU');
    expect(component.hasChanges).toBe(false);
  });

  it('should update the profile and refresh the session', async () => {
    const updatedProfile = {
      ...mockProfile,
      displayName: 'New Name',
    };

    apiMock.updateUserProfile.mockReturnValue(of(updatedProfile));

    component.displayName.setValue('  New Name  ');

    await component.onSubmit();

    expect(apiMock.updateUserProfile).toHaveBeenCalledExactlyOnceWith('New Name');

    expect(sessionMock.markAsSynchronized).toHaveBeenCalledWith(updatedProfile);

    expect(component.initials()).toBe('NN');
    expect(component.displayName.value).toBe('New Name');
    expect(component.hasChanges).toBe(false);
    expect(component.successMessage()).toBe('Perfil actualizado correctamente.');
    expect(component.isSaving()).toBe(false);
  });

  it('should not submit an invalid display name', async () => {
    component.displayName.setValue('   ');

    await component.onSubmit();

    expect(component.profileForm.invalid).toBe(true);
    expect(apiMock.updateUserProfile).not.toHaveBeenCalled();
  });

  it('should not submit an unchanged display name', async () => {
    await component.onSubmit();

    expect(apiMock.updateUserProfile).not.toHaveBeenCalled();
  });

  it('should display an error when the profile update fails', async () => {
    apiMock.updateUserProfile.mockReturnValue(throwError(() => new Error('Update failed')));

    component.displayName.setValue('New Name');

    await component.onSubmit();

    expect(component.errorMessage()).toBe(
      'No hemos podido guardar los cambios. Inténtalo de nuevo.',
    );

    expect(sessionMock.markAsSynchronized).not.toHaveBeenCalled();
    expect(component.profile()?.displayName).toBe('Test User');
    expect(component.isSaving()).toBe(false);
  });

  it('should logout and navigate to welcome', async () => {
    await component.logout();

    expect(authMock.logout).toHaveBeenCalledTimes(1);
    expect(sessionMock.clear).toHaveBeenCalledOnce();
    expect(component.profile()).toBeNull();

    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/welcome']);

    expect(component.isLoggingOut()).toBe(false);
  });

  it('should display an error when logout fails', async () => {
    authMock.logout.mockRejectedValue(new Error('Logout failed'));

    await component.logout();

    expect(component.logoutErrorMessage()).toBe(
      'No hemos podido cerrar tu sesión. Inténtalo de nuevo.',
    );

    expect(sessionMock.clear).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    expect(component.isLoggingOut()).toBe(false);
  });
});
