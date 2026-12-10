import { Component, inject, signal } from '@angular/core';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { Header } from '../header/header';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

@Component({
  imports: [Header, BottomNav, RouterOutlet],
  selector: 'app-main-layout',
  styleUrl: './main-layout.scss',
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly title = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => this.currentTitle()),
    ),
    { initialValue: '' },
  );

  readonly points = signal(120); // provisional: más adelante vendrá del perfil (rewards)

  private currentTitle(): string {
    let leaf = this.route;
    while (leaf.firstChild) {
      leaf = leaf.firstChild;
    }
    return leaf.snapshot.title ?? '';
  }

  private currentIcon(): string {
    let leaf = this.route;
    while (leaf.firstChild) {
      leaf = leaf.firstChild;
    }
    return leaf.snapshot.data['icon'] ?? 'home';
  }

}
