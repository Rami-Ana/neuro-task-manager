import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-switch-button',
  imports: [],
  templateUrl: './switch-button.html',
  styleUrl: './switch-button.scss',
})
export class SwitchButton {
  readonly checked = input(false);
  readonly label = input.required<string>();
  readonly accessibleLabel = input<string | null>(null);
  readonly disabled = input(false);
  readonly labelPosition = input<'before' | 'after'>('before');

  readonly checkedChange = output<boolean>();

  toggle(): void {
    if (!this.disabled()) {
      this.checkedChange.emit(!this.checked());
    }
  }
}
