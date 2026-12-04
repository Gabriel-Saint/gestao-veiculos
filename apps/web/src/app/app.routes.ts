import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/layout-publico/layout-publico').then((m) => m.LayoutPublico),
    children: [
      {
        path: 'login',
        title: 'Entrar · Gestão de Veículos',
        loadComponent: () => import('./pages/login/login').then((m) => m.Login),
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
      {
        path: 'esqueci-senha',
        title: 'Esqueci a senha · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/esqueci-senha/esqueci-senha').then((m) => m.EsqueciSenha),
      },
      {
        path: 'redefinir-senha',
        title: 'Redefinir senha · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/redefinir-senha/redefinir-senha').then((m) => m.RedefinirSenha),
      },
      {
        path: 'status',
        title: 'Estado da API · Gestão de Veículos',
        loadComponent: () => import('./pages/inicio/inicio').then((m) => m.Inicio),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/layout-logado/layout-logado').then((m) => m.LayoutLogado),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'painel' },
      {
        path: 'painel',
        title: 'Painel · Gestão de Veículos',
        loadComponent: () => import('./pages/painel/painel').then((m) => m.Painel),
      },
      {
        path: 'alterar-senha',
        title: 'Alterar senha · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/alterar-senha/alterar-senha').then((m) => m.AlterarSenha),
      },
    ],
  },
  { path: '**', redirectTo: 'painel' },
];
