import { Routes } from '@angular/router';
import { MainLayout } from './core/layout/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadComponent: () =>
          import('./features/home/pages/home-page/home-page').then(m => m.HomePage),
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/tasks/pages/task-list-page/task-list-page').then(m => m.TaskListPage),
      },
      {
        path: 'challenges',
        loadComponent: () =>
          import('./features/challenges/pages/challenge-list-page/challenge-list-page').then(m => m.ChallengeListPage),
      },
      {
        path: 'calendar',
        loadComponent: () =>
          import('./features/calendar/pages/calendar-page/calendar-page').then(m => m.CalendarPage),
      },
    ],
  },
    // { path: '**', component: NotFoundPage },
];
