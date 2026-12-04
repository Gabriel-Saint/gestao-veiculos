import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/layout-publico/layout-publico').then((m) => m.LayoutPublico),
    children: [
      {
        path: '',
        title: 'Gestão de Veículos',
        loadComponent: () => import('./pages/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'cadastro',
        title: 'Criar conta · Gestão de Veículos',
        loadComponent: () => import('./pages/cadastro/cadastro').then((m) => m.Cadastro),
      },
      {
        path: 'confirmar-email',
        title: 'Confirmar e-mail · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/confirmar-email/confirmar-email').then((m) => m.ConfirmarEmail),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
