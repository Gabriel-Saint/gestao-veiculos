import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { VeiculosService } from '../../services/veiculos.service';

/** Painel da área logada: resumo da frota. Motoristas e alertas entram nas próximas features. */
@Component({
  selector: 'app-painel',
  imports: [MatCardModule, MatButtonModule, RouterLink],
  templateUrl: './painel.html',
  styleUrl: './painel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Painel {
  protected readonly auth = inject(AuthService);
  private readonly veiculos = inject(VeiculosService).lista();

  protected readonly resumo = computed(() => {
    if (!this.veiculos.hasValue()) return null;
    const lista = this.veiculos.value();
    return {
      total: lista.length,
      vencidos: lista.filter((v) => v.attention?.status === 'OVERDUE').length,
      vencendo: lista.filter((v) => v.attention?.status === 'DUE_SOON').length,
    };
  });
}
