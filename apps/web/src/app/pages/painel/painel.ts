import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../services/auth.service';

/** Painel provisório: as próximas features (veículos, motoristas, alertas) entram aqui. */
@Component({
  selector: 'app-painel',
  imports: [MatCardModule],
  template: `
    @if (auth.usuario(); as usuario) {
      <h1>Olá, {{ usuario.name }}</h1>
      <mat-card appearance="outlined">
        <mat-card-content>
          <p>
            Frota: <strong>{{ usuario.fleet.name }}</strong>
          </p>
          <p>Em breve: veículos, motoristas e alertas de vencimento.</p>
        </mat-card-content>
      </mat-card>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Painel {
  protected readonly auth = inject(AuthService);
}
