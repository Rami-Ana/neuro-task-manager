import { Component, computed, inject } from '@angular/core';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { Header } from '../header/header';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Session } from '../../services/session';
import { getUserInitials } from '../../../shared/utils/user-initials';

@Component({
  imports: [Header, BottomNav, RouterOutlet],
  selector: 'app-main-layout',
  styleUrl: './main-layout.scss',
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(Session);

  readonly initials = computed(() => getUserInitials(this.session.profile()?.displayName ?? ''));

  readonly title = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.currentTitle()),
    ),
    { initialValue: '' },
    // { initialValue: this.currentTitle() },
  );

  private currentTitle(): string {
    let leaf = this.route;

    while (leaf.firstChild) {
      leaf = leaf.firstChild;
    }

    return leaf.snapshot.title ?? '';
  }
}
