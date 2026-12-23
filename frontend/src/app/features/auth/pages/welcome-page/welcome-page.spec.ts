import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WelcomePage } from './welcome-page';
import { vi } from 'vitest';
import { EMPTY, of } from 'rxjs';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { RegisterPage } from '../register-page/register-page';
import { LoginPage } from '../login-page/login-page';

describe('WelcomePage', () => {
  let component: WelcomePage;
  let fixture: ComponentFixture<WelcomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [],
    })
      .overrideProvider(MatBottomSheet, {
        useValue: {
          open: vi.fn().mockReturnValue({
            afterDismissed: () => EMPTY,
          }),
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(WelcomePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open the registration bottom sheet', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    component.openRegister();

    expect(bottomSheet.open).toHaveBeenCalledExactlyOnceWith(RegisterPage, {
      ariaLabel: 'Crear cuenta',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should open the login bottom sheet', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    component.openLogin();

    expect(bottomSheet.open).toHaveBeenCalledExactlyOnceWith(LoginPage, {
      ariaLabel: 'Iniciar sesión',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });
  });

  it('should switch from registration to login', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    vi.mocked(bottomSheet.open).mockReturnValueOnce({
      afterDismissed: () => of('login'),
    } as ReturnType<MatBottomSheet['open']>);

    component.openRegister();

    expect(bottomSheet.open).toHaveBeenCalledTimes(2);
    expect(bottomSheet.open).toHaveBeenLastCalledWith(LoginPage, expect.any(Object));
  });

  it('should switch from login to registration', () => {
    const bottomSheet = TestBed.inject(MatBottomSheet);

    vi.mocked(bottomSheet.open).mockReturnValueOnce({
      afterDismissed: () => of('register'),
    } as ReturnType<MatBottomSheet['open']>);

    component.openLogin();

    expect(bottomSheet.open).toHaveBeenCalledTimes(2);
    expect(bottomSheet.open).toHaveBeenLastCalledWith(RegisterPage, expect.any(Object));
  });
});
