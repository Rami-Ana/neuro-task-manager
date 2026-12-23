import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { RegisterPage } from '../register-page/register-page';

@Component({
  selector: 'app-welcome-page',
  imports: [RouterLink, MatBottomSheetModule],
  templateUrl: './welcome-page.html',
  styleUrl: './welcome-page.scss',
})
export class WelcomePage {
  private readonly bottomSheet = inject(MatBottomSheet);

  openRegister(): void {
    this.bottomSheet.open(RegisterPage, {
      ariaLabel: 'Crear cuenta',
      panelClass: 'auth-bottom-sheet',
      autoFocus: 'dialog',
    });
  }
}
