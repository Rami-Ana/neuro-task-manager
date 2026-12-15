import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  imports: [MatIconModule],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly title = input.required<string>();
  readonly icon = input.required<string>();

  readonly points = input<number>(0);
  readonly subtitle = input('');

  readonly badgeTitle = input('');
  readonly badgeValue = input('');
}

