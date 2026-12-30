import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, type MatDialogConfig } from '@angular/material/dialog';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
}

export const CONFIRM_DIALOG_CONFIG: MatDialogConfig<ConfirmDialogData> = {
  panelClass: 'app-confirm-dialog',
  width: '26rem',
  maxWidth: 'calc(100vw - 2rem)',
  autoFocus: 'first-tabbable',
  ariaDescribedBy: 'confirm-dialog-message',
};

@Component({
  imports: [MatDialogModule],
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.scss',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}
