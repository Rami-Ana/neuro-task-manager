import { Component, inject } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { RegisterPage } from '../register-page/register-page';
import { LoginPage } from '../login-page/login-page';

@Component({
  selector: 'app-welcome-page',
  imports: [MatBottomSheetModule],
  templateUrl: './welcome-page.html',
  styleUrl: './welcome-page.scss',
})
export class WelcomePage {
  private readonly bottomSheet = inject(MatBottomSheet);

  openRegister(): void {
    const sheetRef = this.bottomSheet.open(RegisterPage, {
      ariaLabel: 'Crear cuenta',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result === 'login') {
        this.openLogin();
      }
    });
  }

  openLogin(): void {
    const sheetRef = this.bottomSheet.open(LoginPage, {
      ariaLabel: 'Iniciar sesión',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result === 'register') {
        this.openRegister();
      }
    });
  }
}
