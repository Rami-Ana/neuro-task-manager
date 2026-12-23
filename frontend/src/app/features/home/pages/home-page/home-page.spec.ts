import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomePage } from './home-page';
import { Auth } from '../../../../core/services/auth';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  const authMock = {
    logout: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    authMock.logout.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([]), { provide: Auth, useValue: authMock }],
    }).compileComponents();

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should logout and navigate to welcome', async () => {
    await component.logout();

    expect(authMock.logout).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/welcome']);
    expect(component.isLoggingOut()).toBe(false);
  });

  it('should display an error when logout fails', async () => {
    authMock.logout.mockRejectedValue(new Error('Logout failed'));

    await component.logout();

    expect(component.errorMessage()).toBe('No hemos podido cerrar tu sesión. Inténtalo de nuevo.');
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    expect(component.isLoggingOut()).toBe(false);
  });
});
