import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import { ConfirmDialog, ConfirmDialogData, CONFIRM_DIALOG_CONFIG } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let dialog: MatDialog;

  const mockData: ConfirmDialogData = {
    title: 'Confirm action',
    message: 'Test confirmation message',
    confirmLabel: 'Confirmar',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
    }).compileComponents();

    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
  });

  function openDialog() {
    const ref = dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      ...CONFIRM_DIALOG_CONFIG,
      data: mockData,
      enterAnimationDuration: 0,
      exitAnimationDuration: 0,
    });

    ref.componentRef?.changeDetectorRef.detectChanges();

    return ref;
  }

  it('should display the provided confirmation data', () => {
    const ref = openDialog();

    expect(ref.componentInstance.data).toEqual(mockData);

    const element = document.querySelector('app-confirm-dialog');

    expect(element?.querySelector('h2')?.textContent).toContain(mockData.title);
    expect(element?.querySelector('p')?.textContent).toContain(mockData.message);
    expect(element?.querySelector('.btn-secondary')?.textContent).toContain('Cancelar');
    expect(element?.querySelector('.btn-primary')?.textContent).toContain('Confirmar');
  });

  it.each([
    { selector: '.btn-primary', expected: true },
    { selector: '.btn-secondary', expected: false },
  ])('should return $expected when clicking $selector', async ({ selector, expected }) => {
    const ref = openDialog();

    const result = firstValueFrom(ref.afterClosed());

    const button = document.querySelector<HTMLButtonElement>(`app-confirm-dialog ${selector}`);

    if (!button) {
      throw new Error('Expected dialog action button');
    }

    button.click();

    expect(await result).toBe(expected);
  });
});
