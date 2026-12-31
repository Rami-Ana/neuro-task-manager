import { Routes } from '@angular/router';
import { MainLayout } from './core/layout/main-layout/main-layout';
import { authGuard } from './core/guards/auth-guard';
import { guestGuard } from './core/guards/guest-guard';

export const routes: Routes = [
  {
    path: 'welcome',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/welcome-page/welcome-page').then((m) => m.WelcomePage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Registro',
    loadComponent: () =>
      import('./features/auth/pages/register-page/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Iniciar sesión',
    loadComponent: () =>
      import('./features/auth/pages/login-page/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        title: 'Inicio',
        data: { icon: 'home' },
        loadComponent: () =>
          import('./features/home/pages/home-page/home-page').then((m) => m.HomePage),
      },
      {
        path: 'tasks',
        title: 'Tareas',
        data: { icon: 'task_alt' },
        loadComponent: () =>
          import('./features/tasks/pages/task-list-page/task-list-page').then(
            (m) => m.TaskListPage,
          ),
      },
      {
        path: 'routines',
        title: 'Rutinas',
        data: { icon: 'repeat' },
        loadComponent: () =>
          import('./features/routines/pages/routine-list-page/routine-list-page').then(
            (m) => m.RoutineListPage,
          ),
      },
      {
        path: 'challenges',
        title: 'Retos',
        data: { icon: 'auto_awesome' },
        loadComponent: () =>
          import('./features/challenges/pages/challenge-list-page/challenge-list-page').then(
            (m) => m.ChallengeListPage,
          ),
      },
      {
        path: 'calendar',
        title: 'Calendario',
        data: { icon: 'calendar_today' },
        loadComponent: () =>
          import('./features/calendar/pages/calendar-page/calendar-page').then(
            (m) => m.CalendarPage,
          ),
      },
      {
        path: 'profile',
        title: 'Mi perfil',
        data: { icon: 'person' },
        loadComponent: () =>
          import('./features/profile/pages/profile-page/profile-page').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () =>
      import('./features/not-found/pages/not-found-page/not-found-page').then(
        (m) => m.NotFoundPage,
      ),
  },
];
