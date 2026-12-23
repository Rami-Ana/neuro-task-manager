import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WelcomePage } from './welcome-page';
import { vi } from 'vitest';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { RegisterPage } from '../register-page/register-page';

describe('WelcomePage', () => {
  let component: WelcomePage;
  let fixture: ComponentFixture<WelcomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [provideRouter([])],
    })
      .overrideProvider(MatBottomSheet, {
        useValue: { open: vi.fn() },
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
});
