import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { papelGuard } from './guards/papel.guard';
import { AuthService } from './services/auth.service';

/** Tela inicial conforme o papel de quem está logado. */
const inicio = () => inject(AuthService).inicio();
const soDono = [papelGuard('OWNER')];
const soMotorista = [papelGuard('DRIVER')];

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
        path: 'aceitar-convite',
        title: 'Aceitar convite · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/aceitar-convite/aceitar-convite').then((m) => m.AceitarConvite),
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
      { path: '', pathMatch: 'full', redirectTo: inicio },
      {
        path: 'painel',
        canActivate: soDono,
        title: 'Painel · Gestão de Veículos',
        loadComponent: () => import('./pages/painel/painel').then((m) => m.Painel),
      },
      {
        path: 'veiculos',
        canActivate: soDono,
        title: 'Veículos · Gestão de Veículos',
        loadComponent: () => import('./pages/veiculos/veiculos').then((m) => m.Veiculos),
      },
      {
        path: 'veiculos/novo',
        canActivate: soDono,
        title: 'Novo veículo · Gestão de Veículos',
        loadComponent: () => import('./pages/veiculo-form/veiculo-form').then((m) => m.VeiculoForm),
      },
      {
        path: 'veiculos/:id',
        canActivate: soDono,
        title: 'Veículo · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/veiculo-detalhe/veiculo-detalhe').then((m) => m.VeiculoDetalhe),
      },
      {
        path: 'veiculos/:id/editar',
        canActivate: soDono,
        title: 'Editar veículo · Gestão de Veículos',
        loadComponent: () => import('./pages/veiculo-form/veiculo-form').then((m) => m.VeiculoForm),
      },
      {
        path: 'motoristas',
        canActivate: soDono,
        title: 'Motoristas · Gestão de Veículos',
        loadComponent: () => import('./pages/motoristas/motoristas').then((m) => m.Motoristas),
      },
      {
        path: 'motoristas/novo',
        canActivate: soDono,
        title: 'Convidar motorista · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/motorista-form/motorista-form').then((m) => m.MotoristaForm),
      },
      {
        path: 'motoristas/:id/editar',
        canActivate: soDono,
        title: 'Editar motorista · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/motorista-form/motorista-form').then((m) => m.MotoristaForm),
      },
      {
        path: 'meus-veiculos',
        canActivate: soMotorista,
        title: 'Meus veículos · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/meus-veiculos/meus-veiculos').then((m) => m.MeusVeiculos),
      },
      {
        path: 'meus-veiculos/:id',
        canActivate: soMotorista,
        title: 'Veículo · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/veiculo-detalhe/veiculo-detalhe').then((m) => m.VeiculoDetalhe),
      },
      {
        path: 'alterar-senha',
        title: 'Alterar senha · Gestão de Veículos',
        loadComponent: () =>
          import('./pages/alterar-senha/alterar-senha').then((m) => m.AlterarSenha),
      },
    ],
  },
  { path: '**', redirectTo: inicio },
];
