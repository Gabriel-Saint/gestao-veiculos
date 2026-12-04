import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Telas públicas: painel da marca à esquerda e formulário à direita (só o formulário no celular). */
@Component({
  selector: 'app-layout-publico',
  imports: [RouterOutlet],
  templateUrl: './layout-publico.html',
  styleUrl: './layout-publico.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutPublico {
  protected readonly beneficios = [
    {
      icone: 'notifications_active',
      texto: 'Alertas por e-mail antes de IPVA, seguro e CNH vencerem',
    },
    { icone: 'build', texto: 'Planos de manutenção por quilometragem' },
    { icone: 'groups', texto: 'Motoristas com acesso só aos veículos deles' },
  ];
}
