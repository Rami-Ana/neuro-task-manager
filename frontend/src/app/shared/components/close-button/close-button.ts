import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-close-button',
  imports: [],
  templateUrl: './close-button.html',
  styleUrl: './close-button.scss',
})
export class CloseButton {
  readonly disabled = input(false);
  readonly closed = output<void>();
}
